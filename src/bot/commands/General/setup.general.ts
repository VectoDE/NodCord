import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ButtonInteraction,
  type ModalSubmitInteraction,
  type StringSelectMenuInteraction,
} from 'discord.js';

import prismaGuildSettingsRepository from '@/services/guildSettings.service';

import { V2CardBuilder, v2EditPayload, v2Payload } from '@/bot/components/v2';
import {
  applyGuildSettingsPatch,
  resolveLocale,
  setupMessage,
  type GuildSettings,
  type GuildSettingsPatch,
  type GuildSettingsRepository,
  type SupportedLocale,
} from '@/bot/settings/guildSettings';
import type { SlashCommandModule } from '@/bot/types';

export const SETUP_SELECT_ID = 'setup.action';
export const SETUP_TOGGLE_WELCOME_ID = 'setup.toggle-welcome';
export const SETUP_TOGGLE_ANTILINK_ID = 'setup.toggle-antilink';
export const SETUP_PREFIX_MODAL_ID = 'setup.prefix.modal';
export const SETUP_CHANNELS_MODAL_ID = 'setup.channels.modal';

export type SetupAction =
  'toggle-welcome' | 'toggle-antilink' | 'locale-en' | 'locale-de' | 'prefix' | 'channels';

/** Maps a select/button action to a settings patch (null = opens a modal). */
export function patchForSetupAction(
  action: SetupAction,
  current: GuildSettings,
): GuildSettingsPatch | null {
  switch (action) {
    case 'toggle-welcome':
      return { welcomeEnabled: !current.welcomeEnabled };
    case 'toggle-antilink':
      return { antiLinkEnabled: !current.antiLinkEnabled };
    case 'locale-en':
      return { locale: 'en' };
    case 'locale-de':
      return { locale: 'de' };
    case 'prefix':
    case 'channels':
      return null;
  }
}

export function buildSetupCard(settings: GuildSettings): V2CardBuilder {
  const locale = settings.locale;
  const onOff = (value: boolean): string => setupMessage(locale, value ? 'enabled' : 'disabled');
  const orNotSet = (value: string | null): string =>
    value ? `\`${value}\`` : setupMessage(locale, 'notSet');
  return new V2CardBuilder()
    .setColor(0x5865f2)
    .setTitle(setupMessage(locale, 'title'))
    .setDescription(setupMessage(locale, 'description'))
    .addFields(
      { name: setupMessage(locale, 'locale'), value: settings.locale, inline: true },
      { name: setupMessage(locale, 'prefix'), value: `\`${settings.prefix}\``, inline: true },
      {
        name: setupMessage(locale, 'welcome'),
        value: onOff(settings.welcomeEnabled),
        inline: true,
      },
      { name: setupMessage(locale, 'welcomeChannel'), value: orNotSet(settings.welcomeChannelId) },
      { name: setupMessage(locale, 'logChannel'), value: orNotSet(settings.logChannelId) },
      {
        name: setupMessage(locale, 'antiLink'),
        value: onOff(settings.antiLinkEnabled),
        inline: true,
      },
      { name: setupMessage(locale, 'joinRole'), value: orNotSet(settings.joinRoleId) },
    );
}

function setupRows(
  locale: SupportedLocale,
): Array<ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>> {
  const select = new StringSelectMenuBuilder()
    .setCustomId(SETUP_SELECT_ID)
    .setPlaceholder(setupMessage(locale, 'chooseAction'))
    .addOptions(
      { label: setupMessage(locale, 'toggleWelcome'), value: 'toggle-welcome' },
      { label: setupMessage(locale, 'toggleAntiLink'), value: 'toggle-antilink' },
      { label: `${setupMessage(locale, 'setLocale')}: English`, value: 'locale-en' },
      { label: `${setupMessage(locale, 'setLocale')}: Deutsch`, value: 'locale-de' },
      { label: setupMessage(locale, 'setPrefix'), value: 'prefix' },
      { label: setupMessage(locale, 'setChannels'), value: 'channels' },
    );
  const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(SETUP_TOGGLE_WELCOME_ID)
      .setLabel(setupMessage(locale, 'toggleWelcome'))
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(SETUP_TOGGLE_ANTILINK_ID)
      .setLabel(setupMessage(locale, 'toggleAntiLink'))
      .setStyle(ButtonStyle.Secondary),
  );
  return [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select), buttons];
}

function setupPayload(settings: GuildSettings, ephemeral: boolean) {
  return v2Payload(buildSetupCard(settings), {
    ephemeral,
    actionRows: setupRows(settings.locale),
  });
}

function canManage(interaction: {
  memberPermissions: { has: (flag: bigint) => boolean } | null;
}): boolean {
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

function prefixModal(locale: SupportedLocale, current: GuildSettings): ModalBuilder {
  return new ModalBuilder()
    .setCustomId(SETUP_PREFIX_MODAL_ID)
    .setTitle(setupMessage(locale, 'prefixModalTitle'))
    .addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('prefix')
          .setLabel(setupMessage(locale, 'prefixLabel'))
          .setValue(current.prefix)
          .setMaxLength(5)
          .setRequired(true)
          .setStyle(TextInputStyle.Short),
      ),
    );
}

