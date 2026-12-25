import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('membership')
    .setDescription('Show membership details for a member of this server.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member (default: you).').setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('That user is not a member of this server.', { ephemeral: true }),
      );
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`🪪 Membership of ${user.tag}`)
      .addFields(
        {
          name: 'Joined server',
          value: member.joinedAt
            ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>`
            : 'unknown',
          inline: true,
        },
        {
          name: 'Account created',
          value: `<t:${Math.floor(user.createdAt.getTime() / 1000)}:R>`,
          inline: true,
        },
        { name: 'Roles', value: String(Math.max(0, member.roles.cache.size - 1)), inline: true },
        {
          name: 'Server members',
          value: String(interaction.guild.memberCount),
          inline: true,
        },
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
