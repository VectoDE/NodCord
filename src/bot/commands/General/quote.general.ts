import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const QUOTE_AUTHORS = [
  'Steve Jobs',
  'Austin Freeman',
  'John Johnson',
  'Harold Abelson',
  'Henry Ford',
  'Nelson Mandela',
  'Thomas Fuchs',
  'Kent Beck',
] as const;

const quoteCommand: SlashCommandModule = {
  data: new SlashCommandBuilder().setName('quote').setDescription('Show a random quote.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const index = pickRandom(QUOTE_AUTHORS.map((_, i) => i));
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`“${t(`bot.quote.text${index + 1}` as MessageKey)}”`)
      .setFooter({ text: `— ${QUOTE_AUTHORS[index]}` })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default quoteCommand;
