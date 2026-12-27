import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  hashForAudit,
  isFeatureEnabled,
  redactSecrets,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';
import prisma from '@/services/prisma.service';

/**
 * /database — bot-owner database inspection.
 * - status: connectivity check with latency
 * - counts: row counts of a fixed allowlist of models
 * - query: single read-only SELECT, database-gated (databaseQueryEnabled=true in the bot settings),
 *   confirmed, rate-limited, row-capped and redacted. Writes are rejected
 *   by the validator before anything reaches the database.
 */

const COUNT_MODELS = ['user', 'tenant', 'apiKey', 'log', 'warn', 'ticket', 'bug'] as const;
const MAX_QUERY_ROWS = 20;

const FORBIDDEN_SQL =
  /\b(insert|update|delete|drop|alter|create|truncate|replace|grant|revoke|call|load|outfile|dumpfile|sleep|benchmark|into)\b/i;

// File access, named locks and other side-effect functions. The word
// boundary check above does not catch names with underscores such as
// LOAD_FILE, so these are matched as function calls.
const FORBIDDEN_SQL_FUNCTIONS =
  /\b(load_file|get_lock|release_lock|release_all_locks|is_free_lock|is_used_lock|master_pos_wait|wait_for_executed_gtid_set|wait_until_sql_thread_after_gtids)\s*\(/i;

// Locking reads take row locks and can block writers.
const LOCKING_READ =
  /\bfor\s+(update|share|no\s+key\s+update|key\s+share)\b|\block\s+in\s+share\s+mode\b/i;

/** Validates that a query is a single read-only SELECT. Returns an error or null. */
export function validateReadOnlyQuery(query: string): MessageKey | null {
  const trimmed = query.trim().replace(/;+\s*$/, '');
  if (!trimmed) return 'bot.database.queryEmpty';
  if (trimmed.length > 2000) return 'bot.database.queryTooLong';
  if (trimmed.includes(';')) return 'bot.database.querySingle';
  if (trimmed.includes('--') || trimmed.includes('/*') || trimmed.includes('#')) {
    return 'bot.database.queryComments';
  }
  if (!/^(select|with)\b/i.test(trimmed)) return 'bot.database.querySelectOnly';
  if (FORBIDDEN_SQL.test(trimmed)) return 'bot.database.queryForbidden';
  if (FORBIDDEN_SQL_FUNCTIONS.test(trimmed)) return 'bot.database.queryForbidden';
  if (LOCKING_READ.test(trimmed)) return 'bot.database.queryForbidden';
  return null;
}

interface RawPrisma {
  $queryRawUnsafe: (query: string) => Promise<unknown>;
}

const databaseCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('database')
    .setDescription('Inspect the database (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) => sub.setName('status').setDescription('Check database connectivity.'))
    .addSubcommand((sub) => sub.setName('counts').setDescription('Row counts of key tables.'))
    .addSubcommand((sub) =>
      sub
        .setName('query')
        .setDescription(
          'Run one read-only SELECT (requires databaseQueryEnabled=true in the bot settings).',
        )
        .addStringOption((option) =>
          option
            .setName('sql')
            .setDescription('A single SELECT statement.')
            .setRequired(true)
            .setMaxLength(2000),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'database', 10, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      const started = Date.now();
      try {
        await (prisma as unknown as RawPrisma).$queryRawUnsafe('SELECT 1 AS ok');
        await interaction.reply(
          v2Payload(t('bot.database.reachable', { ms: Date.now() - started }), { ephemeral: true }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.reply(
          v2Payload(
            t('bot.database.checkFailed', { error: truncate(redactSecrets(message), 300) }),
            {
              ephemeral: true,
            },
          ),
        );
      }
      return;
    }

    if (subcommand === 'counts') {
      const lines: string[] = [];
      for (const model of COUNT_MODELS) {
        const delegate = (prisma as unknown as Record<string, { count?: () => Promise<number> }>)[
          model
        ];
        try {
          const count = delegate?.count ? await delegate.count() : null;
          lines.push(`• ${model}: ${count === null ? 'n/a' : count}`);
        } catch {
          lines.push(t('bot.database.countError', { model }));
        }
      }
      await auditAdmin(interaction, 'database.counts', lines.join(', '));
      await interaction.reply(v2Payload(lines.join('\n'), { ephemeral: true }));
      return;
    }

    if (!isFeatureEnabled('databaseQueryEnabled')) {
      await interaction.reply(v2Payload(t('bot.database.queryDisabled'), { ephemeral: true }));
      return;
    }
    const sql = interaction.options.getString('sql', true);
    const problem = validateReadOnlyQuery(sql);
    if (problem) {
      await interaction.reply(
        v2Payload(t('bot.database.queryRejected', { problem: t(problem) }), { ephemeral: true }),
      );
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.database.queryConfirm', { sql: truncate(sql, 800) }),
      t('bot.database.queryButton'),
    );
    if (!confirmed) return;
    await auditAdmin(
      interaction,
      'database.query',
      `sql sha256:${hashForAudit(sql)} length=${sql.length}`,
    );
    try {
      const rows = (await (prisma as unknown as RawPrisma).$queryRawUnsafe(sql)) as unknown[];
      const shown = Array.isArray(rows) ? rows.slice(0, MAX_QUERY_ROWS) : rows;
      const json = JSON.stringify(
        shown,
        (_key, value: unknown) => (typeof value === 'bigint' ? value.toString() : value),
        2,
      );
      await interaction.editReply(
        v2EditPayload(
          `\`\`\`json\n${truncate(redactSecrets(json ?? 'null'), 1800)}\n\`\`\`${Array.isArray(rows) && rows.length > MAX_QUERY_ROWS ? t('bot.database.queryShowing', { shown: MAX_QUERY_ROWS, total: rows.length }) : ''}`,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await interaction.editReply(
        v2EditPayload(
          t('bot.database.queryFailed', { error: truncate(redactSecrets(message), 500) }),
        ),
      );
    }
  },
};

export default databaseCommand;
