import { randomInt } from 'crypto';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { SlashCommandBuilder } from 'discord.js';

import { pickRandom } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const MOVES: MessageKey[] = [
  'bot.fight.move1',
  'bot.fight.move2',
  'bot.fight.move3',
  'bot.fight.move4',
  'bot.fight.move5',
];

const fightCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('fight')
    .setDescription('Challenge a member to a friendly simulated fight.')
    .addUserOption((option) =>
      option.setName('opponent').setDescription('Who do you challenge?').setRequired(true),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    const challenger = interaction.user;
    const opponent = interaction.options.getUser('opponent', true);
    if (opponent.id === challenger.id) {
      await interaction.reply(v2Payload(t('bot.fight.self'), { ephemeral: true }));
      return;
    }
    let challengerHp = 100;
    let opponentHp = 100;
    const rounds: string[] = [];
    while (challengerHp > 0 && opponentHp > 0 && rounds.length < 10) {
      const challengerTurn = rounds.length % 2 === 0;
      const damage = randomInt(8, 31);
      const move = t(pickRandom(MOVES));
      if (challengerTurn) {
        opponentHp -= damage;
        rounds.push(
          t('bot.fight.round', {
            attacker: String(challenger),
            move,
            defender: String(opponent),
            damage,
          }),
        );
      } else {
        challengerHp -= damage;
        rounds.push(
          t('bot.fight.round', {
            attacker: String(opponent),
            move,
            defender: String(challenger),
            damage,
          }),
        );
      }
    }
    const winner = challengerHp > opponentHp ? challenger : opponent;
    const card = new V2CardBuilder()
      .setColor('Red')
      .setTitle(`${challenger.username} vs ${opponent.username}`)
      .setDescription(rounds.join('\n'))
      .addFields({
        name: t('bot.fight.result'),
        value: t('bot.fight.wins', {
          winner: String(winner),
          hp: Math.max(challengerHp, opponentHp),
        }),
      })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default fightCommand;
