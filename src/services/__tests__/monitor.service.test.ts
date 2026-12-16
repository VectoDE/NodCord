import { randomUUID } from 'node:crypto';

import express from 'express';
import request from 'supertest';

import { startMonitor, stopMonitor } from '@/services/monitor.service';
import { signAccessToken } from '@/utils/jwt.util';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

describe('monitor routes (#110)', () => {
  const app = express();
  const router = express.Router();
  app.use(router);

  beforeAll(async () => {
    process.env['JWT_SECRET'] ??= randomUUID();
    await startMonitor(router, { routePrefix: '/system', protectMetrics: true });
  });

  afterAll(async () => {
    await stopMonitor();
  });

  it('rejects /system/metrics without a token with 401', async () => {
    const res = await request(app).get('/system/metrics');
    expect(res.status).toBe(401);
  });

  it('rejects /system/metrics for a non-admin token with 403', async () => {
    const token = signAccessToken({ sub: 'user-1', role: 'user' });
    const res = await request(app)
      .get('/system/metrics')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('allows /system/metrics for an admin token', async () => {
    const token = signAccessToken({ sub: 'admin-1', role: 'admin' });
    const res = await request(app)
      .get('/system/metrics')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('answers /system/ready without internal dependency details', async () => {
    const res = await request(app).get('/system/ready');
    expect([200, 503]).toContain(res.status);
    const deps = (res.body?.data?.dependencies ?? {}) as Record<string, object>;
    for (const dep of Object.values(deps)) {
      expect(Object.keys(dep).sort()).toEqual(
        expect.arrayContaining(['ok']),
      );
      expect(dep).not.toHaveProperty('info');
    }
  });
});
