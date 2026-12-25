import { Events } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { recordDeletedMessage } from '@/bot/services/guildFeatures.service';
import { loadGuildLogChannelId } from '@/services/guildSettings.service';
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
    // The log channel is the database-backed `logChannelId` setup setting (#172).
    const logChannelId = await loadGuildLogChannelId(message.guild.id).catch(() => null);
    if (logChannelId && message.channelId !== logChannelId) {
      const channel = await message.guild.channels.fetch(logChannelId).catch(() => null);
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
