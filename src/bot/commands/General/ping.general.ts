import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2EditPayload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

const pingCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Display the bot latency and gateway heartbeat.'),
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    await interaction.editReply(v2EditPayload('Pinging...'));
    const reply = await interaction.fetchReply();

    const latency = reply.createdTimestamp - interaction.createdTimestamp;
    const gatewayPing = Math.round(interaction.client.ws.ping);

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle('Pong!')
      .addFields(
        { name: 'Round-trip latency', value: `${latency}ms`, inline: true },
        { name: 'Gateway heartbeat', value: `${gatewayPing}ms`, inline: true },
      )
      .setTimestamp();

    await interaction.editReply(v2EditPayload(card));
  },
};

export default pingCommand;
