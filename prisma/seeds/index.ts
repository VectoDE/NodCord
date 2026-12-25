/**
 * Seed entry point configured in prisma.config.ts.
 * Runs every seed in order through `npm run prisma:seed`
 * (`prisma db seed`). Each seed is idempotent: existing records and
 * operator-changed bot settings are never overwritten. A failing step
 * stops the chain and sets a non-zero exit code.
 */

import { seedRolesIfNotExist } from './rolesSeed';
import { seedUsersIfNotExist } from './usersSeed';
import { seedBotSettings } from './botSettingsSeed';
import { runSeeds } from './runSeeds';
import logger from '../../src/services/logger.service';

runSeeds([
  { name: 'roles', run: seedRolesIfNotExist },
  { name: 'users', run: seedUsersIfNotExist },
  { name: 'bot settings', run: seedBotSettings },
])
  .then(() => {
    logger.info('[SEED] All seeds completed');
  })
  .catch((error: unknown) => {
    logger.error('[SEED] Seed chain failed', { error });
    process.exitCode = 1;
  });
