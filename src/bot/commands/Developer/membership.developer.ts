import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

/**
 * /membership — guild membership administration (guild admins only).
 * - info: membership details of one member
 * - prune: kick inactive members without roles; always shows a dry-run
 *   estimate first and needs explicit confirmation for the real prune.
 */

const membershipCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('membership')
    .setDescription('Guild membership administration (administrators only).')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName('info')
        .setDescription('Show membership details of a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('The member.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('prune')
        .setDescription('Kick members inactive for N days who have no roles.')
        .addIntegerOption((option) =>
          option
            .setName('days')
            .setDescription('Days of inactivity (1-30).')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(30),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuildAdmin(interaction, 'administer memberships'))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'membership', 5, 60_000, 'guild'))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'info') {
      const user = interaction.options.getUser('user', true);
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) {
        await interaction.reply(
          v2Payload('I could not find that member in this server.', { ephemeral: true }),
        );
        return;
      }
      const roles = member.roles.cache
        .filter((role) => role.id !== interaction.guild?.id)
        .map((role) => role.name);
      await interaction.reply(
        v2Payload(
          truncate(
            [
              `**${user.tag}** (\`${user.id}\`)`,
              `Joined: ${member.joinedAt ? member.joinedAt.toISOString().slice(0, 10) : 'unknown'}`,
              `Account created: ${user.createdAt.toISOString().slice(0, 10)}`,
              `Roles (${roles.length}): ${roles.join(', ') || 'none'}`,
              `Administrator: ${member.permissions.has(PermissionFlagsBits.Administrator) ? 'yes' : 'no'}`,
            ].join('\n'),
            1900,
          ),
          { ephemeral: true },
        ),
      );
      return;
    }

    const days = interaction.options.getInteger('days', true);
    let estimate: number;
    try {
      estimate = await interaction.guild.members.prune({ days, dry: true });
    } catch {
      await interaction.reply(
        v2Payload('I could not estimate the prune. Check my permissions.', { ephemeral: true }),
      );
      return;
    }
    if (estimate === 0) {
      await interaction.reply(
        v2Payload(`No members would be pruned (inactive ${days}+ days, no roles).`, {
          ephemeral: true,
        }),
      );
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      `Prune ${estimate} member(s) who have been inactive for ${days}+ days and have no roles? They are kicked and must rejoin via an invite.`,
      `Prune ${estimate}`,
    );
    if (!confirmed) return;
    const pruned = await interaction.guild.members.prune({
      days,
      reason: `Pruned via /membership by ${interaction.user.tag}`,
    });
    await auditAdmin(
      interaction,
      'membership.prune',
      `guild=${interaction.guild.id} days=${days} pruned=${pruned}`,
    );
    await interaction.editReply(v2EditPayload(`Pruned ${pruned} member(s).`));
  },
};

export default membershipCommand;
