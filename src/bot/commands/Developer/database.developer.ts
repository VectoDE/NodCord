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
  /\b(insert|update|delete|drop|alter|create|truncate|replace|grant|revoke|call|load|outfile|dumpfile|sleep|benchmark)\b/i;

/** Validates that a query is a single read-only SELECT. Returns an error or null. */
export function validateReadOnlyQuery(query: string): string | null {
  const trimmed = query.trim().replace(/;+\s*$/, '');
  if (!trimmed) return 'Query is empty.';
  if (trimmed.length > 2000) return 'Query is too long (max 2000 characters).';
  if (trimmed.includes(';')) return 'Only a single statement is allowed.';
  if (trimmed.includes('--') || trimmed.includes('/*') || trimmed.includes('#')) {
    return 'SQL comments are not allowed.';
  }
  if (!/^(select|with)\b/i.test(trimmed)) return 'Only SELECT queries are allowed.';
  if (FORBIDDEN_SQL.test(trimmed)) return 'Query contains a forbidden keyword.';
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
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'database', 10, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      const started = Date.now();
      try {
        await (prisma as unknown as RawPrisma).$queryRawUnsafe('SELECT 1 AS ok');
        await interaction.reply(
          v2Payload(`Database reachable (${Date.now() - started}ms).`, { ephemeral: true }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.reply(
          v2Payload(`Database check failed: ${truncate(redactSecrets(message), 300)}`, {
            ephemeral: true,
          }),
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
          lines.push(`• ${model}: error`);
        }
      }
      await auditAdmin(interaction, 'database.counts', lines.join(', '));
      await interaction.reply(v2Payload(lines.join('\n'), { ephemeral: true }));
      return;
    }

    if (!isFeatureEnabled('databaseQueryEnabled')) {
      await interaction.reply(
        v2Payload(
          'Raw queries are disabled. Set databaseQueryEnabled=true in the bot settings (database) to enable them.',
          { ephemeral: true },
        ),
      );
      return;
    }
    const sql = interaction.options.getString('sql', true);
    const problem = validateReadOnlyQuery(sql);
    if (problem) {
      await interaction.reply(v2Payload(`Query rejected: ${problem}`, { ephemeral: true }));
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      `Run this read-only query against the production database?\n\`\`\`sql\n${truncate(sql, 800)}\n\`\`\``,
      'Run query',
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
          `\`\`\`json\n${truncate(redactSecrets(json ?? 'null'), 1800)}\n\`\`\`${Array.isArray(rows) && rows.length > MAX_QUERY_ROWS ? `\nShowing ${MAX_QUERY_ROWS} of ${rows.length} rows.` : ''}`,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await interaction.editReply(
        v2EditPayload(`Query failed: ${truncate(redactSecrets(message), 500)}`),
      );
    }
  },
};

export default databaseCommand;
