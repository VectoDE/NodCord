import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { GuildMember, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const kickCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to kick.').setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the kick.').setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.KickMembers)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.kick.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason')?.trim() || t('bot.moderation.noReason');

    if (targetUser.id === interaction.user.id) {
      await interaction.reply(v2Payload(t('bot.kick.selfKick'), { ephemeral: true }));
      return;
    }

    let targetMember: GuildMember;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      await interaction.reply(v2Payload(t('bot.kick.notInServer'), { ephemeral: true }));
      return;
    }

    if (!targetMember.kickable) {
      await interaction.reply(v2Payload(t('bot.kick.notKickable'), { ephemeral: true }));
      return;
    }

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(t('bot.kick.dm', { guild: interaction.guild.name, reason }))
      .setTimestamp();

    await targetMember.send(v2Payload(dmCard)).catch(() => undefined);

    try {
      await targetMember.kick(reason);
    } catch {
      await interaction.reply(v2Payload(t('bot.kick.failed'), { ephemeral: true }));
      return;
    }

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.kick.kicked', { user: targetUser.tag }))
      .addFields({ name: t('bot.case.reason'), value: reason })
      .setTimestamp();

    await interaction.reply(v2Payload(resultCard));
  },
};

export default kickCommand;
