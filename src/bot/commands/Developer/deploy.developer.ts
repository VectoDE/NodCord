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
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'deploy', 5, 60_000))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'status') {
      await interaction.reply(
        v2Payload(
          [
            t('bot.deploy.version', { version: packageVersion() }),
            t('bot.deploy.node', { version: process.version }),
            t('bot.deploy.uptime', { uptime: formatDurationMs(client.uptime ?? 0) }),
            t('bot.deploy.guilds', { count: client.guilds.cache.size }),
            t('bot.deploy.registeredCommands', { count: client.commands.size }),
            t('bot.deploy.ping', { ms: client.ws.ping }),
          ].join('\n'),
          { ephemeral: true },
        ),
      );
      return;
    }

    if (subcommand === 'commands') {
      const confirmed = await confirmDestructive(
        interaction,
        t('bot.deploy.reregisterConfirm', { count: client.commands.size }),
        t('bot.deploy.reregisterButton'),
      );
      if (!confirmed) return;
      await auditAdmin(interaction, 'deploy.commands', `commands=${client.commands.size}`);
      try {
        await reregisterCommands(client.handleCommands, resolveCommandsDir());
        await interaction.editReply(
          v2EditPayload(t('bot.deploy.reregistered', { count: client.commandArray.length })),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await interaction.editReply(
          v2EditPayload(t('bot.deploy.reregisterFailed', { error: message })),
        );
      }
      return;
    }

    if (!isFeatureEnabled('deployRestartEnabled')) {
      await interaction.reply(v2Payload(t('bot.deploy.restartDisabled'), { ephemeral: true }));
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.deploy.restartConfirm'),
      t('bot.deploy.restartButton'),
    );
    if (!confirmed) return;
    await auditAdmin(
      interaction,
      'deploy.restart',
      `uptime=${formatDurationMs(client.uptime ?? 0)}`,
    );
    await interaction.editReply(v2EditPayload(t('bot.deploy.restarting')));
    void client.destroy();
    setTimeout(() => process.exit(0), 250);
  },
};

export default deployCommand;
