import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

/**
 * In-memory reminders: they are delivered by DM while the bot keeps running
 * and are lost on restart. That limit is stated in the reply instead of
 * pretending the reminder is persisted.
 */
const MAX_MINUTES = 7 * 24 * 60;

const reminderCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('reminder')
    .setDescription('Set a reminder that the bot sends you by DM.')
    .addIntegerOption((option) =>
      option
        .setName('minutes')
        .setDescription('Minutes from now (1 to 10080, i.e. up to 7 days).')
        .setMinValue(1)
        .setMaxValue(MAX_MINUTES)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('text')
        .setDescription('What should I remind you about?')
        .setRequired(true)
        .setMaxLength(500),
    ),
  async execute(interaction) {
    const minutes = interaction.options.getInteger('minutes', true);
    const text = interaction.options.getString('text', true).trim();
    const dueAt = Math.floor((Date.now() + minutes * 60_000) / 1000);
    const user = interaction.user;
    const timer = setTimeout(() => {
      void user.send(v2Payload(`⏰ Reminder: ${text}`)).catch(() => undefined);
    }, minutes * 60_000);
    timer.unref();
    await interaction.reply(
      v2Payload(
        `⏰ I will remind you <t:${dueAt}:R> by DM: **${text}**\n` +
          'Note: reminders are kept in memory and are lost if the bot restarts.',
        { ephemeral: true },
      ),
    );
  },
};

export default reminderCommand;
