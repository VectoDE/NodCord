import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom, requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const QUESTIONS: Array<[MessageKey, MessageKey]> = [
  ['bot.wouldYouRather.q1a', 'bot.wouldYouRather.q1b'],
  ['bot.wouldYouRather.q2a', 'bot.wouldYouRather.q2b'],
  ['bot.wouldYouRather.q3a', 'bot.wouldYouRather.q3b'],
  ['bot.wouldYouRather.q4a', 'bot.wouldYouRather.q4b'],
  ['bot.wouldYouRather.q5a', 'bot.wouldYouRather.q5b'],
  ['bot.wouldYouRather.q6a', 'bot.wouldYouRather.q6b'],
];

const wouldYouRatherCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('would-you-rather')
    .setDescription('Post a would-you-rather question. Vote with reactions.'),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const t = translatorForInteraction(interaction);
    const [first, second] = pickRandom(QUESTIONS);
    const card = new V2CardBuilder()
      .setColor('Purple')
      .setTitle(t('bot.wouldYouRather.title'))
      .setDescription(`🅰️ ${t(first)}\n\n🅱️ ${t(second)}`)
      .setFooter({ text: t('bot.wouldYouRather.footer') })
      .setTimestamp();
    const message = await interaction.reply({ ...v2Payload(card), fetchReply: true });
    await message.react('🅰️').catch(() => undefined);
    await message.react('🅱️').catch(() => undefined);
  },
};

export default wouldYouRatherCommand;
