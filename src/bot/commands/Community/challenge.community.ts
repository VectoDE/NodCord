import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { dailyIndex } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const CHALLENGE_KEYS: MessageKey[] = [
  'bot.challenge.1',
  'bot.challenge.2',
  'bot.challenge.3',
  'bot.challenge.4',
  'bot.challenge.5',
  'bot.challenge.6',
  'bot.challenge.7',
  'bot.challenge.8',
  'bot.challenge.9',
  'bot.challenge.10',
];

const challengeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('challenge')
    .setDescription('Show the community challenge of the day.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const index = dailyIndex('challenge', CHALLENGE_KEYS.length);
    const card = new V2CardBuilder()
      .setColor('Gold')
      .setTitle(t('bot.challenge.title'))
      .setDescription(t(CHALLENGE_KEYS[index] as MessageKey))
      .setFooter({ text: t('bot.challenge.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default challengeCommand;
