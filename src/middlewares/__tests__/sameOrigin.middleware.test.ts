import type { NextFunction, Request, Response } from 'express';

import { sameOriginGuard } from '@/middlewares/sameOrigin.middleware';

function fakeExchange(options: {
  method?: string;
  origin?: string;
  cookieToken?: string;
  headerToken?: string;
}): { req: Request; res: Response; next: NextFunction; status: jest.Mock; send: jest.Mock } {
  const send = jest.fn();
  const json = jest.fn();
  const type = jest.fn(() => ({ send }));
  const status = jest.fn(() => ({ json, type, send }));
  const headers: Record<string, string> = { host: 'nodcord.example' };
  if (options.origin) headers['origin'] = options.origin;
  if (options.headerToken) headers['x-csrf-token'] = options.headerToken;
  const req = {
    method: options.method ?? 'POST',
    path: '/user/alice/edit',
    protocol: 'https',
    xhr: false,
    headers,
    cookies: options.cookieToken ? { csrf_token: options.cookieToken } : {},
    get: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
  const res = { status } as unknown as Response;
  const next = jest.fn() as unknown as NextFunction;
  return { req, res, next, status, send };
}

describe('sameOriginGuard', () => {
  it('lets safe methods through', () => {
    const { req, res, next } = fakeExchange({ method: 'GET' });
    sameOriginGuard()(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('lets same-origin state-changing requests through', () => {
    const { req, res, next } = fakeExchange({ origin: 'https://nodcord.example' });
    sameOriginGuard()(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('rejects cross-origin state-changing requests with 403', () => {
    const { req, res, next, status } = fakeExchange({ origin: 'https://evil.example' });
    sameOriginGuard()(req, res, next);
    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a mismatched double-submit token pair even from the own origin', () => {
    const { req, res, next, status } = fakeExchange({
      origin: 'https://nodcord.example',
      cookieToken: 'token-a',
      headerToken: 'token-b',
    });
    sameOriginGuard()(req, res, next);
    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a matching double-submit token pair from the own origin', () => {
    const { req, res, next } = fakeExchange({
      origin: 'https://nodcord.example',
      cookieToken: 'token-a',
      headerToken: 'token-a',
    });
    sameOriginGuard()(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
