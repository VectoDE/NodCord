import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import {
  getGiveaway,
  markGuildStateDirty,
  pickWinner,
  setGiveaway,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const ENTRY_EMOJI = '🎉';

/**
 * One active giveaway per server. Members enter with the reaction; a
 * moderator ends it and the bot draws a random entrant (bots excluded).
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Run a giveaway with reaction entry.')
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('Start a giveaway in this channel (moderators).')
        .addStringOption((option) =>
          option
            .setName('prize')
            .setDescription('What can be won?')
            .setRequired(true)
            .setMaxLength(200),
        )
        .addIntegerOption((option) =>
          option
            .setName('minutes')
            .setDescription('Planned duration in minutes (1-10080).')
            .setRequired(false)
            .setMinValue(1)
            .setMaxValue(10080),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('end').setDescription('End the giveaway and draw a winner (moderators).'),
    )
    .addSubcommand((sub) => sub.setName('status').setDescription('Show the active giveaway.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'status') {
      const giveaway = getGiveaway(interaction.guild.id);
      await interaction.reply(
        v2Payload(
          giveaway && !giveaway.ended
            ? t('bot.giveaway.status', {
                prize: giveaway.prize,
                emoji: ENTRY_EMOJI,
                channel: `<#${giveaway.channelId}>`,
                ends: `<t:${Math.floor(giveaway.endsAt / 1000)}:R>`,
              })
            : t('bot.giveaway.noneRunning'),
        ),
      );
      return;
    }
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        t('bot.giveaway.action'),
      ))
    ) {
      return;
    }
    if (subcommand === 'start') {
      const existing = getGiveaway(interaction.guild.id);
      if (existing && !existing.ended) {
        await interaction.reply(v2Payload(t('bot.giveaway.alreadyRunning'), { ephemeral: true }));
        return;
      }
      const prize = interaction.options.getString('prize', true).trim();
      const minutes = interaction.options.getInteger('minutes') ?? 60;
      const endsAt = Date.now() + minutes * 60_000;
      const card = new V2CardBuilder()
        .setColor('Fuchsia')
        .setTitle(t('bot.giveaway.title'))
        .setDescription(
          t('bot.giveaway.card', {
            prize,
            emoji: ENTRY_EMOJI,
            ends: `<t:${Math.floor(endsAt / 1000)}:R>`,
          }),
        )
        .setFooter({ text: t('bot.giveaway.hostedBy', { user: interaction.user.tag }) })
        .setTimestamp();
      const message = await interaction.reply({ ...v2Payload(card), fetchReply: true });
      await message.react(ENTRY_EMOJI).catch(() => undefined);
      setGiveaway(interaction.guild.id, {
        messageId: message.id,
        channelId: interaction.channelId,
        prize,
        hostId: interaction.user.id,
        endsAt,
        ended: false,
      });
      return;
    }
    const giveaway = getGiveaway(interaction.guild.id);
    if (!giveaway || giveaway.ended) {
      await interaction.reply(v2Payload(t('bot.giveaway.noneToEnd'), { ephemeral: true }));
      return;
    }
    giveaway.ended = true;
    markGuildStateDirty(interaction.guild.id);
    const channel = await interaction.guild.channels.fetch(giveaway.channelId).catch(() => null);
    const entrants: string[] = [];
    if (channel?.isTextBased()) {
      const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
      const reaction = message?.reactions.cache.get(ENTRY_EMOJI);
      if (reaction) {
        const users = await reaction.users.fetch().catch(() => null);
        users?.forEach((user) => {
          if (!user.bot) entrants.push(user.id);
        });
      }
    }
    const winner = pickWinner(entrants);
    await interaction.reply(
      v2Payload(
        winner
          ? t('bot.giveaway.endedWinner', {
              prize: giveaway.prize,
              winner: `<@${winner}>`,
              count: entrants.length,
            })
          : t('bot.giveaway.endedNoEntrants', { prize: giveaway.prize }),
      ),
    );
  },
};

export default command;
