import { GuildVerificationLevel, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

function formatVerificationLevel(level: GuildVerificationLevel): string {
  switch (level) {
    case GuildVerificationLevel.VeryHigh:
      return 'Very High';
    case GuildVerificationLevel.High:
      return 'High';
    case GuildVerificationLevel.Medium:
      return 'Medium';
    case GuildVerificationLevel.Low:
      return 'Low';
    default:
      return 'None';
  }
}

const serverInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Display key information about this server.'),
  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(
        v2Payload('This command can only be used inside a server.', { ephemeral: true }),
      );
      return;
    }

    const guild = interaction.guild;
    const iconUrl = guild.iconURL();

    const owner = await guild.fetchOwner();
    const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);
    const verificationLevel = formatVerificationLevel(guild.verificationLevel);
    const boostCount = guild.premiumSubscriptionCount ?? 0;

    const card = new V2CardBuilder().setColor('Blurple').setTitle(guild.name).setTimestamp();

    if (iconUrl) {
      card.setThumbnail(iconUrl);
      card.setAuthor({ name: guild.name, iconURL: iconUrl });
    } else {
      card.setAuthor({ name: guild.name });
    }

    card.addFields(
      { name: 'Server ID', value: `\`${guild.id}\`` },
      { name: 'Owner', value: `${owner.user.tag} (\`${owner.id}\`)` },
      { name: 'Members', value: `${guild.memberCount}`, inline: true },
      { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
      { name: 'Emojis', value: `${guild.emojis.cache.size}`, inline: true },
      { name: 'Verification', value: verificationLevel, inline: true },
      { name: 'Boosts', value: `${boostCount}`, inline: true },
      { name: 'Created', value: `<t:${createdTimestamp}:R>` },
    );

    await interaction.reply(v2Payload(card));
  },
};

export default serverInfoCommand;
