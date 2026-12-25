import { Events, PermissionFlagsBits } from 'discord.js';

import logger from '@/services/logger.service';
import prisma from '@/services/prisma.service';
import prismaGuildSettingsRepository from '@/services/guildSettings.service';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { accountAgeDays, getGuildSettings, isRaidJoin } from '@/bot/services/guildFeatures.service';
import type { GuildMember } from 'discord.js';
import { translate } from '@/i18n';
import type { BotEventModule } from '@/bot/types';

/**
 * Assigns the configured join role to a new member. Returns the role id when a
 * role was assigned, otherwise null. Exported so it can be tested without a
 * Discord connection.
 */
export async function applyJoinRole(member: GuildMember): Promise<string | null> {
  if (member.user.bot) return null;

  const config = await prisma.joinRole.findFirst({
    where: { guild: member.guild.id, isActive: true },
    orderBy: { updatedAt: 'desc' },
  });
  if (!config) return null;

  const role =
    member.guild.roles.cache.get(config.roleId) ??
    (await member.guild.roles.fetch(config.roleId).catch(() => null));

  if (!role) {
    logger.warn('[BOT] Join role no longer exists', {
      guildId: member.guild.id,
      roleId: config.roleId,
    });
    return null;
  }

  const me = member.guild.members.me;
  if (
    !me?.permissions.has(PermissionFlagsBits.ManageRoles) ||
    role.position >= me.roles.highest.position
  ) {
    logger.warn('[BOT] Cannot assign join role due to missing permission or role hierarchy', {
      guildId: member.guild.id,
      roleId: role.id,
    });
    return null;
  }

  await member.roles.add(role, 'Automatic join role');
  return role.id;
}

/** Sends the configured welcome card (Components V2) when enabled in /setup. */
export async function sendWelcomeMessage(member: GuildMember): Promise<boolean> {
  if (member.user.bot) return false;
  const settings = await prismaGuildSettingsRepository.load(member.guild.id);
  if (!settings.welcomeEnabled || !settings.welcomeChannelId) return false;
  const channel = member.guild.channels.cache.get(settings.welcomeChannelId);
  if (!channel?.isTextBased() || channel.isDMBased()) return false;
  const text = translate(settings.locale, 'bot.welcome.message', {
    guild: member.guild.name,
    user: member.id,
  });
  await channel.send(
    v2Payload(new V2CardBuilder().setColor(0x57f287).setDescription(text), {
      allowedMentions: { users: [member.id] },
    }),
  );
  return true;
}

async function alertModerators(member: GuildMember, text: string): Promise<void> {
  const settings = getGuildSettings(member.guild.id);
  if (settings.loggingChannelId) {
    const channel = await member.guild.channels.fetch(settings.loggingChannelId).catch(() => null);
    if (channel?.isTextBased() && 'send' in channel) {
      await channel.send(v2Payload(text.slice(0, 1900))).catch(() => undefined);
      return;
    }
  }
  const owner = await member.guild.fetchOwner().catch(() => null);
  await owner?.send(v2Payload(text.slice(0, 1900))).catch(() => undefined);
}

/**
 * Batch-2 member-join features (issue #170): welcome text from the
 * in-memory guild features, anti-alt flag and raid alert. The welcome
 * text is skipped when the database-backed /setup welcome already sent
 * one, so members never get two welcomes. Migrating the in-memory
 * guild features to the database is tracked in #171/#172.
 */
export async function handleMemberJoin(
  member: GuildMember,
  options: { skipWelcome?: boolean } = {},
): Promise<void> {
  if (member.user.bot) return;
  const settings = getGuildSettings(member.guild.id);
  if (!options.skipWelcome && settings.welcomeChannelId) {
    const channel = await member.guild.channels.fetch(settings.welcomeChannelId).catch(() => null);
    if (channel?.isTextBased() && 'send' in channel) {
      const text = settings.welcomeMessage
        .replaceAll('{user}', `<@${member.id}>`)
        .replaceAll('{server}', member.guild.name);
      await channel
        .send(v2Payload(text.slice(0, 1900), { allowedMentions: { users: [member.id] } }))
        .catch(() => undefined);
    }
  }
  if (settings.antiAlt) {
    const age = accountAgeDays(member.user.createdAt);
    if (age < settings.antiAltMinAgeDays) {
      await alertModerators(
        member,
        `⚠️ Anti-alt: ${member.user} joined with an account only ${age} day(s) old (minimum ${settings.antiAltMinAgeDays}). No automatic action was taken.`,
      );
    }
  }
  if (settings.raidProtect && isRaidJoin(member.guild.id)) {
    await alertModerators(
      member,
      '🚨 Raid protection: many members are joining at once. Please check the member list; no automatic kicks were performed.',
    );
  }
}

const guildMemberAddEvent: BotEventModule<'guildMemberAdd'> = {
  name: Events.GuildMemberAdd,
  async execute(_client, member) {
    // Join role and welcome message are independent features: a failure
    // in one must not suppress the other.
    try {
      await applyJoinRole(member);
    } catch (error) {
      logger.error('[BOT] Failed to apply join role', {
        guildId: member.guild.id,
        userId: member.id,
        error,
      });
    }
    let welcomeSent = false;
    try {
      welcomeSent = await sendWelcomeMessage(member);
    } catch (error) {
      logger.error('[BOT] Failed to send welcome message', {
        guildId: member.guild.id,
        userId: member.id,
        error,
      });
    }
    try {
      await handleMemberJoin(member, { skipWelcome: welcomeSent });
    } catch (error) {
      logger.error('[BOT] Failed to handle member join features', {
        guildId: member.guild.id,
        userId: member.id,
        error,
      });
    }
  },
};

export default guildMemberAddEvent;
