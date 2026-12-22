import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';

import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';

import { csrfIssueToken, csrfVerify } from '@/middlewares/csrf.middleware';
import { isAllowedMutationSource } from '@/utils/origin.util';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

const UA = 'jest-agent';
const TRUSTED = 'https://app.example.com';

function buildApp(): express.Express {
  const app = express();
  app.use(cookieParser());
  app.use(csrfIssueToken());
  app.use(csrfVerify({ trustedOrigins: [TRUSTED] }));
  app.get('/token', (_req, res) => {
    res.json({ token: res.locals['csrfToken'] as string });
  });
  app.post('/action', (_req, res) => {
    res.status(204).end();
  });
  return app;
}

async function startApp(): Promise<{ server: Server; selfOrigin: string }> {
  const server = await new Promise<Server>((resolve) => {
    const s = buildApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  return { server, selfOrigin: `http://127.0.0.1:${port}` };
}

async function issueToken(server: Server): Promise<string> {
  const res = await request(server).get('/token').set('User-Agent', UA);
  return (res.body as { token: string }).token;
}

async function post(
  server: Server,
  headers: { origin?: string; referer?: string } = {},
): Promise<number> {
  const token = await issueToken(server);
  let req = request(server)
    .post('/action')
    .set('User-Agent', UA)
    .set('Cookie', `csrf_token=${token}`)
    .set('x-csrf-token', token);
  if (headers.origin !== undefined) req = req.set('Origin', headers.origin);
  if (headers.referer !== undefined) req = req.set('Referer', headers.referer);
  return (await req).status;
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve) => server.close(() => resolve()));
}

describe('isAllowedMutationSource', () => {
  const allowed = new Set(['https://api.example.com', TRUSTED]);
  const check = (origin: string | undefined, referer: string | undefined, hasCookie = true) =>
    isAllowedMutationSource({ origin, referer, hasCookie, allowed });

  it('accepts listed origins and referers of listed origins', () => {
    expect(check(TRUSTED, undefined)).toBe(true);
    expect(check(undefined, `${TRUSTED}/page?x=1`)).toBe(true);
  });

  it('rejects foreign, "null" and malformed origins', () => {
    expect(check('https://evil.example', undefined)).toBe(false);
    expect(check('null', undefined)).toBe(false);
    expect(check('api.example.com', undefined)).toBe(false);
    expect(check('', undefined)).toBe(false);
    // Origin hat Vorrang vor Referer
    expect(check('https://evil.example', TRUSTED)).toBe(false);
  });

  it('allows a missing source only without cookies', () => {
    expect(check(undefined, undefined, true)).toBe(false);
    expect(check(undefined, undefined, false)).toBe(true);
  });

  it('rejects suffix hosts, userinfo tricks and scheme/port mismatches', () => {
    expect(check('https://app.example.com.evil.example', undefined)).toBe(false);
    expect(check('https://evilapp.example.com', undefined)).toBe(false);
    expect(check('https://app.example.com@evil.example', undefined)).toBe(false);
    expect(check('https://user:pass@app.example.com@evil.example', undefined)).toBe(false);
    expect(check('http://app.example.com', undefined)).toBe(false);
    expect(check('https://app.example.com:8443', undefined)).toBe(false);
    expect(check('https://app.example.com:443', undefined)).toBe(true);
  });

  it('is fail-closed with an empty allowlist', () => {
    expect(
      isAllowedMutationSource({
        origin: TRUSTED,
        referer: undefined,
        hasCookie: true,
        allowed: new Set(),
      }),
    ).toBe(false);
  });
});

describe('csrfVerify origin check', () => {
  let server: Server;
  let selfOrigin: string;

  beforeAll(async () => {
    ({ server, selfOrigin } = await startApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  it('passes a same-origin request with a valid token', async () => {
    expect(await post(server, { origin: selfOrigin })).toBe(204);
  });

  it('passes a trusted cross origin with a valid token', async () => {
    expect(await post(server, { origin: TRUSTED })).toBe(204);
  });

  it('rejects a foreign origin even with a valid token', async () => {
    expect(await post(server, { origin: 'https://evil.example' })).toBe(403);
  });

  it('rejects the "null" origin', async () => {
    expect(await post(server, { origin: 'null' })).toBe(403);
  });

  it('rejects a cookie request without Origin and Referer', async () => {
    expect(await post(server)).toBe(403);
  });
});

describe('csrfVerify origin configuration', () => {
  const ENV_KEYS = [
    'BASE_URL',
    'API_BASE_URL',
    'CLIENT_BASE_URL',
    'CLIENT_TRUSTED_ORIGINS',
  ] as const;
  let server: Server;
  let selfOrigin: string;
  let saved: Record<string, string | undefined>;

  beforeAll(async () => {
    ({ server, selfOrigin } = await startApp());
  });

  afterAll(async () => {
    await closeServer(server);
  });

  beforeEach(() => {
    saved = {};
    for (const key of ENV_KEYS) {
      saved[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const key of ENV_KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  it('parses CLIENT_BASE_URL with scheme and does not duplicate the port', async () => {
    process.env['CLIENT_BASE_URL'] = 'http://localhost:4000';
    expect(await post(server, { origin: 'http://localhost:4000' })).toBe(204);
  });

  it('rejects a foreign origin when BASE_URL is invalid (fail-closed)', async () => {
    process.env['BASE_URL'] = 'not-a-valid-url';
    expect(await post(server, { origin: 'https://evil.example' })).toBe(403);
  });

  it('rejects the "null" origin when BASE_URL is invalid', async () => {
    process.env['BASE_URL'] = 'not-a-valid-url';
    expect(await post(server, { origin: 'null' })).toBe(403);
  });

  it('rejects an origin that differs only in port', async () => {
    const other = new URL(selfOrigin);
    other.port = String(Number(other.port) + 1);
    expect(await post(server, { origin: other.origin })).toBe(403);
  });
});
