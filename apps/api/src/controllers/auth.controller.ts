import { CookieOptions, NextFunction, Request, Response } from 'express';
import {
  forgotPasswordRequestSchema,
  loginRequestSchema,
  registerRequestSchema,
  resendVerificationRequestSchema,
  resetPasswordRequestSchema,
  verifyEmailRequestSchema,
} from '@flowmate/contracts';
import type { ServerEnv } from '@flowmate/config';
import { AppError } from '../middleware/errorHandler.js';
import type { OAuthProviderName } from '../repositories/oauthAccount.repo.js';
import { AuthService, IssuedAuthCookies } from '../services/auth.service.js';
import { OAuthService } from '../services/oauth.service.js';

const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;

export class AuthController {
  constructor(
    private readonly env: ServerEnv,
    private readonly authService: AuthService,
    private readonly oauthService?: OAuthService,
  ) {}

  private cookieBaseOptions(): CookieOptions {
    const isSecure = this.env.NODE_ENV === 'production' || this.env.NODE_ENV === 'staging';
    return {
      secure: isSecure,
      sameSite: 'lax',
      path: '/',
    };
  }

  private setAuthCookies(res: Response, cookies: IssuedAuthCookies): void {
    const base = this.cookieBaseOptions();
    res.cookie('fm_access', cookies.accessToken, {
      ...base,
      httpOnly: true,
      maxAge: ACCESS_MAX_AGE_MS,
    });
    res.cookie('fm_refresh', cookies.refreshToken, {
      ...base,
      httpOnly: true,
      path: '/api/v1/auth',
      maxAge: cookies.refreshMaxAgeMs,
    });
    res.cookie('fm_csrf', cookies.csrfToken, {
      ...base,
      httpOnly: false,
      maxAge: cookies.refreshMaxAgeMs,
    });
  }

  private clearAuthCookies(res: Response): void {
    const base = this.cookieBaseOptions();
    res.clearCookie('fm_access', { ...base, httpOnly: true });
    res.clearCookie('fm_refresh', { ...base, httpOnly: true, path: '/api/v1/auth' });
    res.clearCookie('fm_csrf', { ...base, httpOnly: false });
  }

  private clientMeta(req: Request) {
    return {
      userAgent: req.header('user-agent') || 'unknown',
      ipAddress: req.ip || 'unknown',
    };
  }

  capabilities = (req: Request, res: Response): void => {
    res.status(200).json({
      data: {
        googleOAuthEnabled: this.env.capabilities.googleOAuthEnabled,
        githubOAuthEnabled: this.env.capabilities.githubOAuthEnabled,
        smtpEnabled: this.env.capabilities.smtpEnabled,
      },
      meta: { requestId: req.requestId },
    });
  };

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = registerRequestSchema.parse(req.body);
      const data = await this.authService.register(payload);
      res.status(201).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = verifyEmailRequestSchema.parse(req.body);
      const result = await this.authService.verifyEmail(payload.token, this.clientMeta(req));
      this.setAuthCookies(res, result.cookies);
      res.status(200).json({
        data: { verified: result.verified, user: result.user },
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      next(err);
    }
  };

  resendVerification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = resendVerificationRequestSchema.parse(req.body);
      const data = await this.authService.resendVerification(payload.email);
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = loginRequestSchema.parse(req.body);
      const result = await this.authService.login(payload, this.clientMeta(req));
      this.setAuthCookies(res, result.cookies);
      res.status(200).json({
        data: { user: result.user },
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      next(err);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawRefresh = req.cookies?.fm_refresh;
      const rotated = await this.authService.refresh(
        typeof rawRefresh === 'string' ? rawRefresh : '',
      );
      this.setAuthCookies(res, rotated);
      res.status(200).json({
        data: { refreshed: true },
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 401) {
        this.clearAuthCookies(res);
      }
      next(err);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const accessToken =
        typeof req.cookies?.fm_access === 'string' ? req.cookies.fm_access : undefined;
      const refreshToken =
        typeof req.cookies?.fm_refresh === 'string' ? req.cookies.fm_refresh : undefined;
      await this.authService.logoutWithTokens({ accessToken, refreshToken });
      this.clearAuthCookies(res);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = forgotPasswordRequestSchema.parse(req.body);
      const data = await this.authService.forgotPassword(payload.email);
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = resetPasswordRequestSchema.parse(req.body);
      const data = await this.authService.resetPassword(payload.token, payload.newPassword);
      this.clearAuthCookies(res);
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
      const user = await this.authService.getMe(req.auth.userId);
      res.status(200).json({ data: { user }, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  listSessions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
      const sessions = await this.authService.listSessions(req.auth.userId, req.auth.sessionId);
      res.status(200).json({ data: sessions, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  revokeSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
      const sessionId = typeof req.params.id === 'string' ? req.params.id : '';
      await this.authService.revokeSession(req.auth.userId, sessionId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  oauthStart = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!this.oauthService) {
        throw new AppError(503, 'OAUTH_PROVIDER_DISABLED', 'OAuth service unavailable.');
      }
      const provider = req.params.provider as OAuthProviderName;
      if (provider !== 'google' && provider !== 'github') {
        throw new AppError(404, 'OAUTH_PROVIDER_NOT_FOUND', 'Unsupported OAuth provider.');
      }
      const { url, browserBindSecret } = await this.oauthService.buildAuthorizationUrl(provider);
      res.cookie('fm_oauth_bind', browserBindSecret, {
        ...this.cookieBaseOptions(),
        httpOnly: true,
        path: '/api/v1/auth/oauth',
        maxAge: 5 * 60 * 1000,
      });
      res.redirect(302, url);
    } catch (err) {
      next(err);
    }
  };

  oauthCallback = async (req: Request, res: Response): Promise<void> => {
    const provider = req.params.provider as OAuthProviderName;
    const clearOAuthBindCookie = () => {
      res.clearCookie('fm_oauth_bind', {
        ...this.cookieBaseOptions(),
        httpOnly: true,
        path: '/api/v1/auth/oauth',
      });
    };

    if (!this.oauthService || (provider !== 'google' && provider !== 'github')) {
      clearOAuthBindCookie();
      res.redirect(302, `${this.env.APP_URL}/auth/callback?error=OAUTH_UNAVAILABLE`);
      return;
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const browserBindSecret =
      typeof req.cookies?.fm_oauth_bind === 'string' ? req.cookies.fm_oauth_bind : undefined;

    if (!code || !state) {
      clearOAuthBindCookie();
      res.redirect(302, `${this.env.APP_URL}/auth/callback?error=OAUTH_CANCELLED`);
      return;
    }

    try {
      const cookies = await this.oauthService.handleCallback(
        provider,
        code,
        state,
        browserBindSecret,
        this.clientMeta(req),
      );
      clearOAuthBindCookie();
      this.setAuthCookies(res, cookies);
      res.redirect(302, `${this.env.APP_URL}/auth/callback?status=success`);
    } catch (err) {
      clearOAuthBindCookie();
      const codeParam = err instanceof AppError ? err.code : 'OAUTH_FAILED';
      res.redirect(302, `${this.env.APP_URL}/auth/callback?error=${encodeURIComponent(codeParam)}`);
    }
  };
}
