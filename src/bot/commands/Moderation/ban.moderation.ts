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

const banCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member from this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member to ban.').setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Provide the reason for this ban.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.BanMembers)) {
      await interaction.reply(
        v2Payload('You do not have permission to ban members.', { ephemeral: true }),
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

    if (targetMember && !targetMember.bannable) {
      await interaction.reply(
        v2Payload('I cannot ban that member due to role hierarchy.', { ephemeral: true }),
      );
      return;
    }

    if (
      !(await enforceRateLimit(
        interaction,
        'ban',
        settingNumber('moderationActionsPerMinute', 10, 1),
        60_000,
      ))
    ) {
      return;
    }

    const confirmed = await confirmDestructive(
      interaction,
      t('bot.admin.confirmBan', { target: targetUser.tag, reason }),
    );
    if (!confirmed) return;

    try {
      await interaction.guild.bans.create(targetUser.id, { reason });
    } catch {
      await auditAdmin(
        interaction,
        'ban.failed',
        `guild=${interaction.guild.id} target=${targetUser.id} reason=${reason}`,
      );
      await interaction.editReply(
        v2EditPayload(
          'I was unable to ban that member. Please check my permissions and role hierarchy.',
        ),
      );
      return;
    }

    await auditAdmin(
      interaction,
      'ban',
      `guild=${interaction.guild.id} target=${targetUser.id} reason=${reason}`,
    );

    const dmCard = new V2CardBuilder()
      .setColor('Red')
      .setDescription(`You have been banned from **${interaction.guild.name}**.\nReason: ${reason}`)
      .setTimestamp();
    await targetUser.send(v2Payload(dmCard)).catch(() => undefined);

    const resultCard = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(`Successfully banned **${targetUser.tag}**.`)
      .addFields({ name: 'Reason', value: reason })
      .setTimestamp();

    await interaction.editReply(v2EditPayload(`Successfully banned **${targetUser.tag}**.`));
    await interaction.followUp(v2Payload(resultCard));
  },
};

export default banCommand;
