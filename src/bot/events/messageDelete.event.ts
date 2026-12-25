import { Events } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { getGuildSettings, recordDeletedMessage } from '@/bot/services/guildFeatures.service';
import type { BotEventModule } from '@/bot/types';

/** Records the last deleted message per channel for `/snipe` and logging. */
const messageDeleteEvent: BotEventModule<'messageDelete'> = {
  name: Events.MessageDelete,
  async execute(_client, message) {
    if (!message.guild || message.author?.bot) return;
    if (message.author && message.content) {
      recordDeletedMessage(message.channelId, {
        content: message.content,
        authorId: message.author.id,
        authorTag: message.author.tag,
        deletedAt: Date.now(),
      });
    }
    const settings = getGuildSettings(message.guild.id);
    if (settings.loggingChannelId && message.channelId !== settings.loggingChannelId) {
      const channel = await message.guild.channels
        .fetch(settings.loggingChannelId)
        .catch(() => null);
      if (channel?.isTextBased() && 'send' in channel) {
        await channel
          .send(
            v2Payload(
              `🗑️ Message by ${message.author ?? 'unknown'} deleted in <#${message.channelId}>: ${(message.content ?? '').slice(0, 500)}`,
            ),
          )
          .catch(() => undefined);
      }
    }
  },
};

export default messageDeleteEvent;
