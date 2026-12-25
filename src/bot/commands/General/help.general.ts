import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, V2_MAX_TEXT_LENGTH, v2Payload } from '@/bot/components/v2';
import type { SlashCommandModule } from '@/bot/types';
import { createTranslator, resolveLocale, translate } from '@/i18n';
import type { SupportedLocale } from '@/i18n';

export interface HelpEntry {
  name: string;
  description: string;
}

/** Command-list budget: Discord text limit minus title/field/footer margin. */
const HELP_TEXT_BUDGET = V2_MAX_TEXT_LENGTH - 400;

function formatLine(entry: HelpEntry): string {
  return `**/${entry.name}** - ${entry.description}`;
}

export function buildHelpCard(entries: HelpEntry[], locale: SupportedLocale = 'en'): V2CardBuilder {
  const t = createTranslator(locale);
  const card = new V2CardBuilder().setColor(0x5865f2).setTitle(t('bot.help.title')).setTimestamp();

  if (entries.length === 0) {
    return card.setDescription(t('bot.help.empty'));
  }

  const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name));
  const lines: string[] = [];
  let used = 0;
  for (const entry of sorted) {
    const line = formatLine(entry);
    if (used + line.length + 1 > HELP_TEXT_BUDGET) break;
    lines.push(line);
    used += line.length + 1;
  }

  card.addFields({ name: t('bot.help.commandsField'), value: lines.join('\n') });
  const hidden = sorted.length - lines.length;
  return card.setFooter({
    text:
      hidden > 0
        ? t('bot.help.shownOfTotal', { shown: lines.length, total: sorted.length })
        : sorted.length === 1
          ? t('bot.help.availableOne')
          : t('bot.help.availableOther', { count: sorted.length }),
  });
}

const helpCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription(translate('en', 'bot.help.description'))
    .setDescriptionLocalizations({ de: translate('de', 'bot.help.description') }),
  async execute(interaction, client) {
    const locale = resolveLocale(interaction.locale, interaction.guildLocale);
    const t = createTranslator(locale);
    const entries: HelpEntry[] = Array.from(client.commands.values()).map((command) => {
      const json = command.data.toJSON();
      const localized = locale === 'de' ? json.description_localizations?.['de'] : undefined;
      return {
        name: json.name,
        description: localized ?? json.description ?? t('bot.help.noDescription'),
      };
    });

    await interaction.reply(v2Payload(buildHelpCard(entries, locale), { ephemeral: true }));
  },
};

export default helpCommand;
