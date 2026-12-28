import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { secureRng } from '@/utils/secureRandom.util';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const THEMES: MessageKey[] = [
  'bot.memeWar.theme1',
  'bot.memeWar.theme2',
  'bot.memeWar.theme3',
  'bot.memeWar.theme4',
  'bot.memeWar.theme5',
  'bot.memeWar.theme6',
];

/**
 * Caption battle: two members get a theme, post their captions, and the
 * channel votes with reactions on the battle message.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('meme-war')
    .setDescription('Caption battle against another member; the channel votes.')
    .addUserOption((option) =>
      option.setName('opponent').setDescription('Opponent member.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const t = translatorForInteraction(interaction);
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.bot || opponent.id === interaction.user.id) {
      await interaction.reply(v2Payload(t('bot.memeWar.pickOpponent'), { ephemeral: true }));
      return;
    }
    const theme = THEMES[Math.floor(secureRng() * THEMES.length)] as MessageKey;
    const message = await interaction.reply({
      ...v2Payload(
        t('bot.memeWar.battle', {
          user: String(interaction.user),
          opponent: String(opponent),
          theme: t(theme),
        }),
      ),
      fetchReply: true,
    });
    await message.react('1️⃣').catch(() => undefined);
    await message.react('2️⃣').catch(() => undefined);
  },
};

export default command;