function channelsModal(locale: SupportedLocale, current: GuildSettings): ModalBuilder {
  const field = (
    id: string,
    label: string,
    value: string | null,
  ): ActionRowBuilder<TextInputBuilder> =>
    new ActionRowBuilder<TextInputBuilder>().addComponents(
      new TextInputBuilder()
        .setCustomId(id)
        .setLabel(label)
        .setValue(value ?? '')
        .setMaxLength(20)
        .setRequired(false)
        .setStyle(TextInputStyle.Short),
    );
  return new ModalBuilder()
    .setCustomId(SETUP_CHANNELS_MODAL_ID)
    .setTitle(setupMessage(locale, 'channelsModalTitle'))
    .addComponents(
      field(
        'welcomeChannelId',
        setupMessage(locale, 'welcomeChannelLabel'),
        current.welcomeChannelId,
      ),
      field('logChannelId', setupMessage(locale, 'logChannelLabel'), current.logChannelId),
      field('joinRoleId', setupMessage(locale, 'joinRoleLabel'), current.joinRoleId),
    );
}

/** Handles setup buttons/selects. Returns false for foreign custom IDs. */
export async function handleSetupComponent(
  interaction: ButtonInteraction | StringSelectMenuInteraction,
  repository: GuildSettingsRepository = prismaGuildSettingsRepository,
): Promise<boolean> {
  const isSetup =
    interaction.customId === SETUP_SELECT_ID ||
    interaction.customId === SETUP_TOGGLE_WELCOME_ID ||
    interaction.customId === SETUP_TOGGLE_ANTILINK_ID;
  if (!isSetup) return false;

  const locale = resolveLocale(interaction.locale);
  if (!interaction.inGuild() || !interaction.guildId) {
    await interaction.reply(v2Payload(setupMessage(locale, 'guildOnly'), { ephemeral: true }));
    return true;
  }
  if (!canManage(interaction)) {
    await interaction.reply(
      v2Payload(setupMessage(locale, 'missingPermission'), { ephemeral: true }),
    );
    return true;
  }

  const action: SetupAction = interaction.isStringSelectMenu()
    ? (interaction.values[0] as SetupAction)
    : interaction.customId === SETUP_TOGGLE_WELCOME_ID
      ? 'toggle-welcome'
      : 'toggle-antilink';

  const current = await repository.load(interaction.guildId);
  if (action === 'prefix') {
    await interaction.showModal(prefixModal(current.locale, current));
    return true;
  }
  if (action === 'channels') {
    await interaction.showModal(channelsModal(current.locale, current));
    return true;
  }

  const patch = patchForSetupAction(action, current);
  const result = patch
    ? await applyGuildSettingsPatch(repository, interaction.guildId, patch)
    : { ok: true as const, settings: current };
  const settings = result.ok ? result.settings : current;
  await interaction.update(
    v2EditPayload(buildSetupCard(settings), { actionRows: setupRows(settings.locale) }),
  );
  return true;
}

/** Handles setup modal submissions. Returns false for foreign custom IDs. */
export async function handleSetupModal(
  interaction: ModalSubmitInteraction,
  repository: GuildSettingsRepository = prismaGuildSettingsRepository,
): Promise<boolean> {
  if (
    interaction.customId !== SETUP_PREFIX_MODAL_ID &&
    interaction.customId !== SETUP_CHANNELS_MODAL_ID
  ) {
    return false;
  }

  const locale = resolveLocale(interaction.locale);
  if (!interaction.inGuild() || !interaction.guildId) {
    await interaction.reply(v2Payload(setupMessage(locale, 'guildOnly'), { ephemeral: true }));
    return true;
  }
  if (!canManage(interaction)) {
    await interaction.reply(
      v2Payload(setupMessage(locale, 'missingPermission'), { ephemeral: true }),
    );
    return true;
  }

  const emptyToNull = (value: string): string | null => value.trim() || null;
  const patch: GuildSettingsPatch =
    interaction.customId === SETUP_PREFIX_MODAL_ID
      ? { prefix: interaction.fields.getTextInputValue('prefix').trim() }
      : {
          welcomeChannelId: emptyToNull(interaction.fields.getTextInputValue('welcomeChannelId')),
          logChannelId: emptyToNull(interaction.fields.getTextInputValue('logChannelId')),
          joinRoleId: emptyToNull(interaction.fields.getTextInputValue('joinRoleId')),
        };

  const result = await applyGuildSettingsPatch(repository, interaction.guildId, patch);
  if (!result.ok) {
    const detail = result.errors.map((error) => `${error.field}: ${error.message}`).join('\n');
    await interaction.reply(
      v2Payload(`${setupMessage(locale, 'invalid')}\n${detail}`, { ephemeral: true }),
    );
    return true;
  }
  await interaction.reply({
    ...setupPayload(result.settings, true),
  });
  return true;
}

const setupCommand: SlashCommandModule = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription(
      'Configure this server (language, prefix, welcome, anti-link, channels, join role).',
    )
    .setDescriptionLocalizations({
      de: 'Diesen Server einrichten (Sprache, Präfix, Willkommen, Anti-Link, Kanäle, Beitrittsrolle).',
    })
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    const locale = resolveLocale(interaction.locale);
    if (!interaction.inGuild() || !interaction.guildId) {
      await interaction.reply(v2Payload(setupMessage(locale, 'guildOnly'), { ephemeral: true }));
      return;
    }
    if (!canManage(interaction)) {
      await interaction.reply(
        v2Payload(setupMessage(locale, 'missingPermission'), { ephemeral: true }),
      );
      return;
    }
    const settings = await prismaGuildSettingsRepository.load(interaction.guildId);
    await interaction.reply(setupPayload(settings, true));
  },
};

export default setupCommand;
