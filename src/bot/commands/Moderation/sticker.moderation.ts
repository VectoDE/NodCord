import {
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type Collection,
  type Message,
  type Sticker,
  type TextChannel,
} from 'discord.js';

import { v2EditPayload, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

type GuildSticker = Sticker & { url: string };

const stealStickerCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('steal-sticker')
    .setDescription('Import a sticker from another server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuildExpressions)) {
      await interaction.reply(v2Payload(t('bot.sticker.permissionNeeded'), { ephemeral: true }));
      return;
    }

    const channel = interaction.channel;
    if (!channel || channel.type !== ChannelType.GuildText) {
      await interaction.reply(v2Payload(t('bot.sticker.textOnly'), { ephemeral: true }));
      return;
    }

    const guild = interaction.guild;
    if (!guild) {
      await interaction.reply(v2Payload(t('bot.sticker.noGuildContext'), { ephemeral: true }));
      return;
    }

    await interaction.reply(v2Payload(t('bot.sticker.prompt'), { ephemeral: true }));

    const textChannel = channel as TextChannel;

    const collector = textChannel.createMessageCollector({
      filter: (message: Message) => message.author.id === interaction.user.id,
      time: 15_000,
      max: 1,
    });

    collector.once('collect', async (message: Message) => {
      const stickers: Collection<string, Sticker> = message.stickers;
      const sticker = stickers.first() as GuildSticker | undefined;

      if (!sticker) {
        await interaction.editReply(v2EditPayload(t('bot.sticker.noSticker')));
        return;
      }

      if (sticker.url.endsWith('.json')) {
        await interaction.editReply(v2EditPayload(t('bot.sticker.cannotImport')));
        return;
      }

      const botMember = guild.members.me;
      if (!botMember?.permissions.has(PermissionFlagsBits.ManageGuildExpressions)) {
        await interaction.editReply(v2EditPayload(t('bot.sticker.botMissingPermission')));
        return;
      }

      try {
        const created = await guild.stickers.create({
          name: sticker.name ?? `imported-${Date.now()}`,
          file: sticker.url,
          description: sticker.description ?? '',
          tags: sticker.tags ?? 'sticker',
        });

        await interaction.editReply(
          v2EditPayload(t('bot.sticker.added', { name: created.name ?? '' })),
        );
      } catch (error) {
        await interaction.editReply(v2EditPayload(t('bot.sticker.failed')));
      }
    });

    collector.once('end', async (_collected, reason) => {
      if (reason === 'time') {
        await interaction.editReply(v2EditPayload(t('bot.sticker.timedOut')));
      }
    });
  },
};

export default stealStickerCommand;
