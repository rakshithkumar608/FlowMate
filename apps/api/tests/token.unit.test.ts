import { describe, expect, it } from 'vitest';
import { TokenService } from '../src/services/token.service.js';

describe('TokenService', () => {
  const service = new TokenService('0123456789abcdef0123456789abcdef');

  it('hashes and verifies passwords with Argon2id', async () => {
    const hash = await service.hashPassword('Str0ngPassword!');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await service.verifyPassword(hash, 'Str0ngPassword!')).toBe(true);
    expect(await service.verifyPassword(hash, 'WrongPassword!')).toBe(false);
  });

  it('hashes opaque tokens deterministically via SHA-256 and verifies JWT claims', async () => {
    const opaque = service.generateOpaqueToken(32);
    expect(service.hashOpaqueToken(opaque)).toHaveLength(64);

    const jwt = await service.signAccessToken({ userId: 'u1', sessionId: 's1' });
    expect(await service.verifyAccessToken(jwt)).toEqual({ userId: 'u1', sessionId: 's1' });
    expect(await service.verifyAccessToken(`${jwt}tampered`)).toBeNull();
  });
});