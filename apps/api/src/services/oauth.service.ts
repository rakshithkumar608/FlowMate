import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Redis } from 'ioredis';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { MongoClient, ObjectId } from 'mongodb';
import type { ServerEnv } from '@flowmate/config';
import { AppError } from '../middleware/errorHandler.js';
import { AuthTokenRepository } from '../repositories/authToken.repo.js';
import { UserRepository } from '../repositories/user.repo.js';
import { AuthService, IssuedAuthCookies } from './auth.service.js';
import { OAuthAccountRepository, OAuthProviderName } from '../repositories/oauthAccount.repo.js';

const OAUTH_STATE_TTL_SEC = 300;
const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

interface PendingOAuthState {
  provider: OAuthProviderName;
  codeVerifier: string;
  nonce: string;
  bindingHash: string;
}

export class OAuthService {
  constructor(
    private readonly env: ServerEnv,
    private readonly redis: Redis,
    private readonly mongoClient: MongoClient,
    private readonly userRepo: UserRepository,
    private readonly oauthRepo: OAuthAccountRepository,
    private readonly tokenRepo: AuthTokenRepository,
    private readonly authService: AuthService,
  ) {}

  isProviderEnabled(provider: OAuthProviderName): boolean {
    return provider === 'google'
      ? this.env.capabilities.googleOAuthEnabled
      : this.env.capabilities.githubOAuthEnabled;
  }

