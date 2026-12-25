import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const TRUTHS: MessageKey[] = [
  'bot.truthOrDare.truth1',
  'bot.truthOrDare.truth2',
  'bot.truthOrDare.truth3',
  'bot.truthOrDare.truth4',
  'bot.truthOrDare.truth5',
];

const DARES: MessageKey[] = [
  'bot.truthOrDare.dare1',
  'bot.truthOrDare.dare2',
  'bot.truthOrDare.dare3',
  'bot.truthOrDare.dare4',
  'bot.truthOrDare.dare5',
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
    const t = translatorForInteraction(interaction);
    const type = interaction.options.getString('type', true);
    const prompt = type === 'truth' ? pickRandom(TRUTHS) : pickRandom(DARES);
    await interaction.reply(
      v2Payload(
        t('bot.truthOrDare.result', {
          kind: t(type === 'truth' ? 'bot.truthOrDare.truth' : 'bot.truthOrDare.dare'),
          user: String(interaction.user),
          prompt: t(prompt),
        }),
      ),
    );
  },
};

export default truthOrDareCommand;
