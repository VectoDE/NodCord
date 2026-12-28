import {
  ActionRowBuilder,
  ButtonBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  type MessageActionRowComponentBuilder,
} from 'discord.js';

import { secureRng } from '@/utils/secureRandom.util';

/**
 * Components V2 sending helpers.
 *
 * Every bot message goes through `v2Payload` / `v2EditPayload` so the
 * `MessageFlags.IsComponentsV2` flag (1 << 15) is always set and no
 * `content` / `embeds` fields leak into a V2 payload (Discord rejects those
 * once the flag is set). Limits follow the Discord component reference:
 * at most 40 components in total (nested ones count), at most 10 top-level
 * components and at most 4000 characters across all Text Display components.
 */
export const V2_MAX_COMPONENTS = 40;
export const V2_MAX_TOP_LEVEL_COMPONENTS = 10;
export const V2_MAX_TEXT_LENGTH = 4000;
export const V2_MAX_BUTTONS_PER_ROW = 5;
export const V2_MAX_SELECT_OPTIONS = 25;

const NAMED_COLORS: Record<string, number> = {
  blurple: 0x5865f2,
  green: 0x57f287,
  yellow: 0xfee75c,
  fuchsia: 0xeb459e,
  red: 0xed4245,
  white: 0xffffff,
  black: 0x000000,
  aqua: 0x1abc9c,
  blue: 0x3498db,
  orange: 0xe67e22,
  purple: 0x9b59b6,
  gold: 0xf1c40f,
  grey: 0x95a5a6,
  gray: 0x95a5a6,
  navy: 0x34495e,
  darkgreen: 0x1f8b4c,
  darkred: 0x992d22,
  darkblue: 0x206694,
  darkpurple: 0x71368a,
  darkorange: 0xa84300,
  darkgrey: 0x979c9f,
  darkgray: 0x979c9f,
  lightgrey: 0xbcc0c0,
  lightgray: 0xbcc0c0,
};

export interface V2CardField {
  name: string;
  value: string;
  inline?: boolean;
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1))}…`;
}

/**
 * Card builder that replaces the former embed builder call sites. It keeps
 * the familiar setter surface (title, description, fields, footer, colour,
 * thumbnail, image, author, timestamp) but renders a Components V2
 * Container with Text Display / Section / Media Gallery children.
 */
export class V2CardBuilder {
  private color: number | undefined;
  private title: string | undefined;
  private titleUrl: string | undefined;
  private description: string | undefined;
  private fields: V2CardField[] = [];
  private footerText: string | undefined;
  private timestamp: Date | undefined;
  private thumbnailUrl: string | undefined;
  private imageUrl: string | undefined;
  private authorName: string | undefined;

  setColor(color: number | string | null | undefined): this {
    if (color === null || color === undefined) {
      this.color = undefined;
    } else if (typeof color === 'number') {
      this.color = color;
    } else if (color === 'Random') {
      this.color = Math.floor(secureRng() * 0xffffff);
    } else {
      this.color = NAMED_COLORS[color.toLowerCase()] ?? 0x5865f2;
    }
    return this;
  }

  setTitle(title: string | null | undefined): this {
    this.title = title ?? undefined;
    return this;
  }

  setURL(url: string | null | undefined): this {
    this.titleUrl = url ?? undefined;
    return this;
  }

  setDescription(description: string | null | undefined): this {
    this.description = description ?? undefined;
    return this;
  }

  addFields(...fields: Array<V2CardField | V2CardField[]>): this {
    for (const field of fields) {
      if (Array.isArray(field)) this.fields.push(...field);
      else this.fields.push(field);
    }
    return this;
  }

  setFields(...fields: Array<V2CardField | V2CardField[]>): this {
    this.fields = [];
    return this.addFields(...fields);
  }

  setFooter(footer: { text: string } | string | null | undefined): this {
    this.footerText = typeof footer === 'string' ? footer : (footer?.text ?? undefined);
    return this;
  }

  setTimestamp(timestamp?: Date | number | null): this {
    this.timestamp = timestamp === null ? undefined : new Date(timestamp ?? Date.now());
    return this;
  }

  setThumbnail(url: string | null | undefined): this {
    this.thumbnailUrl = url ?? undefined;
    return this;
  }

  setImage(url: string | null | undefined): this {
    this.imageUrl = url ?? undefined;
    return this;
  }

  setAuthor(author: { name: string; iconURL?: string; url?: string } | null | undefined): this {
    this.authorName = author?.name;
    return this;
  }

  /** Plain-text rendering used inside the container's Text Displays. */
  toText(): string {
    const parts: string[] = [];
    if (this.authorName) parts.push(`-# ${this.authorName}`);
    if (this.title) {
      parts.push(this.titleUrl ? `## [${this.title}](${this.titleUrl})` : `## ${this.title}`);
    }
    if (this.description) parts.push(this.description);
    for (const field of this.fields) {
      parts.push(`**${field.name}**\n${field.value}`);
    }
    const footerParts: string[] = [];
    if (this.footerText) footerParts.push(this.footerText);
    if (this.timestamp) {
      footerParts.push(`<t:${Math.floor(this.timestamp.getTime() / 1000)}:f>`);
    }
    if (footerParts.length > 0) parts.push(`-# ${footerParts.join(' • ')}`);
    return truncate(parts.join('\n\n') || '​', V2_MAX_TEXT_LENGTH);
  }

  toContainer(
    actionRows: Array<ActionRowBuilder<MessageActionRowComponentBuilder>> = [],
  ): ContainerBuilder {
    const container = new ContainerBuilder();
    if (this.color !== undefined) container.setAccentColor(this.color);

    const text = new TextDisplayBuilder().setContent(this.toText());
    if (this.thumbnailUrl) {
      container.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(text)
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(this.thumbnailUrl)),
      );
    } else {
      container.addTextDisplayComponents(text);
    }

    if (this.imageUrl) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(false),
      );
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(this.imageUrl)),
      );
    }

    for (const row of actionRows) {
      container.addActionRowComponents(row);
    }

    return container;
  }
}

