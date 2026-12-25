import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import logger from '@/services/logger.service';
import {
  TRANSLATION_CONSENT_VERSION,
  prismaTranslationConsentStore,
  type TranslationConsentStore,
} from '@/services/translationConsent.service';

import type { SlashCommandModule } from '@/bot/types';

export function createTranslateConsentCommand(store: TranslationConsentStore): SlashCommandModule {
  return {
    data: new SlashCommandBuilder()
      .setName('translate-consent')
      .setDescription('Show or withdraw your consent for /translate.')
      .addSubcommand((sub) =>
        sub.setName('status').setDescription('Show whether you have agreed to /translate.'),
      )
      .addSubcommand((sub) =>
        sub.setName('revoke').setDescription('Withdraw your consent for /translate.'),
      ),
    async execute(interaction) {
      const userId = interaction.user.id;
      const subcommand = interaction.options.getSubcommand(true);

      try {
        if (subcommand === 'revoke') {
          const removed = await store.revoke(userId);
          await interaction.reply(
            v2Payload(
              removed
                ? 'Your consent for /translate is withdrawn. /translate will ask again before it sends anything. The record of your earlier consent and of the withdrawal is kept as proof for a limited time and then deleted (details in the privacy policy).'
                : 'There was no active consent for you. Nothing to withdraw.',
              { ephemeral: true },
            ),
          );
          return;
        }

        const agreed = await store.hasConsent(userId, TRANSLATION_CONSENT_VERSION);
        await interaction.reply(
          v2Payload(
            agreed
              ? 'You have agreed to /translate. Withdraw with `/translate-consent revoke`.'
              : 'You have not agreed to /translate. It will ask before the first translation.',
            { ephemeral: true },
          ),
        );
      } catch (error) {
        logger.warn('[BOT] /translate-consent failed', {
          subcommand,
          error: error instanceof Error ? error.name : 'unknown',
        });
        await interaction.reply(
          v2Payload('Your consent could not be read or changed. Please try again later.', {
            ephemeral: true,
          }),
        );
      }
    },
  };
}

const translateConsentCommand = createTranslateConsentCommand(prismaTranslationConsentStore);

export default translateConsentCommand;
