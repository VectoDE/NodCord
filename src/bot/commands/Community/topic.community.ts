import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const TOPIC_KEYS: MessageKey[] = [
  'bot.topic.1',
  'bot.topic.2',
  'bot.topic.3',
  'bot.topic.4',
  'bot.topic.5',
  'bot.topic.6',
  'bot.topic.7',
  'bot.topic.8',
  'bot.topic.9',
  'bot.topic.10',
];

const topicCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('topic')
    .setDescription('Get a conversation starter for the channel.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.topic.title'))
      .setDescription(t(pickRandom(TOPIC_KEYS)))
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default topicCommand;
