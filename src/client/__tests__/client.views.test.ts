import request from 'supertest';

import { client } from '@/client/client';
import { initPassport } from '@/configs/passport.config';

// pm2.service uses import.meta.url, which Jest cannot load in this runtime;
// the view test does not need the real PM2 telemetry.
jest.mock('@/services/pm2.service', () => ({
  __esModule: true,
  default: { listProcesses: jest.fn().mockResolvedValue([]) },
}));

describe('Client views', () => {
  beforeAll(async () => {
    // Beim echten Start initialisiert die API die geteilten Passport-Strategien.
    // Für den Client allein (Issue #38) hier einmalig nachziehen.
    await initPassport(client, { getUserById: async () => null });
  });

  it('rendert die Startseite mit Header und Footer', async () => {
    const response = await request(client).get('/');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.text).toContain('Welcome to NodCord');
  });

  it('rendert eine Rechtsseite', async () => {
    const response = await request(client).get('/legal/imprint');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });

  it('rendert die 404-Fehlerseite für unbekannte Pfade', async () => {
    const response = await request(client).get('/diese-seite-existiert-nicht');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toContain('text/html');
  });
});
