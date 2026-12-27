import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events,
  PermissionsBitField,
  type Message,
} from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { settingString } from '@/bot/services/botConfig.service';
import { createTranslator, resolveLocale } from '@/i18n';
import type { BotEventModule, NodCordClient } from '@/bot/types';

const botPingEvent: BotEventModule<'messageCreate'> = {
  name: Events.MessageCreate,
  async execute(client: NodCordClient, message: Message) {
    if (message.author.bot) return;

    const clientId = client.user?.id ?? settingString('discordClientId');
    if (!clientId) return;

    if (!message.content.startsWith(`<@${clientId}>`)) return;

    const t = createTranslator(resolveLocale(message.guild?.preferredLocale));

    const pingCard = new V2CardBuilder()
      .setColor('Random')
      .setTitle(t('bot.mention.title'))
      .setDescription(t('bot.mention.description', { user: message.author.username }))
      .setTimestamp()
      .setThumbnail(client.user?.displayAvatarURL() ?? null)
      .setFooter({ text: t('bot.mention.requestedBy', { user: message.author.username }) });

    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${client.user?.id ?? clientId}&scope=bot&permissions=${PermissionsBitField.Flags.Administrator}`;

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(t('bot.mention.inviteMe'))
        .setURL(inviteUrl)
        .setStyle(ButtonStyle.Link),
      new ButtonBuilder()
        .setLabel(t('bot.mention.supportServer'))
        .setURL(settingString('discordSupportServerUrl'))
        .setStyle(ButtonStyle.Link),
    );

    await message.reply(v2Payload(pingCard, { actionRows: [buttons] }));
  },
};

export default botPingEvent;
