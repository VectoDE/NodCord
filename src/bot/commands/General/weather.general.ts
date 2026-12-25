import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { fetchWeather, weatherDescription } from '@/bot/services/guildFeatures.service';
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
    const place = interaction.options.getString('place', true).trim();
    await interaction.deferReply();
    const weather = await fetchWeather(place).catch(() => null);
    if (!weather) {
      await interaction.editReply(`🌦️ No weather found for **${place}**.`);
      return;
    }
    const embed = new EmbedBuilder()
      .setColor('Aqua')
      .setTitle(`🌦️ Weather in ${weather.place}${weather.country ? `, ${weather.country}` : ''}`)
      .addFields(
        { name: 'Conditions', value: weatherDescription(weather.weatherCode), inline: true },
        { name: 'Temperature', value: `${weather.temperatureC} °C`, inline: true },
        { name: 'Wind', value: `${weather.windKmh} km/h`, inline: true },
      )
      .setFooter({ text: 'Source: Open-Meteo' })
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
  },
};

export default command;
