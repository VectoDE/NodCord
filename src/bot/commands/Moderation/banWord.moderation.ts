import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

type BannedWordRecord = { word: string };

const banWordCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ban-word')
    .setDescription('Manage banned words for this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Ban a new word.')
        .addStringOption((option) =>
          option
            .setName('word')
            .setDescription('The word to ban.')
            .setRequired(true)
            .setMaxLength(100),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List the currently banned words.'))
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove a word from the ban list.')
        .addStringOption((option) =>
          option.setName('word').setDescription('The word to unban.').setRequired(true),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.banWord.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === 'list') {
      const words = (await prisma.word.findMany({
        where: { guildId, isActive: true },
        orderBy: { createdAt: 'asc' },
      })) as BannedWordRecord[];

      if (words.length === 0) {
        await interaction.reply(v2Payload(t('bot.banWord.none'), { ephemeral: true }));
        return;
      }

      const card = new V2CardBuilder()
        .setColor('Blurple')
        .setTitle(t('bot.banWord.title'))
        .setDescription(words.map((wordRecord) => `• ||${wordRecord.word}||`).join('\n'))
        .setTimestamp();

      await interaction.reply(v2Payload(card, { ephemeral: true }));
      return;
    }

    if (sub === 'remove') {
      const wordInput = interaction.options.getString('word', true).trim().toLowerCase();

      const existing = await prisma.word.findFirst({
        where: { guildId, word: wordInput, isActive: true },
      });

      if (!existing) {
        await interaction.reply(
          v2Payload(t('bot.banWord.notBanned', { word: wordInput }), { ephemeral: true }),
        );
        return;
      }

      await prisma.word.update({
        where: { id: existing.id },
        data: { isActive: false },
      });

      await interaction.reply(
        v2Payload(t('bot.banWord.removed', { word: wordInput }), { ephemeral: true }),
      );
      return;
    }

    // sub === "add"
    const wordInput = interaction.options.getString('word', true).trim().toLowerCase();

    const existing = await prisma.word.findFirst({
      where: { guildId, word: wordInput, isActive: true },
    });

    if (existing) {
      await interaction.reply(
        v2Payload(t('bot.banWord.alreadyBanned', { word: wordInput }), { ephemeral: true }),
      );
      return;
    }

    await prisma.word.create({
      data: {
        guildId,
        word: wordInput,
        metadata: {},
      },
    });

    await interaction.reply(
      v2Payload(t('bot.banWord.added', { word: wordInput }), { ephemeral: true }),
    );
  },
};

export default banWordCommand;
