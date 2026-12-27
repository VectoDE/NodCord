import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { pickRandom } from '@/bot/services/commandToolkit.service';
import { addQuote, listQuotes } from '@/bot/services/guildFeatures.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('quote-wall')
    .setDescription('Collect memorable quotes from this server.')
    .addSubcommand((sub) =>
      sub
        .setName('add')
        .setDescription('Add a quote.')
        .addStringOption((option) =>
          option.setName('text').setDescription('The quote.').setRequired(true).setMaxLength(500),
        )
        .addUserOption((option) =>
          option.setName('author').setDescription('Who said it.').setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('random').setDescription('Show a random quote.'))
    .addSubcommand((sub) => sub.setName('list').setDescription('List the latest quotes.')),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction)) || !interaction.guild) return;
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'add') {
      const text = interaction.options.getString('text', true).trim();
      const author = interaction.options.getUser('author', true);
      const count = addQuote(interaction.guild.id, {
        text,
        authorId: author.id,
        addedById: interaction.user.id,
        at: Date.now(),
      });
      await interaction.reply(
        v2Payload(t('bot.quoteWall.saved', { count, text, author: `${author}` })),
      );
      return;
    }
    const quotes = listQuotes(interaction.guild.id);
    if (quotes.length === 0) {
      await interaction.reply(v2Payload(t('bot.quoteWall.empty'), { ephemeral: true }));
      return;
    }
    if (subcommand === 'random') {
      const quote = pickRandom(quotes);
      await interaction.reply(
        v2Payload(t('bot.quoteWall.quote', { text: quote.text, author: `<@${quote.authorId}>` })),
      );
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(t('bot.quoteWall.title'))
      .setDescription(
        quotes
          .slice(-10)
          .map((quote) =>
            t('bot.quoteWall.quote', {
              text: quote.text.slice(0, 150),
              author: `<@${quote.authorId}>`,
            }),
          )
          .join('\n\n'),
      )
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default command;
