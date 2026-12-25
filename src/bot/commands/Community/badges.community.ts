import { SlashCommandBuilder, UserFlagsBitField } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import type { SlashCommandModule } from '@/bot/types';

const BADGE_LABELS: Array<[keyof typeof UserFlagsBitField.Flags, string]> = [
  ['Staff', 'Discord Staff'],
  ['Partner', 'Partnered Server Owner'],
  ['Hypesquad', 'HypeSquad Events'],
  ['BugHunterLevel1', 'Bug Hunter'],
  ['BugHunterLevel2', 'Bug Hunter (Gold)'],
  ['HypeSquadOnlineHouse1', 'HypeSquad Bravery'],
  ['HypeSquadOnlineHouse2', 'HypeSquad Brilliance'],
  ['HypeSquadOnlineHouse3', 'HypeSquad Balance'],
  ['PremiumEarlySupporter', 'Early Supporter'],
  ['VerifiedBot', 'Verified Bot'],
  ['VerifiedDeveloper', 'Early Verified Bot Developer'],
  ['CertifiedModerator', 'Certified Moderator'],
  ['ActiveDeveloper', 'Active Developer'],
];

const badgesCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('badges')
    .setDescription('Show the Discord profile badges of a user.')
    .addUserOption((option) =>
      option
        .setName('user')
        .setDescription('The user to inspect. Defaults to yourself.')
        .setRequired(false),
    ),
  async execute(interaction) {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const fetched = await user.fetch().catch(() => user);
    const flags = fetched.flags;
    const badges = flags
      ? BADGE_LABELS.filter(([flag]) => flags.has(UserFlagsBitField.Flags[flag])).map(
          ([, label]) => `🏅 ${label}`,
        )
      : [];
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setAuthor({ name: fetched.tag, iconURL: fetched.displayAvatarURL() })
      .setDescription(badges.length > 0 ? badges.join('\n') : 'This user has no profile badges.')
      .setFooter({ text: `User ID: ${fetched.id}` })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default badgesCommand;
