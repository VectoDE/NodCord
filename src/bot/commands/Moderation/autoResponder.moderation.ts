import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import prisma from '@/services/prisma.service';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

async function ensureAutoresponder(guildId: string) {
  return prisma.autoresponder.upsert({
    where: { guildId },
    update: {},
    create: { guildId, autoresponses: [], metadata: {} },
  });
}

async function syncAutoresponderSnapshot(guildId: string, autoresponderId: string) {
  const entries = await prisma.autoResponderEntry.findMany({
    where: { autoresponderId },
    select: { trigger: true, response: true },
    orderBy: { createdAt: 'asc' },
  });

  await prisma.autoresponder.update({
    where: { id: autoresponderId },
    data: { autoresponses: entries },
  });

  return entries;
}

const autoResponderCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('autoresponder')
    .setDescription('Manage automatic responses for common triggers.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add an auto-response trigger.')
        .addStringOption((option) =>
          option
            .setName('trigger')
            .setDescription('What should trigger the response?')
            .setRequired(true)
            .setMaxLength(100),
        )
        .addStringOption((option) =>
          option
            .setName('response')
            .setDescription('What should the bot reply with?')
            .setRequired(true)
            .setMaxLength(1_000),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('remove')
        .setDescription('Remove an existing auto-response by trigger.')
        .addStringOption((option) =>
          option
            .setName('trigger')
            .setDescription('The trigger you previously configured.')
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('List configured auto-responses.'))
    .addSubcommand((sub) => sub.setName('remove-all').setDescription('Delete all auto-responses.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      await interaction.reply(
        v2Payload(t('bot.common.noPermission', { action: t('bot.autoResponder.action') }), {
          ephemeral: true,
        }),
      );
      return;
    }

    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    const autoresponder = await ensureAutoresponder(guildId);

    switch (subcommand) {
      case 'add': {
        const trigger = interaction.options.getString('trigger', true).trim().toLowerCase();
        const response = interaction.options.getString('response', true).trim();

        if (trigger.length === 0 || response.length === 0) {
          await interaction.reply(
            v2Payload(t('bot.autoResponder.emptyInput'), { ephemeral: true }),
          );
          return;
        }

        const existing = await prisma.autoResponderEntry.findFirst({
          where: {
            autoresponderId: autoresponder.id,
            trigger,
          },
        });

        if (existing) {
          await interaction.reply(
            v2Payload(t('bot.autoResponder.alreadyConfigured'), { ephemeral: true }),
          );
          return;
        }

        await prisma.autoResponderEntry.create({
          data: {
            autoresponderId: autoresponder.id,
            trigger,
            response,
            metadata: {},
          },
        });

        await syncAutoresponderSnapshot(guildId, autoresponder.id);

        const card = new V2CardBuilder()
          .setColor('Blurple')
          .setTitle(t('bot.autoResponder.addedTitle'))
          .addFields(
            { name: t('bot.autoResponder.triggerField'), value: `\`${trigger}\`` },
            { name: t('bot.autoResponder.responseField'), value: response.slice(0, 1024) },
          )
          .setTimestamp();

        await interaction.reply(v2Payload(card));
        break;
      }
      case 'remove': {
        const trigger = interaction.options.getString('trigger', true).trim().toLowerCase();

        const existing = await prisma.autoResponderEntry.findFirst({
          where: { autoresponderId: autoresponder.id, trigger },
        });

        if (!existing) {
          await interaction.reply(v2Payload(t('bot.autoResponder.notFound'), { ephemeral: true }));
          return;
        }

        await prisma.autoResponderEntry.delete({ where: { id: existing.id } });
        await syncAutoresponderSnapshot(guildId, autoresponder.id);

        await interaction.reply(
          v2Payload(t('bot.autoResponder.removed', { trigger }), { ephemeral: true }),
        );
        break;
      }
      case 'list': {
        const entries = await prisma.autoResponderEntry.findMany({
          where: { autoresponderId: autoresponder.id },
          orderBy: { createdAt: 'asc' },
        });

        if (entries.length === 0) {
          await interaction.reply(
            v2Payload(t('bot.autoResponder.noneConfigured'), { ephemeral: true }),
          );
          return;
        }

        const card = new V2CardBuilder()
          .setColor('Blurple')
          .setTitle(t('bot.autoResponder.listTitle'))
          .setTimestamp();

        for (const [index, entry] of entries.entries()) {
          card.addFields({
            name: `#${index + 1} — ${entry.trigger}`,
            value: entry.response.slice(0, 1024),
          });
        }

        await interaction.reply(v2Payload(card, { ephemeral: true }));
        break;
      }
      case 'remove-all': {
        await prisma.autoResponderEntry.deleteMany({
          where: { autoresponderId: autoresponder.id },
        });
        await syncAutoresponderSnapshot(guildId, autoresponder.id);

        await interaction.reply(v2Payload(t('bot.autoResponder.removedAll'), { ephemeral: true }));
        break;
      }
    }
  },
};

export default autoResponderCommand;
