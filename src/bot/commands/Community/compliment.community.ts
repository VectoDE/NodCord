import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const COMPLIMENT_KEYS: MessageKey[] = [
  'bot.compliment.1',
  'bot.compliment.2',
  'bot.compliment.3',
  'bot.compliment.4',
  'bot.compliment.5',
  'bot.compliment.6',
  'bot.compliment.7',
  'bot.compliment.8',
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
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user') ?? interaction.user;
    await interaction.reply(
      v2Payload(
        t('bot.compliment.format', {
          user: String(user),
          compliment: t(pickRandom(COMPLIMENT_KEYS)),
        }),
      ),
    );
  },
};

export default complimentCommand;
