import { SlashCommandBuilder } from 'discord.js';

import { createShortLink, resolveShortLink } from '@/bot/services/guildFeatures.service';
import type { SlashCommandModule } from '@/bot/types';

/**
 * Short codes for links, resolved inside Discord with `/short-link open`.
 * There is no public redirect server behind this; codes live while the bot
 * runs, like `/reminder`.
 */
const command: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('short-link')
    .setDescription('Create and resolve short link codes.')
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a short code for an https link.')
        .addStringOption((option) =>
          option
            .setName('url')
            .setDescription('https URL to shorten.')
            .setRequired(true)
            .setMaxLength(500),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('open')
        .setDescription('Resolve a short code.')
        .addStringOption((option) =>
          option
            .setName('code')
            .setDescription('The short code.')
            .setRequired(true)
            .setMaxLength(20),
        ),
    ),
  async execute(interaction) {
    if (interaction.options.getSubcommand() === 'create') {
      const input = interaction.options.getString('url', true).trim();
      let url: URL;
      try {
        url = new URL(input);
      } catch {
        await interaction.reply({ content: 'That is not a valid URL.', ephemeral: true });
        return;
      }
      if (url.protocol !== 'https:') {
        await interaction.reply({
          content: 'Only https links can be shortened.',
          ephemeral: true,
        });
        return;
      }
      const code = createShortLink(url.toString());
      await interaction.reply(
        `🔗 Short code: \`${code}\` — resolve it with \`/short-link open code:${code}\`.`,
      );
      return;
    }
    const code = interaction.options.getString('code', true);
    const url = resolveShortLink(code);
    await interaction.reply(
      url
        ? `🔗 \`${code.trim().toLowerCase()}\` → ${url}`
        : { content: 'Unknown or expired short code.', ephemeral: true },
    );
  },
};

export default command;
