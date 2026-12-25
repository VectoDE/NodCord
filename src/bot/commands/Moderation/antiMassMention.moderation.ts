import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('anti-mass-mention')
    .setDescription('Delete messages that mention too many members at once.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((option) =>
      option.setName('enabled').setDescription('Turn the filter on or off.').setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('limit')
        .setDescription('Maximum mentions per message (1-50).')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(50),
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
    const settings = getGuildSettings(interaction.guild.id);
    settings.antiMassMention = interaction.options.getBoolean('enabled', true);
    const limit = interaction.options.getInteger('limit');
    if (limit) settings.antiMassMentionLimit = limit;
    await interaction.reply(
      v2Payload(
        `/anti-mass-mention is now **${settings.antiMassMention ? 'on' : 'off'}** (limit ${settings.antiMassMentionLimit} mentions).`,
        { ephemeral: true },
      ),
    );
  },
};

export default command;
