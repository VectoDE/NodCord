import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { auditAdmin, requireMemberHierarchy } from '@/bot/services/adminGuard.service';
import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const deafenCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('deafen')
    .setDescription('Server-deafen or undeafen a member in voice channels.')
    .setDefaultMemberPermissions(PermissionFlagsBits.DeafenMembers)
    .addUserOption((option) =>
      option.setName('user').setDescription('The member.').setRequired(true),
    )
    .addBooleanOption((option) =>
      option
        .setName('deafened')
        .setDescription('True to deafen, false to undeafen. Defaults to true.')
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName('reason')
        .setDescription('Reason for the audit log.')
        .setRequired(false)
        .setMaxLength(400),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.DeafenMembers,
        t('bot.deafen.action'),
      ))
    ) {
      return;
    }
    const user = interaction.options.getUser('user', true);
    const deafened = interaction.options.getBoolean('deafened') ?? true;
    const reason = interaction.options.getString('reason')?.trim() || t('bot.moderation.noReason');
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    if (!member) {
      await interaction.reply(v2Payload(t('bot.moderation.memberNotFound'), { ephemeral: true }));
      return;
    }
    if (!(await requireMemberHierarchy(interaction, member, user.id, user.tag))) return;
    if (!member.voice.channel) {
      await interaction.reply(v2Payload(t('bot.deafen.notInVoice'), { ephemeral: true }));
      return;
    }
    try {
      await member.voice.setDeaf(deafened, reason);
    } catch {
      await auditAdmin(
        interaction,
        'deafen.failed',
        `guild=${interaction.guild.id} target=${user.id} deafened=${deafened} reason=${reason}`,
      );
      await interaction.reply(v2Payload(t('bot.deafen.failed'), { ephemeral: true }));
      return;
    }
    await auditAdmin(
      interaction,
      deafened ? 'deafen' : 'undeafen',
      `guild=${interaction.guild.id} target=${user.id} reason=${reason}`,
    );
    await interaction.reply(
      v2Payload(
        t(deafened ? 'bot.deafen.deafened' : 'bot.deafen.undeafened', {
          user: user.tag,
          reason,
        }),
      ),
    );
  },
};

export default deafenCommand;
