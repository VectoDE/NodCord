import { GuildVerificationLevel, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

function formatVerificationLevel(
  level: GuildVerificationLevel,
  t: ReturnType<typeof translatorForInteraction>,
): string {
  switch (level) {
    case GuildVerificationLevel.VeryHigh:
      return t('bot.serverinfo.verification.veryHigh');
    case GuildVerificationLevel.High:
      return t('bot.serverinfo.verification.high');
    case GuildVerificationLevel.Medium:
      return t('bot.serverinfo.verification.medium');
    case GuildVerificationLevel.Low:
      return t('bot.serverinfo.verification.low');
    default:
      return t('bot.serverinfo.verification.none');
  }
}

const serverInfoCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Display key information about this server.'),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply(v2Payload(t('bot.common.guildOnly'), { ephemeral: true }));
      return;
    }

    const guild = interaction.guild;
    const iconUrl = guild.iconURL();

    const owner = await guild.fetchOwner();
    const createdTimestamp = Math.floor(guild.createdTimestamp / 1000);
    const verificationLevel = formatVerificationLevel(guild.verificationLevel, t);
    const boostCount = guild.premiumSubscriptionCount ?? 0;

    const card = new V2CardBuilder().setColor('Blurple').setTitle(guild.name).setTimestamp();

    if (iconUrl) {
      card.setThumbnail(iconUrl);
      card.setAuthor({ name: guild.name, iconURL: iconUrl });
    } else {
      card.setAuthor({ name: guild.name });
    }

    card.addFields(
      { name: t('bot.serverinfo.serverId'), value: `\`${guild.id}\`` },
      { name: t('bot.serverinfo.owner'), value: `${owner.user.tag} (\`${owner.id}\`)` },
      { name: t('bot.common.members'), value: `${guild.memberCount}`, inline: true },
      { name: t('bot.common.roles'), value: `${guild.roles.cache.size}`, inline: true },
      { name: t('bot.serverinfo.emojis'), value: `${guild.emojis.cache.size}`, inline: true },
      { name: t('bot.serverinfo.verification'), value: verificationLevel, inline: true },
      { name: t('bot.serverinfo.boosts'), value: `${boostCount}`, inline: true },
      { name: t('bot.common.created'), value: `<t:${createdTimestamp}:R>` },
    );

    await interaction.reply(v2Payload(card));
  },
};

export default serverInfoCommand;
