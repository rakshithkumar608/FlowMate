import { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';
import { SessionRepository } from '../repositories/session.repo.js';
import { UserRepository } from '../repositories/user.repo.js';
import { TokenService } from '../services/token.service.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        sessionId: string;
      };
    }
  }
}

export function createAuthenticateMiddleware(
  tokenService: TokenService,
  sessionRepo: SessionRepository,
  userRepo: UserRepository,
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const accessToken = req.cookies?.fm_access;
      if (typeof accessToken !== 'string' || !accessToken) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
      }

      const claims = await tokenService.verifyAccessToken(accessToken);
      if (!claims) {
        throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired access session.');
      }

      const [session, user] = await Promise.all([
        sessionRepo.findActiveById(claims.sessionId),
        userRepo.findById(claims.userId),
      ]);

      if (!session || session.userId.toHexString() !== claims.userId) {
        throw new AppError(401, 'UNAUTHORIZED', 'Session is revoked or expired.');
      }

      if (!user || user.status !== 'active') {
        throw new AppError(401, 'UNAUTHORIZED', 'Account is inactive.');
      }

      req.auth = { userId: claims.userId, sessionId: claims.sessionId };
      next();
    } catch (err) {
      next(err);
    }
  };
}
