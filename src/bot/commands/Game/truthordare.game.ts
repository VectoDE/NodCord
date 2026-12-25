import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const TRUTHS = [
  'What is the most embarrassing song on your playlist?',
  'What is a skill you pretend to have but really do not?',
  'What was your worst haircut ever?',
  'Which app do you waste the most time on?',
  'What is the strangest food combination you enjoy?',
];

const DARES = [
  'Send the last emoji you used, ten times in a row.',
  'Change your nickname to a fruit for the next hour.',
  'Post a compliment for the person above you in chat.',
  'Type your next message with your eyes closed.',
  'Share a screenshot of your home screen or desktop wallpaper.',
];

const truthOrDareCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('truth-or-dare')
    .setDescription('Get a truth question or a dare.')
    .addStringOption((option) =>
      option
        .setName('type')
        .setDescription('Truth or dare?')
        .setRequired(true)
        .addChoices({ name: 'Truth', value: 'truth' }, { name: 'Dare', value: 'dare' }),
    ),
  async execute(interaction) {
    const type = interaction.options.getString('type', true);
    const prompt = type === 'truth' ? pickRandom(TRUTHS) : pickRandom(DARES);
    await interaction.reply(
      v2Payload(
        `${type === 'truth' ? '🤔 Truth' : '😈 Dare'} for ${interaction.user}: **${prompt}**`,
      ),
    );
  },
};

export default truthOrDareCommand;
