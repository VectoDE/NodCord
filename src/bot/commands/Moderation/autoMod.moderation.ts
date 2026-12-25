import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

const FILTERS = [
  ['antiCaps', 'Anti-caps'],
  ['antiInvite', 'Anti-invite'],
  ['antiAttachment', 'Anti-attachment'],
  ['antiMassMention', 'Anti-mass-mention'],
  ['antiSpam', 'Anti-spam'],
  ['antiToken', 'Anti-token'],
  ['modAi', 'Mod risk check'],
] as const;

/** Master switch plus an overview of every message filter. */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Master switch and overview for all message filters.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('toggle')
        .setDescription('Turn every message filter on or off at once.')
        .addBooleanOption((option) =>
          option.setName('enabled').setDescription('Master switch.').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('status').setDescription('Show all filter states.')),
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
    if (interaction.options.getSubcommand() === 'toggle') {
      settings.autoMod = interaction.options.getBoolean('enabled', true);
    }
    const lines = FILTERS.map(
      ([key, label]) =>
        `${settings[key] || settings.autoMod ? 'On' : 'Off'}: ${label}${settings.autoMod && !settings[key] ? ' (via master switch)' : ''}`,
    );
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('AutoMod')
      .setDescription(
        `Master switch: **${settings.autoMod ? 'on' : 'off'}**\n\n${lines.join('\n')}`,
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
