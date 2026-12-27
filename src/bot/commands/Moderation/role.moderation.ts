import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { GuildMember, Role, User } from 'discord.js';
import type { SlashCommandModule } from '@/bot/types';

const giveRoleCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('role-give')
    .setDescription('Assign a role to a member.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('Select the member to assign the role to.')
        .setRequired(true),
    )
    .addRoleOption((option) =>
      option.setName('role').setDescription('Choose the role to assign.').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.joinRole.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const targetUser: User = interaction.options.getUser('user', true);
    const role = interaction.options.getRole('role') as Role | null;

    if (!role) {
      await interaction.reply(v2Payload(t('bot.role.notFound'), { ephemeral: true }));
      return;
    }

    let targetMember: GuildMember;
    try {
      targetMember = await interaction.guild.members.fetch(targetUser.id);
    } catch {
      await interaction.reply(v2Payload(t('bot.moderation.memberNotFound'), { ephemeral: true }));
      return;
    }

    const executor = await interaction.guild.members.fetch(interaction.user.id);

    if (role.managed) {
      await interaction.reply(v2Payload(t('bot.role.managedRole'), { ephemeral: true }));
      return;
    }

    if (
      interaction.guild.members.me &&
      role.position >= interaction.guild.members.me.roles.highest.position
    ) {
      await interaction.reply(v2Payload(t('bot.role.tooHighForBot'), { ephemeral: true }));
      return;
    }

    if (
      role.position >= executor.roles.highest.position &&
      interaction.user.id !== interaction.guild.ownerId
    ) {
      await interaction.reply(
        v2Payload(t('bot.role.tooHighForExecutor'), {
          ephemeral: true,
        }),
      );
      return;
    }

    if (targetMember.roles.cache.has(role.id)) {
      await interaction.reply(
        v2Payload(t('bot.role.alreadyHas', { member: String(targetMember), role: String(role) }), {
          ephemeral: true,
        }),
      );
      return;
    }

    try {
      await targetMember.roles.add(role);
    } catch {
      await interaction.reply(v2Payload(t('bot.role.failed'), { ephemeral: true }));
      return;
    }

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setDescription(t('bot.role.assigned', { role: String(role), member: String(targetMember) }))
      .setTimestamp();

    await interaction.reply(v2Payload(card));
  },
};

export default giveRoleCommand;
