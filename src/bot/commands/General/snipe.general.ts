import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getSnipedMessage } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction))) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageMessages,
        t('bot.snipe.action'),
      ))
    ) {
      return;
    }
    const sniped = getSnipedMessage(interaction.channelId);
    await interaction.reply(
      v2Payload(
        sniped
          ? t('bot.snipe.deletedBy', {
              author: sniped.authorTag,
              deleted: `<t:${Math.floor(sniped.deletedAt / 1000)}:R>`,
              content: sniped.content.slice(0, 1500),
            })
          : t('bot.snipe.none'),
        { ephemeral: true },
      ),
    );
  },
};

export default command;
