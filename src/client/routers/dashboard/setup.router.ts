import express from 'express';
import type { Request, Response } from 'express';

import logger from '@/services/logger.service';
import prismaGuildSettingsRepository from '@/services/guildSettings.service';

import {
  applyGuildSettingsPatch,
  isSnowflake,
  resolveLocale,
  setupMessage,
  DEFAULT_GUILD_SETTINGS,
  type GuildSettings,
  type GuildSettingsPatch,
} from '@/bot/settings/guildSettings';

const router = express.Router();

/**
 * Parses the dashboard Setup form into the same patch shape `/setup` uses.
 * Exported for tests; validation itself happens in `applyGuildSettingsPatch`.
 */
export function parseSetupForm(body: Record<string, unknown>): GuildSettingsPatch {
  const text = (key: string): string =>
    typeof body[key] === 'string' ? (body[key] as string).trim() : '';
  const emptyToNull = (key: string): string | null => text(key) || null;
  return {
    locale: resolveLocale(text('locale')),
    prefix: text('prefix'),
    welcomeEnabled: body['welcomeEnabled'] === 'on' || body['welcomeEnabled'] === 'true',
    welcomeChannelId: emptyToNull('welcomeChannelId'),
    logChannelId: emptyToNull('logChannelId'),
    antiLinkEnabled: body['antiLinkEnabled'] === 'on' || body['antiLinkEnabled'] === 'true',
    joinRoleId: emptyToNull('joinRoleId'),
  };
}

function labelsFor(settings: GuildSettings): Record<string, string> {
  const locale = settings.locale;
  return {
    title: setupMessage(locale, 'title'),
    description: setupMessage(locale, 'description'),
    locale: setupMessage(locale, 'locale'),
    prefix: setupMessage(locale, 'prefix'),
    welcome: setupMessage(locale, 'welcome'),
    welcomeChannel: setupMessage(locale, 'welcomeChannel'),
    logChannel: setupMessage(locale, 'logChannel'),
    antiLink: setupMessage(locale, 'antiLink'),
    joinRole: setupMessage(locale, 'joinRole'),
    saved: setupMessage(locale, 'saved'),
  };
}

async function renderSetup(
  req: Request,
  res: Response,
  guildId: string,
  settings: GuildSettings,
  notice: string | null,
  errors: string[],
): Promise<void> {
  res.render('pages/dashboard/bot/setup', {
    guildId,
    settings,
    labels: labelsFor(settings),
    notice,
    errors,
    isAuthenticated: res.locals['isAuthenticated'] ?? false,
    logoImage: '/assets/img/logo.png',
    currentPage: 'setup',
    errorstack: null,
  });
  void req;
}

// Auth (admin/moderator) is enforced by the parent dashboard router.
// Note: there is no user-to-guild ownership mapping yet, so the guild ID is
// entered explicitly and only dashboard admins/moderators can change it.
router.get('/', async (req: Request, res: Response) => {
  const guildId = typeof req.query['guildId'] === 'string' ? req.query['guildId'] : '';
  try {
    const settings = isSnowflake(guildId)
      ? await prismaGuildSettingsRepository.load(guildId)
      : DEFAULT_GUILD_SETTINGS;
    await renderSetup(req, res, guildId, settings, null, []);
  } catch (error) {
    logger.error('Error loading dashboard setup page', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Dashboard Error',
      errormessage: 'Failed to load the setup page.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

router.post('/', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const guildId = typeof body['guildId'] === 'string' ? body['guildId'].trim() : '';
  if (!isSnowflake(guildId)) {
    await renderSetup(req, res, guildId, DEFAULT_GUILD_SETTINGS, null, [
      'guildId must be a Discord server ID.',
    ]);
    return;
  }
  try {
    const result = await applyGuildSettingsPatch(
      prismaGuildSettingsRepository,
      guildId,
      parseSetupForm(body),
    );
    if (!result.ok) {
      const current = await prismaGuildSettingsRepository.load(guildId);
      res.status(400);
      await renderSetup(
        req,
        res,
        guildId,
        current,
        null,
        result.errors.map((error) => `${error.field}: ${error.message}`),
      );
      return;
    }
    await renderSetup(
      req,
      res,
      guildId,
      result.settings,
      labelsFor(result.settings)['saved'] ?? null,
      [],
    );
  } catch (error) {
    logger.error('Error saving dashboard setup', { error });
    res.status(500).render('pages/index/error', {
      logoImage: '/assets/img/logo.png',
      errortitle: 'Dashboard Error',
      errormessage: 'Failed to save the setup.',
      errorstatus: 500,
      errorstack: null,
    });
  }
});

export default router;
