import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const roleInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Display information about a role.')
    .addRoleOption((option) =>
      option.setName('role').setDescription('The role to inspect.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const roleOption = interaction.options.getRole('role', true);
    const role = await interaction.guild.roles.fetch(roleOption.id).catch(() => null);
    if (!role) {
      await interaction.reply(v2Payload('I could not find that role.', { ephemeral: true }));
      return;
    }
    const card = new V2CardBuilder()
      .setColor(role.color || 'Blurple')
      .setTitle(role.name)
      .addFields(
        { name: 'Colour', value: role.hexColor, inline: true },
        { name: 'Members', value: String(role.members.size), inline: true },
        { name: 'Position', value: String(role.position), inline: true },
        { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
        { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
        { name: 'Managed by integration', value: role.managed ? 'Yes' : 'No', inline: true },
        {
          name: 'Created',
          value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`,
          inline: true,
        },
      )
      .setFooter({ text: `Role ID: ${role.id}` })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default roleInfoCommand;
