import { Events } from 'discord.js';

import { findReactionRole } from '@/bot/services/guildFeatures.service';
import type { BotEventModule } from '@/bot/types';

/** Removes the configured reaction role again (see `/reaction-role`). */
const messageReactionRemoveEvent: BotEventModule<'messageReactionRemove'> = {
  name: Events.MessageReactionRemove,
  async execute(_client, reaction, user) {
    if (user.bot || !reaction.message.guild) return;
    const emoji = reaction.emoji.name ?? '';
    const binding = findReactionRole(reaction.message.guild.id, reaction.message.id, emoji);
    if (!binding) return;
    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    await member?.roles.remove(binding.roleId, 'Reaction role removed').catch(() => undefined);
  },
};

export default messageReactionRemoveEvent;
