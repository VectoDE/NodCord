import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom, requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const QUESTIONS: Array<[string, string]> = [
  ['always whisper', 'always shout'],
  ['live without music', 'live without films and series'],
  ['explore deep space', 'explore the deep ocean'],
  ['have unlimited battery on every device', 'have unlimited fast internet everywhere'],
  ['always arrive 10 minutes early', 'always arrive exactly on time'],
  ['fight one horse-sized duck', 'fight a hundred duck-sized horses'],
];

const wouldYouRatherCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('would-you-rather')
    .setDescription('Post a would-you-rather question. Vote with reactions.'),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const [first, second] = pickRandom(QUESTIONS);
    const card = new V2CardBuilder()
      .setColor('Purple')
      .setTitle('🤔 Would you rather…')
      .setDescription(`🅰️ ${first}\n\n🅱️ ${second}`)
      .setFooter({ text: 'Vote with the reactions below.' })
      .setTimestamp();
    const message = await interaction.reply({ ...v2Payload(card), fetchReply: true });
    await message.react('🅰️').catch(() => undefined);
    await message.react('🅱️').catch(() => undefined);
  },
};

export default wouldYouRatherCommand;
