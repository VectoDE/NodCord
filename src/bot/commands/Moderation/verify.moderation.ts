import { PermissionFlagsBits, SlashCommandBuilder, type Role } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import {
  checkVerifyChallenge,
  createVerifyChallenge,
  getGuildSettings,
} from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Member verification: moderators pick a role, members prove they are not a
 * script by repeating a short code the bot sends them ephemerally.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Verify yourself to receive the member role.')
    .addSubcommand((sub) =>
      sub
        .setName('setup')
        .setDescription('Set the role verified members receive (moderators).')
        .addRoleOption((option) =>
          option.setName('role').setDescription('Verified role.').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('start').setDescription('Get your verification code.'))
    .addSubcommand((sub) =>
      sub
        .setName('code')
        .setDescription('Enter the code from /verify start.')
        .addStringOption((option) =>
          option
            .setName('code')
            .setDescription('Six-digit code.')
            .setRequired(true)
            .setMinLength(6)
            .setMaxLength(6),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const settings = getGuildSettings(interaction.guild.id);
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'setup') {
      if (
        !(await requirePermission(
          interaction,
          PermissionFlagsBits.ManageGuild,
          'configure verification',
        ))
      ) {
        return;
      }
      const role = interaction.options.getRole('role', true) as Role;
      settings.verifyRoleId = role.id;
      await interaction.reply(
        v2Payload(
          `✅ Verified members now receive ${role}. Members verify with \`/verify start\`.`,
          { ephemeral: true },
        ),
      );
      return;
    }
    if (!settings.verifyRoleId) {
      await interaction.reply(
        v2Payload('Verification is not set up here. A moderator can use `/verify setup`.', {
          ephemeral: true,
        }),
      );
      return;
    }
    if (subcommand === 'start') {
      const code = createVerifyChallenge(interaction.guild.id, interaction.user.id);
      await interaction.reply(
        v2Payload(
          `🔐 Your verification code is **${code}**. Enter it with \`/verify code\` within 10 minutes.`,
          { ephemeral: true },
        ),
      );
      return;
    }
    const code = interaction.options.getString('code', true);
    if (!checkVerifyChallenge(interaction.guild.id, interaction.user.id, code)) {
      await interaction.reply(
        v2Payload('That code is wrong or expired. Start again with `/verify start`.', {
          ephemeral: true,
        }),
      );
      return;
    }
    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const role = await interaction.guild.roles.fetch(settings.verifyRoleId).catch(() => null);
    if (!member || !role) {
      await interaction.reply(
        v2Payload('The verified role no longer exists. Please ask a moderator.', {
          ephemeral: true,
        }),
      );
      return;
    }
    await member.roles.add(role, 'Member verification').catch(() => undefined);
    await interaction.reply(
      v2Payload(`✅ Verified! You received ${role}. Welcome!`, { ephemeral: true }),
    );
  },
};

export default command;
