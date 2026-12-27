import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
  SlashCommandBuilder,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
} from 'discord.js';

import { V2CardBuilder, v2EditPayload, v2Payload } from '@/bot/components/v2';

import logger from '@/services/logger.service';
import {
  MAX_TEXT_LENGTH,
  TRANSLATION_SERVICE_NAME,
  TranslationFailedError,
  TranslationNotConfiguredError,
  isTranslationConfigured,
  translateText,
  type TranslationResult,
} from '@/services/translation.service';
import {
  TRANSLATION_CONSENT_VERSION,
  UserCooldown,
  prismaTranslationConsentStore,
  type TranslationConsentStore,
} from '@/services/translationConsent.service';

import { createTranslator, translatorForInteraction, type Translator } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Target languages in the ISO codes LibreTranslate returns from
 * GET /languages since the upstream LibreTranslate language-code change (April 2025), including `zh-Hans`,
 * `zh-Hant`, `pt-BR`. Older versions only know `zh`, `zt` and `pb`:
 * translateText retries once with the legacy code on HTTP 400.
 * Which languages are actually available depends on the server's
 * installed models (see docs.libretranslate.com/guides/supported_languages/).
 * At most 25 Discord choices.
 */
export const LANGUAGE_CHOICES = [
  { name: 'English', value: 'en' },
  { name: 'German', value: 'de' },
  { name: 'French', value: 'fr' },
  { name: 'Spanish', value: 'es' },
  { name: 'Italian', value: 'it' },
  { name: 'Portuguese', value: 'pt' },
  { name: 'Portuguese (Brazil)', value: 'pt-BR' },
  { name: 'Dutch', value: 'nl' },
  { name: 'Polish', value: 'pl' },
  { name: 'Czech', value: 'cs' },
  { name: 'Danish', value: 'da' },
  { name: 'Swedish', value: 'sv' },
  { name: 'Finnish', value: 'fi' },
  { name: 'Greek', value: 'el' },
  { name: 'Hungarian', value: 'hu' },
  { name: 'Romanian', value: 'ro' },
  { name: 'Russian', value: 'ru' },
  { name: 'Ukrainian', value: 'uk' },
  { name: 'Turkish', value: 'tr' },
  { name: 'Arabic', value: 'ar' },
  { name: 'Hindi', value: 'hi' },
  { name: 'Japanese', value: 'ja' },
  { name: 'Korean', value: 'ko' },
  { name: 'Chinese (Simplified)', value: 'zh-Hans' },
  { name: 'Chinese (Traditional)', value: 'zh-Hant' },
] as const;

export const TRANSLATE_COOLDOWN_MS = 10_000;
export const CONSENT_TIMEOUT_MS = 120_000;

export const CONSENT_ACCEPT_ID = 'translate-consent:accept';
export const CONSENT_DECLINE_ID = 'translate-consent:decline';

export const TRANSLATION_FOOTER = `Translated via this bot's own ${TRANSLATION_SERVICE_NAME} server.`;

export const NOT_CONFIGURED_MESSAGE = 'Translation is not configured on this bot.';

export const CONSENT_NOTICE = [
  '**Before your first translation**',
  `Your text is sent to the ${TRANSLATION_SERVICE_NAME} server that the operator of this bot runs, translated there and shown here. It is not passed on to any other translation service.`,
  'What is transferred: the text you enter and the target language. Your Discord ID is not sent to the translation server.',
  'What is stored: the bot does not store the text. It stores only that you agreed (your Discord ID, time, notice version). After you withdraw, this record and the time of withdrawal are kept as proof for a limited time and then deleted.',
  'You can withdraw at any time with `/translate-consent revoke`. Details are in the privacy policy of this bot’s operator.',
].join('\n\n');

export interface TranslateDeps {
  consentStore: TranslationConsentStore;
  translate: (text: string, target: string) => Promise<TranslationResult>;
  isConfigured: () => boolean;
  cooldown: UserCooldown;
  consentTimeoutMs: number;
}

function buildData() {
  return new SlashCommandBuilder()
    .setName('translate')
    .setDescription(
      `Translate text with the bot's own ${TRANSLATION_SERVICE_NAME} server (asks for consent first).`,
    )
    .addStringOption((option) =>
      option
        .setName('text')
        .setDescription('What should be translated?')
        .setRequired(true)
        .setMaxLength(MAX_TEXT_LENGTH),
    )
    .addStringOption((option) =>
      option
        .setName('to')
        .setDescription('Target language')
        .setRequired(true)
        .addChoices(...LANGUAGE_CHOICES),
    )
    .addBooleanOption((option) =>
      option.setName('hidden').setDescription('Should the response be hidden?').setRequired(false),
    );
}

function consentButtons(t: Translator) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(CONSENT_ACCEPT_ID)
      .setLabel(t('bot.translate.agree'))
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(CONSENT_DECLINE_ID)
      .setLabel(t('bot.translate.decline'))
      .setStyle(ButtonStyle.Secondary),
  );
}

