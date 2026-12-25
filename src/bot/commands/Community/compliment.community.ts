import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const COMPLIMENTS = [
  'you make this server a better place just by being here.',
  'your ideas always spark great conversations.',
  'you have an excellent taste in communities.',
  'the chat is noticeably brighter when you show up.',
  'you explain things in a way that just clicks.',
  'your energy is contagious in the best possible way.',
  'you are the kind of member every server hopes for.',
  'your timing with jokes is honestly unmatched.',
];

const complimentCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('compliment')
    .setDescription('Give a member a compliment.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('Who deserves a compliment? Defaults to yourself.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    await interaction.reply(v2Payload(`💖 ${user}, ${pickRandom(COMPLIMENTS)}`));
  },
};

export default complimentCommand;
