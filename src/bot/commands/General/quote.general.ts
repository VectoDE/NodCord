import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const QUOTES: Array<{ text: string; author: string }> = [
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { text: 'Simplicity is the soul of efficiency.', author: 'Austin Freeman' },
  { text: 'First, solve the problem. Then, write the code.', author: 'John Johnson' },
  { text: 'Programs must be written for people to read.', author: 'Harold Abelson' },
  {
    text: 'Whether you think you can or you think you cannot, you are right.',
    author: 'Henry Ford',
  },
  { text: 'It always seems impossible until it is done.', author: 'Nelson Mandela' },
  { text: 'The best error message is the one that never shows up.', author: 'Thomas Fuchs' },
  { text: 'Make it work, make it right, make it fast.', author: 'Kent Beck' },
];

const quoteCommand: SlashCommandModule = {
  data: new SlashCommandBuilder().setName('quote').setDescription('Show a random quote.'),
  async execute(interaction) {
    const quote = pickRandom(QUOTES);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`“${quote.text}”`)
      .setFooter({ text: `— ${quote.author}` })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default quoteCommand;
