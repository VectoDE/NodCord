import { generateKeyPairSync } from 'crypto';

import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import {
  decodeToken,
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
