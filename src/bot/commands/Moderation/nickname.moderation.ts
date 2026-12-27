import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { auditAdmin, requireMemberHierarchy } from '@/bot/services/adminGuard.service';
import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const nicknameCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('nickname')
    .setDescription('Change or reset the nickname of a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('nickname')
        .setDescription('New nickname. Leave empty to reset it.')
        .setRequired(false)
        .setMaxLength(32),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageNicknames,
        t('bot.nickname.action'),
      ))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const nickname = interaction.options.getString('nickname')?.trim() || null;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(v2Payload(t('bot.moderation.memberNotFound'), { ephemeral: true }));
      return;
    }
    if (
      !(await requireMemberHierarchy(interaction, member, user.id, user.tag, { allowSelf: true }))
    ) {
      return;
    }
    if (!member.manageable) {
      await interaction.reply(v2Payload(t('bot.nickname.notManageable'), { ephemeral: true }));
      return;
    }
    try {
      await member.setNickname(
        nickname,
        t('bot.nickname.auditReason', { user: interaction.user.tag }),
      );
    } catch {
      await auditAdmin(
        interaction,
        'nickname.failed',
        `guild=${interaction.guild.id} target=${user.id} nickname=${nickname ?? ''}`,
      );
      await interaction.reply(v2Payload(t('bot.nickname.failed'), { ephemeral: true }));
      return;
    }
    await auditAdmin(
      interaction,
      'nickname',
      `guild=${interaction.guild.id} target=${user.id} nickname=${nickname ?? ''}`,
    );
    await interaction.reply(
      v2Payload(
        nickname
          ? t('bot.nickname.changed', { user: user.tag, nickname })
          : t('bot.nickname.reset', { user: user.tag }),
      ),
    );
  },
};

export default nicknameCommand;
