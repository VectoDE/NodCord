import fs from 'fs';
import path from 'path';

import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  enforceRateLimit,
  getAuditTrail,
  redactSecrets,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * /logs — bot-owner log inspection.
 * - recent: tail of the newest combined log file (fixed logs/ directory,
 *   no path input), redacted and ephemeral
 * - audit: in-memory administrative audit trail
 */

const LOG_FILE_PATTERN = /^combined-[A-Za-z0-9][A-Za-z0-9._-]*\.log$/;

export function newestLogFile(logDir: string): string | null {
  try {
    const files = fs
      .readdirSync(logDir)
      .filter((file) => LOG_FILE_PATTERN.test(file))
      .sort();
    const newest = files[files.length - 1];
    if (!newest) return null;
    const resolvedDir = path.resolve(logDir);
    const resolvedFile = path.resolve(resolvedDir, newest);
    // The entry must stay directly inside the log directory and must be a
    // regular file, never a symlink pointing somewhere else.
    if (path.dirname(resolvedFile) !== resolvedDir) return null;
    const stat = fs.lstatSync(resolvedFile);
    if (!stat.isFile() || stat.isSymbolicLink()) return null;
    return resolvedFile;
  } catch {
    return null;
  }
}

export function tailLines(content: string, lines: number, level?: string): string[] {
  const all = content.split('\n').filter((line) => line.trim().length > 0);
  const filtered = level
    ? all.filter((line) => line.toLowerCase().includes(level.toLowerCase()))
    : all;
  return filtered.slice(-lines);
}

const logsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('logs')
    .setDescription('Inspect bot logs (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName('recent')
        .setDescription('Show the newest log lines.')
        .addIntegerOption((option) =>
          option
            .setName('lines')
            .setDescription('How many lines (1-50). Defaults to 20.')
            .setMinValue(1)
            .setMaxValue(50),
        )
        .addStringOption((option) =>
          option
            .setName('level')
            .setDescription('Only lines containing this level.')
            .addChoices(
              { name: 'error', value: 'error' },
              { name: 'warn', value: 'warn' },
              { name: 'info', value: 'info' },
            ),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('audit').setDescription('Show the administrative audit trail.'),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'logs', 10, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'audit') {
      const entries = getAuditTrail(20);
      const lines = entries.map((entry) =>
        t('bot.logs.auditLine', {
          at: entry.at.slice(0, 19).replace('T', ' '),
          action: entry.action,
          userId: entry.userId,
          detail: entry.detail,
        }),
      );
      await interaction.reply(
        v2Payload(truncate(lines.length ? lines.join('\n') : t('bot.logs.auditNone'), 1900), {
          ephemeral: true,
        }),
      );
      return;
    }

    const lines = interaction.options.getInteger('lines') ?? 20;
    const level = interaction.options.getString('level') ?? undefined;
    const file = newestLogFile(path.join(process.cwd(), 'logs'));
    if (!file) {
      await interaction.reply(v2Payload(t('bot.logs.noFile'), { ephemeral: true }));
      return;
    }
    await auditAdmin(interaction, 'logs.recent', `file=${path.basename(file)} lines=${lines}`);
    const content = fs.readFileSync(file, 'utf8');
    const tail = tailLines(content, lines, level).map((line) => redactSecrets(line));
    await interaction.reply(
      v2Payload(`\`\`\`\n${truncate(tail.join('\n') || t('bot.logs.noMatching'), 1800)}\n\`\`\``, {
        ephemeral: true,
      }),
    );
  },
};

export default logsCommand;
