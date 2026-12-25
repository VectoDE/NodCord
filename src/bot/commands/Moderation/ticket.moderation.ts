import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Support tickets stored in the database. Members create and list their own
 * tickets; moderators can close any ticket of the server.
 */
const ticketCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Create, list or close support tickets.')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Open a new support ticket.')
        .addStringOption((option) =>
          option
            .setName('title')
            .setDescription('Short title.')
            .setRequired(true)
            .setMaxLength(200),
        )
        .addStringOption((option) =>
          option
            .setName('description')
            .setDescription('Describe your issue.')
            .setRequired(true)
            .setMaxLength(2000),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription('List your open tickets in this server.'),
    )
    .addSubcommand((sub) =>
      sub
        .setName('close')
        .setDescription('Close a ticket by ID (moderators, or the ticket owner).')
        .addStringOption((option) =>
          option.setName('id').setDescription('The ticket ID.').setRequired(true),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'create') {
      const title = interaction.options.getString('title', true).trim();
      const description = interaction.options.getString('description', true).trim();
      const ticket = await prisma.ticket.create({
        data: {
          guildId: interaction.guild.id,
          userId: interaction.user.id,
          title,
          description,
          messages: [],
          metadata: {},
        },
      });
      await interaction.reply(
        v2Payload(
          `🎫 Ticket created: **${title}** (ID: \`${ticket.id}\`). The team will get back to you.`,
          { ephemeral: true },
        ),
      );
      return;
    }
    if (subcommand === 'list') {
      const tickets = await prisma.ticket.findMany({
        where: { guildId: interaction.guild.id, userId: interaction.user.id, status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });
      const lines = tickets.map(
        (ticket: { title: string; id: string }) =>
          `• **${ticket.title.slice(0, 100)}** (\`${ticket.id}\`)`,
      );
      const card = new V2CardBuilder()
        .setColor('Blurple')
        .setTitle('🎫 Your open tickets')
        .setDescription(lines.length > 0 ? lines.join('\n') : 'You have no open tickets here.')
        .setTimestamp();
      await interaction.reply(v2Payload(card, { ephemeral: true }));
      return;
    }
    const id = interaction.options.getString('id', true).trim();
    const ticket = await prisma.ticket.findFirst({
      where: { id, guildId: interaction.guild.id },
    });
    if (!ticket) {
      await interaction.reply(
        v2Payload('No ticket with that ID exists in this server.', { ephemeral: true }),
      );
      return;
    }
    const isOwner = ticket.userId === interaction.user.id;
    if (!isOwner) {
      const allowed = await requirePermission(
        interaction,
        PermissionFlagsBits.ModerateMembers,
        'close tickets of other members',
      );
      if (!allowed) return;
    }
    if (ticket.status === 'CLOSED') {
      await interaction.reply(v2Payload('That ticket is already closed.', { ephemeral: true }));
      return;
    }
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: 'CLOSED' },
    });
    await interaction.reply(
      v2Payload(`🎫 Ticket **${ticket.title.slice(0, 100)}** was closed.`, { ephemeral: true }),
    );
  },
};

export default ticketCommand;
