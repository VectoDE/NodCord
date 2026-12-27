import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

// Deliberately mild, friendly roasts only.
const ROAST_KEYS: MessageKey[] = [
  'bot.roast.1',
  'bot.roast.2',
  'bot.roast.3',
  'bot.roast.4',
  'bot.roast.5',
  'bot.roast.6',
];

const roastCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('roast')
    .setDescription('Roast a member, gently. Only roast people who are fine with it.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Who gets roasted?').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user', true);
    if (user.bot) {
      await interaction.reply(v2Payload(t('bot.roast.botImmune'), { ephemeral: true }));
      return;
    }
    await interaction.reply(
      v2Payload(t('bot.roast.format', { user: String(user), roast: t(pickRandom(ROAST_KEYS)) })),
    );
  },
};

export default roastCommand;
