import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { addNote, deleteNote, listNotes } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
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
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        t('bot.note.action'),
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
        v2Payload(t('bot.note.saved', { id: note.id, user: String(user) }), { ephemeral: true }),
      );
      return;
    }
    if (subcommand === 'delete') {
      const removed = deleteNote(interaction.guild.id, interaction.options.getInteger('id', true));
      await interaction.reply(
        v2Payload(t(removed ? 'bot.note.deleted' : 'bot.note.notFound'), { ephemeral: true }),
      );
      return;
    }
    const user = interaction.options.getUser('user');
    const notes = listNotes(interaction.guild.id, user?.id);
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(user ? t('bot.note.titleAbout', { user: user.tag }) : t('bot.note.title'))
      .setDescription(
        notes.length
          ? notes
              .slice(-10)
              .map((note) =>
                t('bot.note.line', {
                  id: note.id,
                  userId: note.userId,
                  text: note.text.slice(0, 200),
                  moderatorId: note.moderatorId,
                }),
              )
              .join('\n')
          : t('bot.note.empty'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
