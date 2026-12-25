import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  hashForAudit,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { requireBotOwner } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * /broadcast — bot-owner announcement to the system channel of every guild
 * (or one chosen channel). Confirmed with a recipient preview, hard
 * rate-limited, mentions disabled, audited by message hash.
 */

const broadcastCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('broadcast')
    .setDescription('Send an announcement to all guilds (bot owner only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('The announcement text.')
        .setRequired(true)
        .setMaxLength(1800),
    ),
  async execute(interaction, client) {
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'broadcast', 1, 600_000))) return;

    const message = interaction.options.getString('message', true);
    const targets = [...client.guilds.cache.values()].filter((guild) => guild.systemChannel);
    const confirmed = await confirmDestructive(
      interaction,
      `Send this announcement to the system channel of ${targets.length} of ${client.guilds.cache.size} guilds?\n\n${truncate(message, 800)}`,
      'Send broadcast',
    );
    if (!confirmed) return;

    let sent = 0;
    let failed = 0;
    for (const guild of targets) {
      try {
        await guild.systemChannel?.send(v2Payload(message, { allowedMentions: { parse: [] } }));
        sent += 1;
      } catch {
        failed += 1;
      }
    }
    await auditAdmin(
      interaction,
      'broadcast',
      `message sha256:${hashForAudit(message)} sent=${sent} failed=${failed}`,
    );
    await interaction.editReply(
      v2EditPayload(
        `Broadcast finished: ${sent} sent, ${failed} failed, ${client.guilds.cache.size - targets.length} guilds without a system channel skipped.`,
      ),
    );
  },
};

export default broadcastCommand;
