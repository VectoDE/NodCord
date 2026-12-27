import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import {
  parseBirthday,
  setBirthday,
  upcomingBirthdays,
} from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('birthday')
    .setDescription('Set your birthday and see upcoming birthdays.')
    .addSubcommand((sub) =>
      sub
        .setName('set')
        .setDescription('Set your birthday (day.month, no year needed).')
        .addStringOption((option) =>
          option
            .setName('date')
            .setDescription('Day and month, e.g. 24.12')
            .setRequired(true)
            .setMaxLength(10),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('upcoming').setDescription('Next birthdays in this server.'),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    if (interaction.options.getSubcommand() === 'set') {
      const parsed = parseBirthday(interaction.options.getString('date', true));
      if (!parsed) {
        await interaction.reply(v2Payload(t('bot.birthday.invalid'), { ephemeral: true }));
        return;
      }
      setBirthday(interaction.guild.id, interaction.user.id, parsed);
      const [month, day] = parsed.split('-');
      await interaction.reply(
        v2Payload(t('bot.birthday.saved', { date: `${day}.${month}` }), { ephemeral: true }),
      );
      return;
    }
    const upcoming = upcomingBirthdays(interaction.guild.id);
    const card = new V2CardBuilder()
      .setColor('Fuchsia')
      .setTitle(t('bot.birthday.title'))
      .setDescription(
        upcoming.length
          ? upcoming
              .map((entry) => {
                const [month, day] = entry.monthDay.split('-');
                const when =
                  entry.inDays === 0
                    ? t('bot.birthday.today')
                    : entry.inDays === 1
                      ? t('bot.birthday.tomorrow')
                      : t('bot.birthday.inDays', { days: entry.inDays });
                return `<@${entry.userId}> — ${day}.${month} (${when})`;
              })
              .join('\n')
          : t('bot.birthday.empty'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
