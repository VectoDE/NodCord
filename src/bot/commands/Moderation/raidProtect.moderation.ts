import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Detects join spikes (more than 5 joins in 30 seconds) and alerts the log
 * channel or server owner. It does not mass-kick; moderators stay in control.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('raid-protect')
    .setDescription('Alert moderators when many members join at once.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addBooleanOption((option) =>
      option.setName('enabled').setDescription('Turn raid alerts on or off.').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        t('bot.moderation.action'),
      ))
    ) {
      return;
    }
    const settings = getGuildSettings(interaction.guild.id);
    settings.raidProtect = interaction.options.getBoolean('enabled', true);
    await interaction.reply(
      v2Payload(
        t('bot.raidProtect.status', {
          state: t(settings.raidProtect ? 'bot.moderation.stateOn' : 'bot.moderation.stateOff'),
        }),
        { ephemeral: true },
      ),
    );
  },
};

export default command;
