import { Events, type ModalSubmitInteraction } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { handleSetupModal } from '@/bot/commands/General/setup.general';
import type { BotEventModule } from '@/bot/types';

export const CARD_BUILDER_MODAL_ID = 'card-builder.modal';

export const TITLE_MAX_LENGTH = 256;
export const DESCRIPTION_MAX_LENGTH = 4096;

export interface CardBuilderFields {
  title: string;
  description: string;
  color: string;
  image?: string;
  thumbnail?: string;
}

export interface CardBuilderResult {
  card?: V2CardBuilder;
  error?: string;
}

export function parseHexColor(input: string): number | null {
  const match = input.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!match?.[1]) return null;
  return Number.parseInt(match[1], 16);
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildCardFromModal(fields: CardBuilderFields): CardBuilderResult {
  const color = parseHexColor(fields.color);
  if (color === null) {
    return { error: 'The colour must be a hex value like `#5865f2`.' };
  }

  const title = fields.title.trim();
  const description = fields.description.trim();
  if (title.length === 0 || description.length === 0) {
    return { error: 'Title and description must not be empty.' };
  }

  const card = new V2CardBuilder()
    .setColor(color)
    .setTitle(title.slice(0, TITLE_MAX_LENGTH))
    .setDescription(description.slice(0, DESCRIPTION_MAX_LENGTH));

  if (fields.image && isHttpUrl(fields.image)) {
    card.setImage(fields.image);
  }

  if (fields.thumbnail && isHttpUrl(fields.thumbnail)) {
    card.setThumbnail(fields.thumbnail);
  }

  return { card };
}

function readFields(interaction: ModalSubmitInteraction): CardBuilderFields {
  const image = interaction.fields.getTextInputValue('image') || undefined;
  const thumbnail = interaction.fields.getTextInputValue('thumbnail') || undefined;
  return {
    title: interaction.fields.getTextInputValue('title'),
    description: interaction.fields.getTextInputValue('description'),
    color: interaction.fields.getTextInputValue('color'),
    ...(image ? { image } : {}),
    ...(thumbnail ? { thumbnail } : {}),
  };
}

const modalSubmitEvent: BotEventModule<'interactionCreate'> = {
  name: Events.InteractionCreate,
  async execute(_client, interaction) {
    if (!interaction.isModalSubmit()) return;
    if (await handleSetupModal(interaction)) return;
    if (interaction.customId === 'modals.feedback') {
      const subject = interaction.fields.getTextInputValue('subject');
      await interaction.reply(
        v2Payload(
          `📨 Thanks for your feedback about “${subject.slice(0, 100)}”! The team can also be reached with \`/feedback\`.`,
          { ephemeral: true },
        ),
      );
      return;
    }
    if (interaction.customId !== CARD_BUILDER_MODAL_ID) return;

    const result = buildCardFromModal(readFields(interaction));

    if (!result.card) {
      await interaction.reply(
        v2Payload(result.error ?? 'The card could not be built.', { ephemeral: true }),
      );
      return;
    }

    await interaction.reply(v2Payload(result.card, { ephemeral: true }));
  },
};

export default modalSubmitEvent;
