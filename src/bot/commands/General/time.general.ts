import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

const timeCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('time')
    .setDescription('Show the current time, optionally in a time zone.')
    .addStringOption((option) =>
      option
        .setName('timezone')
        .setDescription('IANA time zone, e.g. Europe/Berlin or America/New_York.')
        .setRequired(false)
        .setMaxLength(64),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const timeZone = interaction.options.getString('timezone')?.trim() || 'UTC';
    const now = new Date();
    let formatted: string;
    try {
      formatted = new Intl.DateTimeFormat(t('bot.time.localeTag'), {
        timeZone,
        dateStyle: 'full',
        timeStyle: 'long',
      }).format(now);
    } catch {
      await interaction.reply(
        v2Payload(t('bot.time.unknownZone', { timeZone }), {
          ephemeral: true,
        }),
      );
      return;
    }
    const unix = Math.floor(now.getTime() / 1000);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.time.title'))
      .addFields(
        { name: timeZone, value: formatted },
        { name: t('bot.time.yourLocal'), value: `<t:${unix}:F> (<t:${unix}:R>)` },
      )
      .setTimestamp(now);
    await interaction.reply(v2Payload(card));
  },
};

export default timeCommand;
