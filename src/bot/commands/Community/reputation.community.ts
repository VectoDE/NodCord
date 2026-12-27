import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getMemberStats, giveReputation, leaderboard } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/** Service error texts mapped to catalog keys; unknown errors pass through. */
const ERROR_KEYS: Record<string, MessageKey> = {
  'You cannot give reputation to yourself.': 'bot.reputation.self',
  'You can give reputation again in 12 hours.': 'bot.reputation.cooldown',
};

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('reputation')
    .setDescription('Give reputation points and see the leaderboard.')
    .addSubcommand((sub) =>
      sub
        .setName('give')
        .setDescription('Give one reputation point (every 12 hours).')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member to thank.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('show')
        .setDescription('Show reputation for a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member (default: you).').setRequired(false),
        ),
    )
    .addSubcommand((sub) => sub.setName('leaderboard').setDescription('Most reputable members.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'give') {
      const user = interaction.options.getUser('user', true);
      if (user.bot) {
        await interaction.reply(v2Payload(t('bot.reputation.botTarget'), { ephemeral: true }));
        return;
      }
      const error = giveReputation(interaction.guild.id, interaction.user.id, user.id);
      const errorKey = error ? ERROR_KEYS[error] : undefined;
      await interaction.reply(
        error
          ? v2Payload(errorKey ? t(errorKey) : error, { ephemeral: true })
          : v2Payload(
              t('bot.reputation.gave', {
                giver: `${interaction.user}`,
                user: `${user}`,
                count: getMemberStats(interaction.guild.id, user.id).reputation,
              }),
            ),
      );
      return;
    }
    if (subcommand === 'leaderboard') {
      const top = leaderboard(interaction.guild.id, 'reputation');
      const card = new V2CardBuilder()
        .setColor('Gold')
        .setTitle(t('bot.reputation.leaderboardTitle'))
        .setDescription(
          top.length
            ? top.map((entry, i) => `${i + 1}. <@${entry.userId}> — ${entry.value}`).join('\n')
            : t('bot.reputation.leaderboardEmpty'),
        )
        .setTimestamp();
      await interaction.reply(v2Payload(card));
      return;
    }
    const user = interaction.options.getUser('user') ?? interaction.user;
    await interaction.reply(
      v2Payload(
        t('bot.reputation.show', {
          user: user.tag,
          count: getMemberStats(interaction.guild.id, user.id).reputation,
        }),
      ),
    );
  },
};

export default command;
