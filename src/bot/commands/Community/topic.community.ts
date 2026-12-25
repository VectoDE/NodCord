import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const TOPICS = [
  'What is a small thing that instantly improves your day?',
  'Which game world would you live in for a week, and why?',
  'What skill do you wish you had started learning earlier?',
  'What is the best piece of advice you ever received?',
  'If you could add one feature to Discord, what would it be?',
  'What song have you had on repeat lately?',
  'Which fictional technology should exist in real life?',
  'What is your most unpopular food opinion?',
  'What did you learn this week that surprised you?',
  'If this server had a theme song, what would it be?',
];

const topicCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('topic')
    .setDescription('Get a conversation starter for the channel.'),
  async execute(interaction) {
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('💬 Conversation starter')
      .setDescription(pickRandom(TOPICS))
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default topicCommand;