  async buildAuthorizationUrl(
    provider: OAuthProviderName,
  ): Promise<{ url: string; browserBindSecret: string }> {
    if (!this.isProviderEnabled(provider)) {
      throw new AppError(
        503,
        'OAUTH_PROVIDER_DISABLED',
        `${provider} OAuth is not configured on this server.`,
      );
    }

    const state = randomBytes(24).toString('base64url');
    const nonce = randomBytes(24).toString('base64url');
    const codeVerifier = randomBytes(32).toString('base64url');
    const browserBindSecret = randomBytes(24).toString('base64url');
    const bindingHash = createHash('sha256').update(browserBindSecret).digest('hex');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

    const payload: PendingOAuthState = { provider, codeVerifier, nonce, bindingHash };
    await this.redis.set(
      `oauth_state:${state}`,
      JSON.stringify(payload),
      'EX',
      OAUTH_STATE_TTL_SEC,
    );

    const redirectUri = `${this.env.APP_URL}/api/v1/auth/oauth/${provider}/callback`;

    if (provider === 'google') {
      const params = new URLSearchParams({
        client_id: this.env.OAUTH_GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        nonce,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });
      return {
        url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        browserBindSecret,
      };
    }

    const params = new URLSearchParams({
      client_id: this.env.OAUTH_GITHUB_CLIENT_ID,
      redirect_uri: redirectUri,
      scope: 'read:user user:email',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    return {
      url: `https://github.com/login/oauth/authorize?${params.toString()}`,
      browserBindSecret,
    };
  }

  async handleCallback(
    provider: OAuthProviderName,
    code: string,
    state: string,
    browserBindSecret: string | undefined,
    meta: { userAgent: string; ipAddress: string },
  ): Promise<IssuedAuthCookies> {
    if (!this.isProviderEnabled(provider)) {
      throw new AppError(503, 'OAUTH_PROVIDER_DISABLED', `${provider} OAuth is not configured.`);
    }

    const rawPending = await this.redis.getdel(`oauth_state:${state}`);
    if (!rawPending) {
      throw new AppError(400, 'INVALID_OAUTH_STATE', 'OAuth state is invalid or expired.');
    }

    const pending = JSON.parse(rawPending) as PendingOAuthState;
    if (pending.provider !== provider) {
      throw new AppError(400, 'INVALID_OAUTH_STATE', 'OAuth provider mismatch.');
    }

    if (!browserBindSecret) {
      throw new AppError(400, 'INVALID_OAUTH_STATE', 'Missing OAuth browser binding cookie.');
    }
    const expectedBinding = Buffer.from(pending.bindingHash, 'hex');
    const actualBinding = createHash('sha256').update(browserBindSecret).digest();
    if (
      expectedBinding.length !== actualBinding.length ||
      !timingSafeEqual(expectedBinding, actualBinding)
    ) {
      throw new AppError(400, 'INVALID_OAUTH_STATE', 'OAuth browser binding mismatch.');
    }

    const identity =
      provider === 'google'
        ? await this.exchangeGoogleCode(code, pending)
        : await this.exchangeGitHubCode(code, pending);

    if (!identity.emailVerified) {
      throw new AppError(
        403,
        'OAUTH_EMAIL_UNVERIFIED',
        'OAuth provider did not return a verified email address.',
      );
    }

    const emailNormalized = identity.email.trim().toLowerCase();
    const mongoSession = this.mongoClient.startSession();
    let userId: ObjectId | undefined;

    try {
      await mongoSession.withTransaction(async () => {
        const linked = await this.oauthRepo.findByProviderSubject(
          provider,
          identity.subject,
          mongoSession,
        );
        if (linked) {
          const linkedUser = await this.userRepo.findById(
            linked.userId.toHexString(),
            mongoSession,
          );
          if (!linkedUser || linkedUser.status !== 'active') {
            throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended.');
          }
          userId = linkedUser._id;
          return;
        }

        let user = await this.userRepo.findByEmailNormalized(emailNormalized, mongoSession);
        if (!user) {
          user = await this.userRepo.create(
            {
              email: identity.email.trim(),
              emailNormalized,
              passwordHash: null,
              name: identity.name || emailNormalized.split('@')[0] || 'FlowMate User',
              avatarUrl: identity.avatarUrl,
              verifiedAt: new Date(),
            },
            mongoSession,
          );
        } else if (!user.verifiedAt) {
          await this.userRepo.clearUnverifiedPasswordAndVerify(user._id, mongoSession);
          await this.tokenRepo.invalidateUnusedByUser(user._id, 'email_verify', mongoSession);
          await this.tokenRepo.invalidateUnusedByUser(user._id, 'password_reset', mongoSession);
        }

        if (user.status !== 'active') {
          throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended.');
        }

        await this.oauthRepo.linkAccount(
          {
            userId: user._id,
            provider,
            subject: identity.subject,
            email: identity.email,
          },
          mongoSession,
        );
        userId = user._id;
      });
    } finally {
      await mongoSession.endSession();
    }

    if (!userId) {
      throw new AppError(500, 'INTERNAL_ERROR', 'Unable to resolve OAuth user.');
    }

    return this.authService.issueSessionForUser(userId, {
      rememberMe: true,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });
  }

  private async exchangeGoogleCode(
    code: string,
    pending: PendingOAuthState,
  ): Promise<{
    subject: string;
    email: string;
    emailVerified: boolean;
    name: string;
    avatarUrl: string | null;
  }> {
    const redirectUri = `${this.env.APP_URL}/api/v1/auth/oauth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.env.OAUTH_GOOGLE_CLIENT_ID,
        client_secret: this.env.OAUTH_GOOGLE_CLIENT_SECRET,
        code,
        code_verifier: pending.codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      throw new AppError(401, 'OAUTH_EXCHANGE_FAILED', 'Google token exchange failed.');
    }

    const tokenJson = (await tokenRes.json()) as { id_token?: string };
    if (!tokenJson.id_token) {
      throw new AppError(401, 'OAUTH_EXCHANGE_FAILED', 'Missing Google ID token.');
    }

    const { payload } = await jwtVerify(tokenJson.id_token, GOOGLE_JWKS, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: this.env.OAUTH_GOOGLE_CLIENT_ID,
    });

    if (payload.nonce !== pending.nonce || typeof payload.sub !== 'string') {
      throw new AppError(401, 'OAUTH_NONCE_INVALID', 'Invalid Google ID token nonce.');
    }

    return {
      subject: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name : '',
      avatarUrl: typeof payload.picture === 'string' ? payload.picture : null,
    };
  }

  private async exchangeGitHubCode(
    code: string,
    pending: PendingOAuthState,
  ): Promise<{
    subject: string;
    email: string;
    emailVerified: boolean;
    name: string;
    avatarUrl: string | null;
  }> {
    const redirectUri = `${this.env.APP_URL}/api/v1/auth/oauth/github/callback`;
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: this.env.OAUTH_GITHUB_CLIENT_ID,
        client_secret: this.env.OAUTH_GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
        code_verifier: pending.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      throw new AppError(401, 'OAUTH_EXCHANGE_FAILED', 'GitHub token exchange failed.');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      throw new AppError(401, 'OAUTH_EXCHANGE_FAILED', 'Missing GitHub access token.');
    }

    const headers = {
      Authorization: `Bearer ${tokenJson.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'FlowMate-OAuth',
    };

    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers }),
      fetch('https://api.github.com/user/emails', { headers }),
    ]);

    if (!userRes.ok || !emailsRes.ok) {
      throw new AppError(401, 'OAUTH_PROFILE_FAILED', 'Unable to fetch GitHub user profile.');
    }

    const profile = (await userRes.json()) as {
      id: number;
      name?: string | null;
      login: string;
      avatar_url?: string | null;
    };
    const emails = (await emailsRes.json()) as Array<{
      email: string;
      primary: boolean;
      verified: boolean;
    }>;

    const primary = emails.find((e) => e.primary && e.verified);
    return {
      subject: String(profile.id),
      email: primary?.email ?? '',
      emailVerified: Boolean(primary?.verified),
      name: profile.name || profile.login,
      avatarUrl: profile.avatar_url ?? null,
    };
  }
}
