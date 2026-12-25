import request from 'supertest';

import { client } from '@/client/client';
import { initPassport } from '@/configs/passport.config';

describe('Client views', () => {
  beforeAll(async () => {
    // At real startup the API initialises the shared Passport strategies.
    // For the client alone (issue #38), do it once here.
    await initPassport(client, { getUserById: async () => null });
  });

  it('renders the home page with header and footer', async () => {
    const response = await request(client).get('/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('Welcome to NodCord');
  });

  it('renders a legal page', async () => {
    const response = await request(client).get('/legal/imprint');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });

  it('renders the 404 error page for unknown paths', async () => {
    const response = await request(client).get('/diese-seite-existiert-nicht');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('text/html');
  });
});
