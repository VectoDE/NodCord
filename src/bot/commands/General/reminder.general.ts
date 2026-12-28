import { randomUUID } from 'node:crypto';

import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { addReminder } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Reminders are persisted in the database and rescheduled
 * at bot startup, so they survive restarts; overdue reminders are
 * delivered immediately after startup.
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
    const t = translatorForInteraction(interaction);
    const minutes = interaction.options.getInteger('minutes', true);
    const text = interaction.options.getString('text', true).trim();
    const dueAt = Math.floor((Date.now() + minutes * 60_000) / 1000);
    const user = interaction.user;
    addReminder(
      {
        id: `${user.id}:${Date.now()}:${randomUUID()}`,
        userId: user.id,
        text,
        dueAt: dueAt * 1000,
      },
      async (reminder) => {
        await user.send(v2Payload(t('bot.reminder.dm', { text: reminder.text })));
      },
    );
    await interaction.reply(
      v2Payload(t('bot.reminder.confirm', { due: `<t:${dueAt}:R>`, text }), {
        ephemeral: true,
      }),
    );
  },
};

export default reminderCommand;
