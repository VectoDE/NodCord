import express from 'express';
import request from 'supertest';

import { client } from '@/client/client';
import { initPassport } from '@/configs/passport.config';

interface Layer {
  name: string;
  handle: (...args: unknown[]) => unknown;
}

describe('probe', () => {
  beforeAll(async () => {
    await initPassport(client, { getUserById: async () => null });
  });

  it('captures the original error before the error renderer', async () => {
    const holder = client as unknown as { router?: { stack: Layer[] }; _router?: { stack: Layer[] } };
    const stack = holder.router?.stack ?? holder._router?.stack ?? [];
    const idx = stack.findIndex((layer) => layer.handle.length === 4);

    const probe = express();
    probe.use((err: unknown, _req: unknown, res: { status: (n: number) => { send: (s: string) => void } }, _next: unknown) => {
      // eslint-disable-next-line no-console
      console.log('ORIGINAL ERROR', err instanceof Error ? err.stack : String(err));
      res.status(500).send('probe');
    });
    const probeLayer = (probe as unknown as { router: { stack: Layer[] } }).router.stack[0];
    if (probeLayer) stack.splice(idx, 0, probeLayer);

    const response = await request(client).get('/');
    // eslint-disable-next-line no-console
    console.log('STATUS', response.status);
  }, 20000);
});
