import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { GuildMember, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const banCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to ban.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Provide the reason for this ban.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.BanMembers)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.ban.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);

    if (targetUser.id === interaction.user.id) {
      await interaction.reply(v2Payload(t('bot.ban.selfBan'), { ephemeral: true }));
      return;
    }

    if (targetUser.id === interaction.client.user?.id) {
      await interaction.reply(v2Payload(t('bot.ban.cannotBanSelf'), { ephemeral: true }));
      return;
    }

    const reason = interaction.options.getString('reason')?.trim() || t('bot.moderation.noReason');

    let targetMember: GuildMember | null;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      targetMember = null;
    }

    if (targetMember && !targetMember.bannable) {
      await interaction.reply(v2Payload(t('bot.ban.notBannable'), { ephemeral: true }));
      return;
    }

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(t('bot.ban.dm', { guild: interaction.guild.name, reason }))
      .setTimestamp();

    await targetUser.send(v2Payload(dmCard)).catch(() => undefined);

    try {
      await interaction.guild.bans.create(targetUser.id, { reason });
    } catch (error) {
      await interaction.reply(v2Payload(t('bot.ban.failed'), { ephemeral: true }));
      return;
    }

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.ban.banned', { user: targetUser.tag }))
      .addFields({ name: t('bot.case.reason'), value: reason })
      .setTimestamp();

    await interaction.reply(v2Payload(resultCard));
  },
};

export default banCommand;
