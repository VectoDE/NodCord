import { SlashCommandBuilder, UserFlagsBitField } from 'discord.js';

import { V2CardBuilder, v2Payload } from '@/bot/components/v2';

import { translatorForInteraction, type MessageKey } from '@/i18n';
import type { SlashCommandModule } from '@/bot/types';

const BADGE_LABELS: Array<[keyof typeof UserFlagsBitField.Flags, MessageKey]> = [
  ['Staff', 'bot.badges.staff'],
  ['Partner', 'bot.badges.partner'],
  ['Hypesquad', 'bot.badges.hypesquad'],
  ['BugHunterLevel1', 'bot.badges.bugHunter'],
  ['BugHunterLevel2', 'bot.badges.bugHunterGold'],
  ['HypeSquadOnlineHouse1', 'bot.badges.bravery'],
  ['HypeSquadOnlineHouse2', 'bot.badges.brilliance'],
  ['HypeSquadOnlineHouse3', 'bot.badges.balance'],
  ['PremiumEarlySupporter', 'bot.badges.earlySupporter'],
  ['VerifiedBot', 'bot.badges.verifiedBot'],
  ['VerifiedDeveloper', 'bot.badges.verifiedDeveloper'],
  ['CertifiedModerator', 'bot.badges.certifiedModerator'],
  ['ActiveDeveloper', 'bot.badges.activeDeveloper'],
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
    const t = translatorForInteraction(interaction);
    const user = interaction.options.getUser('user') ?? interaction.user;
    const fetched = await user.fetch().catch(() => user);
    const flags = fetched.flags;
    const badges = flags
      ? BADGE_LABELS.filter(([flag]) => flags.has(UserFlagsBitField.Flags[flag])).map(([, label]) =>
          t(label),
        )
      : [];
    const card = new V2CardBuilder()
      .setColor('Blurple')
      .setAuthor({ name: fetched.tag, iconURL: fetched.displayAvatarURL() })
      .setDescription(badges.length > 0 ? badges.join('\n') : t('bot.badges.none'))
      .setFooter({ text: t('bot.userinfo.footer', { id: fetched.id }) })
      .setTimestamp();
    await interaction.reply(v2Payload(card));
  },
};

export default badgesCommand;