export function buildResultCard(
  original: string,
  translated: string,
  t: Translator = createTranslator('en'),
): V2CardBuilder {
  return new V2CardBuilder()
    .setTitle(t('bot.translate.resultTitle'))
    .addFields(
      { name: t('bot.translate.original'), value: original.substring(0, 1024) || '-' },
      { name: t('bot.translate.translated'), value: translated.substring(0, 1024) || '-' },
    )
    .setFooter({ text: t('bot.translate.footer', { service: TRANSLATION_SERVICE_NAME }) });
}

/**
 * Loggt nur Name und ggf. HTTP-Status des Fehlers, nie die Meldung: die kann
 * Serverantworten oder Konfigurationsteile enthalten. Der API-Key wird nie
 * geloggt.
 */
function logFailure(error: unknown): void {
  const name = error instanceof Error ? error.name : 'unknown';
  const status = (error as { status?: unknown } | null | undefined)?.status;
  logger.warn('[BOT] /translate failed', {
    error: name,
    ...(typeof status === 'number' ? { status } : {}),
  });
}

function failureMessage(error: unknown, t: Translator): string {
  if (error instanceof TranslationNotConfiguredError) return t('bot.translate.notConfigured');
  if (error instanceof TranslationFailedError && error.status === 400) {
    return t('bot.translate.unsupported');
  }
  return t('bot.translate.failed');
}

/**
 * Obtains consent. Returns true when translation is allowed. The prompt
 * is always ephemeral; the actual answer then follows as a followUp.
 */
async function ensureConsent(
  interaction: ChatInputCommandInteraction,
  deps: TranslateDeps,
): Promise<'granted' | 'already' | 'denied'> {
  const t = translatorForInteraction(interaction);
  const userId = interaction.user.id;
  if (await deps.consentStore.hasConsent(userId, TRANSLATION_CONSENT_VERSION)) return 'already';

  await interaction.reply(
    v2Payload(t('bot.translate.consentNotice', { service: TRANSLATION_SERVICE_NAME }), {
      actionRows: [consentButtons(t)],
      ephemeral: true,
    }),
  );
  const prompt = await interaction.fetchReply();

  let choice: ButtonInteraction;
  try {
    choice = await prompt.awaitMessageComponent({
      componentType: ComponentType.Button,
      filter: (button) => button.user.id === userId,
      time: deps.consentTimeoutMs,
    });
  } catch {
    await interaction.editReply(v2EditPayload(t('bot.translate.noAnswer')));
    return 'denied';
  }

  if (choice.customId !== CONSENT_ACCEPT_ID) {
    await choice.update(v2EditPayload(t('bot.translate.declined')));
    return 'denied';
  }

  await deps.consentStore.grant(userId, TRANSLATION_CONSENT_VERSION);
  await choice.update(v2EditPayload(t('bot.translate.consentSaved')));
  return 'granted';
}

export function createTranslateCommand(deps: TranslateDeps): SlashCommandModule {
  return {
    data: buildData(),
    async execute(interaction) {
      const t = translatorForInteraction(interaction);
      const text = interaction.options.getString('text', true);
      const language = interaction.options.getString('to', true);
      const hidden = interaction.options.getBoolean('hidden') ?? false;
      const userId = interaction.user.id;

      if (!deps.isConfigured()) {
        await interaction.reply(v2Payload(t('bot.translate.notConfigured'), { ephemeral: true }));
        return;
      }

      if (text.length > MAX_TEXT_LENGTH) {
        await interaction.reply(
          v2Payload(t('bot.translate.tooLong', { max: MAX_TEXT_LENGTH }), { ephemeral: true }),
        );
        return;
      }

      const waitMs = deps.cooldown.remaining(userId);
      if (waitMs > 0) {
        await interaction.reply(
          v2Payload(t('bot.translate.cooldown', { seconds: Math.ceil(waitMs / 1000) }), {
            ephemeral: true,
          }),
        );
        return;
      }

      let consent: 'granted' | 'already' | 'denied';
      try {
        consent = await ensureConsent(interaction, deps);
      } catch (error) {
        logFailure(error);
        const content = t('bot.translate.consentCheckFailed');
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp(v2Payload(content, { ephemeral: true }));
        } else {
          await interaction.reply(v2Payload(content, { ephemeral: true }));
        }
        return;
      }
      if (consent === 'denied') return;

      // After the prompt there is already an (ephemeral) reply, hence followUp.
      const viaFollowUp = consent === 'granted';
      if (!viaFollowUp) {
        await interaction.deferReply(hidden ? { flags: MessageFlags.Ephemeral } : {});
      }

      const send = async (input: string | V2CardBuilder) => {
        if (viaFollowUp) {
          await interaction.followUp(v2Payload(input, { ephemeral: hidden }));
        } else {
          await interaction.editReply(v2EditPayload(input));
        }
      };

      deps.cooldown.start(userId);
      try {
        const { text: translated } = await deps.translate(text, language);
        await send(buildResultCard(text, translated, t));
      } catch (error) {
        logFailure(error);
        await send(failureMessage(error, t));
      }
    },
  };
}

const translateCommand = createTranslateCommand({
  consentStore: prismaTranslationConsentStore,
  translate: (text, target) => translateText(text, target),
  isConfigured: () => isTranslationConfigured(),
  cooldown: new UserCooldown(TRANSLATE_COOLDOWN_MS),
  consentTimeoutMs: CONSENT_TIMEOUT_MS,
});

export default translateCommand;
