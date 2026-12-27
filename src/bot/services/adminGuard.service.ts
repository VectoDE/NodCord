import { createHash } from 'crypto';

import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  PermissionFlagsBits,
} from 'discord.js';

import type { ChatInputCommandInteraction } from 'discord.js';

import { v2EditPayload, v2Payload } from '@/bot/components/v2';
import { createTranslator, resolveLocale } from '@/i18n';

import logger from '@/services/logger.service';

import { settingBoolean, settingNumber, settingString } from './botConfig.service';

/**
 * Shared safety layer for dangerous / administrative commands (issue #170):
 * secret redaction, per-user rate limits, guild-admin checks, explicit
 * confirmation for destructive actions and audit logging.
 *
 * Design rules:
 * - Fail closed: a missing ownerId setting or a disabled database gate means "no".
 * - Secrets never reach Discord, the audit trail or the log files in plain
 *   text; everything user-visible passes through redactSecrets().
 * - Audit entries go to the structured logger, an in-memory ring buffer
 *   (readable via /logs), the database `log` table when available, and an
 *   optional Discord audit channel: the per-guild `logChannelId` setup
 *   setting in the database (set via /logging or /setup, #172), falling
 *   back to the `adminAuditChannelId` bot setting.
 *   Audit failures never block the command, but they are logged.
 */

const REDACTED = '[redacted]';

