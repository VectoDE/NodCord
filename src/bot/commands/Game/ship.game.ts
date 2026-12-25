import { EmbedBuilder, SlashCommandBuilder } from 'discord.js';

import { shipPercent } from '@/bot/services/commandToolkit.service';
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
    const first = interaction.options.getUser('first', true);
    const second = interaction.options.getUser('second', true);
    if (first.id === second.id) {
      await interaction.reply({
        content: 'Self-love is important, but pick two different members.',
        ephemeral: true,
      });
      return;
    }
    const percent = shipPercent(first.id, second.id);
    const filled = Math.round(percent / 10);
    const bar = '❤️'.repeat(filled) + '🤍'.repeat(10 - filled);
    const verdict =
      percent >= 80
        ? 'A perfect match!'
        : percent >= 50
          ? 'There is real potential here.'
          : percent >= 25
            ? 'It could work with effort.'
            : 'The stars say: just friends.';
    const embed = new EmbedBuilder()
      .setColor('LuminousVividPink')
      .setTitle('💘 Compatibility')
      .setDescription(`${first} × ${second}\n\n${bar}\n**${percent}%** — ${verdict}`)
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export default shipCommand;
