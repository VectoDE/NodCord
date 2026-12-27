import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { shipPercent } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const shipCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('ship')
    .setDescription('Check the (totally scientific) compatibility of two members.')
    .addUserOption((option) =>
      option.setName('first').setDescription('First member.').setRequired(true),
    )
    .addUserOption((option) =>
      option.setName('second').setDescription('Second member.').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const first = interaction.options.getUser('first', true);
    const second = interaction.options.getUser('second', true);
    if (first.id === second.id) {
      await interaction.reply(v2Payload(t('bot.ship.self'), { ephemeral: true }));
      return;
    }
    const percent = shipPercent(first.id, second.id);
    const filled = Math.round(percent / 10);
    const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
    const verdict =
      percent >= 80
        ? t('bot.ship.perfect')
        : percent >= 50
          ? t('bot.ship.potential')
          : percent >= 25
            ? t('bot.ship.effort')
            : t('bot.ship.friends');
    const card = new V2CardBuilder()
      .setColor('LuminousVividPink')
      .setTitle(t('bot.ship.title'))
      .setDescription(`${first} × ${second}\n\n${bar}\n**${percent}%** — ${verdict}`)
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default shipCommand;
