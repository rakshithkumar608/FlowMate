import { randomUUID } from 'node:crypto';
import type { ClientSession, MongoClient, ObjectId } from 'mongodb';
import type {
  LoginRequest,
  RegisterRequest,
  SessionDto,
  UserProfileDto,
} from '@flowmate/contracts';
import { AppError } from '../middleware/errorHandler.js';
import { AuthTokenRepository } from '../repositories/authToken.repo.js';
import { SessionRepository, toSessionDto } from '../repositories/session.repo.js';
import { toUserProfileDto, UserDocument, UserRepository } from '../repositories/user.repo.js';
import { EmailService } from './email.service.js';
import { TokenService } from './token.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

export interface IssuedAuthCookies {
  accessToken: string;
  refreshToken: string;
  csrfToken: string;
  refreshMaxAgeMs: number;
}

export class AuthService {
  constructor(
    private readonly mongoClient: MongoClient,
    private readonly userRepo: UserRepository,
    private readonly sessionRepo: SessionRepository,
    private readonly tokenRepo: AuthTokenRepository,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
  ) {}

  async register(
    input: RegisterRequest,
  ): Promise<{ user: UserProfileDto; verificationRequired: true }> {
    this.emailService.assertDeliveryAvailable();
    const emailNormalized = input.email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmailNormalized(emailNormalized);
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await this.tokenService.hashPassword(input.password);
    const rawVerifyToken = this.tokenService.generateOpaqueToken(32);
    const verifyHash = this.tokenService.hashOpaqueToken(rawVerifyToken);

    let created: UserDocument | undefined;
    const mongoSession = this.mongoClient.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        created = await this.userRepo.create(
          {
            email: input.email.trim(),
            emailNormalized,
            passwordHash,
            name: input.name.trim(),
          },
          mongoSession,
        );

        await this.tokenRepo.create(
          {
            userId: created._id,
            hash: verifyHash,
            purpose: 'email_verify',
            expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
          },
          mongoSession,
        );

        await this.emailService.sendVerificationEmail(created.email, created.name, rawVerifyToken);
      });
    } finally {
      await mongoSession.endSession();
    }

    if (!created) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Registration did not complete.');
    }

    return {
      user: toUserProfileDto(created),
      verificationRequired: true,
    };
  }

  async verifyEmail(
    rawToken: string,
    meta: { userAgent: string; ipAddress: string } = { userAgent: 'unknown', ipAddress: 'unknown' },
  ): Promise<{ verified: true; user: UserProfileDto; cookies: IssuedAuthCookies }> {
    const tokenHash = this.tokenService.hashOpaqueToken(rawToken);
    const session = this.mongoClient.startSession();
    let verifiedUser!: UserDocument;
    let cookies!: IssuedAuthCookies;
    try {
      await session.withTransaction(async () => {
        const consumed = await this.tokenRepo.consumeValidToken(tokenHash, 'email_verify', session);
        if (!consumed) {
          throw new AppError(
            400,
            'INVALID_OR_EXPIRED_TOKEN',
            'Verification token is invalid or has expired.',
          );
        }
        await this.userRepo.markVerified(consumed.userId, session);
        const user = await this.userRepo.findById(consumed.userId.toHexString(), session);
        if (!user || user.status !== 'active') {
          throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
        }
        verifiedUser = user;
        cookies = await this.issueSessionForUser(user._id, {
          rememberMe: false,
          userAgent: meta.userAgent,
          ipAddress: meta.ipAddress,
          mongoSession: session,
        });
      });
    } finally {
      await session.endSession();
    }
    return { verified: true, user: toUserProfileDto(verifiedUser), cookies };
  }

  async resendVerification(email: string): Promise<{ sent: true }> {
    this.emailService.assertDeliveryAvailable();
    const user = await this.userRepo.findByEmailNormalized(email.trim().toLowerCase());
    if (user && user.status === 'active' && !user.verifiedAt) {
      const mongoSession = this.mongoClient.startSession();
      try {
        await mongoSession.withTransaction(async () => {
          await this.tokenRepo.invalidateUnusedByUser(user._id, 'email_verify', mongoSession);
          const rawToken = this.tokenService.generateOpaqueToken(32);
          await this.tokenRepo.create(
            {
              userId: user._id,
              hash: this.tokenService.hashOpaqueToken(rawToken),
              purpose: 'email_verify',
              expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
            },
            mongoSession,
          );
          await this.emailService.sendVerificationEmail(user.email, user.name, rawToken);
        });
      } finally {
        await mongoSession.endSession();
      }
    }
    return { sent: true };
  }

  async login(
    input: LoginRequest,
    meta: { userAgent: string; ipAddress: string },
  ): Promise<{ user: UserProfileDto; cookies: IssuedAuthCookies }> {
    const emailNormalized = input.email.trim().toLowerCase();
    const user = await this.userRepo.findByEmailNormalized(emailNormalized);

    if (!user || !user.passwordHash) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const expectedPasswordHash = user.passwordHash;
    const passwordOk = await this.tokenService.verifyPassword(expectedPasswordHash, input.password);
    if (!passwordOk) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (user.status !== 'active') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account has been suspended.');
    }

    if (!user.verifiedAt) {
      throw new AppError(
        403,
        'EMAIL_NOT_VERIFIED',
        'Please verify your email address before signing in.',
      );
    }

    // Fence session issuance against concurrent password resets that mutate user.passwordHash
    const mongoSession = this.mongoClient.startSession();
    let cookies!: IssuedAuthCookies;
    try {
      await mongoSession.withTransaction(async () => {
        const stillMatches = await this.userRepo.touchLastActiveIfPasswordMatches(
          user._id,
          expectedPasswordHash,
          mongoSession,
        );
        if (!stillMatches) {
          throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
        }

        cookies = await this.issueSessionForUser(user._id, {
          rememberMe: Boolean(input.rememberMe),
          userAgent: meta.userAgent,
          ipAddress: meta.ipAddress,
          mongoSession,
        });
      });
    } finally {
      await mongoSession.endSession();
    }

    return { user: toUserProfileDto(user), cookies };
  }

  async issueSessionForUser(
    userId: ObjectId,
    opts: {
      rememberMe: boolean;
      userAgent: string;
      ipAddress: string;
      mongoSession?: ClientSession;
    },
  ): Promise<IssuedAuthCookies> {
    const refreshMaxAgeMs = opts.rememberMe ? THIRTY_DAYS_MS : SEVEN_DAYS_MS;
    const rawRefresh = this.tokenService.generateOpaqueToken(32);
    const csrfToken = this.tokenService.generateOpaqueToken(24);
    const sessionDoc = await this.sessionRepo.create(
      {
        userId,
        familyId: randomUUID(),
        tokenHash: this.tokenService.hashOpaqueToken(rawRefresh),
        userAgent: opts.userAgent,
        ipAddress: opts.ipAddress,
        expiresAt: new Date(Date.now() + refreshMaxAgeMs),
      },
      opts.mongoSession,
    );

    const accessToken = await this.tokenService.signAccessToken({
      userId: userId.toHexString(),
      sessionId: sessionDoc._id.toHexString(),
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      csrfToken,
      refreshMaxAgeMs,
    };
  }

  async refresh(rawRefreshToken: string): Promise<IssuedAuthCookies> {
    if (!rawRefreshToken) {
      throw new AppError(401, 'UNAUTHORIZED', 'Refresh session is missing.');
    }

    const presentedHash = this.tokenService.hashOpaqueToken(rawRefreshToken);
    const session = await this.sessionRepo.findByTokenOrPreviousHash(presentedHash);
    if (!session) {
      throw new AppError(401, 'UNAUTHORIZED', 'Session not found.');
    }

    // Replay or revoked token check: revoke the entire token family immediately
    if (session.revokedAt !== null || session.tokenHash !== presentedHash) {
      await this.sessionRepo.revokeFamily(session.familyId, 'TOKEN_REUSE_DETECTED');
      throw new AppError(
        401,
        'TOKEN_REUSE_DETECTED',
        'Refresh token reuse detected. Please sign in again.',
      );
    }

    if (session.expiresAt <= new Date()) {
      throw new AppError(401, 'SESSION_EXPIRED', 'Session has expired.');
    }

    const user = await this.userRepo.findById(session.userId.toHexString());
    if (!user || user.status !== 'active') {
      await this.sessionRepo.revokeFamily(session.familyId, 'USER_INACTIVE');
      throw new AppError(401, 'UNAUTHORIZED', 'Account is inactive.');
    }

    // Preserve the session's original 7-day or 30-day expiry window instead of extending it indefinitely
    const remainingMs = Math.max(session.expiresAt.getTime() - Date.now(), 0);
    const nextRefresh = this.tokenService.generateOpaqueToken(32);
    const nextCsrf = this.tokenService.generateOpaqueToken(24);
    const rotated = await this.sessionRepo.rotateTokenAtomically({
      sessionId: session._id,
      expectedTokenHash: presentedHash,
      newTokenHash: this.tokenService.hashOpaqueToken(nextRefresh),
      newExpiresAt: session.expiresAt,
    });

    if (!rotated) {
      await this.sessionRepo.revokeFamily(session.familyId, 'CONCURRENT_REFRESH_REUSE');
      throw new AppError(
        401,
        'TOKEN_REUSE_DETECTED',
        'Session rotation conflict detected. Please sign in again.',
      );
    }

    const accessToken = await this.tokenService.signAccessToken({
      userId: user._id.toHexString(),
      sessionId: session._id.toHexString(),
    });

    return {
      accessToken,
      refreshToken: nextRefresh,
      csrfToken: nextCsrf,
      refreshMaxAgeMs: remainingMs,
    };
  }

  async logout(userId: string, sessionId: string): Promise<void> {
    await this.sessionRepo.revokeByIdForUser(sessionId, userId, 'USER_LOGOUT');
  }

  async logoutWithTokens(tokens: { accessToken?: string; refreshToken?: string }): Promise<void> {
    if (tokens.accessToken) {
      const claims = await this.tokenService.verifyAccessToken(tokens.accessToken);
      if (claims) {
        await this.sessionRepo.revokeByIdForUser(claims.sessionId, claims.userId, 'USER_LOGOUT');
        return;
      }
    }

    if (tokens.refreshToken) {
      const tokenHash = this.tokenService.hashOpaqueToken(tokens.refreshToken);
      await this.sessionRepo.revokeByTokenHash(tokenHash, 'USER_LOGOUT');
    }
  }

  async forgotPassword(email: string): Promise<{ sent: true }> {
    this.emailService.assertDeliveryAvailable();
    const user = await this.userRepo.findByEmailNormalized(email.trim().toLowerCase());
    if (user && user.status === 'active') {
      const mongoSession = this.mongoClient.startSession();
      try {
        await mongoSession.withTransaction(async () => {
          await this.tokenRepo.invalidateUnusedByUser(user._id, 'password_reset', mongoSession);
          const rawToken = this.tokenService.generateOpaqueToken(32);
          await this.tokenRepo.create(
            {
              userId: user._id,
              hash: this.tokenService.hashOpaqueToken(rawToken),
              purpose: 'password_reset',
              expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
            },
            mongoSession,
          );
          await this.emailService.sendPasswordResetEmail(user.email, user.name, rawToken);
        });
      } finally {
        await mongoSession.endSession();
      }
    }
    return { sent: true };
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<{ reset: true }> {
    const tokenHash = this.tokenService.hashOpaqueToken(rawToken);
    const passwordHash = await this.tokenService.hashPassword(newPassword);

    const mongoSession = this.mongoClient.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        const consumed = await this.tokenRepo.consumeValidToken(
          tokenHash,
          'password_reset',
          mongoSession,
        );
        if (!consumed) {
          throw new AppError(
            400,
            'INVALID_OR_EXPIRED_TOKEN',
            'Password reset token is invalid or has expired.',
          );
        }
        await this.userRepo.updatePasswordHash(consumed.userId, passwordHash, mongoSession);
        await this.sessionRepo.revokeAllForUser(consumed.userId, 'PASSWORD_RESET', mongoSession);
      });
    } finally {
      await mongoSession.endSession();
    }

    return { reset: true };
  }

  async getMe(userId: string): Promise<UserProfileDto> {
    const user = await this.userRepo.findById(userId);
    if (!user || user.status !== 'active') {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
    }
    return toUserProfileDto(user);
  }

  async listSessions(userId: string, currentSessionId: string): Promise<SessionDto[]> {
    const docs = await this.sessionRepo.listActiveByUser(userId);
    return docs.map((doc) => toSessionDto(doc, currentSessionId));
  }

  async revokeSession(userId: string, targetSessionId: string): Promise<void> {
    const revoked = await this.sessionRepo.revokeByIdForUser(
      targetSessionId,
      userId,
      'USER_REVOKED_SESSION',
    );
    if (!revoked) {
      throw new AppError(404, 'SESSION_NOT_FOUND', 'Active session not found.');
    }
  }
}
