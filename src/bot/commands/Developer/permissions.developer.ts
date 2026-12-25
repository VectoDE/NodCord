import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import type { PermissionsBitField } from 'discord.js';
import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const permissionsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('permissions')
    .setDescription('List your permissions and the bot permissions in this server.'),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const me = interaction.guild.members.me;
    const describe = (permissions: PermissionsBitField | null | undefined): string => {
      if (!permissions) return 'Unknown';
      const names = permissions.toArray();
      return names.length > 0 ? names.join(', ').slice(0, 1024) : 'None';
    };
    const embed = new EmbedBuilder()
      .setColor('Blurple')
      .setTitle('🔐 Permissions')
      .addFields(
        { name: `Yours (${interaction.user.tag})`, value: describe(member?.permissions) },
        { name: 'Bot', value: describe(me?.permissions) },
      )
      .setTimestamp();
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default permissionsCommand;
