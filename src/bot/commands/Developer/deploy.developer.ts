import fs from 'fs';
import path from 'path';

import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  isFeatureEnabled,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { formatDurationMs, requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * /deploy — bot-owner deployment actions.
 * - status: version, uptime, guilds, registered commands, Node version
 * - commands: re-register all slash commands with Discord (confirmed)
 * - restart: graceful shutdown, database-gated (deployRestartEnabled=true in the bot settings) and
 *   confirmed; only useful under a process supervisor that restarts the bot.
 */

function packageVersion(): string {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return parsed.version ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Locates the commands directory in source and built layouts. */
export function resolveCommandsDir(cwd: string = process.cwd()): string {
  const candidates = [
    path.join(cwd, 'src', 'bot', 'commands'),
    path.join(cwd, 'dist', 'src', 'bot', 'commands'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? candidates[0]!;
}

/** Re-registers every slash command from the commands directory. */
export async function reregisterCommands(
  handleCommands: (folders: string[], basePath: string) => Promise<void>,
  commandsDir: string,
): Promise<string[]> {
  const folders = fs
    .readdirSync(commandsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  await handleCommands(folders, commandsDir);
  return folders;
}

const deployCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('deploy')
    .setDescription('Deployment actions (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) => sub.setName('status').setDescription('Show deployment status.'))
    .addSubcommand((sub) =>
      sub.setName('commands').setDescription('Re-register all slash commands with Discord.'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('restart')
        .setDescription(
          'Restart the bot process (requires deployRestartEnabled=true in the bot settings).',
        ),
    ),
  async execute(interaction, client) {
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'deploy', 5, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      await interaction.reply(
        v2Payload(
          [
            `Version: ${packageVersion()}`,
            `Node: ${process.version}`,
            `Uptime: ${formatDurationMs(client.uptime ?? 0)}`,
            `Guilds: ${client.guilds.cache.size}`,
            `Registered commands: ${client.commands.size}`,
            `Ping: ${client.ws.ping}ms`,
          ].join('\n'),
          { ephemeral: true },
        ),
      );
      return;
    }

    if (subcommand === 'commands') {
      const confirmed = await confirmDestructive(
        interaction,
        `Re-register ${client.commands.size} slash commands with Discord? Commands removed from the codebase will be deleted from Discord.`,
        'Re-register',
      );
      if (!confirmed) return;
      await auditAdmin(interaction, 'deploy.commands', `commands=${client.commands.size}`);
      try {
        await reregisterCommands(client.handleCommands, resolveCommandsDir());
        await interaction.editReply(
          v2EditPayload(`Slash commands re-registered: ${client.commandArray.length} published.`),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.editReply(v2EditPayload(`Re-registering failed: ${message}`));
      }
      return;
    }

    if (!isFeatureEnabled('deployRestartEnabled')) {
      await interaction.reply(
        v2Payload(
          'Restart is disabled. Set deployRestartEnabled=true in the bot settings (database) and run under a supervisor to enable it.',
          { ephemeral: true },
        ),
      );
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      'Restart the bot process now? The bot goes offline until the supervisor starts it again.',
      'Restart now',
    );
    if (!confirmed) return;
    await auditAdmin(
      interaction,
      'deploy.restart',
      `uptime=${formatDurationMs(client.uptime ?? 0)}`,
    );
    await interaction.editReply(v2EditPayload('Restarting…'));
    void client.destroy();
    setTimeout(() => process.exit(0), 250);
  },
};

export default deployCommand;
