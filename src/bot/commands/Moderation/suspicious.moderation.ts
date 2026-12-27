import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import {
  requireGuild,
  requirePermission,
  suspiciousFlags,
} from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/** Catalog texts per risk flag; unknown flags fall back to the service text. */
const FLAG_KEYS: Record<string, MessageKey> = {
  'Account is less than 7 days old.': 'bot.suspicious.flagAccount7',
  'Account is less than 30 days old.': 'bot.suspicious.flagAccount30',
  'Account uses the default avatar.': 'bot.suspicious.flagDefaultAvatar',
  'Member has no roles besides @everyone.': 'bot.suspicious.flagNoRoles',
  'Member joined this server less than a day ago.': 'bot.suspicious.flagJoinedRecently',
};

const suspiciousCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('suspicious')
    .setDescription('Check a member for simple risk signals (new account, no avatar, ...).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to check.').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(
        await requirePermission(
          interaction,
          PermissionFlagsBits.ModerateMembers,
          t('bot.suspicious.action'),
        )
      )
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload(t('bot.moderation.memberNotFound'), { ephemeral: true }),
      );
      return;
    }
    const now = Date.now();
    const flags = suspiciousFlags({
      accountAgeDays: Math.floor((now - user.createdTimestamp) / 86_400_000),
      hasAvatar: Boolean(user.avatar),
      roleCount: member.roles.cache.size - 1,
      joinedDaysAgo: member.joinedTimestamp
        ? Math.floor((now - member.joinedTimestamp) / 86_400_000)
        : null,
    });
    const card = new V2CardBuilder()
      .setColor(flags.length > 0 ? 'Orange' : 'Green')
      .setTitle(t('bot.suspicious.title', { user: user.tag }))
      .setDescription(
        flags.length > 0
          ? flags
              .map((flag) => {
                const key = FLAG_KEYS[flag];
                return key ? t(key) : flag;
              })
              .join('\n')
          : t('bot.suspicious.none'),
      )
      .setFooter({ text: t('bot.suspicious.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default suspiciousCommand;
