import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireGuildAdmin,
  truncate,
} from '@/bot/services/adminGuard.service';
import { v2EditPayload, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuildAdmin(interaction, t('bot.membership.action')))) return;
    if (!interaction.guild) return;
    if (!(await enforceRateLimit(interaction, 'membership', 5, 60_000, 'guild'))) return;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'info') {
      const user = interaction.options.getUser('user', true);
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) {
        await interaction.reply(v2Payload(t('bot.membership.notFound'), { ephemeral: true }));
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
              t('bot.membership.joined', {
                date: member.joinedAt
                  ? member.joinedAt.toISOString().slice(0, 10)
                  : t('bot.common.unknown').toLowerCase(),
              }),
              t('bot.membership.accountCreated', {
                date: user.createdAt.toISOString().slice(0, 10),
              }),
              t('bot.membership.roles', {
                count: roles.length,
                roles: roles.join(', ') || t('bot.membership.none'),
              }),
              t('bot.membership.administrator', {
                value: member.permissions.has(PermissionFlagsBits.Administrator)
                  ? t('bot.common.yes').toLowerCase()
                  : t('bot.common.no').toLowerCase(),
              }),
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
        v2Payload(t('bot.membership.pruneEstimateFailed'), { ephemeral: true }),
      );
      return;
    }
    if (estimate === 0) {
      await interaction.reply(
        v2Payload(t('bot.membership.pruneNone', { days }), {
          ephemeral: true,
        }),
      );
      return;
    }
    const confirmed = await confirmDestructive(
      interaction,
      t('bot.membership.pruneConfirm', { count: estimate, days }),
      t('bot.membership.pruneButton', { count: estimate }),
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
    await interaction.editReply(v2EditPayload(t('bot.membership.pruned', { count: pruned })));
  },
};

export default membershipCommand;
