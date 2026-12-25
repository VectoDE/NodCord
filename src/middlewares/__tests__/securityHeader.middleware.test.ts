import type { NextFunction, Request, Response } from 'express';

import { securityHeaderMiddleware } from '@/middlewares/securityHeader.middleware';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

function fakeResponse() {
  const headers = new Map<string, string>();
  return {
    locals: {} as Record<string, unknown>,
    headers,
    setHeader: jest.fn((name: string, value: string) => {
      headers.set(name, value);
    }),
  };
}

describe('securityHeaderMiddleware', () => {
  it('puts a nonce into the CSP and res.locals (#167)', async () => {
    const middleware = securityHeaderMiddleware({ logInit: false });
    const res = fakeResponse();
    const next = jest.fn() as unknown as NextFunction;

    await middleware({ secure: false } as Request, res as unknown as Response, next);

    const nonce = res.locals['cspNonce'];
    expect(typeof nonce).toBe('string');
    expect((nonce as string).length).toBeGreaterThan(10);

    const csp = res.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain(`'nonce-${nonce as string}'`);
    expect(csp).toMatch(/style-src 'self' 'nonce-[^;]+;/);
    expect(csp).not.toContain("style-src 'self' 'unsafe-inline'");
    // Style attributes are forbidden outright (#174); no unsafe-inline at all.
    expect(csp).toContain("style-src-attr 'none'");
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).toContain("script-src 'self'");
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('creates a new nonce for every response', async () => {
    const middleware = securityHeaderMiddleware({ logInit: false });
    const first = fakeResponse();
    const second = fakeResponse();
    const next = jest.fn() as unknown as NextFunction;

    await middleware({ secure: false } as Request, first as unknown as Response, next);
    await middleware({ secure: false } as Request, second as unknown as Response, next);

    expect(first.locals['cspNonce']).not.toBe(second.locals['cspNonce']);
  });
});
