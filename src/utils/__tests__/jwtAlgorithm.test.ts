import { generateKeyPairSync } from 'crypto';

import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import {
  buildTokenCookie,
  decodeToken,
  resolveCookieConfig,
  resolveJwtAlgorithm,
  signAccessToken,
  verifyAccessToken,
} from '@/utils/jwt.util';

describe('database-backed JWT algorithm (#204)', () => {
  const originalEnv = { ...process.env };

  beforeAll(() => {
    process.env['JWT_SECRET'] = 'test-hs256-secret';
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    process.env['JWT_PRIVATE_KEY'] = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    process.env['JWT_PUBLIC_KEY'] = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  });

  afterEach(() => {
    setBotSettingsCacheForTests({});
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('defaults to HS256 and signs/verifies round-trip', () => {
    expect(resolveJwtAlgorithm()).toBe('HS256');
    const token = signAccessToken({ sub: 'user-1' });
    expect((decodeToken(token)?.header as { alg?: string })?.alg).toBe('HS256');
    expect(verifyAccessToken(token).sub).toBe('user-1');
  });

  it('reads RS256 from the database setting at call time', () => {
    setBotSettingsCacheForTests({ jwtAlgorithm: 'rs256' });
    expect(resolveJwtAlgorithm()).toBe('RS256');
    const token = signAccessToken({ sub: 'user-2' });
    expect((decodeToken(token)?.header as { alg?: string })?.alg).toBe('RS256');
    expect(verifyAccessToken(token).sub).toBe('user-2');
  });

  it('rejects tokens signed with the other algorithm (no confusion)', () => {
    const hsToken = signAccessToken({ sub: 'user-3' });
    setBotSettingsCacheForTests({ jwtAlgorithm: 'RS256' });
    expect(() => verifyAccessToken(hsToken)).toThrow();
    const rsToken = signAccessToken({ sub: 'user-3' });
    setBotSettingsCacheForTests({ jwtAlgorithm: 'HS256' });
    expect(() => verifyAccessToken(rsToken)).toThrow();
  });

  it('fails closed on an unsupported algorithm value', () => {
    setBotSettingsCacheForTests({ jwtAlgorithm: 'none' });
    expect(() => resolveJwtAlgorithm()).toThrow(/Unsupported jwtAlgorithm/);
    expect(() => signAccessToken({ sub: 'user-4' })).toThrow(/Unsupported jwtAlgorithm/);
  });

  it('caller options cannot override algorithm or claims', () => {
    const token = signAccessToken(
      { sub: 'user-5' },
      { algorithm: 'RS256', issuer: 'evil', audience: 'evil' },
    );
    expect((decodeToken(token)?.header as { alg?: string })?.alg).toBe('HS256');
    const payload = verifyAccessToken(token);
    expect(payload.iss).toBe('nodcord');
    expect(payload.aud).toBe('nodcord-app');
  });
});

describe('database-backed token cookie flags', () => {
  afterEach(() => {
    setBotSettingsCacheForTests({});
  });

  it('defaults to no domain and the automatic secure flag', () => {
    setBotSettingsCacheForTests({});
    const config = resolveCookieConfig();
    expect(config.domain).toBeUndefined();
    // Automatic: Secure only in production; tests do not run as production.
    expect(config.secure).toBe(process.env['NODE_ENV'] === 'production');
    const cookie = buildTokenCookie('access_token', 'value', 1000, 'lax');
    expect(cookie.options.domain).toBeUndefined();
    expect(cookie.options.secure).toBe(config.secure);
    expect(cookie.options.sameSite).toBe('lax');
  });

  it('reads domain and explicit secure flag from the database at call time', () => {
    setBotSettingsCacheForTests({ cookieDomain: 'example.com', cookieSecure: true });
    expect(resolveCookieConfig()).toEqual({ domain: 'example.com', secure: true });
    const cookie = buildTokenCookie('refresh_token', 'value');
    expect(cookie.options.domain).toBe('example.com');
    expect(cookie.options.secure).toBe(true);
    expect(cookie.options.sameSite).toBe('none');
  });

  it('accepts string booleans and falls back to automatic on invalid values', () => {
    setBotSettingsCacheForTests({ cookieSecure: 'false' });
    expect(resolveCookieConfig().secure).toBe(false);
    setBotSettingsCacheForTests({ cookieSecure: 'yes' });
    expect(resolveCookieConfig().secure).toBe(process.env['NODE_ENV'] === 'production');
    setBotSettingsCacheForTests({ cookieDomain: '  ' });
    expect(resolveCookieConfig().domain).toBeUndefined();
  });
});
