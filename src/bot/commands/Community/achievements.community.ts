import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { achievementsFor, getMemberStats } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/** Catalog labels per achievement id; unknown ids fall back to the service label. */
const LABEL_KEYS: Record<string, MessageKey> = {
  'first-steps': 'bot.achievements.label.firstSteps',
  chatter: 'bot.achievements.label.chatter',
  regular: 'bot.achievements.label.regular',
  rising: 'bot.achievements.label.rising',
  veteran: 'bot.achievements.label.veteran',
  respected: 'bot.achievements.label.respected',
  'streak-7': 'bot.achievements.label.streak7',
};

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('achievements')
    .setDescription('Show earned and locked achievements for a member.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member (default: you).').setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user') ?? interaction.user;
    const achievements = achievementsFor(getMemberStats(interaction.guild.id, user.id));
    const earned = achievements.filter((entry) => entry.earned).length;
    const card = new V2CardBuilder()
      .setColor('Gold')
      .setTitle(t('bot.achievements.title', { user: user.tag, earned, total: achievements.length }))
      .setDescription(
        achievements
          .map((entry) => {
            const labelKey = LABEL_KEYS[entry.id];
            const label = labelKey ? t(labelKey) : entry.label;
            const state = entry.earned
              ? t('bot.achievements.earned')
              : t('bot.achievements.locked');
            return `${state}: ${label}`;
          })
          .join('\n'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
