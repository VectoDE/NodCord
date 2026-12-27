jest.mock('@/client/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn(), update: jest.fn() } },
}));

import type { NextFunction, Request, Response } from 'express';

import { requireOwnProfile } from '@/client/routers/user/update.user.router';

function fakeExchange(options: {
  username: string;
  currentUsername?: string;
  isAuthenticated?: boolean;
}): { req: Request; res: Response; next: NextFunction; redirect: jest.Mock; render: jest.Mock } {
  const redirect = jest.fn();
  const render = jest.fn();
  const status = jest.fn(() => ({ render }));
  const req = {
    params: { username: options.username },
    user: options.currentUsername ? { username: options.currentUsername } : undefined,
  } as unknown as Request;
  const res = {
    locals: { isAuthenticated: options.isAuthenticated ?? false },
    redirect,
    status,
    render,
  } as unknown as Response;
  const next = jest.fn() as unknown as NextFunction;
  return { req, res, next, redirect, render };
}

describe('requireOwnProfile', () => {
  it('redirects unauthenticated requests to the login page before any upload', () => {
    const { req, res, next, redirect } = fakeExchange({ username: 'alice' });
    requireOwnProfile(req, res, next);
    expect(redirect).toHaveBeenCalledWith('/login');
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects editing a foreign profile with 403 before any upload', () => {
    const { req, res, next, render } = fakeExchange({
      username: 'alice',
      currentUsername: 'bob',
      isAuthenticated: true,
    });
    requireOwnProfile(req, res, next);
    expect(render).toHaveBeenCalledWith(
      'pages/error',
      expect.objectContaining({ errorstatus: 403 }),
    );
    expect(next).not.toHaveBeenCalled();
  });

  it('lets the profile owner through to the upload', () => {
    const { req, res, next } = fakeExchange({
      username: 'alice',
      currentUsername: 'alice',
      isAuthenticated: true,
    });
    requireOwnProfile(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
