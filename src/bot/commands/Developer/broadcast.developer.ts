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
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireBotOwner(interaction))) return;
    if (!(await enforceRateLimit(interaction, 'broadcast', 1, 600_000))) return;

    const message = interaction.options.getString('message', true);
    const targets = [...client.guilds.cache.values()].filter((guild) => guild.systemChannel);
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.broadcast.confirm', {
        targets: targets.length,
        total: client.guilds.cache.size,
        message: truncate(message, 800),
      }),
      t('bot.broadcast.button'),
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
        t('bot.broadcast.done', {
          sent,
          failed,
          skipped: client.guilds.cache.size - targets.length,
        }),
      ),
    );
  },
};

export default broadcastCommand;
