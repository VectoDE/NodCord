import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { addNote, deleteNote, listNotes } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/** Private moderator notes about members (moderators only). */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('note')
    .setDescription('Private moderator notes about members.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a note about a member.')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member.').setRequired(true),
        )
        .addStringOption((option) =>
          option.setName('text').setDescription('Note text.').setRequired(true).setMaxLength(1000),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('list')
        .setDescription('List notes (optionally for one member).')
        .addUserOption((option) =>
          option.setName('user').setDescription('Member.').setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a note by ID.')
        .addIntegerOption((option) =>
          option.setName('id').setDescription('Note ID.').setRequired(true).setMinValue(1),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        'use moderator notes',
      ))
    ) {
      return;
    }
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'add') {
      const user = interaction.options.getUser('user', true);
      const note = addNote(
        interaction.guild.id,
        user.id,
        interaction.user.id,
        interaction.options.getString('text', true).trim(),
      );
      await interaction.reply(
        v2Payload(`📝 Note #${note.id} saved for ${user}.`, { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'delete') {
      const removed = deleteNote(interaction.guild.id, interaction.options.getInteger('id', true));
      await interaction.reply(
        v2Payload(removed ? '📝 Note deleted.' : 'No note with that ID.', { ephemeral: true }),
      );
      return;
    }
    const user = interaction.options.getUser('user');
    const notes = listNotes(interaction.guild.id, user?.id);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(user ? `📝 Notes about ${user.tag}` : '📝 Moderator notes')
      .setDescription(
        notes.length
          ? notes
              .slice(-10)
              .map(
                (note) =>
                  `**#${note.id}** <@${note.userId}> — ${note.text.slice(0, 200)} (by <@${note.moderatorId}>)`,
              )
              .join('\n')
          : 'No notes yet.',
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
