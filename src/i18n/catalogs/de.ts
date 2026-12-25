import type { MessageKey } from './en';

/**
 * German message catalog. Typed as `Record<MessageKey, string>`, so a
 * missing or misspelled key fails the type check instead of silently
 * falling back at runtime.
 *
 * Established technical terms (for example "Slash Command" and "Gateway")
 * stay untranslated, matching Discord's own German terminology.
 */
export const de: Record<MessageKey, string> = {
  'common.language': 'Sprache',
  'common.english': 'Englisch',
  'common.german': 'Deutsch',
  'client.error.title': 'Fehler',
  'client.error.unauthorized': 'Nicht autorisiert',
  'client.error.notFound': 'Nicht gefunden',
  'client.error.internal': 'Ein interner Fehler ist aufgetreten.',
  'client.error.requestFailed': 'Die Anfrage konnte nicht verarbeitet werden.',
  'bot.help.description': 'Listet alle Slash Commands auf, die der Bot aktuell bereitstellt.',
  'bot.help.title': 'Slash Commands',
  'bot.help.empty': 'Es sind keine Slash Commands registriert.',
  'bot.help.commandsField': 'Befehle',
  'bot.help.commandsFieldPart': 'Befehle ({index}/{total})',
  'bot.help.availableOne': '1 Befehl verfügbar',
  'bot.help.availableOther': '{count} Befehle verfügbar',
  'bot.help.shownOfTotal': '{shown} von {total} Befehlen angezeigt (Nachrichtenlimit)',
  'bot.help.noDescription': 'Keine Beschreibung vorhanden.',
  'bot.ping.description': 'Zeigt die Bot-Latenz und den Gateway-Heartbeat an.',
  'bot.ping.pinging': 'Ping wird ausgeführt...',
  'bot.ping.title': 'Pong!',
  'bot.ping.roundTripLatency': 'Round-Trip-Latenz',
  'bot.ping.gatewayHeartbeat': 'Gateway-Heartbeat',
  'bot.welcome.message': 'Willkommen auf **{guild}**, <@{user}>!',
  'bot.setup.title': 'Server-Einrichtung',
  'bot.setup.description': 'Wähle eine Einstellung. Änderungen gelten sofort.',
  'bot.setup.locale': 'Sprache',
  'bot.setup.prefix': 'Präfix',
  'bot.setup.welcome': 'Willkommensnachrichten',
  'bot.setup.welcomeChannel': 'Willkommenskanal',
  'bot.setup.logChannel': 'Log-Kanal',
  'bot.setup.antiLink': 'Anti-Link-Schutz',
  'bot.setup.joinRole': 'Beitrittsrolle',
  'bot.setup.enabled': 'aktiviert',
  'bot.setup.disabled': 'deaktiviert',
  'bot.setup.notSet': 'nicht gesetzt',
  'bot.setup.saved': 'Einstellungen gespeichert.',
  'bot.setup.guildOnly': 'Die Einrichtung geht nur in einem Server.',
  'bot.setup.missingPermission':
    'Du brauchst die Berechtigung „Server verwalten“, um Einstellungen zu ändern.',
  'bot.setup.invalid': 'Dieser Wert ist ungültig.',
  'bot.setup.chooseAction': 'Was möchtest du ändern?',
  'bot.setup.toggleWelcome': 'Willkommensnachrichten umschalten',
  'bot.setup.toggleAntiLink': 'Anti-Link-Schutz umschalten',
  'bot.setup.setLocale': 'Sprache festlegen',
  'bot.setup.setPrefix': 'Präfix festlegen',
  'bot.setup.setChannels': 'Kanal-/Rollen-IDs festlegen',
  'bot.setup.prefixModalTitle': 'Präfix festlegen',
  'bot.setup.prefixLabel': 'Präfix (1-5 Zeichen, keine Leerzeichen)',
  'bot.setup.channelsModalTitle': 'Kanäle und Beitrittsrolle',
  'bot.setup.welcomeChannelLabel': 'Willkommenskanal-ID (leer = keiner)',
  'bot.setup.logChannelLabel': 'Log-Kanal-ID (leer = keiner)',
  'bot.setup.joinRoleLabel': 'Beitrittsrollen-ID (leer = keine)',
};
