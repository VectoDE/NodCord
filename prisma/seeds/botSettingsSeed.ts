/**
 * @fileoverview
 * Prisma seeder for dynamic bot settings (#203).
 * Idempotent: creates missing defaults, never overwrites operator changes.
 * The same defaults are seeded by the 20261225_bot_setting migration.
 */

import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { parseDatabaseUrl } from '../database-url';
import logger from '../../src/services/logger.service';
import { BOT_SETTING_DEFAULTS } from '../../src/bot/services/botConfig.service';

const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(parseDatabaseUrl(process.env['DATABASE_URL'] ?? '')),
});

async function main(): Promise<void> {
  for (const [key, value] of Object.entries(BOT_SETTING_DEFAULTS)) {
    await prisma.botSetting.upsert({
      where: { key },
      create: { key, value: value as never },
      update: {},
    });
  }
  logger.info('[SEED] Bot settings defaults ensured', {
    count: Object.keys(BOT_SETTING_DEFAULTS).length,
  });
}

main()
  .catch((error: unknown) => {
    logger.error('[SEED] Bot settings seed failed', { error });
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
