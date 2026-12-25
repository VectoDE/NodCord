import { randomInt } from 'crypto';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import type { SlashCommandModule } from '@/bot/types';

const MOVES = ['lands a flying kick on', 'throws a pillow at', 'bonks', 'outsmarts', 'tickles'];

const fightCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('fight')
    .setDescription('Challenge a member to a friendly simulated fight.')
    .addUserOption((option) =>
      option.setName('opponent').setDescription('Who do you challenge?').setRequired(true),
    ),
  async execute(interaction) {
    const challenger = interaction.user;
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.id === challenger.id) {
      await interaction.reply(v2Payload('You cannot fight yourself.', { ephemeral: true }));
      return;
    }
    let challengerHp = 100;
    let opponentHp = 100;
    const rounds: string[] = [];
    while (challengerHp > 0 && opponentHp > 0 && rounds.length < 10) {
      const challengerTurn = rounds.length % 2 === 0;
      const damage = randomInt(8, 31);
      if (challengerTurn) {
        opponentHp -= damage;
        rounds.push(`${challenger} ${pickRandom(MOVES)} ${opponent} for **${damage}** damage.`);
      } else {
        challengerHp -= damage;
        rounds.push(`${opponent} ${pickRandom(MOVES)} ${challenger} for **${damage}** damage.`);
      }
    }
    const winner = challengerHp > opponentHp ? challenger : opponent;
    const card = new V2CardBuilder()
      .setColor('Red')
      .setTitle(`⚔️ ${challenger.username} vs ${opponent.username}`)
      .setDescription(rounds.join('\n'))
      .addFields({
        name: 'Result',
        value: `🏆 ${winner} wins with ${Math.max(challengerHp, opponentHp)} HP left!`,
      })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default fightCommand;
