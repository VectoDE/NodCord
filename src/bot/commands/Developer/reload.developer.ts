import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'reload', 3, 60_000))) return;
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.reload.confirm'),
      t('bot.reload.button'),
    );
    if (!confirmed) return;
    await auditAdmin(interaction, 'reload', `commandsBefore=${client.commands.size}`);
    try {
      const folders = await reregisterCommands(client.handleCommands, resolveCommandsDir());
      await interaction.editReply(
        v2EditPayload(
          t('bot.reload.done', { folders: folders.length, count: client.commandArray.length }),
        ),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await interaction.editReply(v2EditPayload(t('bot.reload.failed', { error: message })));
    }
  },
};

export default reloadCommand;
