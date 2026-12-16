import express from 'express';
import request from 'supertest';

import { startMonitor, stopMonitor } from '@/services/monitor.service';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

describe('monitor routes (#110)', () => {
  const app = express();
  const router = express.Router();
  app.use(router);

  beforeAll(async () => {
    await startMonitor(router, { routePrefix: '/system', protectMetrics: true });
  });

  afterAll(async () => {
    await stopMonitor();
  });

  it('rejects /system/metrics without a token with 401', async () => {
    const res = await request(app).get('/system/metrics');
    expect(res.status).toBe(401);
  });

  it('answers /system/ready without internal dependency details', async () => {
    const res = await request(app).get('/system/ready');
    expect([200, 503]).toContain(res.status);
    const deps = (res.body?.data?.dependencies ?? {}) as Record<string, object>;
    for (const dep of Object.values(deps)) {
      expect(dep).not.toHaveProperty('info');
    }
  });
});