/** Removes credentials and tokens from text before it is shown or logged. */
export function redactSecrets(text: string): string {
  return text
    .replace(/https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/\S+/gi, REDACTED)
    .replace(/\b(?:mysql|postgres(?:ql)?|mongodb(?:\+srv)?|redis|amqp):\/\/\S+/gi, REDACTED)
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+/gi, `Bearer ${REDACTED}`)
    .replace(
      /\b(token|password|passwd|secret|api[_-]?key|authorization|cookie)\b(\s*[:=]\s*|\s+)("[^"]*"|'[^']*'|\S+)/gi,
      `$1$2${REDACTED}`,
    )
    .replace(/\b[A-Za-z0-9_-]{24}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,}\b/g, REDACTED)
    .replace(/\bsk-[A-Za-z0-9_-]{16,}\b/g, REDACTED)
    .replace(/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, REDACTED)
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, REDACTED);
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1))}…`;
}

/** Short fingerprint so audit entries can reference input without storing it. */
export function hashForAudit(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

/** Database feature gates for the most dangerous features (#203). */
export function isFeatureEnabled(key: string): boolean {
  return settingBoolean(key);
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

/** Fixed-window in-memory rate limiter, keyed by caller-chosen scope. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  check(key: string, limit: number, windowMs: number, now: number = Date.now()): RateLimitResult {
    const recent = (this.hits.get(key) ?? []).filter((at) => now - at < windowMs);
    if (recent.length >= limit) {
      const oldest = recent[0] ?? now;
      this.hits.set(key, recent);
      return { allowed: false, retryAfterMs: Math.max(0, windowMs - (now - oldest)) };
    }
    recent.push(now);
    this.hits.set(key, recent);
    return { allowed: true, retryAfterMs: 0 };
  }

  reset(): void {
    this.hits.clear();
  }
}

export const adminRateLimiter = new RateLimiter();

/**
 * Enforces a rate limit for an administrative command. Replies ephemerally
 * and returns false when the caller has to wait.
 */
export async function enforceRateLimit(
  interaction: ChatInputCommandInteraction,
  command: string,
  limit: number,
  windowMs: number,
  scope: 'user' | 'guild' = 'user',
): Promise<boolean> {
  const scopeId =
    scope === 'guild' ? (interaction.guildId ?? interaction.user.id) : interaction.user.id;
  const result = adminRateLimiter.check(`${command}:${scope}:${scopeId}`, limit, windowMs);
  if (result.allowed) return true;
  const seconds = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
  const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
  await interaction.reply(
    v2Payload(t('bot.admin.rateLimited', { command, seconds }), { ephemeral: true }),
  );
  return false;
}

/**
 * Guild-admin gate: server owner or Administrator permission. The bot owner
 * is deliberately NOT enough here — administrative commands act on a guild
 * and must be authorised by that guild.
 */
export async function requireGuildAdmin(
  interaction: ChatInputCommandInteraction,
  label: string,
): Promise<boolean> {
  const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
  if (!interaction.inGuild() || !interaction.guild) {
    await interaction.reply(v2Payload(t('bot.admin.guildOnly'), { ephemeral: true }));
    return false;
  }
  const isGuildOwner = interaction.guild.ownerId === interaction.user.id;
  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false;
  if (isGuildOwner || isAdmin) return true;
  await interaction.reply(
    v2Payload(t('bot.admin.permissionRequired', { action: label }), { ephemeral: true }),
  );
  return false;
}

export type HierarchyDenial = 'self' | 'bot' | 'guild-owner' | 'actor' | 'bot-hierarchy';

export interface MemberHierarchyInput {
  actorId: string;
  actorHighestPosition: number | null;
  actorIsGuildOwner: boolean;
  botId: string | null;
  botHighestPosition: number | null;
  guildOwnerId: string;
  targetId: string;
  /** Null when the target is not a guild member (for example a pre-emptive ban). */
  targetHighestPosition: number | null;
  allowSelf?: boolean | undefined;
}

/**
 * Pure role-hierarchy decision for member-targeting moderation commands.
 * Fails closed: unknown actor or bot positions deny the action whenever the
 * target is a guild member. The guild owner bypasses only the actor check,
 * never the bot check, and the guild owner can never be the target.
 */
export function memberHierarchyDenial(input: MemberHierarchyInput): HierarchyDenial | null {
  if (!input.allowSelf && input.targetId === input.actorId) return 'self';
  if (input.botId && input.targetId === input.botId) return 'bot';
  if (input.targetId === input.guildOwnerId && input.targetId !== input.actorId) {
    return 'guild-owner';
  }
  if (input.targetHighestPosition === null) return null;
  if (
    !input.actorIsGuildOwner &&
    (input.actorHighestPosition === null ||
      input.actorHighestPosition <= input.targetHighestPosition)
  ) {
    return 'actor';
  }
  if (
    input.botHighestPosition === null ||
    input.botHighestPosition <= input.targetHighestPosition
  ) {
    return 'bot-hierarchy';
  }
  return null;
}

/**
 * Enforces memberHierarchyDenial for an interaction and replies ephemerally
 * in the interaction locale when the target is protected. The target may be
 * null for users outside the guild; self, bot and guild-owner protection
 * still applies through the target id.
 */
export async function requireMemberHierarchy(
  interaction: ChatInputCommandInteraction,
  target: { id: string; roles?: { highest: { position: number } } } | null,
  targetId: string,
  targetLabel: string,
  options: { allowSelf?: boolean } = {},
): Promise<boolean> {
  const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
  if (!interaction.inGuild() || !interaction.guild) {
    await interaction.reply(v2Payload(t('bot.admin.guildOnly'), { ephemeral: true }));
    return false;
  }
  const actorIsGuildOwner = interaction.guild.ownerId === interaction.user.id;
  const member = interaction.member as { roles?: { highest?: { position: number } } } | null;
  let actorHighestPosition = member?.roles?.highest?.position ?? null;
  if (actorHighestPosition === null && !actorIsGuildOwner) {
    const fetched = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    actorHighestPosition = fetched?.roles.highest.position ?? null;
  }
  const denial = memberHierarchyDenial({
    actorId: interaction.user.id,
    actorHighestPosition,
    actorIsGuildOwner,
    botId: interaction.client.user?.id ?? null,
    botHighestPosition: interaction.guild.members.me?.roles.highest.position ?? null,
    guildOwnerId: interaction.guild.ownerId,
    targetId,
    targetHighestPosition: target?.roles?.highest.position ?? null,
    allowSelf: options.allowSelf,
  });
  if (!denial) return true;
  await interaction.reply(
    v2Payload(
      t('bot.admin.hierarchyDenied', {
        target: truncate(redactSecrets(targetLabel), 100),
      }),
      { ephemeral: true },
    ),
  );
  return false;
}

/**
 * Explicit confirmation for destructive actions. Sends an ephemeral prompt
 * with Confirm/Cancel buttons that only the invoking user can press.
 * Returns true after confirmation; the caller then reports the result with
 * interaction.editReply(). Cancel and timeout return false.
 */
export async function confirmDestructive(
  interaction: ChatInputCommandInteraction,
  prompt: string,
  confirmLabel?: string,
): Promise<boolean> {
  const t = createTranslator(resolveLocale(interaction.locale, interaction.guildLocale));
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('admin-confirm')
      .setLabel(confirmLabel ?? t('bot.admin.confirm'))
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId('admin-cancel')
      .setLabel(t('bot.admin.cancel'))
      .setStyle(ButtonStyle.Secondary),
  );
  const response = await interaction.reply(
    v2Payload(`${truncate(redactSecrets(prompt), 1800)}`, {
      ephemeral: true,
      actionRows: [row],
    }),
  );
  try {
    const confirmation = await response.awaitMessageComponent({
      componentType: ComponentType.Button,
      filter: (button) => button.user.id === interaction.user.id,
      time: settingNumber('adminConfirmTimeoutMs', 30_000, 1_000),
    });
    if (confirmation.customId !== 'admin-confirm') {
      await confirmation.update(v2EditPayload(t('bot.admin.cancelled')));
      return false;
    }
    await confirmation.update(v2EditPayload(t('bot.admin.confirmedWorking')));
    return true;
  } catch {
    await interaction
      .editReply(v2EditPayload(t('bot.admin.confirmTimedOut')))
      .catch(() => undefined);
    return false;
  }
}

export interface AuditEntry {
  at: string;
  action: string;
  userId: string;
  guildId: string | null;
  detail: string;
}

/** Operator-configurable audit buffer size, read at call time (#203). */
function auditBufferLimit(): number {
  return settingNumber('adminAuditBufferLimit', 200, 1);
}
const auditBuffer: AuditEntry[] = [];

/**
 * Resolves the Discord audit channel for a guild (#172): the per-guild
 * `logChannelId` setup setting stored in the database (written by
 * /logging, /setup and the dashboard), falling back to the global
 * `adminAuditChannelId` bot setting. Database failures fall back as
 * well, so auditing never blocks the command.
 */
export async function resolveAuditChannelId(guildId: string | null): Promise<string | undefined> {
  if (guildId) {
    try {
      const { default: repository } = await import('@/services/guildSettings.service');
      const settings = await repository.load(guildId);
      if (settings.logChannelId) return settings.logChannelId;
    } catch (error) {
      logger.error('[ADMIN-AUDIT] Failed to load guild log channel', { error });
    }
  }
  return settingString('adminAuditChannelId') || undefined;
}

export function getAuditTrail(limit = 20): AuditEntry[] {
  return auditBuffer.slice(-Math.max(0, limit));
}

export function clearAuditTrail(): void {
  auditBuffer.length = 0;
}

/**
 * Records an administrative action. The detail is redacted before it is
 * stored anywhere. Never throws: audit problems are logged, not fatal.
 */
export async function auditAdmin(
  interaction: ChatInputCommandInteraction,
  action: string,
  detail: string,
): Promise<void> {
  const entry: AuditEntry = {
    at: new Date().toISOString(),
    action,
    userId: interaction.user.id,
    guildId: interaction.guildId ?? null,
    detail: truncate(redactSecrets(detail), 500),
  };
  auditBuffer.push(entry);
  while (auditBuffer.length > auditBufferLimit()) auditBuffer.shift();
  logger.warn('[ADMIN-AUDIT]', { ...entry });

  try {
    const { default: prisma } = await import('@/services/prisma.service');
    await prisma.log.create({
      data: {
        message: `[ADMIN-AUDIT] ${action}: ${entry.detail}`,
        level: 'WARN',
        service: 'discord-bot-admin',
        metadata: {
          action,
          userId: entry.userId,
          guildId: entry.guildId,
          detail: entry.detail,
        },
      },
    });
  } catch (error) {
    logger.error('[ADMIN-AUDIT] Failed to persist audit entry', { error });
  }

  const channelId = await resolveAuditChannelId(entry.guildId);
  if (!channelId) return;
  try {
    const channel = await interaction.client.channels.fetch(channelId);
    if (channel?.isTextBased() && 'send' in channel) {
      await channel.send(
        `**${action}** by <@${entry.userId}>${entry.guildId ? ` in guild ${entry.guildId}` : ''}: ${entry.detail}`,
      );
    }
  } catch (error) {
    logger.error('[ADMIN-AUDIT] Failed to send audit entry to channel', { error });
  }
}
