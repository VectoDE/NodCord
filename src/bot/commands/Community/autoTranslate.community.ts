import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { getAutoTranslate, setAutoTranslate } from '@/bot/services/guildFeatures.service';
import { LANGUAGE_CHOICES } from '@/bot/commands/Community/translator.community';
import { isTranslationConfigured } from '@/services/translation.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Per-member auto-translate preference. When set (and the operator's own
 * LibreTranslate server is configured), the bot posts a translation under
 * the member's messages. Consent rules of `/translate` apply unchanged:
 * members opt in for their own messages only.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('auto-translate')
    .setDescription('Automatically translate your own messages in this server.')
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Translate your messages into a language.')
        .addStringOption((option) =>
          option
            .setName('language')
            .setDescription('Target language.')
            .setRequired(true)
            .addChoices(...LANGUAGE_CHOICES),
        ),
    )
    .addSubcommand((sub) => sub.setName('off').setDescription('Stop auto-translating.'))
    .addSubcommand((sub) => sub.setName('status').setDescription('Show your setting.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'set') {
      if (!isTranslationConfigured()) {
        await interaction.reply(
          v2Payload(t('bot.autoTranslate.notConfigured'), { ephemeral: true }),
        );
        return;
      }
      const language = interaction.options.getString('language', true);
      setAutoTranslate(guildId, interaction.user.id, language);
      await interaction.reply(
        v2Payload(t('bot.autoTranslate.set', { language }), { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'off') {
      setAutoTranslate(guildId, interaction.user.id, null);
      await interaction.reply(v2Payload(t('bot.autoTranslate.off'), { ephemeral: true }));
      return;
    }
    const current = getAutoTranslate(guildId, interaction.user.id);
    await interaction.reply(
      v2Payload(
        current
          ? t('bot.autoTranslate.statusOn', { language: current })
          : t('bot.autoTranslate.off'),
        { ephemeral: true },
      ),
    );
  },
};

export default command;
