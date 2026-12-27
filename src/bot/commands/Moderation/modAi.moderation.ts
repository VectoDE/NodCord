import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild, requirePermission } from '@/bot/services/commandToolkit.service';
import { getGuildSettings, modRiskScore } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Transparent, rule-based message risk check. It is a heuristic with named
 * reasons, not a machine-learning model, and it never punishes on its own:
 * with the filter on, high-risk messages are deleted and logged.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('mod-ai')
    .setDescription('Rule-based message risk check (heuristic, with reasons).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((sub) =>
      sub
        .setName('toggle')
        .setDescription('Delete and log high-risk messages automatically.')
        .addBooleanOption((option) =>
          option.setName('enabled').setDescription('Turn the filter on or off.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('check')
        .setDescription('Score a text without posting it.')
        .addStringOption((option) =>
          option
            .setName('text')
            .setDescription('Text to score.')
            .setRequired(true)
            .setMaxLength(2000),
        ),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (
      !(await requirePermission(
        interaction,
        PermissionFlagsBits.ManageMessages,
        t('bot.modAi.action'),
      ))
    ) {
      return;
    }
    if (interaction.options.getSubcommand() === 'check') {
      const { score, reasons } = modRiskScore(interaction.options.getString('text', true));
      const reasonLabels: Record<string, string> = {
        'self-harm encouragement': t('bot.modAi.reason.selfHarm'),
        insult: t('bot.modAi.reason.insult'),
        'character spam': t('bot.modAi.reason.characterSpam'),
        'link flood': t('bot.modAi.reason.linkFlood'),
        'shouting (caps)': t('bot.modAi.reason.shouting'),
        'server invite': t('bot.modAi.reason.serverInvite'),
        'possible leaked token': t('bot.modAi.reason.leakedToken'),
      };
      await interaction.reply(
        v2Payload(
          t('bot.modAi.score', {
            score,
            reasons: reasons.length
              ? reasons.map((reason) => reasonLabels[reason] ?? reason).join(', ')
              : t('bot.modAi.noRuleMatched'),
          }),
          { ephemeral: true },
        ),
      );
      return;
    }
    const settings = getGuildSettings(interaction.guild.id);
    settings.modAi = interaction.options.getBoolean('enabled', true);
    await interaction.reply(
      v2Payload(
        t('bot.modAi.status', {
          state: t(settings.modAi ? 'bot.moderation.stateOn' : 'bot.moderation.stateOff'),
        }),
        { ephemeral: true },
      ),
    );
  },
};

export default command;
