import { PermissionFlagsBits, SlashCommandBuilder, type Role } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import {
  addReactionRole,
  listReactionRoles,
  removeReactionRole,
} from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Reaction roles: reacting to a configured message grants the role,
 * removing the reaction removes it again (messageReaction events).
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('reaction-role')
    .setDescription('Grant roles when members react to a message.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Bind an emoji on a message to a role.')
        .addStringOption((option) =>
          option
            .setName('message-id')
            .setDescription('ID of the message in this channel.')
            .setRequired(true)
            .setMaxLength(30),
        )
        .addStringOption((option) =>
          option
            .setName('emoji')
            .setDescription('Emoji members react with.')
            .setRequired(true)
            .setMaxLength(50),
        )
        .addRoleOption((option) =>
          option.setName('role').setDescription('Role to grant.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a reaction-role binding.')
        .addStringOption((option) =>
          option
            .setName('message-id')
            .setDescription('ID of the message.')
            .setRequired(true)
            .setMaxLength(30),
        )
        .addStringOption((option) =>
          option
            .setName('emoji')
            .setDescription('Emoji of the binding.')
            .setRequired(true)
            .setMaxLength(50),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List all bindings.')),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageRoles,
        'manage reaction roles',
      ))
    ) {
      return;
    }
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'list') {
      const bindings = listReactionRoles(interaction.guild.id);
      await interaction.reply(
        v2Payload(
          bindings.length
            ? bindings
                .map(
                  (binding) =>
                    `${binding.emoji} on \`${binding.messageId}\` → <@&${binding.roleId}>`,
                )
                .join('\n')
            : 'No reaction roles configured yet.',
          { ephemeral: true },
        ),
      );
      return;
    }
    const messageId = interaction.options.getString('message-id', true).trim();
    const emoji = interaction.options.getString('emoji', true).trim();
    if (subcommand === 'remove') {
      const removed = removeReactionRole(interaction.guild.id, messageId, emoji);
      await interaction.reply(
        v2Payload(removed ? 'Reaction role removed.' : 'No such binding found.', {
          ephemeral: true,
        }),
      );
      return;
    }
    const role = interaction.options.getRole('role', true) as Role;
    const channel = interaction.channel;
    if (channel?.isTextBased() && 'messages' in channel) {
      const message = await channel.messages.fetch(messageId).catch(() => null);
      if (!message) {
        await interaction.reply(
          v2Payload('I cannot find that message in this channel.', { ephemeral: true }),
        );
        return;
      }
      await message.react(emoji).catch(() => undefined);
    }
    addReactionRole(interaction.guild.id, { messageId, emoji, roleId: role.id });
    await interaction.reply(
      v2Payload(`✅ Reacting with ${emoji} now grants ${role}.`, { ephemeral: true }),
    );
  },
};

export default command;
