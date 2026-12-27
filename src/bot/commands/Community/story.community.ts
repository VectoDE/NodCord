import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const HERO_KEYS: MessageKey[] = [
  'bot.story.hero.1',
  'bot.story.hero.2',
  'bot.story.hero.3',
  'bot.story.hero.4',
  'bot.story.hero.5',
];
const PLACE_KEYS: MessageKey[] = [
  'bot.story.place.1',
  'bot.story.place.2',
  'bot.story.place.3',
  'bot.story.place.4',
  'bot.story.place.5',
];
const TWIST_KEYS: MessageKey[] = [
  'bot.story.twist.1',
  'bot.story.twist.2',
  'bot.story.twist.3',
  'bot.story.twist.4',
  'bot.story.twist.5',
];

const storyCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('story')
    .setDescription('Get a random story prompt to write or roleplay together.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const prompt = t('bot.story.prompt', {
      hero: t(pickRandom(HERO_KEYS)),
      place: t(pickRandom(PLACE_KEYS)),
      twist: t(pickRandom(TWIST_KEYS)),
    });
    const card = new V2CardBuilder()
      .setColor('Purple')
      .setTitle(t('bot.story.title'))
      .setDescription(prompt)
      .setFooter({ text: t('bot.story.footer') })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default storyCommand;
