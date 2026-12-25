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
  'bot.logging.statusSet': 'Audit-Einträge werden in <#{channel}> gepostet.',
  'bot.logging.statusUnset':
    'Kein Audit-Kanal für diesen Server gesetzt. Einträge gehen weiterhin ins Bot-Log und in die Datenbank.',
  'bot.logging.setDone':
    'Audit-Einträge werden in <#{channel}> gepostet. Die Einstellung ist in der Datenbank gespeichert und bleibt nach Neustarts erhalten.',
  'bot.logging.disabled': 'Audit-Kanal für diesen Server deaktiviert.',
  'bot.logging.testSent': 'Test-Audit-Eintrag an den konfigurierten Kanal gesendet.',
  'bot.logging.testNoChannel':
    'Test-Audit-Eintrag ins Bot-Log und in die Datenbank geschrieben (kein Kanal konfiguriert).',
  'bot.admin.rateLimited':
    'Rate-Limit für /{command} erreicht. Bitte in {seconds}s erneut versuchen.',
  'bot.admin.guildOnly': 'Dieser Command kann nur innerhalb eines Servers verwendet werden.',
  'bot.admin.permissionRequired':
    'Du brauchst Administrator-Berechtigung für diese Aktion ({action}).',
  'bot.admin.confirm': 'Bestätigen',
  'bot.admin.cancel': 'Abbrechen',
  'bot.admin.cancelled': 'Abgebrochen. Es wurde nichts geändert.',
  'bot.admin.confirmedWorking': 'Bestätigt. Wird ausgeführt…',
  'bot.admin.confirmTimedOut': 'Bestätigung abgelaufen. Es wurde nichts geändert.',
  'client.contact.success': 'Vielen Dank für Ihre Nachricht. Wir werden uns bald bei Ihnen melden.',
  'client.contact.error':
    'Es gab ein Problem beim Senden Ihrer Nachricht. Bitte versuchen Sie es später erneut.',
  'client.contact.subject': 'Kontaktanfrage von {name}',
  'client.contact.body': 'Name: {name}\nE-Mail: {email}\nNachricht:\n{message}',
  'client.nav.home': 'Start',
  'client.nav.news': 'Neuigkeiten',
  'client.nav.status': 'Status',
  'client.nav.versions': 'Versionen',
  'client.nav.about': 'Über uns',
  'client.nav.contact': 'Kontakt',
  'client.nav.login': 'Anmelden',
  'client.nav.register': 'Registrieren',
  'client.nav.helpdesk': 'Helpdesk',
  'client.nav.dashboard': 'Dashboard',
  'client.nav.profile': 'Profil',
  'client.nav.settings': 'Einstellungen',
  'client.nav.logout': 'Abmelden',
  'bot.command.achievements.description': 'Zeigt erreichte und gesperrte Erfolge eines Mitglieds.',
  'bot.command.activity.description': 'Zeigt Nachrichtenaktivität und XP eines Mitglieds.',
  'bot.command.afk.description': 'Verwalte deinen AFK-Status auf diesem Server.',
  'bot.command.ai.description': 'Bitte den NodCord-KI-Assistenten um Hilfe.',
  'bot.command.ascii.description': 'Verwandle Text in ein breites Banner.',
  'bot.command.auto-translate.description':
    'Übersetze deine eigenen Nachrichten auf diesem Server automatisch.',
  'bot.command.avatar.description': 'Zeigt den Avatar eines Nutzers an.',
  'bot.command.badges.description': 'Zeigt die Discord-Profilabzeichen eines Nutzers.',
  'bot.command.birthday.description': 'Lege deinen Geburtstag fest und sieh kommende Geburtstage.',
  'bot.command.challenge.description': 'Zeigt die Community-Challenge des Tages.',
  'bot.command.compliment.description': 'Mache einem Mitglied ein Kompliment.',
  'bot.command.counting.description': 'Einrichtung und Status des Zählspiels.',
  'bot.command.emoji.description': 'Zeigt ein Emoji oder eine Bild-URL vergrößert an.',
  'bot.command.feedback.description': 'Sende Feedback zu diesem Server an das Team.',
  'bot.command.giveaway.description': 'Starte ein Gewinnspiel mit Teilnahme per Reaktion.',
  'bot.command.impersonate.description':
    'Sende eine Nachricht über einen temporären Webhook (nur Admins).',
  'bot.command.levels.description': 'Zeigt dein Level oder die XP-Bestenliste.',
  'bot.command.marry.description': 'Eine spaßige Server-Ehe (ohne rechtliche Wirkung).',
  'bot.command.music.description': 'Gemeinsame Hör-Warteschlange für Sprachsitzungen.',
  'bot.command.poll.description':
    'Starte eine Umfrage mit bis zu fünf Optionen. Abstimmung per Reaktion.',
  'bot.command.profile.description': 'Zeigt eine kompakte Profilkarte eines Mitglieds.',
  'bot.command.quiz.description': 'Beantworte eine Quizfrage in diesem Kanal.',
  'bot.command.quote-wall.description': 'Sammle denkwürdige Zitate von diesem Server.',
  'bot.command.reputation.description': 'Vergib Reputationspunkte und sieh die Bestenliste.',
  'bot.command.roast.description':
    'Röste ein Mitglied sanft. Nur Personen, die damit einverstanden sind.',
  'bot.command.story.description':
    'Erhalte eine zufällige Geschichten-Idee zum Schreiben oder Rollenspiel.',
  'bot.command.streak.description': 'Tägliche Check-in-Serie.',
  'bot.command.suggest.description':
    'Poste einen Vorschlag, über den Mitglieder per Reaktion abstimmen.',
  'bot.command.topic.description': 'Erhalte einen Gesprächseinstieg für den Kanal.',
  'bot.command.translate-consent.description':
    'Zeige oder widerrufe deine Einwilligung für /translate.',
  'bot.command.translate.description':
    'Übersetze Text mit dem eigenen LibreTranslate-Server (fragt vorher um Einwilligung).',
  'bot.command.api.description': 'API-Verwaltung (nur Bot-Inhaber).',
  'bot.command.bot-banner.description': 'Aktualisiere das Profil-Bannerbild des Bots.',
  'bot.command.broadcast.description': 'Sende eine Ankündigung an alle Server (nur Bot-Inhaber).',
  'bot.command.database.description': 'Prüfe die Datenbank (nur Bot-Inhaber).',
  'bot.command.deploy.description': 'Deployment-Aktionen (nur Bot-Inhaber).',
  'bot.command.eval.description':
    'Führe JavaScript aus (nur Bot-Inhaber, braucht evalEnabled=true in den Bot-Einstellungen).',
  'bot.command.logs.description': 'Prüfe die Bot-Logs (nur Bot-Inhaber).',
  'bot.command.membership.description': 'Server-Mitgliedschaftsverwaltung (nur Admins).',
  'bot.command.permissions.description':
    'Listet deine und die Bot-Berechtigungen auf diesem Server.',
  'bot.command.reload.description':
    'Lade alle Slash Commands neu und registriere sie erneut (nur Bot-Inhaber).',
  'bot.command.shard.description': 'Zeigt Shard-Informationen für diesen Server. Nur Bot-Inhaber.',
  'bot.command.status.description': 'Zeigt den Bot-Status: Server, Mitglieder, Ping und Laufzeit.',
  'bot.command.system.description': 'Zeigt Systeminformationen zur Laufzeit. Nur Bot-Inhaber.',
  'bot.command.test.description': 'Führe einen sicheren Bot-Selbsttest aus. Nur Bot-Inhaber.',
  'bot.command.uptime.description': 'Zeigt, wie lange der Bot schon online ist.',
  'bot.command.webhook.description': 'Verwalte die Webhooks dieses Servers (nur Admins).',
  'bot.command.connect-4.description': 'Spiele Vier gewinnt gegen ein anderes Mitglied.',
  'bot.command.fight.description':
    'Fordere ein Mitglied zu einem freundlichen simulierten Kampf heraus.',
  'bot.command.guess-number.description': 'Errate die Zahl, an die der Bot denkt (1-100).',
  'bot.command.hangman.description': 'Errate das versteckte Wort Buchstabe für Buchstabe.',
  'bot.command.meme-war.description':
    'Bildunterschriften-Duell gegen ein Mitglied; der Kanal stimmt ab.',
  'bot.command.race.description': 'Wette auf einen Rennfahrer und sieh das simulierte Rennen.',
  'bot.command.rps.description': 'Spiele Schere, Stein, Papier gegen den Bot.',
  'bot.command.ship.description':
    'Prüfe die (total wissenschaftliche) Kompatibilität zweier Mitglieder.',
  'bot.command.tic-tac-toe.description': 'Spiele Tic-Tac-Toe gegen ein Mitglied oder den Bot.',
  'bot.command.trivia.description':
    'Beantworte eine Quizfrage. Die Lösung ist als Spoiler versteckt.',
  'bot.command.truth-or-dare.description': 'Erhalte eine Wahrheitsfrage oder eine Mutprobe.',
  'bot.command.word-chain.description':
    'Spiele Wortkette: Der Bot antwortet mit einem Wort ab deinem letzten Buchstaben.',
  'bot.command.would-you-rather.description':
    'Poste eine Entweder-oder-Frage. Abstimmung per Reaktion.',
  'bot.command.bug.description':
    'Melde einen Fehler oder ein Problem, das du beim Bot entdeckt hast.',
  'bot.command.calculate.description': 'Berechne einen Rechenausdruck, z. B. (2 + 3) * 4 ^ 2.',
  'bot.command.channelinfo.description': 'Zeigt Informationen über einen Kanal an.',
  'bot.command.color.description': 'Zeigt eine Farbe in Hex, RGB und HSL.',
  'bot.command.convert.description': 'Rechne Längen-, Massen- oder Temperatureinheiten um.',
  'bot.command.define.description': 'Schlage ein englisches Wort im Wörterbuch nach.',
  'bot.command.generator.description':
    'Erzeuge ein Passwort, eine UUID oder Zufallszahl. Ergebnisse sind privat.',
  'bot.command.help.description':
    'Listet alle Slash Commands auf, die der Bot aktuell bereitstellt.',
  'bot.command.checkinvites.description':
    'Prüfe, wie viele Einladungen ein Servermitglied erstellt hat.',
  'bot.command.latest.description': 'Zeigt die neueste Aktivität auf diesem Server.',
  'bot.command.membercount.description':
    'Zeigt die Aufteilung der Servermitglieder, Menschen und Bots.',
  'bot.command.ping.description': 'Zeigt die Bot-Latenz und den Gateway-Heartbeat an.',
  'bot.command.qr-code.description': 'Erzeuge ein QR-Code-Bild für einen Text oder Link.',
  'bot.command.quote.description': 'Zeigt ein zufälliges Zitat.',
  'bot.command.reminder.description': 'Stelle eine Erinnerung, die der Bot dir per DM sendet.',
  'bot.command.report.description': 'Melde ein Mitglied an das Moderationsteam.',
  'bot.command.roleinfo.description': 'Zeigt Informationen über eine Rolle an.',
  'bot.command.serverinfo.description': 'Zeigt wichtige Informationen über diesen Server an.',
  'bot.command.setup.description':
    'Diesen Server einrichten (Sprache, Präfix, Willkommen, Anti-Link, Kanäle, Beitrittsrolle).',
  'bot.command.short-link.description': 'Erstelle und löse Kurzlink-Codes auf.',
  'bot.command.snipe.description': 'Zeigt die zuletzt gelöschte Nachricht hier (nur Moderatoren).',
  'bot.command.stats.description': 'Zeigt aktuelle Bot-Statistiken an.',
  'bot.command.time.description': 'Zeigt die aktuelle Zeit, optional in einer Zeitzone.',
  'bot.command.userinfo.description': 'Zeigt Informationen über ein Servermitglied an.',
  'bot.command.weather.description': 'Zeigt das aktuelle Wetter für einen Ort.',
  'bot.command.anti-alt.description':
    'Markiere sehr neue Konten, wenn sie diesem Server beitreten.',
  'bot.command.anti-attachment.description':
    'Lösche Nachrichten mit Anhängen von normalen Mitgliedern.',
  'bot.command.anti-caps.description':
    'Lösche Schreien-Nachrichten, die meist aus Großbuchstaben bestehen.',
  'bot.command.anti-invite.description':
    'Lösche Discord-Server-Einladungslinks von normalen Mitgliedern.',
  'bot.command.anti-link.description': 'Konfiguriere das Anti-Link-System für diesen Server.',
  'bot.command.anti-mass-mention.description':
    'Lösche Nachrichten, die zu viele Mitglieder auf einmal erwähnen.',
  'bot.command.anti-spam.description':
    'Lösche Nachrichten von Mitgliedern, die zu viele zu schnell senden.',
  'bot.command.anti-token.description':
    'Lösche Nachrichten, die wie geleakte Discord-Token aussehen.',
  'bot.command.appeal.description':
    'Lege Einspruch gegen eine Moderationsentscheidung ein oder prüfe Einsprüche.',
  'bot.command.audit.description': 'Zeigt die neuesten Audit-Log-Einträge dieses Servers.',
  'bot.command.automod.description': 'Hauptschalter und Übersicht für alle Nachrichtenfilter.',
  'bot.command.autoresponder.description': 'Verwalte automatische Antworten für häufige Auslöser.',
  'bot.command.backup.description':
    'Sichere oder stelle die Struktur dieses Servers wieder her (nur Admins).',
  'bot.command.ban.description': 'Banne ein Mitglied von diesem Server.',
  'bot.command.ban-word.description': 'Verwalte verbotene Wörter für diesen Server.',
  'bot.command.case.description': 'Schlage einen Moderationsfall (Verwarnung) über seine ID nach.',
  'bot.command.channel.description':
    'Erstelle einen Textkanal, benenne ihn um oder setze sein Thema.',
  'bot.command.deafen.description': 'Schalte ein Mitglied in Sprachkanälen stumm oder hebe es auf.',
  'bot.command.addemoji.description': 'Füge ein eigenes Emoji zu diesem Server hinzu.',
  'bot.command.history.description':
    'Zeigt den Verwarnungsverlauf eines Mitglieds auf diesem Server.',
  'bot.command.joinrole.description': 'Konfiguriere die automatische Rolle für neue Mitglieder.',
  'bot.command.kick.description': 'Wirf ein Mitglied von diesem Server.',
  'bot.command.lock.description': 'Sperre einen Textkanal für @everyone.',
  'bot.command.logging.description': 'Konfiguriere den Audit-Log-Kanal (nur Admins).',
  'bot.command.mod-ai.description':
    'Regelbasierte Risiko-Prüfung von Nachrichten (Heuristik, mit Gründen).',
  'bot.command.mute.description': 'Schalte ein Mitglied in Sprachkanälen stumm oder hebe es auf.',
  'bot.command.nickname.description': 'Ändere oder setze den Spitznamen eines Mitglieds zurück.',
  'bot.command.note.description': 'Private Moderatoren-Notizen über Mitglieder.',
  'bot.command.nuke.description':
    'Lösche und erstelle einen Kanal neu, alle Nachrichten weg (nur Admins).',
  'bot.command.permission.description': 'Zeigt die Serverberechtigungen eines Mitglieds.',
  'bot.command.purge.description':
    'Lösche viele aktuelle Nachrichten aus einem Textkanal auf einmal.',
  'bot.command.raid-protect.description':
    'Alarmiere Moderatoren, wenn viele Mitglieder auf einmal beitreten.',
  'bot.command.reaction-role.description':
    'Vergib Rollen, wenn Mitglieder auf eine Nachricht reagieren.',
  'bot.command.role-give.description': 'Weise einem Mitglied eine Rolle zu.',
  'bot.command.slowmode-enable.description': 'Aktiviere den Slowmode in einem Kanal.',
  'bot.command.steal-sticker.description': 'Importiere einen Sticker von einem anderen Server.',
  'bot.command.suspicious.description':
    'Prüfe ein Mitglied auf einfache Risikosignale (neues Konto, kein Avatar, ...).',
  'bot.command.ticket.description': 'Erstelle, liste oder schließe Support-Tickets.',
  'bot.command.timeout.description': 'Setze ein Mitglied für eine begrenzte Zeit in Timeout.',
  'bot.command.verify.description': 'Verifiziere dich, um die Mitgliedsrolle zu erhalten.',
  'bot.command.warn.description': 'Sprich eine Verwarnung gegen ein Mitglied aus.',
  'bot.command.welcome.description': 'Konfiguriere die Willkommensnachricht für neue Mitglieder.',
  'bot.command.button-builder.description': 'Poste eine Nachricht mit bis zu drei Link-Buttons.',
  'bot.command.buttons.description': 'Zeigt eine Vorschau der verschiedenen Button-Stile.',
  'bot.command.card-builder.description':
    'Öffne ein Modal, das Informationen für eine eigene Karte sammelt.',
  'bot.command.embeds.description': 'Poste ein eigenes Embed in diesen Kanal.',
  'bot.command.modal-builder.description': 'Erstelle eine Karte über ein Modal-Formular.',
  'bot.command.modals.description': 'Öffne ein Feedback-Formular-Modal.',
};
