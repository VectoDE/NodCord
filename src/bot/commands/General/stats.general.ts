import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  SlashCommandBuilder,
} from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';
import { translatorForInteraction } from '@/i18n';

import type { SlashCommandModule } from '@/bot/types';

function formatDuration(ms: number, t: ReturnType<typeof translatorForInteraction>): string {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const segments = [
    days ? t(days === 1 ? 'bot.stats.dayOne' : 'bot.stats.dayMany', { count: days }) : null,
    hours ? t(hours === 1 ? 'bot.stats.hourOne' : 'bot.stats.hourMany', { count: hours }) : null,
    minutes
      ? t(minutes === 1 ? 'bot.stats.minuteOne' : 'bot.stats.minuteMany', { count: minutes })
      : null,
    t(seconds === 1 ? 'bot.stats.secondOne' : 'bot.stats.secondMany', { count: seconds }),
  ].filter(Boolean);

  return segments.join(', ');
}

const statsCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Display current bot statistics.'),
  async execute(interaction, client) {
    const t = translatorForInteraction(interaction);
    const clientUser = client.user;
    if (!clientUser) {
      await interaction.reply(
        v2Payload(t('bot.common.clientNotReady'), {
          ephemeral: true,
        }),
      );
      return;
    }

    const totalMembers = client.guilds.cache.reduce(
      (accumulator, guild) => accumulator + guild.memberCount,
      0,
    );
    const uptimeMilliseconds = client.uptime ?? 0;

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel(t('bot.stats.supportServer'))
        .setStyle(ButtonStyle.Link)
        .setURL('https://discord.gg/Up4cjENT7n'),
      new ButtonBuilder()
        .setLabel(t('bot.stats.inviteMe'))
        .setStyle(ButtonStyle.Link)
        .setURL(
          `https://discord.com/oauth2/authorize?client_id=${clientUser.id}&scope=bot%20applications.commands&permissions=${PermissionsBitField.Flags.Administrator.toString()}`,
        ),
    );

    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setAuthor({ name: clientUser.username, iconURL: clientUser.displayAvatarURL() })
      .setThumbnail(clientUser.displayAvatarURL())
      .addFields(
        { name: t('bot.stats.servers'), value: `${client.guilds.cache.size}`, inline: true },
        { name: t('bot.membercount.total'), value: `${totalMembers}`, inline: true },
        {
          name: t('bot.stats.gatewayPing'),
          value: `${Math.round(client.ws.ping)}ms`,
          inline: true,
        },
        {
          name: t('bot.stats.uptime'),
          value: `\`\`\`${formatDuration(uptimeMilliseconds, t)}\`\`\``,
          inline: false,
        },
      )
      .setFooter({ text: t('bot.stats.footer', { id: clientUser.id }) })
      .setTimestamp();

    await interaction.reply(v2Payload(card, { actionRows: [buttons] }));
  },
};

export default statsCommand;
