import type { NextFunction, Request, Response } from 'express';

import { requireAnyRole } from '@/middlewares/role.middleware';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

interface FakeRes {
  status(code: number): FakeRes;
  json(body: unknown): FakeRes;
}

async function run(
  user: unknown,
  payload: unknown,
): Promise<{ status: number | null; nextCalled: boolean }> {
  let status: number | null = null;
  let nextCalled = false;
  const req = { user, auth: { payload }, path: '/test' } as unknown as Request;
  const res: FakeRes = {
    status(code: number) {
      status = code;
      return res;
    },
    json() {
      return res;
    },
  };
  const next = (() => {
    nextCalled = true;
  }) as NextFunction;
  await requireAnyRole(['admin'])(req, res as unknown as Response, next);
  return { status, nextCalled };
}

describe('requireAnyRole (#108)', () => {
  it('ignoriert Rollen aus dem JWT-Payload, massgeblich ist die DB-Rolle', async () => {
    // Token sagt admin, DB-Nutzer ist normaler User: verweigert.
    const denied = await run({ id: 'u1', role: 'USER' }, { role: 'admin', roles: ['admin'] });
    expect(denied.nextCalled).toBe(false);
    expect(denied.status).toBe(403);
  });

  it('erlaubt die DB-Rolle unabhaengig vom Payload', async () => {
    const allowed = await run({ id: 'a1', role: 'ADMIN' }, { role: 'user' });
    expect(allowed.nextCalled).toBe(true);
  });
});
