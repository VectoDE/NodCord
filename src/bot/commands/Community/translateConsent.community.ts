import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import logger from '@/services/logger.service';
import {
  TRANSLATION_CONSENT_VERSION,
  prismaTranslationConsentStore,
  type TranslationConsentStore,
} from '@/services/translationConsent.service';

import { translatorForInteraction } from '@/i18n';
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
      const t = translatorForInteraction(interaction);
      const userId = interaction.user.id;
      const subcommand = interaction.options.getSubcommand(true);

      try {
        if (subcommand === 'revoke') {
          const removed = await store.revoke(userId);
          await interaction.reply(
            v2Payload(
              removed ? t('bot.translateConsent.revoked') : t('bot.translateConsent.noneActive'),
              { ephemeral: true },
            ),
          );
          return;
        }

        const agreed = await store.hasConsent(userId, TRANSLATION_CONSENT_VERSION);
        await interaction.reply(
          v2Payload(
            agreed ? t('bot.translateConsent.agreed') : t('bot.translateConsent.notAgreed'),
            { ephemeral: true },
          ),
        );
      } catch (error) {
        logger.warn('[BOT] /translate-consent failed', {
          subcommand,
          error: error instanceof Error ? error.name : 'unknown',
        });
        await interaction.reply(
          v2Payload(t('bot.translateConsent.failed'), {
            ephemeral: true,
          }),
        );
      }
    },
  };
}

const translateConsentCommand = createTranslateConsentCommand(prismaTranslationConsentStore);

export default translateConsentCommand;
