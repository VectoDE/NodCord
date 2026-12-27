import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';
import {
  AiServiceUnavailableError,
  createAiChat,
  fetchAiSession,
  type AiChatRequest,
} from '@/bot/services/aiChat.service';
import logger from '@/services/logger.service';
import { translatorForInteraction, type Translator } from '@/i18n';

const TRUNCATE_THRESHOLD = 3800;

const truncate = (value: string, limit = TRUNCATE_THRESHOLD): string => {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 3)}...`;
};

const formatHistory = (
  messages: Awaited<ReturnType<typeof fetchAiSession>>['messages'],
  t: Translator,
): string => {
  const recent = messages.slice(-4);
  return recent
    .map((message) => {
      const role =
        message.role === 'ASSISTANT' ? t('bot.aiChat.roleAssistant') : t('bot.aiChat.roleUser');
      return `**${role}**: ${truncate(message.content, 600)}`;
    })
    .join('\n\n');
};

const aiChatCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ai')
    .setDescription('Ask the NodCord AI assistant for help.')
    .addStringOption((option) =>
      option
        .setName('query')
        .setDescription('What should the AI answer?')
        .setMinLength(4)
        .setMaxLength(2_000)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('session')
        .setDescription('Optional session ID to continue a previous conversation.')
        .setRequired(false),
    )
    .addBooleanOption((option) =>
      option
        .setName('public')
        .setDescription('Share the AI response publicly (default: private).')
        .setRequired(false),
    )
    .addBooleanOption((option) =>
      option
        .setName('history')
        .setDescription('Include a short history excerpt in the reply.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const query = interaction.options.getString('query', true).trim();
    const sessionOption = interaction.options.getString('session') ?? undefined;
    const isPublic = interaction.options.getBoolean('public') ?? false;
    const includeHistory = interaction.options.getBoolean('history') ?? false;

    await interaction.deferReply({ ephemeral: !isPublic });

    try {
      const payload: AiChatRequest = {
        prompt: query,
        userId: interaction.user.id,
        referenceId: interaction.id,
        metadata: {
          requestedByTag: interaction.user.tag,
          requestedById: interaction.user.id,
        },
      };

      if (sessionOption) payload.sessionId = sessionOption;
      if (interaction.guildId) payload.guildId = interaction.guildId;
      if (interaction.channelId) payload.channelId = interaction.channelId;

      const response = await createAiChat(payload);

      const assistantMessage = response.messages.find((msg) => msg.role === 'ASSISTANT');
      const answer = assistantMessage?.content
        ? truncate(assistantMessage.content)
        : t('bot.aiChat.noAnswer');

      const card = new V2CardBuilder()
        .setColor(0x5865f2)
        .setAuthor({
          name: t('bot.aiChat.author'),
        })
        .setDescription(answer)
        .addFields(
          { name: t('bot.aiChat.sessionId'), value: `\`${response.session.id}\`` },
          {
            name: t('bot.aiChat.provider'),
            value: response.provider ?? t('bot.common.unknown'),
            inline: true,
          },
          {
            name: t('bot.aiChat.latency'),
            value: t('bot.aiChat.latencyValue', { ms: response.latencyMs.toLocaleString() }),
            inline: true,
          },
        )
        .setFooter({ text: t('bot.aiChat.footer') })
        .setTimestamp(new Date(response.session.updatedAt));

      if (response.usage) {
        const total =
          response.usage.totalTokens ??
          (response.usage.promptTokens ?? 0) + (response.usage.completionTokens ?? 0);
        card.addFields({
          name: t('bot.aiChat.tokenUsage'),
          value: t('bot.aiChat.tokenUsageValue', {
            prompt: response.usage.promptTokens ?? '—',
            completion: response.usage.completionTokens ?? '—',
            total: total ?? '—',
          }),
          inline: false,
        });
      }

      if (includeHistory) {
        try {
          const session = await fetchAiSession(response.session.id);
          card.addFields({
            name: t('bot.aiChat.recentHistory'),
            value: formatHistory(session.messages, t),
          });
        } catch (historyError) {
          logger.warn('[AI] Failed to load session history', { error: historyError });
        }
      }

      await interaction.editReply(v2EditPayload(card));
    } catch (error) {
      if (error instanceof AiServiceUnavailableError) {
        await interaction.editReply(v2EditPayload(`${error.message}`));
        return;
      }

      const message = error instanceof Error ? error.message : t('bot.aiChat.unknownError');
      logger.error('[AI] Command failed', { error: message });
      await interaction.editReply(v2EditPayload(t('bot.aiChat.failed', { details: message })));
    }
  },
};

export default aiChatCommand;
