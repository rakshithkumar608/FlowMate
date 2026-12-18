import { timingSafeEqual } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function isAllowedOrigin(
  originHeader: string | undefined,
  refererHeader: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (originHeader) {
    return allowedOrigins.includes(originHeader);
  }
  if (refererHeader) {
    try {
      return allowedOrigins.includes(new URL(refererHeader).origin);
    } catch {
      return false;
    }
  }
  // Requests without browser Origin/Referer (e.g. Supertest/Postman) must still carry CSRF double-submit
  return true;
}

export function createCsrfMiddleware(allowedOrigins: readonly string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    if (!isAllowedOrigin(req.header('origin'), req.header('referer'), allowedOrigins)) {
      next(new AppError(403, 'CSRF_ORIGIN_DENIED', 'Origin is not allowed.'));
      return;
    }

    const cookieToken = req.cookies?.fm_csrf;
    const headerToken = req.header('x-csrf-token');

    if (
      typeof cookieToken !== 'string' ||
      typeof headerToken !== 'string' ||
      !safeTokenEquals(cookieToken, headerToken)
    ) {
      next(new AppError(403, 'CSRF_TOKEN_INVALID', 'Invalid or missing CSRF token.'));
      return;
    }

    next();
  };
}
