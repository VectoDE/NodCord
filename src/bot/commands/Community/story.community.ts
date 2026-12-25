import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const HEROES = [
  'a retired pirate',
  'a curious robot',
  'a tiny dragon',
  'a night-shift baker',
  'a lighthouse keeper',
];
const PLACES = [
  'a floating market',
  'an abandoned arcade',
  'a forest of glass trees',
  'a train that never stops',
  'a library under the sea',
];
const TWISTS = [
  'the map they trusted was drawn by their future self',
  'every clock in town started running backwards',
  'the treasure turned out to be a recipe',
  'their shadow started giving them advice',
  'the door they opened led to yesterday',
];

const storyCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('story')
    .setDescription('Get a random story prompt to write or roleplay together.'),
  async execute(interaction) {
    const prompt =
      `Write a short story about ${pickRandom(HEROES)} in ${pickRandom(PLACES)}. ` +
      `The twist: ${pickRandom(TWISTS)}.`;
    const embed = new EmbedBuilder()
      .setColor('Purple')
      .setTitle('📖 Story prompt')
      .setDescription(prompt)
      .setFooter({ text: 'Continue it in chat and tag the next writer.' })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default storyCommand;
