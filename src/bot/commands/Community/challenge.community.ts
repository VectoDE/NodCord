import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { dailyIndex } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const CHALLENGES = [
  'Write a haiku about this server and post it in chat.',
  'Compliment three different members today.',
  'Share a song you discovered this week and say why you like it.',
  'Post a photo of your workspace or setup.',
  'Teach the chat one keyboard shortcut you use daily.',
  'Start a thread about a hobby and invite others to join.',
  'React to five messages with an emoji you rarely use.',
  'Share a fun fact and a source for it.',
  'Ask someone a question about their favourite game.',
  'Post your best screenshot from a game you played recently.',
];

const challengeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('challenge')
    .setDescription('Show the community challenge of the day.'),
  async execute(interaction) {
    const index = dailyIndex('challenge', CHALLENGES.length);
    const embed = new EmbedBuilder()
      .setColor('Gold')
      .setTitle('🏆 Challenge of the day')
      .setDescription(CHALLENGES[index] as string)
      .setFooter({ text: 'A new challenge appears every day (UTC).' })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default challengeCommand;
