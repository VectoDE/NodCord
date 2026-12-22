/**
 * Integrationstest gegen eine echte MySQL-Datenbank (#108).
 *
 * Prueft, dass update/delete mit `tenantId: null` im Prisma-where
 * (Scope fuer Nutzer ohne Tenant) gegen die echte Datenbank
 * funktionieren. Wird uebersprungen, solange DATABASE_URL_TEST nicht
 * gesetzt ist; CI-Anleitung steht in docs/reference/api-access-control.md.
 *
 * Der Prisma-Client wird erst in beforeAll geladen: das generierte
 * Prisma-7-Client-Modul ist ESM und laesst sich von der CJS-Jest-Runtime
 * nicht schon beim Einsammeln des (uebersprungenen) Tests laden.
 */
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { parseDatabaseUrl } from '../../../../prisma/database-url';
import type { PrismaClient } from '../../../generated/prisma/client';

const testUrl = process.env['DATABASE_URL_TEST'];
const describeDb = testUrl ? describe : describe.skip;

describeDb('CRUD Scope gegen echte Datenbank (#108)', () => {
  let prisma: PrismaClient;
  const suffix = `it-${Date.now()}`;
  let tagId = '';

  beforeAll(async () => {
    if (!testUrl) throw new Error('DATABASE_URL_TEST is required for this suite');
    const { PrismaClient: PrismaClientImpl } = await import('../../../generated/prisma/client');
    prisma = new PrismaClientImpl({
      adapter: new PrismaMariaDb(parseDatabaseUrl(testUrl)),
    });

    const tag = await prisma.tag.create({
      data: {
        name: suffix,
        slug: suffix,
        tenantId: null,
        isActive: true,
        metadata: {},
      },
    });
    tagId = tag.id;
  });

  afterAll(async () => {
    await prisma.tag.deleteMany({ where: { slug: suffix } });
    await prisma.$disconnect();
  });

  it('update mit tenantId null im where trifft den Datensatz', async () => {
    const updated = await prisma.tag.update({
      where: { id: tagId, tenantId: null },
      data: { name: `${suffix}-updated` },
    });
    expect(updated.name).toBe(`${suffix}-updated`);
  });

  it('update mit fremdem Tenant trifft nichts (P2025)', async () => {
    await expect(
      prisma.tag.update({
        where: { id: tagId, tenantId: 'fremder-tenant' },
        data: { name: 'darf-nicht' },
      }),
    ).rejects.toMatchObject({ code: 'P2025' });
  });

  it('delete mit tenantId null im where loescht den Datensatz', async () => {
    const deleted = await prisma.tag.delete({ where: { id: tagId, tenantId: null } });
    expect(deleted.id).toBe(tagId);
    tagId = '';
  });
});
