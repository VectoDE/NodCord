import { Events, PermissionFlagsBits } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import logger from '@/services/logger.service';
import { loadGuildLogChannelId } from '@/services/guildSettings.service';
import { translateText } from '@/services/translation.service';

import {
  capsRatio,
  containsInvite,
  containsToken,
  featureEnabled,
  getAutoTranslate,
  getGuildSettings,
  isSpamming,
  modRiskScore,
  recordMessage,
} from '@/bot/services/guildFeatures.service';
import type { Message } from 'discord.js';
import type { BotEventModule } from '@/bot/types';

async function logToChannel(message: Message, text: string): Promise<void> {
  if (!message.guild) return;
  // The log channel is the database-backed `logChannelId` setup setting (#172).
  const logChannelId = await loadGuildLogChannelId(message.guild.id).catch(() => null);
  if (!logChannelId) return;
  const channel = await message.guild.channels.fetch(logChannelId).catch(() => null);
  if (channel?.isTextBased() && 'send' in channel) {
    await channel.send(v2Payload(text.slice(0, 1900))).catch(() => undefined);
  }
}

/**
 * Message pipeline for the community/moderation commands of issue #170:
 * activity/XP counting, counting game, message filters and auto-translate.
 * Moderators (Manage Messages) are exempt from the filters.
 */
export async function handleGuildMessage(message: Message): Promise<void> {
  if (message.author.bot || !message.guild) return;
  const guildId = message.guild.id;
  const settings = getGuildSettings(guildId);
  recordMessage(guildId, message.author.id);

  // Counting game.
  if (settings.countingChannelId === message.channelId) {
    const value = Number(message.content.trim());
    const expected = settings.countingCurrent + 1;
    if (
      !Number.isInteger(value) ||
      value !== expected ||
      settings.countingLastUserId === message.author.id
    ) {
      await message.delete().catch(() => undefined);
      return;
    }
    settings.countingCurrent = value;
    settings.countingLastUserId = message.author.id;
    await message.react('✅').catch(() => undefined);
    return;
  }

  const isModerator = message.member?.permissions.has(PermissionFlagsBits.ManageMessages);
  if (!isModerator) {
    const violations: string[] = [];
    if (featureEnabled(settings, 'antiToken') && containsToken(message.content)) {
      violations.push('possible leaked token');
    }
    if (featureEnabled(settings, 'antiInvite') && containsInvite(message.content)) {
      violations.push('server invite');
    }
    if (featureEnabled(settings, 'antiCaps') && capsRatio(message.content) > 0.8) {
      violations.push('shouting (caps)');
    }
    if (featureEnabled(settings, 'antiAttachment') && message.attachments.size > 0) {
      violations.push('attachment');
    }
    if (
      featureEnabled(settings, 'antiMassMention') &&
      message.mentions.users.size > settings.antiMassMentionLimit
    ) {
      violations.push('mass mention');
    }
    if (featureEnabled(settings, 'antiSpam') && isSpamming(guildId, message.author.id)) {
      violations.push('spam (too many messages too fast)');
    }
    if (featureEnabled(settings, 'modAi')) {
      const { score, reasons } = modRiskScore(message.content);
      if (score >= 50) violations.push(`risk score ${score}/100 (${reasons.join(', ')})`);
    }
    if (violations.length > 0) {
      await message.delete().catch(() => undefined);
      await logToChannel(
        message,
        `🛡️ Deleted message by ${message.author} in <#${message.channelId}>: ${violations.join('; ')}.`,
      );
      return;
    }
  }

  // Auto-translate for members who opted in for their own messages.
  const target = getAutoTranslate(guildId, message.author.id);
  if (target && message.content.trim().length >= 2) {
    try {
      const result = await translateText(message.content.slice(0, 1000), target);
      if (result.text && result.text !== message.content) {
        await message.reply(v2Payload(`🌐 ${result.text.slice(0, 1800)}`)).catch(() => undefined);
      }
    } catch (error) {
      logger.debug('[BOT] Auto-translate failed', { guildId, error });
    }
  }
}

const messageCreateEvent: BotEventModule<'messageCreate'> = {
  name: Events.MessageCreate,
  async execute(_client, message) {
    try {
      await handleGuildMessage(message);
    } catch (error) {
      logger.error('[BOT] Message pipeline failed', { error });
    }
  },
};

export default messageCreateEvent;
