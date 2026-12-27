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
import prisma from '@/services/prisma.service';

import type { SlashCommandModule } from '@/bot/types';

const warnCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Issue a warning to a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to warn.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Reason for the warning.')
        .setRequired(false)
        .setMaxLength(400),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers)) {
      await interaction.reply(
        v2Payload('You do not have permission to warn members.', { ephemeral: true }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason')?.trim() || 'No reason provided.';

    let targetMember: GuildMember | null;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      targetMember = null;
    }

    if (!(await requireMemberHierarchy(interaction, targetMember, targetUser.id, targetUser.tag))) {
      return;
    }

    if (
      !(await enforceRateLimit(
        interaction,
        'warn',
        settingNumber('moderationActionsPerMinute', 10, 1),
        60_000,
      ))
    ) {
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      t('bot.admin.confirmWarn', { target: targetUser.tag, reason }),
    );
    if (!confirmed) return;

    try {
      await prisma.warn.create({
        data: {
          guildId: interaction.guild.id,
          userId: targetUser.id,
          moderatorId: interaction.user.id,
          reason,
          metadata: {},
        },
      });
    } catch {
      await auditAdmin(
        interaction,
        'warn.failed',
        `guild=${interaction.guild.id} target=${targetUser.id} reason=${reason}`,
      );
      await interaction.editReply(v2EditPayload('I was unable to store that warning.'));
      return;
    }

    await auditAdmin(
      interaction,
      'warn',
      `guild=${interaction.guild.id} target=${targetUser.id} reason=${reason}`,
    );

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(
        `You have received a warning in **${interaction.guild.name}**.\nReason: ${reason}`,
      )
      .setTimestamp();

    await targetUser.send(v2Payload(dmCard)).catch(() => undefined);

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`Warned **${targetUser.tag}**.`)
      .addFields({ name: 'Reason', value: reason })
      .setTimestamp();

    await interaction.editReply(v2EditPayload(`Warned **${targetUser.tag}**.`));
    await interaction.followUp(v2Payload(resultCard));
  },
};

export default warnCommand;
