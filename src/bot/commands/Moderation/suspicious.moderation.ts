import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import {
  requireGuild,
  requirePermission,
  suspiciousFlags,
} from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const suspiciousCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('suspicious')
    .setDescription('Check a member for simple risk signals (new account, no avatar, ...).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to check.').setRequired(true),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(interaction, PermissionFlagsBits.ModerateMembers, 'check members'))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(
        v2Payload('I could not find that member in this server.', { ephemeral: true }),
      );
      return;
    }
    const now = Date.now();
    const flags = suspiciousFlags({
      accountAgeDays: Math.floor((now - user.createdTimestamp) / 86_400_000),
      hasAvatar: Boolean(user.avatar),
      roleCount: member.roles.cache.size - 1,
      joinedDaysAgo: member.joinedTimestamp
        ? Math.floor((now - member.joinedTimestamp) / 86_400_000)
        : null,
    });
    const card = new V2CardBuilder()
      .setColor(flags.length > 0 ? 'Orange' : 'Green')
      .setTitle(`🔎 Risk check: ${user.tag}`)
      .setDescription(
        flags.length > 0
          ? flags.map((flag) => `⚠️ ${flag}`).join('\n')
          : '✅ No simple risk signals found. This is a heuristic, not a guarantee.',
      )
      .setFooter({ text: 'Heuristic only — always judge the actual behaviour.' })
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default suspiciousCommand;
