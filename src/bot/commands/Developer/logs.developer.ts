import { readdir, readFile, stat } from 'fs/promises';

import { v2Payload } from '@/bot/components/v2';
import path from 'path';

import { SlashCommandBuilder } from 'discord.js';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { redactSecrets } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Shows the last lines of the newest log file to the bot owner only.
 * Token-shaped values are redacted before anything is sent.
 */

/** Last `count` lines, optionally only lines containing the level word. */
export function tailLines(content: string, count: number, level?: string): string[] {
  const lines = content.split('\n').filter((line) => line.trim().length > 0);
  const filtered = level
    ? lines.filter((line) => line.toLowerCase().includes(level.toLowerCase()))
    : lines;
  return filtered.slice(-Math.max(0, count));
}
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('logs')
    .setDescription('Show recent bot log lines (bot owner only, redacted).')
    .addIntegerOption((option) =>
      option
        .setName('lines')
        .setDescription('How many lines (1-30).')
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(30),
    )
    .addStringOption((option) =>
      option
        .setName('level')
        .setDescription('Only lines containing this level word, e.g. error.')
        .setRequired(false)
        .setMaxLength(20),
    ),
  async execute(interaction) {
    if (!(await requireBotOwner(interaction))) return;
    const linesWanted = interaction.options.getInteger('lines') ?? 15;
    const logDir = path.join(process.cwd(), 'logs');
    let newest: string | null = null;
    try {
      const files = (await readdir(logDir)).filter((file) => file.endsWith('.log'));
      let newestTime = 0;
      for (const file of files) {
        const info = await stat(path.join(logDir, file));
        if (info.mtimeMs > newestTime) {
          newestTime = info.mtimeMs;
          newest = file;
        }
      }
    } catch {
      newest = null;
    }
    if (!newest) {
      await interaction.reply(v2Payload('No log file found.', { ephemeral: true }));
      return;
    }
    const content = await readFile(path.join(logDir, newest), 'utf8').catch(() => '');
    const tail = redactSecrets(
      tailLines(content, linesWanted, interaction.options.getString('level') ?? undefined).join(
        '\n',
      ),
    );
    await interaction.reply(
      v2Payload(
        `🧾 Last lines of \`${newest}\` (redacted):\n\`\`\`\n${tail.slice(0, 1700)}\n\`\`\``,
        { ephemeral: true },
      ),
    );
  },
};

export default command;
