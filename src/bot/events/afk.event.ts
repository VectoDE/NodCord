import { Events, type GuildMember, type Message } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { BotEventModule } from '@/bot/types';
import {
  fetchAfkStatus,
  clearAfkStatus,
  getCachedAfkStatus,
  setCacheEntry,
} from '@/bot/services/afk.service';
import logger from '@/services/logger.service';
import { createTranslator, resolveLocale, type Translator } from '@/i18n';

const COLOR_NOTICE = 0xfacc15;
const COLOR_RETURN = 0x57f287;

function formatDisplayName(member: GuildMember | null, t: Translator): string {
  if (!member) return t('bot.afk.unknownMember');
  return member.displayName ?? member.user.username;
}

function buildReturnCard(member: GuildMember, t: Translator): V2CardBuilder {
  return new V2CardBuilder()
    .setColor(COLOR_RETURN)
    .setDescription(t('bot.afk.returned', { user: member.displayName }))
    .setTimestamp();
}

function buildNoticeCard(lines: string[], t: Translator): V2CardBuilder {
  return new V2CardBuilder()
    .setColor(COLOR_NOTICE)
    .setTitle(t('bot.afk.noticeTitle'))
    .setDescription(lines.join('\n'))
    .setTimestamp();
}

const afkEvent: BotEventModule<'messageCreate'> = {
  name: Events.MessageCreate,
  async execute(_client, message: Message) {
    if (message.author.bot || !message.guild) return;
    if (!message.channel.isTextBased() || message.channel.isDMBased()) return;

    const channel = message.channel;
    const t = createTranslator(resolveLocale(message.guild.preferredLocale));

    const guildId = message.guild.id;
    const authorId = message.author.id;

    try {
      const authorStatus = await fetchAfkStatus(guildId, authorId);
      if (authorStatus) {
        await clearAfkStatus(guildId, authorId);
        const member = await message.guild.members.fetch(authorId).catch(() => null);
        if (member) {
          await channel.send(v2Payload(buildReturnCard(member, t)));
        }
      }
    } catch (error) {
      logger.warn('[AFK] Failed to clear AFK status on message', { guildId, authorId, error });
    }

    const mentionedUsers = Array.from(new Set(message.mentions.users.map((user) => user.id)));
    if (mentionedUsers.length === 0) return;

    const lines: string[] = [];

    for (const userId of mentionedUsers) {
      try {
        const cached = getCachedAfkStatus(guildId, userId);
        const status = cached === undefined ? await fetchAfkStatus(guildId, userId) : cached;
        if (!status) continue;

        const member = await message.guild.members.fetch(userId).catch(() => null);
        const displayName = formatDisplayName(member, t);
        const since = Math.floor(new Date(status.setAt).getTime() / 1000);
        lines.push(t('bot.afk.noticeLine', { user: displayName, message: status.message, since }));
        setCacheEntry(guildId, userId, status);
      } catch (error) {
        logger.warn('[AFK] Failed to fetch AFK status for mention', { guildId, userId, error });
      }
    }

    if (lines.length > 0) {
      await message.reply(v2Payload(buildNoticeCard(lines, t), { allowedMentions: { users: [] } }));
    }
  },
};

export default afkEvent;
