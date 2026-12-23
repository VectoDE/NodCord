import request from 'supertest';

import app, { monitorRouter } from '@/api/app';
import {
  clearDependencies,
  registerDependency,
  startMonitor,
  stopMonitor,
} from '@/services/monitor.service';
import { signAccessToken } from '@/utils/jwt.util';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

// Keine echte DB im Unit-Test: der Prisma-Service wird ersetzt, bevor er
// (mit seinem .js-Import auf prisma/client) geladen wird.
jest.mock('@/services/prisma.service', () => {
  const stub = { user: { findUnique: jest.fn() } };
  return { __esModule: true, prisma: stub, default: stub };
});

// Lazy gelesener Schluessel fuer die JWT-Tests (jwt.util liest erst beim Signieren).
process.env['JWT_SECRET'] = 'jest-app-test-secret';

describe('API-Pipeline gegen die echte app.ts (#89, #110)', () => {
  beforeAll(async () => {
    await startMonitor(monitorRouter, {
      routePrefix: '/system',
      protectMetrics: true,
      metricsIntervalMs: 60_000,
    });
  });

  afterAll(async () => {
    clearDependencies();
    await stopMonitor();
  });

  it('registriert /system-Routen vor dem 404-Catch-All (#89)', async () => {
    const health = await request(app).get('/system/health');
    expect(health.status).toBe(200);

    const unknown = await request(app).get('/system/does-not-exist');
    expect(unknown.status).toBe(404);
  });

  it('/system/metrics ohne Token antwortet 401 (#110)', async () => {
    const res = await request(app).get('/system/metrics');
    expect(res.status).toBe(401);
  });

  it('/system/metrics mit Nicht-Admin-Token antwortet 403 (#110)', async () => {
    const token = signAccessToken({ sub: 'user-1', role: 'user' });
    const res = await request(app).get('/system/metrics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('/system/metrics mit Admin-Token antwortet 200 (#110)', async () => {
    const token = signAccessToken({ sub: 'admin-1', role: 'admin' });
    const res = await request(app).get('/system/metrics').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('/system/ready gibt Fehlertexte von Abhaengigkeiten nicht an anonyme Clients (#110)', async () => {
    registerDependency({
      name: 'failing-db',
      check: async () => {
        throw new Error('mysql://user:super-secret@db.internal:3306/prod');
      },
    });

    const res = await request(app).get('/system/ready');
    expect(res.status).toBe(503);
    expect(res.body.data.ok).toBe(false);
    expect(res.body.data.dependencies['failing-db']).toMatchObject({ ok: false });
    expect(JSON.stringify(res.body)).not.toContain('super-secret');
  });

  it('mountet auth, beta, controlling und profile (#88)', async () => {
    // controlling/liveness ist oeffentlich erreichbar.
    const liveness = await request(app).get('/api/v1/controlling/liveness');
    expect(liveness.status).toBe(200);

    // beta und profile verlangen eine Anmeldung.
    const beta = await request(app).get('/api/v1/beta/keys');
    expect(beta.status).toBe(401);

    const agent = request.agent(app);
    const csrf = await agent.get('/api/v1/csrf-token');
    const csrfToken = csrf.body.data.csrfToken as string;
    expect(typeof csrfToken).toBe('string');
    const profile = await agent
      .post('/api/v1/profile')
      .set('Origin', 'http://localhost:3000')
      .set('x-csrf-token', csrfToken);
    expect(profile.status).toBe(401);

    // auth/session ist ohne Anmeldung einsehbar (optionalAuth).
    const session = await request(app).get('/api/v1/auth/session');
    expect(session.status).toBe(200);
    expect(session.body.data.authenticated).toBe(false);
  });

  it('serves the OpenAPI spec and Swagger UI only to authenticated users (#39)', async () => {
    const anonymousSpec = await request(app).get('/api/v1/openapi.yaml');
    expect(anonymousSpec.status).toBe(401);
    const anonymousUi = await request(app).get('/api/v1/docs/');
    expect(anonymousUi.status).toBe(401);

    // requireAuth loads the user from the database (mocked in this suite).
    const prismaMock = (await import('@/services/prisma.service')).prisma as unknown as {
      user: { findUnique: jest.Mock };
    };
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@example.com',
      role: 'admin',
      tenantId: null,
    });
    const token = signAccessToken({ sub: 'admin-1' });

    const spec = await request(app)
      .get('/api/v1/openapi.yaml')
      .set('Authorization', `Bearer ${token}`);
    expect(spec.status).toBe(200);
    expect(spec.headers['content-type']).toContain('yaml');
    expect(spec.text).toContain('openapi:');

    const ui = await request(app)
      .get('/api/v1/docs/')
      .set('Authorization', `Bearer ${token}`);
    expect(ui.status).toBe(200);
    expect(ui.headers['content-type']).toContain('text/html');
  });
});
