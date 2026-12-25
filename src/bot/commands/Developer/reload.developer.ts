import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

import { reregisterCommands, resolveCommandsDir } from './deploy.developer';

/**
 * /reload — bot-owner reload of all slash command modules from disk and
 * re-registration with Discord. Confirmed and audited. Note: Node caches
 * imported modules, so changed code needs a process restart (/deploy
 * restart); /reload picks up added/removed command files and republishes
 * the command list.
 */

const reloadCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('reload')
    .setDescription('Reload and re-register all slash commands (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction, client) {
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'reload', 3, 60_000))) return;
    const confirmed = await confirmDestructive(
      interaction,
      'Reload all command modules and re-register them with Discord?',
      'Reload',
    );
    if (!confirmed) return;
    await auditAdmin(interaction, 'reload', `commandsBefore=${client.commands.size}`);
    try {
      const folders = await reregisterCommands(client.handleCommands, resolveCommandsDir());
      await interaction.editReply(
        v2EditPayload(
          `Reloaded from ${folders.length} folders: ${client.commandArray.length} commands published. Changed code still needs a restart to take effect.`,
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await interaction.editReply(v2EditPayload(`Reload failed: ${message}`));
    }
  },
};

export default reloadCommand;
