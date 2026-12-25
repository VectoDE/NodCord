import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('anti-attachment')
    .setDescription('Delete messages with attachments from regular members.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((option) =>
      option.setName('enabled').setDescription('Turn the filter on or off.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        'change moderation filters',
      ))
    ) {
      return;
    }
    const enabled = interaction.options.getBoolean('enabled', true);
    const settings = getGuildSettings(interaction.guild.id);
    settings.antiAttachment = enabled;
    await interaction.reply(
      v2Payload(`/anti-attachment is now **${enabled ? 'on' : 'off'}** in this server.`, {
        ephemeral: true,
      }),
    );
  },
};

export default command;
