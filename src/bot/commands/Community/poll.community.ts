import { SlashCommandBuilder } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { requireGuild } from '@/bot/services/commandToolkit.service';
import { translatorForInteraction } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const REACTIONS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];

const pollCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Start a poll with up to five options. Vote with reactions.')
    .addStringOption((option) =>
      option
        .setName('question')
        .setDescription('The poll question.')
        .setRequired(true)
        .setMaxLength(300),
    )
    .addStringOption((option) =>
      option.setName('option1').setDescription('First option.').setRequired(true).setMaxLength(100),
    )
    .addStringOption((option) =>
      option
        .setName('option2')
        .setDescription('Second option.')
        .setRequired(true)
        .setMaxLength(100),
    )
    .addStringOption((option) =>
      option
        .setName('option3')
        .setDescription('Third option.')
        .setRequired(false)
        .setMaxLength(100),
    )
    .addStringOption((option) =>
      option
        .setName('option4')
        .setDescription('Fourth option.')
        .setRequired(false)
        .setMaxLength(100),
    )
    .addStringOption((option) =>
      option
        .setName('option5')
        .setDescription('Fifth option.')
        .setRequired(false)
        .setMaxLength(100),
    ),
  async execute(interaction) {
    const t = translatorForInteraction(interaction);
    if (!(await requireGuild(interaction))) return;
    const question = interaction.options.getString('question', true).trim();
    const options = ['option1', 'option2', 'option3', 'option4', 'option5']
      .map((name) => interaction.options.getString(name)?.trim())
      .filter((value): value is string => Boolean(value));
    const unique = [...new Set(options.map((option) => option.toLowerCase()))];
    if (unique.length !== options.length) {
      await interaction.reply(v2Payload(t('bot.poll.duplicateOptions'), { ephemeral: true }));
      return;
    }
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setTitle(`${question}`)
      .setDescription(options.map((option, index) => `${REACTIONS[index]} ${option}`).join('\n\n'))
      .setFooter({ text: t('bot.poll.footer', { user: interaction.user.tag }) })
      .setTimestamp();
    const message = await interaction.reply({ ...v2Payload(card), fetchReply: true });
    for (let index = 0; index < options.length; index += 1) {
      await message.react(REACTIONS[index] as string).catch(() => undefined);
    }
  },
};

export default pollCommand;
