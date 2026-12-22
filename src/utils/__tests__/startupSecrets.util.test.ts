import { findWeakSecrets, validateStartupSecrets } from '@/utils/startupSecrets.util';

const strong = 'x'.repeat(40);
const full = {
  SESSION_SECRET: strong,
  JWT_SECRET: strong,
  CSRF_SECRET: strong,
  ACCESS_TOKEN_SECRET: strong,
};

describe('validateStartupSecrets', () => {
  it('accepts strong secrets in production', () => {
    expect(validateStartupSecrets({ ...full, NODE_ENV: 'production' })).toEqual([]);
  });

  it('fails closed in production when a secret is missing or weak', () => {
    expect(() =>
      validateStartupSecrets({ ...full, CSRF_SECRET: 'short', NODE_ENV: 'production' }),
    ).toThrow(/CSRF_SECRET/);
    expect(() => validateStartupSecrets({ NODE_ENV: 'production' })).toThrow(
      /SESSION_SECRET.*JWT_SECRET.*CSRF_SECRET.*ACCESS_TOKEN_SECRET/,
    );
  });

  it('fails closed when NODE_ENV is unset and rejects placeholders', () => {
    expect(findWeakSecrets({ ...full, JWT_SECRET: 'change_me' })).toEqual(['JWT_SECRET']);
    expect(() => validateStartupSecrets({ ...full, JWT_SECRET: '' })).toThrow(/JWT_SECRET/);
  });

  it('only reports weak secrets in development/test', () => {
    expect(validateStartupSecrets({ NODE_ENV: 'test' })).toHaveLength(4);
    expect(validateStartupSecrets({ NODE_ENV: 'development' })).toHaveLength(4);
  });

  it('never includes secret values in the error', () => {
    const run = () =>
      validateStartupSecrets({ ...full, CSRF_SECRET: 'tiny-value', NODE_ENV: 'production' });
    expect(run).toThrow();
    let message = '';
    try {
      run();
    } catch (error) {
      message = String(error);
    }
    expect(message).not.toContain('tiny-value');
  });
});
