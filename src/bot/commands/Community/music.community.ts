import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { queueAdd, queueClear, queueList, queueSkip } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Listening queue for voice sessions. The bot ships without a voice playback
 * adapter, so this manages the shared queue (add, list, skip, stop) that a
 * DJ or a future playback adapter works from; it does not stream audio.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('music')
    .setDescription('Shared listening queue for voice sessions.')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a track title or link to the queue.')
        .addStringOption((option) =>
          option
            .setName('track')
            .setDescription('Track title or https link.')
            .setRequired(true)
            .setMaxLength(300),
        ),
    )
    .addSubcommand((sub) => sub.setName('queue').setDescription('Show the queue.'))
    .addSubcommand((sub) => sub.setName('skip').setDescription('Remove the first track.'))
    .addSubcommand((sub) => sub.setName('stop').setDescription('Clear the whole queue.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'add') {
      const track = interaction.options.getString('track', true).trim();
      const position = queueAdd(guildId, { title: track, requestedById: interaction.user.id });
      await interaction.reply(v2Payload(t('bot.music.added', { track, position })));
      return;
    }
    if (subcommand === 'skip') {
      const skipped = queueSkip(guildId);
      await interaction.reply(
        v2Payload(
          skipped ? t('bot.music.skipped', { title: skipped.title }) : t('bot.music.queueEmpty'),
        ),
      );
      return;
    }
    if (subcommand === 'stop') {
      const cleared = queueClear(guildId);
      await interaction.reply(v2Payload(t('bot.music.cleared', { count: cleared })));
      return;
    }
    const queue = queueList(guildId);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.music.title'))
      .setDescription(
        queue.length
          ? queue
              .slice(0, 15)
              .map((entry, i) => `${i + 1}. **${entry.title}** — <@${entry.requestedById}>`)
              .join('\n')
          : t('bot.music.emptyHint'),
      )
      .setFooter({ text: t('bot.music.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
