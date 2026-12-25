import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload } from '@/bot/components/v2';

import { fetchWeather, weatherDescription } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/** Current weather via Open-Meteo (no API key). */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('weather')
    .setDescription('Show the current weather for a place.')
    .addStringOption((option) =>
      option
        .setName('place')
        .setDescription('City or place name.')
        .setRequired(true)
        .setMaxLength(100),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const place = interaction.options.getString('place', true).trim();
    await interaction.deferReply();
    const weather = await fetchWeather(place).catch(() => null);
    if (!weather) {
      await interaction.editReply(v2EditPayload(t('bot.weather.notFound', { place })));
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Aqua')
      .setTitle(
        t('bot.weather.title', {
          place: weather.country ? `${weather.place}, ${weather.country}` : weather.place,
        }),
      )
      .addFields(
        {
          name: t('bot.weather.conditions'),
          value: weatherDescription(weather.weatherCode),
          inline: true,
        },
        { name: t('bot.weather.temperature'), value: `${weather.temperatureC} °C`, inline: true },
        { name: t('bot.weather.wind'), value: `${weather.windKmh} km/h`, inline: true },
      )
      .setFooter({ text: t('bot.weather.source') })
      .setTimestamp();
    await interaction.editReply(v2EditPayload(card));
  },
};

export default command;
