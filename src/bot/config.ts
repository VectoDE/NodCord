import { settingString } from '@/bot/services/botConfig.service';

/**
 * Bot startup configuration. The token is a secret and stays in the
 * environment; the Discord application/guild IDs are database bot
 * settings (`discordClientId`, `discordDevGuildId`, #204), so this must
 * be called after the bot settings were loaded from the database.
 */
export interface BotConfig {
  token: string;
  clientId: string;
  devGuild?: string;
  prefix: string;
}

export function getBotConfig(): BotConfig {
  const token = process.env['DISCORD_BOT_TOKEN'] ?? process.env['BOT_TOKEN'];
  if (!token) {
    throw new Error('Missing required environment variable: DISCORD_BOT_TOKEN');
  }
  const clientId = settingString('discordClientId');
  if (!clientId) {
    throw new Error('Missing discordClientId bot setting in the database (bot_setting table)');
  }
  const configuredPrefix = settingString('defaultPrefix');
  const prefix = /^[^\s]{1,5}$/.test(configuredPrefix) ? configuredPrefix : '!';
  const devGuild = settingString('discordDevGuildId') || undefined;

  return {
    token,
    clientId,
    prefix,
    ...(devGuild ? { devGuild } : {}),
  };
}
