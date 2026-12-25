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
import type { BotEventModule, NodCordClient } from '@/bot/types';

const botPingEvent: BotEventModule<'messageCreate'> = {
  name: Events.MessageCreate,
  async execute(client: NodCordClient, message: Message) {
    if (message.author.bot) return;

    const clientId = client.user?.id ?? settingString('discordClientId');
    if (!clientId) return;

    if (!message.content.startsWith(`<@${clientId}>`)) return;

    const pingCard = new V2CardBuilder()
      .setColor('Random')
      .setTitle('Who mentioned me?')
      .setDescription(
        `Hey there **${message.author.username}**, here is some useful information...`,
      )
      .setTimestamp()
      .setThumbnail(client.user?.displayAvatarURL() ?? null)
      .setFooter({ text: `Requested by ${message.author.username}` });

    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${client.user?.id ?? clientId}&scope=bot&permissions=${PermissionsBitField.Flags.Administrator}`;

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setEmoji('🤖')
        .setLabel('Invite Me')
        .setURL(inviteUrl)
        .setStyle(ButtonStyle.Link),
      new ButtonBuilder()
        .setEmoji('🛡️')
        .setLabel('Support Server')
        .setURL(settingString('discordSupportServerUrl'))
        .setStyle(ButtonStyle.Link),
    );

    await message.reply(v2Payload(pingCard, { actionRows: [buttons] }));
  },
};

export default botPingEvent;
