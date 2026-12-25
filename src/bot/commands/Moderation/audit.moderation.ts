import { AuditLogEvent, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const auditCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('audit')
    .setDescription('Show the most recent audit log entries of this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ViewAuditLog)
    .addIntegerOption((option) =>
      option
        .setName('limit')
        .setDescription('How many entries (1-10). Defaults to 5.')
        .setMinValue(1)
        .setMaxValue(10)
        .setRequired(false),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ViewAuditLog,
        'view the audit log',
      ))
    ) {
      return;
    }
    const limit = interaction.options.getInteger('limit') ?? 5;
    let entries;
    try {
      const logs = await interaction.guild.fetchAuditLogs({ limit });
      entries = [...logs.entries.values()];
    } catch {
      await interaction.reply(
        v2Payload('I could not read the audit log. Check my permissions.', { ephemeral: true }),
      );
      return;
    }
    const lines = entries.map((entry) => {
      const action = AuditLogEvent[entry.action] ?? String(entry.action);
      const executor = entry.executor ? entry.executor.tag : 'unknown';
      const when = Math.floor(entry.createdTimestamp / 1000);
      const reason = entry.reason ? ` — ${entry.reason.slice(0, 120)}` : '';
      return `• **${action}** by ${executor} <t:${when}:R>${reason}`;
    });
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('📜 Audit log')
      .setDescription(lines.length > 0 ? lines.join('\n') : 'No audit log entries found.')
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default auditCommand;
