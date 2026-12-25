import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Flags joining accounts younger than the configured age in the log channel
 * (or by DM to the server owner when no log channel is set). It never kicks
 * automatically; a moderator decides.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('anti-alt')
    .setDescription('Flag very new accounts when they join this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((option) =>
      option.setName('enabled').setDescription('Turn the check on or off.').setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('min-age-days')
        .setDescription('Minimum account age in days (1-365).')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(365),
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
    settings.antiAlt = interaction.options.getBoolean('enabled', true);
    const minAge = interaction.options.getInteger('min-age-days');
    if (minAge) settings.antiAltMinAgeDays = minAge;
    await interaction.reply(
      v2Payload(
        `/anti-alt is now **${settings.antiAlt ? 'on' : 'off'}** (accounts younger than ${settings.antiAltMinAgeDays} days are flagged, never auto-kicked).`,
        { ephemeral: true },
      ),
    );
  },
};

export default command;
