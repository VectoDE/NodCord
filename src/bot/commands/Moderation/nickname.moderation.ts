import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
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
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageNicknames,
        'manage nicknames',
      ))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const nickname = interaction.options.getString('nickname')?.trim() || null;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('I could not find that member in this server.', { ephemeral: true }),
      );
      return;
    }
    if (!member.manageable) {
      await interaction.reply(
        v2Payload('I cannot change that nickname due to role hierarchy.', { ephemeral: true }),
      );
      return;
    }
    try {
      await member.setNickname(nickname, `Changed by ${interaction.user.tag}`);
    } catch {
      await interaction.reply(
        v2Payload('I was unable to change that nickname.', { ephemeral: true }),
      );
      return;
    }
    await interaction.reply(
      v2Payload(
        nickname
          ? `✏️ Nickname of **${user.tag}** is now **${nickname}**.`
          : `✏️ Nickname of **${user.tag}** was reset.`,
      ),
    );
  },
};

export default nicknameCommand;
