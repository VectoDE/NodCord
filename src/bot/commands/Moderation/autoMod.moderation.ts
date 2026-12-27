import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

type FilterKey =
  | 'antiCaps'
  | 'antiInvite'
  | 'antiAttachment'
  | 'antiMassMention'
  | 'antiSpam'
  | 'antiToken'
  | 'modAi';

const FILTERS: Array<readonly [FilterKey, MessageKey]> = [
  ['antiCaps', 'bot.autoMod.filter.antiCaps'],
  ['antiInvite', 'bot.autoMod.filter.antiInvite'],
  ['antiAttachment', 'bot.autoMod.filter.antiAttachment'],
  ['antiMassMention', 'bot.autoMod.filter.antiMassMention'],
  ['antiSpam', 'bot.autoMod.filter.antiSpam'],
  ['antiToken', 'bot.autoMod.filter.antiToken'],
  ['modAi', 'bot.autoMod.filter.modAi'],
];

/** Master switch plus an overview of every message filter. */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Master switch and overview for all message filters.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((sub) =>
      sub
        .setName('toggle')
        .setDescription('Turn every message filter on or off at once.')
        .addBooleanOption((option) =>
          option.setName('enabled').setDescription('Master switch.').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('status').setDescription('Show all filter states.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageGuild,
        t('bot.moderation.action'),
      ))
    ) {
      return;
    }
    const settings = getGuildSettings(interaction.guild.id);
    if (interaction.options.getSubcommand() === 'toggle') {
      settings.autoMod = interaction.options.getBoolean('enabled', true);
    }
    const lines = FILTERS.map(([key, labelKey]) => {
      const state = t(
        settings[key] || settings.autoMod ? 'bot.autoMod.stateOn' : 'bot.autoMod.stateOff',
      );
      const viaMaster = settings.autoMod && !settings[key] ? t('bot.autoMod.viaMaster') : '';
      return `${state}: ${t(labelKey)}${viaMaster}`;
    });
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.autoMod.title'))
      .setDescription(
        `${t('bot.autoMod.master', {
          state: t(settings.autoMod ? 'bot.moderation.stateOn' : 'bot.moderation.stateOff'),
        })}\n\n${lines.join('\n')}`,
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card, { ephemeral: true }));
  },
};

export default command;
