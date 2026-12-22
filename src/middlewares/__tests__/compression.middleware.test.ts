import express from 'express';
import request from 'supertest';

import { compressionMiddleware } from '@/middlewares/compression.middleware';

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

function appWith(handler: express.RequestHandler): express.Express {
  const app = express();
  app.use(compressionMiddleware());
  app.get('/', handler);
  return app;
}

describe('compressionMiddleware', () => {
  it('delivers the compressed body instead of hanging (#38)', async () => {
    const app = appWith((_req, res) => {
      res.type('text/plain').send('x'.repeat(4096));
    });

    const res = await request(app).get('/').set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(res.text).toHaveLength(4096);
  });

  it('leaves non-compressible content untouched', async () => {
    const app = appWith((_req, res) => {
      res.type('application/octet-stream').send(Buffer.alloc(4096, 1));
    });

    const res = await request(app).get('/').set('Accept-Encoding', 'gzip');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBeUndefined();
    expect(res.body).toHaveLength(4096);
  });

  it('passes through when the client sends no Accept-Encoding', async () => {
    const app = appWith((_req, res) => {
      res.type('text/plain').send('x'.repeat(4096));
    });

    const res = await request(app).get('/').set('Accept-Encoding', '');

    expect(res.status).toBe(200);
    expect(res.headers['content-encoding']).toBeUndefined();
  });
});
