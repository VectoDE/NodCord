import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const profileCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('profile')
    .setDescription('Show a compact profile card for a member.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The member to show. Defaults to yourself.')
        .setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('I could not find that member in this server.', { ephemeral: true }),
      );
      return;
    }
    const accountAgeDays = Math.floor((Date.now() - user.createdTimestamp) / 86_400_000);
    const highestRole = member.roles.highest;
    const card = new V2CardBuilder()
      .setColor(member.displayColor || 'Blurple')
      .setAuthor({ name: member.displayName, iconURL: user.displayAvatarURL() })
      .setThumbnail(user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: 'User', value: `${user}`, inline: true },
        { name: 'Bot', value: user.bot ? 'Yes' : 'No', inline: true },
        { name: 'Account age', value: `${accountAgeDays} days`, inline: true },
        {
          name: 'Joined server',
          value: member.joinedTimestamp
            ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`
            : 'Unknown',
          inline: true,
        },
        { name: 'Roles', value: String(member.roles.cache.size - 1), inline: true },
        {
          name: 'Highest role',
          value: highestRole.id === interaction.guild.id ? 'None' : `${highestRole}`,
          inline: true,
        },
      )
      .setFooter({ text: `User ID: ${user.id}` })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default profileCommand;
