import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

/** Latest activity in this server: newest member and recent messages here. */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('latest')
    .setDescription('Show the latest activity in this server.'),
  async execute(interaction) {
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const members = await interaction.guild.members.fetch().catch(() => null);
    const newest = members
      ? [...members.values()]
          .filter((member) => member.joinedAt)
          .sort((a, b) => (b.joinedAt?.getTime() ?? 0) - (a.joinedAt?.getTime() ?? 0))[0]
      : undefined;
    const lines: string[] = [];
    if (newest?.joinedAt) {
      lines.push(
        `👋 Newest member: ${newest.user} (joined <t:${Math.floor(newest.joinedAt.getTime() / 1000)}:R>)`,
      );
    }
    lines.push(`👥 Members: **${interaction.guild.memberCount}**`);
    const channel = interaction.channel;
    if (channel?.isTextBased() && 'messages' in channel) {
      const messages = await channel.messages.fetch({ limit: 5 }).catch(() => null);
      messages?.forEach((message) => {
        if (!message.author.bot && message.content) {
          lines.push(
            `💬 ${message.author}: ${message.content.slice(0, 80)} (<t:${Math.floor(message.createdTimestamp / 1000)}:R>)`,
          );
        }
      });
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`🆕 Latest in ${interaction.guild.name}`)
      .setDescription(lines.join('\n'))
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
