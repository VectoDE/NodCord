import { SlashCommandBuilder } from 'discord.js';

import { v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  endTicTacToe,
  getTicTacToe,
  markGlobalStateDirty,
  renderTicTacToe,
  startTicTacToe,
  ticTacToeBotMove,
  ticTacToeWinner,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('tic-tac-toe')
    .setDescription('Play tic-tac-toe against a member or the bot.')
    .addSubcommand((sub) =>
      sub
        .setName('start')
        .setDescription('Start a game (no opponent = against the bot).')
        .addUserOption((option) =>
          option.setName('opponent').setDescription('Opponent member.').setRequired(false),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('move')
        .setDescription('Place your mark (1-9).')
        .addIntegerOption((option) =>
          option
            .setName('cell')
            .setDescription('Cell number as shown on the board.')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(9),
        ),
    ),
  async execute(interaction) {
    if (!(await requireGuild(interaction))) return;
    const t = translatorForInteraction(interaction);
    if (interaction.options.getSubcommand() === 'start') {
      const opponent = interaction.options.getUser('opponent');
      if (opponent && (opponent.bot || opponent.id === interaction.user.id)) {
        await interaction.reply(v2Payload(t('bot.ticTacToe.pickOpponent'), { ephemeral: true }));
        return;
      }
      const game = {
        board: Array.from({ length: 9 }, () => null) as Array<'X' | 'O' | null>,
        players: [interaction.user.id, opponent?.id ?? 'bot'] as [string, string],
        turn: 0 as const,
      };
      startTicTacToe(interaction.channelId, game);
      await interaction.reply(
        v2Payload(
          t('bot.ticTacToe.start', {
            user: String(interaction.user),
            opponent: opponent ? String(opponent) : t('bot.ticTacToe.theBot'),
            board: renderTicTacToe(game.board),
          }),
        ),
      );
      return;
    }
    const game = getTicTacToe(interaction.channelId);
    if (!game) {
      await interaction.reply(v2Payload(t('bot.ticTacToe.none'), { ephemeral: true }));
      return;
    }
    if (game.players[game.turn] !== interaction.user.id) {
      await interaction.reply(v2Payload(t('bot.ticTacToe.notYourTurn'), { ephemeral: true }));
      return;
    }
    const cell = interaction.options.getInteger('cell', true) - 1;
    if (game.board[cell]) {
      await interaction.reply(v2Payload(t('bot.ticTacToe.cellTaken'), { ephemeral: true }));
      return;
    }
    game.board[cell] = game.turn === 0 ? 'X' : 'O';
    let winner = ticTacToeWinner(game.board);
    if (!winner && game.players[1] === 'bot') {
      const botCell = ticTacToeBotMove(game.board);
      if (botCell >= 0) game.board[botCell] = 'O';
      winner = ticTacToeWinner(game.board);
    } else if (!winner) {
      game.turn = game.turn === 0 ? 1 : 0;
    }
    markGlobalStateDirty();
    const board = `\`\`\`\n${renderTicTacToe(game.board)}\n\`\`\``;
    if (winner) {
      endTicTacToe(interaction.channelId);
      const text =
        winner === 'draw'
          ? t('bot.ticTacToe.draw', { board })
          : t('bot.ticTacToe.wins', {
              winner:
                winner === 'X'
                  ? `<@${game.players[0]}>`
                  : game.players[1] === 'bot'
                    ? t('bot.ticTacToe.botWins')
                    : `<@${game.players[1]}>`,
              board,
            });
      await interaction.reply(v2Payload(text));
      return;
    }
    const next =
      game.players[1] === 'bot' ? String(interaction.user) : `<@${game.players[game.turn]}>`;
    await interaction.reply(v2Payload(t('bot.ticTacToe.toMove', { board, player: next })));
  },
};

export default command;
