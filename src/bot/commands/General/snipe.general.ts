import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getSnipedMessage } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Shows the last deleted message in this channel to moderators only, so a
 * deleted message cannot be used to embarrass its author publicly.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('snipe')
    .setDescription('Show the last deleted message here (moderators only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageMessages,
        'view deleted messages',
      ))
    ) {
      return;
    }
    const sniped = getSnipedMessage(interaction.channelId);
    await interaction.reply(
      v2Payload(
        sniped
          ? `🎯 Deleted by **${sniped.authorTag}** <t:${Math.floor(sniped.deletedAt / 1000)}:R>: ${sniped.content.slice(0, 1500)}`
          : '🎯 No deleted message recorded in this channel.',
        { ephemeral: true },
      ),
    );
  },
};

export default command;