export interface V2AllowedMentions {
  parse?: Array<'users' | 'roles' | 'everyone'>;
  users?: string[];
  roles?: string[];
  repliedUser?: boolean;
}

export interface V2PayloadOptions {
  ephemeral?: boolean;
  actionRows?: Array<ActionRowBuilder<MessageActionRowComponentBuilder>>;
  allowedMentions?: V2AllowedMentions;
}

export interface V2MessagePayload {
  components: ContainerBuilder[];
  flags: MessageFlags.IsComponentsV2;
  allowedMentions?: V2AllowedMentions;
}

export interface V2EphemeralMessagePayload {
  components: ContainerBuilder[];
  flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
  allowedMentions?: V2AllowedMentions;
}

export interface V2EditMessagePayload extends V2MessagePayload {
  content: null;
  embeds: [];
}

function toContainer(
  input: string | V2CardBuilder | ContainerBuilder,
  actionRows: V2PayloadOptions['actionRows'],
): ContainerBuilder {
  if (input instanceof ContainerBuilder) {
    for (const row of actionRows ?? []) input.addActionRowComponents(row);
    return input;
  }
  const card = typeof input === 'string' ? new V2CardBuilder().setDescription(input) : input;
  return card.toContainer(actionRows ?? []);
}

/**
 * Payload for `reply`, `send` and `followUp`. The overloads keep the
 * ephemeral flag combination typed for interaction replies.
 */
/* eslint-disable no-redeclare -- TypeScript function overloads */
export function v2Payload(
  input: string | V2CardBuilder | ContainerBuilder,
  options: V2PayloadOptions & { ephemeral: boolean },
): V2EphemeralMessagePayload;
export function v2Payload(
  input: string | V2CardBuilder | ContainerBuilder,
  options?: V2PayloadOptions & { ephemeral?: false },
): V2MessagePayload;
export function v2Payload(
  input: string | V2CardBuilder | ContainerBuilder,
  options: V2PayloadOptions = {},
): V2MessagePayload | V2EphemeralMessagePayload {
  /* eslint-enable no-redeclare */
  const container = toContainer(input, options.actionRows);
  validateV2Components([container.toJSON()]);
  return {
    components: [container],
    flags: (options.ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2) as MessageFlags.IsComponentsV2,
    ...(options.allowedMentions ? { allowedMentions: options.allowedMentions } : {}),
  };
}

/**
 * Payload for editing an existing message (`editReply`, `update`,
 * `message.edit`). Opting an existing message into Components V2 requires
 * explicitly clearing `content` and `embeds`.
 */
export function v2EditPayload(
  input: string | V2CardBuilder | ContainerBuilder,
  options: Omit<V2PayloadOptions, 'ephemeral'> = {},
): V2EditMessagePayload {
  return {
    ...v2Payload(input, options),
    content: null,
    embeds: [],
  };
}

interface ComponentJson {
  type?: number;
  content?: string;
  components?: ComponentJson[];
  options?: unknown[];
  accessory?: ComponentJson;
  items?: unknown[];
}

/**
 * Validates a serialised component tree against the Discord limits.
 * Throws a RangeError describing the first violated limit.
 */
export function validateV2Components(components: unknown[]): void {
  if (components.length > V2_MAX_TOP_LEVEL_COMPONENTS) {
    throw new RangeError(
      `Components V2 messages allow at most ${V2_MAX_TOP_LEVEL_COMPONENTS} top-level components, got ${components.length}.`,
    );
  }

  let total = 0;
  let textLength = 0;

  const visit = (node: ComponentJson): void => {
    total += 1;
    if (node.type === 10 && typeof node.content === 'string') {
      textLength += node.content.length;
    }
    if (node.type === 1 && Array.isArray(node.components)) {
      const buttons = node.components.filter((child) => child.type === 2).length;
      if (buttons > V2_MAX_BUTTONS_PER_ROW) {
        throw new RangeError(
          `An action row holds at most ${V2_MAX_BUTTONS_PER_ROW} buttons, got ${buttons}.`,
        );
      }
      for (const child of node.components) {
        if (Array.isArray(child.options) && child.options.length > V2_MAX_SELECT_OPTIONS) {
          throw new RangeError(
            `A select menu holds at most ${V2_MAX_SELECT_OPTIONS} options, got ${child.options.length}.`,
          );
        }
      }
    }
    if (node.accessory) visit(node.accessory);
    for (const child of node.components ?? []) visit(child);
  };

  for (const component of components) visit(component as ComponentJson);

  if (total > V2_MAX_COMPONENTS) {
    throw new RangeError(
      `Components V2 messages allow at most ${V2_MAX_COMPONENTS} components in total, got ${total}.`,
    );
  }
  if (textLength > V2_MAX_TEXT_LENGTH) {
    throw new RangeError(
      `Text Display content allows at most ${V2_MAX_TEXT_LENGTH} characters in total, got ${textLength}.`,
    );
  }
}

export { ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder };
