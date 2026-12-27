import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  connect4Drop,
  connect4Winner,
  endConnect4,
  getConnect4,
  markGlobalStateDirty,
  newConnect4Board,
  renderConnect4,
  startConnect4,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('connect-4')
    .setDescription('Play Connect Four against another member.')
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('Start a game.')
        .addUserOption((option) =>
          option.setName('opponent').setDescription('Opponent member.').setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('drop')
        .setDescription('Drop a disc into a column (1-7).')
        .addIntegerOption((option) =>
          option
            .setName('column')
            .setDescription('Column number.')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(7),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const t = translatorForInteraction(interaction);
    if (interaction.options.getSubcommand() === 'start') {
      const opponent = interaction.options.getUser('opponent', true);
      if (opponent.bot || opponent.id === interaction.user.id) {
        await interaction.reply(v2Payload(t('bot.connect4.pickOpponent'), { ephemeral: true }));
        return;
      }
      const game = {
        board: newConnect4Board(),
        players: [interaction.user.id, opponent.id] as [string, string],
        turn: 0 as const,
      };
      startConnect4(interaction.channelId, game);
      await interaction.reply(
        v2Payload(
          t('bot.connect4.start', {
            user: String(interaction.user),
            opponent: String(opponent),
            board: renderConnect4(game.board),
          }),
        ),
      );
      return;
    }
    const game = getConnect4(interaction.channelId);
    if (!game) {
      await interaction.reply(v2Payload(t('bot.connect4.none'), { ephemeral: true }));
      return;
    }
    if (game.players[game.turn] !== interaction.user.id) {
      await interaction.reply(v2Payload(t('bot.connect4.notYourTurn'), { ephemeral: true }));
      return;
    }
    const column = interaction.options.getInteger('column', true) - 1;
    const mark = game.turn === 0 ? 'R' : 'Y';
    if (connect4Drop(game.board, column, mark) < 0) {
      await interaction.reply(v2Payload(t('bot.connect4.columnFull'), { ephemeral: true }));
      return;
    }
    const winner = connect4Winner(game.board);
    const board = renderConnect4(game.board);
    if (winner) {
      endConnect4(interaction.channelId);
      await interaction.reply(
        v2Payload(
          winner === 'draw'
            ? t('bot.connect4.draw', { board })
            : t('bot.connect4.wins', {
                winner: `<@${game.players[winner === 'R' ? 0 : 1]}>`,
                board,
              }),
        ),
      );
      return;
    }
    game.turn = game.turn === 0 ? 1 : 0;
    markGlobalStateDirty();
    await interaction.reply(
      v2Payload(t('bot.connect4.toMove', { board, player: `<@${game.players[game.turn]}>` })),
    );
  },
};

export default command;
