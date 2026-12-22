import request from 'supertest';

import app from '@/api/app';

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

describe('/api/v1/auth Rate-Limit (#88)', () => {
  it('liefert nach Ueberschreitung des Auth-Limits 429', async () => {
    let last: request.Response | undefined;
    const statuses: number[] = [];

    // authLimiter: 30 Anfragen pro 15 Minuten. 25 ms Abstand, damit der
    // globale Token-Bucket (10/s, Burst 30) nicht vorher greift.
    for (let i = 0; i < 31; i++) {
      last = await request(app).get('/api/v1/auth/discord');
      statuses.push(last.status);
      if (i < 30) {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    }

    expect(statuses.slice(0, 30).every((status) => status !== 429)).toBe(true);

    expect(last?.status).toBe(429);
    // RateLimit-Policy kommt von express-rate-limit (authLimiter: 30/900 s),
    // nicht vom Token-Bucket.
    expect(String(last?.headers['ratelimit-policy'])).toMatch(/30.*900/);
  }, 30_000);
});
