// Must be the first import: in ESM all imports run before the module body.
// Modules such as src/api/app.ts read environment variables (for example
// TRUST_PROXY_HOPS) already at import time.
import 'dotenv/config';

import { createRequire } from 'node:module';

import { createServer } from '@/api/app';
import { startBot } from '@/bot/index';
import { loadBotSettings, startBotSettingsRefresh } from '@/bot/services/botConfig.service';
import { initClientSecurity, startClient } from '@/client/client';
import logger from '@/services/logger.service';

const require = createRequire(import.meta.url);
const packageInfo = require('../package.json') as { name: string };

async function bootstrap(): Promise<void> {
  try {
    // Check the security configuration (including SESSION_SECRET) before
    // the API and bot start, so a misconfiguration cannot leave a
    // half-started process behind.
    initClientSecurity();
    // Dynamic configuration lives in the database (#204): load it before
    // the API registers strategies and routes that read bot settings,
    // and keep it fresh so changes apply at runtime.
    try {
      const loaded = await loadBotSettings();
      logger.info('[Server] Loaded bot settings from database', { count: loaded });
    } catch (error) {
      logger.error('[Server] Failed to load bot settings, using defaults', { error });
    }
    startBotSettingsRefresh();
    await createServer();
    await startBot();
    await startClient();
    logger.info(`[Server] ${packageInfo.name} bootstrapped`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error('[Server] Failed to start', { error: message });
    process.exit(1);
  }
}

void bootstrap();
