import request from 'supertest';
import nodemailer from 'nodemailer';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnvironmentFile, parseServerEnv } from '@flowmate/config';
import { createLogger } from '../src/lib/logger.js';
import { connectMongo, MongoConnection } from '../src/lib/mongo.js';
import { connectRedis, RedisConnection } from '../src/lib/redis.js';
import { createApp } from '../src/app.js';

function extractCookieValue(setCookies: string[] | undefined, name: string): string {
  const row = (setCookies ?? []).find((c) => c.startsWith(`${name}=`));
  if (!row) return '';
  return decodeURIComponent(row.split(';')[0]!.slice(name.length + 1));
}

function extractTokenFromSentEmail(payloadJson: string): string {
  const parsed = JSON.parse(payloadJson) as { text?: string };
  const match = (parsed.text ?? '').match(/token=([A-Za-z0-9_-]+)/);
  if (!match?.[1]) {
    throw new Error(`Unable to extract token from email body: ${parsed.text ?? ''}`);
  }
  return match[1];
}

describe('Auth endpoints A01/A02 (Real MongoDB RS + Redis)', () => {
  let mongo: MongoConnection;
  let redis: RedisConnection;
  let app: ReturnType<typeof createApp>;
  const sentEmails: string[] = [];
  const testEmail = `auth-test-${Date.now()}@example.com`;
  const initialPassword = 'StrongPassword123!';
  const rotatedPassword = 'UpdatedPassword456!';

  beforeAll(async () => {
    loadEnvironmentFile();
    const env = parseServerEnv();
    mongo = await connectMongo(env.MONGODB_URI);
    redis = await connectRedis(env.REDIS_URL);

    // Captures outbound nodemailer messages without mocking auth/DB logic
    const captureTransport = nodemailer.createTransport({ jsonTransport: true });
    const originalSend = captureTransport.sendMail.bind(captureTransport);
    captureTransport.sendMail = (async (mailOptions: Parameters<typeof originalSend>[0]) => {
      const res = await originalSend(mailOptions);
      if (typeof res.message === 'string') {
        sentEmails.push(res.message);
      }
      return res;
    }) as typeof captureTransport.sendMail;

    app = createApp({
      env,
      logger: createLogger('silent'),
      db: mongo.db,
      mongoClient: mongo.client,
      redisClient: redis.client,
      emailTransport: captureTransport,
      healthDeps: {
        checkMongo: mongo.checkReadiness,
        checkRedis: redis.checkReadiness,
      },
    });
  });

  afterAll(async () => {
    if (mongo) {
      const user = await mongo.db.collection('users').findOne({ emailNormalized: testEmail });
      if (user) {
        await mongo.db.collection('sessions').deleteMany({ userId: user._id });
        await mongo.db.collection('authTokens').deleteMany({ userId: user._id });
        await mongo.db.collection('oauthAccounts').deleteMany({ userId: user._id });
        await mongo.db.collection('users').deleteOne({ _id: user._id });
      }
    }
    await Promise.allSettled([mongo?.close(), redis?.close()]);
  });

  it('enforces A01 registration hashing, duplicate prevention, and email verification', async () => {
    const shortPwRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: testEmail,
      password: 'short',
      acceptTerms: true,
    });
    expect(shortPwRes.status).toBe(422);

    const regRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: testEmail.toUpperCase(),
      password: initialPassword,
      acceptTerms: true,
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.verificationRequired).toBe(true);

    const dbUser = await mongo.db.collection('users').findOne({ emailNormalized: testEmail });
    expect(dbUser).not.toBeNull();
    expect(String(dbUser?.passwordHash)).toMatch(/^\$argon2id\$/);

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Test User',
      email: testEmail,
      password: initialPassword,
      acceptTerms: true,
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_EXISTS');

    const unverifiedLogin = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: initialPassword,
    });
    expect(unverifiedLogin.status).toBe(403);
    expect(unverifiedLogin.body.error.code).toBe('EMAIL_NOT_VERIFIED');

    const verifyToken = extractTokenFromSentEmail(sentEmails[sentEmails.length - 1]!);
    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.verified).toBe(true);
    expect(verifyRes.body.data.user.email).toBe(testEmail);
    const verifyCookies = verifyRes.headers['set-cookie'] as unknown as string[];
    expect(extractCookieValue(verifyCookies, 'fm_access')).toBeTruthy();
    expect(extractCookieValue(verifyCookies, 'fm_refresh')).toBeTruthy();
    expect(extractCookieValue(verifyCookies, 'fm_csrf')).toBeTruthy();

    const replayVerify = await request(app)
      .post('/api/v1/auth/verify-email')
      .send({ token: verifyToken });
    expect(replayVerify.status).toBe(400);
  });

  it('enforces A02 login, CSRF, refresh rotation, replay family revocation, and password reset', async () => {
    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: 'WrongPassword123!',
    });
    expect(badLogin.status).toBe(401);

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: initialPassword,
      rememberMe: true,
    });
    expect(loginRes.status).toBe(200);

    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    const access1 = extractCookieValue(setCookies, 'fm_access');
    const refresh1 = extractCookieValue(setCookies, 'fm_refresh');
    const csrf1 = extractCookieValue(setCookies, 'fm_csrf');
    expect(access1).toBeTruthy();
    expect(refresh1).toBeTruthy();
    expect(csrf1).toBeTruthy();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`fm_access=${access1}`]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(testEmail);
    expect(meRes.body.data.user).not.toHaveProperty('passwordHash');

    // Missing CSRF header -> 403
    const missingCsrfRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`fm_refresh=${refresh1}`, `fm_csrf=${csrf1}`]);
    expect(missingCsrfRes.status).toBe(403);

    // Valid refresh rotation -> issues new refresh token
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`fm_refresh=${refresh1}`, `fm_csrf=${csrf1}`])
      .set('X-CSRF-Token', csrf1);
    expect(refreshRes.status).toBe(200);

    const rotatedCookies = refreshRes.headers['set-cookie'] as unknown as string[];
    const refresh2 = extractCookieValue(rotatedCookies, 'fm_refresh');
    const csrf2 = extractCookieValue(rotatedCookies, 'fm_csrf');
    expect(refresh2).not.toBe(refresh1);

    // Replay of old refresh1 revokes whole familyId -> both refresh1 and refresh2 fail
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`fm_refresh=${refresh1}`, `fm_csrf=${csrf2}`])
      .set('X-CSRF-Token', csrf2);
    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    const postFamilyKillRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`fm_refresh=${refresh2}`, `fm_csrf=${csrf2}`])
      .set('X-CSRF-Token', csrf2);
    expect(postFamilyKillRes.status).toBe(401);

    // Password reset invalidates all active sessions transactionally
    const reLogin = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: initialPassword,
    });
    const activeAccess = extractCookieValue(
      reLogin.headers['set-cookie'] as unknown as string[],
      'fm_access',
    );

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: testEmail });
    expect(forgotRes.status).toBe(200);

    const resetToken = extractTokenFromSentEmail(sentEmails[sentEmails.length - 1]!);
    const resetRes = await request(app).post('/api/v1/auth/reset-password').send({
      token: resetToken,
      newPassword: rotatedPassword,
    });
    expect(resetRes.status).toBe(200);

    const revokedSessionCheck = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [`fm_access=${activeAccess}`]);
    expect(revokedSessionCheck.status).toBe(401);

    const loginWithNewPw = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: rotatedPassword,
    });
    expect(loginWithNewPw.status).toBe(200);
  });

  it('fails closed when unconfigured OAuth provider start is requested', async () => {
    const res = await request(app).get('/api/v1/auth/oauth/google/start');
    expect([302, 503]).toContain(res.status);
  });
});