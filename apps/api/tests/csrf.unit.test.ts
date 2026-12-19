import { describe, expect, it } from 'vitest';
import { isAllowedOrigin, safeTokenEquals } from '../src/middleware/csrf.js';

describe('CSRF helpers', () => {
  it('validates equal-length tokens securely with timingSafeEqual', () => {
    expect(safeTokenEquals('abc123', 'abc123')).toBe(true);
    expect(safeTokenEquals('abc123', 'abc124')).toBe(false);
    expect(safeTokenEquals('', '')).toBe(false);
  });

  it('checks allowed browser origins and referers', () => {
    const origins = ['http://localhost:3000'];
    expect(isAllowedOrigin('http://localhost:3000', undefined, origins)).toBe(true);
    expect(isAllowedOrigin('https://evil.example', undefined, origins)).toBe(false);
    expect(isAllowedOrigin(undefined, 'http://localhost:3000/login', origins)).toBe(true);
  });
});