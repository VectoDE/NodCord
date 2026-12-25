import { EmbedBuilder, Events, type ModalSubmitInteraction } from 'discord.js';

import type { BotEventModule } from '@/bot/types';

export const EMBED_BUILDER_MODAL_ID = 'embed-builder.modal';

export const TITLE_MAX_LENGTH = 256;
export const DESCRIPTION_MAX_LENGTH = 4096;

export interface EmbedBuilderFields {
  title: string;
  description: string;
  color: string;
  image?: string;
  thumbnail?: string;
}

export interface EmbedBuilderResult {
  embed?: EmbedBuilder;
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

export function buildEmbedFromModal(fields: EmbedBuilderFields): EmbedBuilderResult {
  const color = parseHexColor(fields.color);
  if (color === null) {
    return { error: 'The colour must be a hex value like `#5865f2`.' };
  }

  const title = fields.title.trim();
  const description = fields.description.trim();
  if (title.length === 0 || description.length === 0) {
    return { error: 'Title and description must not be empty.' };
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title.slice(0, TITLE_MAX_LENGTH))
    .setDescription(description.slice(0, DESCRIPTION_MAX_LENGTH));

  if (fields.image && isHttpUrl(fields.image)) {
    embed.setImage(fields.image);
  }

  if (fields.thumbnail && isHttpUrl(fields.thumbnail)) {
    embed.setThumbnail(fields.thumbnail);
  }

  return { embed };
}

function readFields(interaction: ModalSubmitInteraction): EmbedBuilderFields {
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
    if (interaction.customId === 'modals.feedback') {
      const subject = interaction.fields.getTextInputValue('subject');
      await interaction.reply({
        content: `📨 Thanks for your feedback about “${subject.slice(0, 100)}”! The team can also be reached with \`/feedback\`.`,
        ephemeral: true,
      });
      return;
    }
    if (interaction.customId !== EMBED_BUILDER_MODAL_ID) return;

    const result = buildEmbedFromModal(readFields(interaction));

    if (!result.embed) {
      await interaction.reply({
        content: result.error ?? 'The embed could not be built.',
        ephemeral: true,
      });
      return;
    }

    await interaction.reply({ embeds: [result.embed], ephemeral: true });
  },
};

export default modalSubmitEvent;
