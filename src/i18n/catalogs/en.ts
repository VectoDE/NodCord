/**
 * English message catalog. English is the default and fallback locale, so
 * this catalog defines the set of message keys: every other catalog must
 * provide exactly these keys (enforced by the `MessageKey` type).
 *
 * Keys are grouped by surface (`client.*`, `bot.*`, `common.*`). Use
 * `{name}` placeholders for interpolated values.
 */
export const en = {
  'common.language': 'Language',
  'common.english': 'English',
  'common.german': 'German',
  'client.error.title': 'Error',
  'client.error.unauthorized': 'Unauthorized',
  'client.error.notFound': 'Not Found',
  'client.error.internal': 'An internal error has occurred.',
  'client.error.requestFailed': 'The request could not be processed.',
  'bot.help.description': 'List every slash command the bot currently provides.',
  'bot.help.title': 'Slash Commands',
  'bot.help.empty': 'No slash commands are registered.',
  'bot.help.commandsField': 'Commands',
  'bot.help.commandsFieldPart': 'Commands ({index}/{total})',
  'bot.help.availableOne': '1 command available',
  'bot.help.availableOther': '{count} commands available',
  'bot.help.shownOfTotal': '{shown} of {total} commands shown (message limit)',
  'bot.help.noDescription': 'No description provided.',
  'bot.ping.description': 'Display the bot latency and gateway heartbeat.',
  'bot.ping.pinging': 'Pinging...',
  'bot.ping.title': 'Pong!',
  'bot.ping.roundTripLatency': 'Round-trip latency',
  'bot.ping.gatewayHeartbeat': 'Gateway heartbeat',
  'bot.welcome.message': 'Welcome to **{guild}**, <@{user}>!',
  'bot.setup.title': 'Server setup',
  'bot.setup.description': 'Choose a setting to change. Changes apply immediately.',
  'bot.setup.locale': 'Language',
  'bot.setup.prefix': 'Prefix',
  'bot.setup.welcome': 'Welcome messages',
  'bot.setup.welcomeChannel': 'Welcome channel',
  'bot.setup.logChannel': 'Log channel',
  'bot.setup.antiLink': 'Anti-link protection',
  'bot.setup.joinRole': 'Join role',
  'bot.setup.enabled': 'enabled',
  'bot.setup.disabled': 'disabled',
  'bot.setup.notSet': 'not set',
  'bot.setup.saved': 'Settings saved.',
  'bot.setup.guildOnly': 'Setup can only be used inside a server.',
  'bot.setup.missingPermission': 'You need the Manage Server permission to change settings.',
  'bot.setup.invalid': 'That value is not valid.',
  'bot.setup.chooseAction': 'What do you want to change?',
  'bot.setup.toggleWelcome': 'Toggle welcome messages',
  'bot.setup.toggleAntiLink': 'Toggle anti-link protection',
  'bot.setup.setLocale': 'Set language',
  'bot.setup.setPrefix': 'Set prefix',
  'bot.setup.setChannels': 'Set channels / role IDs',
  'bot.setup.prefixModalTitle': 'Set prefix',
  'bot.setup.prefixLabel': 'Prefix (1-5 characters, no spaces)',
  'bot.setup.channelsModalTitle': 'Channels and join role',
  'bot.setup.welcomeChannelLabel': 'Welcome channel ID (empty = none)',
  'bot.setup.logChannelLabel': 'Log channel ID (empty = none)',
  'bot.setup.joinRoleLabel': 'Join role ID (empty = none)',
} as const;

export type MessageKey = keyof typeof en;
