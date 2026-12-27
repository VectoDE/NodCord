import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload, v2Payload } from '@/bot/components/v2';
import {
  auditAdmin,
  confirmDestructive,
  enforceRateLimit,
  requireMemberHierarchy,
} from '@/bot/services/adminGuard.service';
import { settingNumber } from '@/bot/services/botConfig.service';
import { translatorForInteraction } from '@/i18n';

import type { GuildMember, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

type DurationUnit = 's' | 'm' | 'h' | 'd';

const UNIT_MULTIPLIER: Record<DurationUnit, number> = {
  s: 1,
  m: 60,
  h: 3_600,
  d: 86_400,
};

const MAX_TIMEOUT_SECONDS = 28 * 24 * 3_600; // Discord limit (28 days)

function parseDuration(value: string | null): number | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  const match = trimmed.match(/^(\d+)([smhd])$/);
  if (!match) return null;

  const rawAmount = match[1] ?? '';
  const unitRaw = match[2] ?? '';
  if (!rawAmount || !unitRaw) {
    return null;
  }

  const unit = unitRaw as DurationUnit;
  const amount = Number.parseInt(rawAmount, 10);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const multiplier = UNIT_MULTIPLIER[unit];
  const seconds = amount * multiplier;
  if (!Number.isFinite(seconds) || seconds > MAX_TIMEOUT_SECONDS) {
    return null;
  }

  return seconds;
}

const timeoutCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout a member for a limited period.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to timeout.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('duration')
        .setDescription('Duration (e.g. 30m, 2h, 1d). Maximum 28 days.')
        .setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('reason').setDescription('Reason for the timeout.').setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.timeout.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);
    const durationInput = interaction.options.getString('duration', true);
    const timeoutSeconds = parseDuration(durationInput);

    if (timeoutSeconds === null) {
      await interaction.reply(v2Payload(t('bot.timeout.invalidDuration'), { ephemeral: true }));
      return;
    }

    const reason = interaction.options.getString('reason')?.trim() || t('bot.moderation.noReason');

    let targetMember: GuildMember;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      await interaction.reply(v2Payload(t('bot.moderation.memberNotFound'), { ephemeral: true }));
      return;
    }

    if (!(await requireMemberHierarchy(interaction, targetMember, targetUser.id, targetUser.tag))) {
      return;
    }

    if (!targetMember.moderatable) {
      await interaction.reply(v2Payload(t('bot.timeout.notModeratable'), { ephemeral: true }));
      return;
    }

    if (
      !(await enforceRateLimit(
        interaction,
        'timeout',
        settingNumber('moderationActionsPerMinute', 10, 1),
        60_000,
      ))
    ) {
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      t('bot.admin.confirmTimeout', {
        target: targetUser.tag,
        duration: durationInput,
        reason,
      }),
    );
    if (!confirmed) return;

    const durationMs = timeoutSeconds * 1000;
    const expiryTimestamp = new Date(Date.now() + durationMs);

    try {
      await targetMember.timeout(durationMs, reason);
    } catch {
      await auditAdmin(
        interaction,
        'timeout.failed',
        `guild=${interaction.guild.id} target=${targetUser.id} duration=${durationInput} reason=${reason}`,
      );
      await interaction.editReply(v2EditPayload(t('bot.timeout.failed')));
      return;
    }

    await auditAdmin(
      interaction,
      'timeout',
      `guild=${interaction.guild.id} target=${targetUser.id} duration=${durationInput} reason=${reason}`,
    );

    const dmCard = new V2CardBuilder().setColor('Red').setDescription(
      t('bot.timeout.dm', {
        guild: interaction.guild.name,
        expiry: Math.floor(expiryTimestamp.getTime() / 1000),
        reason,
      }),
    );
    await targetUser.send(v2Payload(dmCard)).catch(() => undefined);

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.timeout.timedOut', { user: targetUser.tag, duration: durationInput }))
      .addFields({ name: t('bot.case.reason'), value: reason })
      .setTimestamp();

    await interaction.editReply(
      v2EditPayload(t('bot.timeout.timedOut', { user: targetUser.tag, duration: durationInput })),
    );
    await interaction.followUp(v2Payload(card));
  },
};

export default timeoutCommand;
