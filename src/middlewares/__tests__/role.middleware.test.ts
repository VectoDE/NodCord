import type { NextFunction, Request, Response } from 'express';

import { requireAnyRole } from '@/middlewares/role.middleware';

async function run(
  user: unknown,
  payload: unknown,
): Promise<{ status: number | null; nextCalled: boolean }> {
  let status: number | null = null;
  let nextCalled = false;
  const req = { user, auth: { payload }, path: '/test' } as unknown as Request;
  const res = {
    status(code: number) {
      status = code;
      return res;
    },
    json() {
      return res;
    },
  } as unknown as Response;
  const next = (() => {
    nextCalled = true;
  }) as NextFunction;
  await requireAnyRole(['admin'])(req, res, next);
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
