import { Events } from 'discord.js';

import { findReactionRole } from '@/bot/services/guildFeatures.service';
import type { BotEventModule } from '@/bot/types';

/** Grants the configured reaction role (see `/reaction-role`). */
const messageReactionAddEvent: BotEventModule<'messageReactionAdd'> = {
  name: Events.MessageReactionAdd,
  async execute(_client, reaction, user) {
    if (user.bot || !reaction.message.guild) return;
    const emoji = reaction.emoji.name ?? '';
    const binding = findReactionRole(reaction.message.guild.id, reaction.message.id, emoji);
    if (!binding) return;
    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    await member?.roles.add(binding.roleId, 'Reaction role').catch(() => undefined);
  },
};

export default messageReactionAddEvent;
