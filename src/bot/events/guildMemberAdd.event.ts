import { Events, PermissionFlagsBits } from 'discord.js';

import logger from '@/services/logger.service';
import prisma from '@/services/prisma.service';
import prismaGuildSettingsRepository from '@/services/guildSettings.service';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { GuildMember } from 'discord.js';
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
  const text =
    settings.locale === 'de'
      ? `Willkommen auf **${member.guild.name}**, <@${member.id}>!`
      : `Welcome to **${member.guild.name}**, <@${member.id}>!`;
  await channel.send(
    v2Payload(new V2CardBuilder().setColor(0x57f287).setDescription(text), {
      allowedMentions: { users: [member.id] },
    }),
  );
  return true;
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
    try {
      await sendWelcomeMessage(member);
    } catch (error) {
      logger.error('[BOT] Failed to send welcome message', {
        guildId: member.guild.id,
        userId: member.id,
        error,
      });
    }
  },
};

export default guildMemberAddEvent;
