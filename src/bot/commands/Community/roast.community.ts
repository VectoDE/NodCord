import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

// Deliberately mild, friendly roasts only.
const ROASTS = [
  'your code works on the first try so rarely that the compiler keeps a diary about it.',
  'you bring a map to the chat and still get lost in the thread.',
  'your Wi-Fi has more mood swings than a soap opera.',
  'you could trip over a wireless connection.',
  'your playlist is just the same song with different levels of confidence.',
  'you debug by staring at the screen until the bug gets embarrassed and leaves.',
];

const roastCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('roast')
    .setDescription('Roast a member, gently. Only roast people who are fine with it.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Who gets roasted?').setRequired(true),
    ),
  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    if (user.bot) {
      await interaction.reply(
        v2Payload('Bots are immune to roasts. Nice try.', { ephemeral: true }),
      );
      return;
    }
    await interaction.reply(v2Payload(`🔥 ${user}, ${pickRandom(ROASTS)}`));
  },
};

export default roastCommand;
