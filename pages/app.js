// Static demo of the official NodCord web interface (src/client/views).
// Design, layout, colours and structure mirror the official EJS/Tailwind
// partials (header, hero, cards, dashboard sidebar, footer). Every value
// shown here is clearly labelled mock data: there is no backend, no login
// and no token or secret in this page. User-facing text is available in
// English and German; everything else in the repository stays English.
'use strict';

const RAW = 'https://raw.githubusercontent.com/VectoDE/NodCord/main';
const IMG = RAW + '/src/assets/img';

const STRINGS = {
  en: {
    demoBanner:
      'Demo with mock data: this static page mirrors the official NodCord web interface. ' +
      'It has no backend, no login and no real data.',
    demoBannerLink: 'Source code on GitHub',
    mock: 'Mock data',
    home: 'Home',
    news: 'News',
    status: 'Status',
    versions: 'Versions',
    about: 'About',
    contact: 'Contact',
    login: 'Login',
    register: 'Register',
    helpdesk: 'Helpdesk',
    dashboard: 'Dashboard',
    profile: 'Profile',
    settings: 'Settings',
    documentation: 'Documentation',
    info: 'Application Information',
    discordBots: 'Discord Bots',
    discordServers: 'Discord Servers',
    discordMembers: 'Discord Members',
    imprint: 'Imprint',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    language: 'Language',
    english: 'English',
    german: 'German',
    heroTitle: 'Welcome to NodCord',
    heroText: 'Connecting you with your Discord community like never before.',
    learnMore: 'Learn More',
    features: 'Features',
    featuresText: 'Discover the amazing features that make NodCord unique.',
    feature1Title: 'API / Discord Bot',
    feature1Text: 'Stay connected with real-time chat and notifications.',
    feature2Title: 'Open Source Project',
    feature2Text:
      'Engage with your community effortlessly through our advanced tools and features.',
    feature3Title: 'Frontend EJS & TailwindCSS',
    feature3Text: 'Customize your experience with a wide range of settings and preferences.',
    ctaTitle: 'Get Started Today',
    ctaText: 'Become a part of NodCord and use it today for more usability.',
    getStarted: 'Get Started',
    testimonials: 'What Our Users Say',
    testimonialsText: 'Hear from some of our satisfied community members.',
    testimonialNote: 'Example quotes from the official home page, shown as mock content.',
    joinTitle: 'Join Us',
    joinText: 'Become a part of our growing community and enhance your Discord experience.',
    joinDiscord: 'Join Discord',
    faq: 'Frequently Asked Questions',
    faqText: "Got questions? We've got answers.",
    faq1Q: 'What is NodCord?',
    faq1A:
      'NodCord is a platform designed to enhance your Discord experience by providing ' +
      'advanced tools and seamless community management features.',
    faq2Q: 'How can I get started?',
    faq2A:
      'Simply sign up for an account and follow the onboarding process to integrate ' +
      'NodCord with your Discord server.',
    faq3Q: 'Is there a free plan?',
    faq3A: 'Yes, we offer a free plan with essential features. You can upgrade anytime.',
    faq4Q: 'How can I contact support?',
    faq4A: 'You can reach the support team via the contact form or the helpdesk.',
    commandsTitle: 'Implemented bot commands',
    commandsText:
      'Slash commands registered by the bot, as listed in docs/reference/bot-commands.md. ' +
      'Search and filter them here; this demo does not run them.',
    search: 'Search',
    category: 'Category',
    allCategories: 'All categories',
    showing: 'Showing {shown} of {total} implemented commands.',
    noMatch: 'No implemented command matches this filter.',
    overview: 'Overview',
    count: 'Count',
    keys: 'Keys',
    shipping: 'Shipping',
    discord: 'Discord',
    systemStatus: 'System Status',
    apiStatus: 'API Status',
    botStatus: 'Bot Status',
    dbStatus: 'Database Status',
    operational: 'Operational (mock)',
    fileUpload: 'File Upload',
    chooseFile: 'Choose file',
    upload: 'Upload',
    uploadNote: 'Uploads are disabled in this demo; nothing is sent anywhere.',
    combinedLog: 'Combined Log (Latest)',
    create: 'Create',
    edit: 'Edit',
    back: 'Back to list',
    name: 'Name',
    state: 'Status',
    updated: 'Updated',
    actions: 'Actions',
    saveMock: 'Save (mock, disabled)',
    formNote:
      'This form mirrors the official create/edit view. In the demo it is disabled and ' +
      'stores nothing; the real application writes through the API into the database.',
    description: 'Description',
    active: 'Active',
    pending: 'Pending',
    searchPlaceholder: 'Filter mock entries',
    entries: '{count} mock entries',
    notFound: 'Page not found',
    notFoundText: 'This demo view does not exist. Use the navigation to continue.',
    contactTitle: 'Get in Touch',
    contactText: 'Questions about NodCord? Use the form in the real application or GitHub.',
    yourName: 'Your name',
    yourEmail: 'Your email',
    message: 'Message',
    sendMock: 'Send (mock, disabled)',
    followUs: 'Follow us',
    importantLinks: 'Important Links',
    contactPosition: 'Contact & Position',
    email: 'Email',
    rights: 'All rights reserved.',
    loginTitle: 'Login',
    password: 'Password',
    loginNote: 'Demo only: no credentials are checked or sent. Open the dashboard mock instead.',
    openDashboard: 'Open dashboard demo',
    aboutTitle: 'About NodCord',
    whoWeAre: 'Who We Are',
    aboutText:
      'NodCord connects Discord users with a TypeScript platform: an Express REST API, ' +
      'a discord.js bot and an EJS/Tailwind web interface on one Prisma/MySQL database.',
    connecting: 'Connecting Discord Users',
    technology: 'Cutting-Edge Technology',
    openSource: 'Open Source',
    newsTitle: 'Our Blog',
    readMore: 'Read more',
    statusText: 'Mock status values for the demo; the real page reads live service state.',
    versionsTitle: 'Version Control',
    version: 'Version',
    released: 'Released',
    docsTitle: 'What is NodCord?',
    docsText:
      'The full documentation lives in the repository under docs/. This demo mirrors the ' +
      'documentation page structure with mock content.',
    infoTitle: 'NodCord Information',
    infoText: 'Application information from the official info page, as mock content.',
    helpdeskTitle: 'Welcome to the NodCord Helpdesk',
    howToGetHelp: 'How to Get Help',
    browseArticles: 'Browse Support Articles',
    submitTicket: 'Submit a Support Ticket',
    commonIssues: 'Common Issues and Topics',
    supportTitle: 'Support Center',
    browseCategories: 'Browse Support Categories',
    ticket: 'Ticket',
    ticketDetails: 'Ticket Details',
    messages: 'Messages',
    profileTitle: 'Profile',
    editProfile: 'Edit profile',
    settingsTitle: 'Account Settings',
    changePassword: 'Change Password',
    address: 'Address',
    phoneNumbers: 'Phone Numbers',
    paymentMethods: 'Payment Methods',
    legalNote:
      'Demo placeholder: the binding legal texts are served by the real application. ' +
      'No legal statement is made on this page.',
    verifyTitle: 'Verify Your Code',
    betaVerify: 'Beta Key Verification',
    emailVerified: 'Email Verified',
    maintenance: 'Maintenance',
    maintenanceText: 'Mock maintenance notice, mirroring the official maintenance pages.',
    guilds: 'Guilds',
    members: 'Members',
    setup: 'Bot Setup',
    analytics: 'Analytics',
    logs: 'Logs',
    view: 'View',
    demoUser: 'Demo user (mock)',
    role: 'Role',
    joined: 'Joined',
    server: 'Server',
    bot: 'Bot',
    latency: 'Latency (mock)',
    uptime: 'Uptime (mock)',
  },
  de: {
    demoBanner:
      'Demo mit Mock-Daten: Diese statische Seite bildet die offizielle ' +
      'NodCord-Weboberfläche nach. Sie hat kein Backend, keinen Login und keine echten Daten.',
    demoBannerLink: 'Quellcode auf GitHub',
    mock: 'Mock-Daten',
    home: 'Start',
    news: 'Neuigkeiten',
    status: 'Status',
    versions: 'Versionen',
    about: 'Über uns',
    contact: 'Kontakt',
    login: 'Anmelden',
    register: 'Registrieren',
    helpdesk: 'Helpdesk',
    dashboard: 'Dashboard',
    profile: 'Profil',
    settings: 'Einstellungen',
    documentation: 'Dokumentation',
    info: 'Anwendungsinformationen',
    discordBots: 'Discord-Bots',
    discordServers: 'Discord-Server',
    discordMembers: 'Discord-Mitglieder',
    imprint: 'Impressum',
    privacy: 'Datenschutzerklärung',
    terms: 'Nutzungsbedingungen',
    language: 'Sprache',
    english: 'Englisch',
    german: 'Deutsch',
    heroTitle: 'Willkommen bei NodCord',
    heroText: 'Verbinde dich mit deiner Discord-Community wie nie zuvor.',
    learnMore: 'Mehr erfahren',
    features: 'Funktionen',
    featuresText: 'Entdecke die Funktionen, die NodCord einzigartig machen.',
    feature1Title: 'API / Discord-Bot',
    feature1Text: 'Bleibe mit Echtzeit-Chat und Benachrichtigungen verbunden.',
    feature2Title: 'Open-Source-Projekt',
    feature2Text:
      'Binde deine Community mühelos über unsere erweiterten Werkzeuge und Funktionen ein.',
    feature3Title: 'Frontend EJS & TailwindCSS',
    feature3Text: 'Passe dein Erlebnis mit vielen Einstellungen und Vorlieben an.',
    ctaTitle: 'Starte noch heute',
    ctaText: 'Werde Teil von NodCord und nutze es heute für mehr Bedienkomfort.',
    getStarted: 'Loslegen',
    testimonials: 'Was unsere Nutzer sagen',
    testimonialsText: 'Höre von einigen unserer zufriedenen Community-Mitglieder.',
    testimonialNote: 'Beispielzitate von der offiziellen Startseite, als Mock-Inhalt gezeigt.',
    joinTitle: 'Mach mit',
    joinText: 'Werde Teil unserer wachsenden Community und verbessere dein Discord-Erlebnis.',
    joinDiscord: 'Discord beitreten',
    faq: 'Häufig gestellte Fragen',
    faqText: 'Du hast Fragen? Wir haben Antworten.',
    faq1Q: 'Was ist NodCord?',
    faq1A:
      'NodCord ist eine Plattform, die dein Discord-Erlebnis mit erweiterten Werkzeugen ' +
      'und nahtloser Community-Verwaltung verbessert.',
    faq2Q: 'Wie kann ich starten?',
    faq2A:
      'Erstelle einfach ein Konto und folge dem Einrichtungsprozess, um NodCord mit ' +
      'deinem Discord-Server zu verbinden.',
    faq3Q: 'Gibt es einen kostenlosen Plan?',
    faq3A: 'Ja, wir bieten einen kostenlosen Plan mit den wichtigsten Funktionen.',
    faq4Q: 'Wie erreiche ich den Support?',
    faq4A: 'Über das Kontaktformular oder den Helpdesk erreichst du das Support-Team.',
    commandsTitle: 'Implementierte Bot-Befehle',
    commandsText:
      'Vom Bot registrierte Slash-Befehle, wie in docs/reference/bot-commands.md ' +
      'aufgelistet. Hier durchsuch- und filterbar; diese Demo führt sie nicht aus.',
    search: 'Suche',
    category: 'Kategorie',
    allCategories: 'Alle Kategorien',
    showing: '{shown} von {total} implementierten Befehlen werden gezeigt.',
    noMatch: 'Kein implementierter Befehl passt zu diesem Filter.',
    overview: 'Übersicht',
    count: 'Anzahl',
    keys: 'Schlüssel',
    shipping: 'Versand',
    discord: 'Discord',
    systemStatus: 'Systemstatus',
    apiStatus: 'API-Status',
    botStatus: 'Bot-Status',
    dbStatus: 'Datenbankstatus',
    operational: 'Betriebsbereit (Mock)',
    fileUpload: 'Datei-Upload',
    chooseFile: 'Datei auswählen',
    upload: 'Hochladen',
    uploadNote: 'Uploads sind in dieser Demo deaktiviert; es wird nichts gesendet.',
    combinedLog: 'Kombiniertes Protokoll (neueste)',
    create: 'Erstellen',
    edit: 'Bearbeiten',
    back: 'Zurück zur Liste',
    name: 'Name',
    state: 'Status',
    updated: 'Aktualisiert',
    actions: 'Aktionen',
    saveMock: 'Speichern (Mock, deaktiviert)',
    formNote:
      'Dieses Formular bildet die offizielle Erstellen-/Bearbeiten-Ansicht nach. In der ' +
      'Demo ist es deaktiviert und speichert nichts; die echte Anwendung schreibt über ' +
      'die API in die Datenbank.',
    description: 'Beschreibung',
    active: 'Aktiv',
    pending: 'Ausstehend',
    searchPlaceholder: 'Mock-Einträge filtern',
    entries: '{count} Mock-Einträge',
    notFound: 'Seite nicht gefunden',
    notFoundText: 'Diese Demo-Ansicht existiert nicht. Nutze die Navigation, um weiterzugehen.',
    contactTitle: 'Kontakt aufnehmen',
    contactText: 'Fragen zu NodCord? Nutze das Formular in der echten Anwendung oder GitHub.',
    yourName: 'Dein Name',
    yourEmail: 'Deine E-Mail',
    message: 'Nachricht',
    sendMock: 'Senden (Mock, deaktiviert)',
    followUs: 'Folge uns',
    importantLinks: 'Wichtige Links',
    contactPosition: 'Kontakt & Standort',
    email: 'E-Mail',
    rights: 'Alle Rechte vorbehalten.',
    loginTitle: 'Anmelden',
    password: 'Passwort',
    loginNote:
      'Nur Demo: Es werden keine Zugangsdaten geprüft oder gesendet. Öffne stattdessen ' +
      'die Dashboard-Demo.',
    openDashboard: 'Dashboard-Demo öffnen',
    aboutTitle: 'Über NodCord',
    whoWeAre: 'Wer wir sind',
    aboutText:
      'NodCord verbindet Discord-Nutzer mit einer TypeScript-Plattform: einer ' +
      'Express-REST-API, einem discord.js-Bot und einer EJS-/Tailwind-Weboberfläche ' +
      'auf einer Prisma-/MySQL-Datenbank.',
    connecting: 'Discord-Nutzer verbinden',
    technology: 'Modernste Technologie',
    openSource: 'Open Source',
    newsTitle: 'Unser Blog',
    readMore: 'Weiterlesen',
    statusText:
      'Mock-Statuswerte für die Demo; die echte Seite liest den Live-Zustand der Dienste.',
    versionsTitle: 'Versionskontrolle',
    version: 'Version',
    released: 'Veröffentlicht',
    docsTitle: 'Was ist NodCord?',
    docsText:
      'Die vollständige Dokumentation liegt im Repository unter docs/. Diese Demo bildet ' +
      'die Struktur der Dokumentationsseite mit Mock-Inhalt nach.',
    infoTitle: 'NodCord-Informationen',
    infoText: 'Anwendungsinformationen von der offiziellen Info-Seite, als Mock-Inhalt.',
    helpdeskTitle: 'Willkommen im NodCord-Helpdesk',
    howToGetHelp: 'So erhältst du Hilfe',
    browseArticles: 'Support-Artikel durchsuchen',
    submitTicket: 'Support-Ticket einreichen',
    commonIssues: 'Häufige Probleme und Themen',
    supportTitle: 'Support-Center',
    browseCategories: 'Support-Kategorien durchsuchen',
    ticket: 'Ticket',
    ticketDetails: 'Ticketdetails',
    messages: 'Nachrichten',
    profileTitle: 'Profil',
    editProfile: 'Profil bearbeiten',
    settingsTitle: 'Kontoeinstellungen',
    changePassword: 'Passwort ändern',
    address: 'Adresse',
    phoneNumbers: 'Telefonnummern',
    paymentMethods: 'Zahlungsmethoden',
    legalNote:
      'Demo-Platzhalter: Die verbindlichen Rechtstexte liefert die echte Anwendung. ' +
      'Auf dieser Seite wird keine rechtliche Aussage getroffen.',
    verifyTitle: 'Code verifizieren',
    betaVerify: 'Beta-Key-Verifizierung',
    emailVerified: 'E-Mail verifiziert',
    maintenance: 'Wartung',
    maintenanceText: 'Mock-Wartungshinweis nach dem Vorbild der offiziellen Wartungsseiten.',
    guilds: 'Server (Guilds)',
    members: 'Mitglieder',
    setup: 'Bot-Einrichtung',
    analytics: 'Analytik',
    logs: 'Protokolle',
    view: 'Ansehen',
    demoUser: 'Demo-Nutzer (Mock)',
    role: 'Rolle',
    joined: 'Beigetreten',
    server: 'Server',
    bot: 'Bot',
    latency: 'Latenz (Mock)',
    uptime: 'Betriebszeit (Mock)',
  },
};

let locale = 'en';
try {
  locale = localStorage.getItem('nodcord-demo-lang') === 'de' ? 'de' : 'en';
} catch (error) {
  locale = 'en';
}

function t(key) {
  return STRINGS[locale][key] || STRINGS.en[key] || key;
}

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Dashboard sections of the official interface, grouped exactly like the
// dashboard sidebar partial (CRUD, Keys, Shopping, Tournament Planner,
// Services, Control, CMS, Protocol). Each entry mirrors the list, create
// and edit views under src/client/views/pages/dashboard/.
const SECTIONS = [
  {
    group: 'CRUD',
    items: [
      ['blogs', 'Blogs'],
      ['bugs', 'Bugs'],
      ['categories', 'Categories'],
      ['companies', 'Companies'],
      ['comments', 'Comments'],
      ['favorites', 'Favorites'],
      ['features', 'Features'],
      ['feedbacks', 'Feedbacks'],
      ['files', 'Files'],
      ['games', 'Games'],
      ['groups', 'Groups'],
      ['issues', 'Issues'],
      ['likes', 'Likes'],
      ['dislikes', 'Dislikes'],
      ['newsletters', 'Newsletters'],
      ['organizations', 'Organizations'],
      ['projects', 'Projects'],
      ['roles', 'Roles'],
      ['shares', 'Shares'],
      ['stories', 'Stories'],
      ['subscribers', 'Subscribers'],
      ['tags', 'Tags'],
      ['tasks', 'Tasks'],
      ['teams', 'Teams'],
      ['tickets', 'Tickets'],
      ['users', 'Users'],
      ['versions', 'Versions'],
      ['version-tags', 'Version Tags'],
    ],
  },
  {
    group: 'Keys',
    items: [
      ['api-keys', 'API Keys'],
      ['beta-keys', 'Beta Keys'],
    ],
  },
  {
    group: 'Shopping',
    items: [
      ['products', 'Products'],
      ['payments', 'Payments'],
      ['customers', 'Customers'],
      ['customer-orders', 'Customer Orders'],
      ['orders', 'Orders'],
      ['returns', 'Returns'],
    ],
  },
  {
    group: 'Tournament Planner',
    items: [
      ['tournaments', 'Tournaments'],
      ['tournament-games', 'Tournament Games'],
      ['tournament-matches', 'Tournament Matches'],
      ['tournament-teams', 'Tournament Teams'],
      ['tournament-players', 'Tournament Players'],
    ],
  },
  {
    group: 'Services',
    items: [
      ['analytics', 'Analytics'],
      ['cloudnet', 'CloudNet'],
      ['cloudnet-clusters', 'CloudNet Clusters'],
      ['cloudnet-servers', 'CloudNet Servers'],
      ['cloudnet-templates', 'CloudNet Templates'],
      ['cloudnet-npcs', 'CloudNet NPCs'],
      ['cloudnet-signs', 'CloudNet Signs'],
      ['faceit', 'FaceIt'],
      ['faceit-teams', 'FaceIt Teams'],
      ['faceit-matches', 'FaceIt Matches'],
      ['faceit-tournaments', 'FaceIt Tournaments'],
      ['plex', 'Plex'],
      ['plex-movies', 'Plex Movies'],
      ['plex-series', 'Plex Series'],
      ['proxmox', 'ProxMox'],
      ['proxmox-nodes', 'ProxMox Nodes'],
      ['proxmox-servers', 'ProxMox Servers'],
      ['pterodactyl', 'Pterodactyl'],
    ],
  },
  {
    group: 'Control',
    items: [
      ['beta', 'Beta'],
      ['securities', 'Security'],
      ['api', 'API'],
      ['client', 'Client'],
      ['controls', 'Controls'],
      ['bot', 'Discord Bot'],
      ['bot-guilds', 'Bot Guilds'],
      ['bot-members', 'Bot Members'],
      ['bot-setup', 'Bot Setup'],
    ],
  },
  {
    group: 'CMS',
    items: [
      ['cms-youtube', 'YouTube'],
      ['cms-twitch', 'Twitch'],
      ['cms-instagram', 'Instagram'],
      ['cms-tiktok', 'TikTok'],
      ['cms-twitter', 'Twitter (X)'],
      ['cms-github', 'GitHub'],
      ['cms-discord', 'Discord'],
      ['cms-linkedin', 'LinkedIn'],
    ],
  },
  {
    group: 'Protocol',
    items: [
      ['logs', 'Logs'],
      ['api-log', 'API Log'],
      ['bot-log', 'Bot Log'],
      ['web-log', 'Web Log'],
    ],
  },
];

const SECTION_MAP = new Map();
for (const section of SECTIONS) {
  for (const [slug, label] of section.items) {
    SECTION_MAP.set(slug, { slug, label, group: section.group });
  }
}

// Deterministic mock rows per section. Counts are invented demo values and
// are labelled as mock data everywhere they appear.
function mockRows(section) {
  const seed = [...section.slug].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const count = 3 + (seed % 5);
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: 'Mock ' + section.label.replace(/s$/, '') + ' ' + (index + 1),
    state: index % 3 === 2 ? 'pending' : 'active',
    updated: '2026-12-' + String(10 + ((seed + index) % 15)).padStart(2, '0'),
  }));
}

function mockCount(slug) {
  const section = SECTION_MAP.get(slug);
  return section ? mockRows(section).length : 0;
}

// Implemented slash commands, mirroring docs/reference/bot-commands.md
// (133 registered commands, 0 planned placeholders).
const COMMANDS = [
  {
    name: '/achievements',
    category: 'Community',
    file: 'src/bot/commands/Community/achievements.community.ts',
  },
  {
    name: '/activity',
    category: 'Community',
    file: 'src/bot/commands/Community/activity.community.ts',
  },
  {
    name: '/addemoji',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/emoji.moderation.ts',
  },
  { name: '/afk', category: 'Community', file: 'src/bot/commands/Community/afk.community.ts' },
  { name: '/ai', category: 'Community', file: 'src/bot/commands/Community/aiChat.community.ts' },
  {
    name: '/anti-alt',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiAlt.moderation.ts',
  },
  {
    name: '/anti-attachment',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiAttachment.moderation.ts',
  },
  {
    name: '/anti-caps',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiCaps.moderation.ts',
  },
  {
    name: '/anti-invite',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiInvite.moderation.ts',
  },
  {
    name: '/anti-link',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiLink.moderation.ts',
  },
  {
    name: '/anti-mass-mention',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiMassMention.moderation.ts',
  },
  {
    name: '/anti-spam',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiSpam.moderation.ts',
  },
  {
    name: '/anti-token',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiToken.moderation.ts',
  },
  { name: '/api', category: 'Developer', file: 'src/bot/commands/Developer/api.developer.ts' },
  {
    name: '/appeal',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/appeal.moderation.ts',
  },
  { name: '/ascii', category: 'Community', file: 'src/bot/commands/Community/ascii.community.ts' },
  {
    name: '/audit',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/audit.moderation.ts',
  },
  {
    name: '/auto-translate',
    category: 'Community',
    file: 'src/bot/commands/Community/autoTranslate.community.ts',
  },
  {
    name: '/automod',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/autoMod.moderation.ts',
  },
  {
    name: '/autoresponder',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/autoResponder.moderation.ts',
  },
  {
    name: '/avatar',
    category: 'Community',
    file: 'src/bot/commands/Community/avatar.community.ts',
  },
  {
    name: '/backup',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/backup.moderation.ts',
  },
  {
    name: '/badges',
    category: 'Community',
    file: 'src/bot/commands/Community/badges.community.ts',
  },
  { name: '/ban', category: 'Moderation', file: 'src/bot/commands/Moderation/ban.moderation.ts' },
  {
    name: '/ban-word',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/banWord.moderation.ts',
  },
  {
    name: '/birthday',
    category: 'Community',
    file: 'src/bot/commands/Community/birthday.community.ts',
  },
  {
    name: '/bot-banner',
    category: 'Developer',
    file: 'src/bot/commands/Developer/bot.developer.ts',
  },
  {
    name: '/broadcast',
    category: 'Developer',
    file: 'src/bot/commands/Developer/broadcast.developer.ts',
  },
  { name: '/bug', category: 'General', file: 'src/bot/commands/General/bug.general.ts' },
  {
    name: '/button-builder',
    category: 'Other',
    file: 'src/bot/commands/Other/buttonBuilder.other.ts',
  },
  { name: '/buttons', category: 'Other', file: 'src/bot/commands/Other/buttons.other.ts' },
  {
    name: '/calculate',
    category: 'General',
    file: 'src/bot/commands/General/calculate.general.ts',
  },
  {
    name: '/card-builder',
    category: 'Other',
    file: 'src/bot/commands/Other/embedBuilder.other.ts',
  },
  { name: '/case', category: 'Moderation', file: 'src/bot/commands/Moderation/case.moderation.ts' },
  {
    name: '/challenge',
    category: 'Community',
    file: 'src/bot/commands/Community/challenge.community.ts',
  },
  {
    name: '/channel',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/channel.moderation.ts',
  },
  {
    name: '/channelinfo',
    category: 'General',
    file: 'src/bot/commands/General/channelinfo.general.ts',
  },
  {
    name: '/checkinvites',
    category: 'General',
    file: 'src/bot/commands/General/invite.general.ts',
  },
  { name: '/color', category: 'General', file: 'src/bot/commands/General/color.general.ts' },
  {
    name: '/compliment',
    category: 'Community',
    file: 'src/bot/commands/Community/compliment.community.ts',
  },
  { name: '/connect-4', category: 'Game', file: 'src/bot/commands/Game/connect4.game.ts' },
  { name: '/convert', category: 'General', file: 'src/bot/commands/General/convert.general.ts' },
  {
    name: '/counting',
    category: 'Community',
    file: 'src/bot/commands/Community/counting.community.ts',
  },
  {
    name: '/database',
    category: 'Developer',
    file: 'src/bot/commands/Developer/database.developer.ts',
  },
  {
    name: '/deafen',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/deafen.moderation.ts',
  },
  { name: '/define', category: 'General', file: 'src/bot/commands/General/define.general.ts' },
  {
    name: '/deploy',
    category: 'Developer',
    file: 'src/bot/commands/Developer/deploy.developer.ts',
  },
  { name: '/embeds', category: 'Other', file: 'src/bot/commands/Other/embeds.other.ts' },
  { name: '/emoji', category: 'Community', file: 'src/bot/commands/Community/emoji.community.ts' },
  { name: '/eval', category: 'Developer', file: 'src/bot/commands/Developer/eval.developer.ts' },
  {
    name: '/feedback',
    category: 'Community',
    file: 'src/bot/commands/Community/feedback.community.ts',
  },
  { name: '/fight', category: 'Game', file: 'src/bot/commands/Game/fight.game.ts' },
  {
    name: '/generator',
    category: 'General',
    file: 'src/bot/commands/General/generator.general.ts',
  },
  {
    name: '/giveaway',
    category: 'Community',
    file: 'src/bot/commands/Community/giveaway.community.ts',
  },
  { name: '/guess-number', category: 'Game', file: 'src/bot/commands/Game/guessNumber.game.ts' },
  { name: '/hangman', category: 'Game', file: 'src/bot/commands/Game/hangman.game.ts' },
  { name: '/help', category: 'General', file: 'src/bot/commands/General/help.general.ts' },
  {
    name: '/history',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/history.moderation.ts',
  },
  {
    name: '/impersonate',
    category: 'Community',
    file: 'src/bot/commands/Community/impersonate.community.ts',
  },
  {
    name: '/joinrole',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/joinRole.moderation.ts',
  },
  { name: '/kick', category: 'Moderation', file: 'src/bot/commands/Moderation/kick.moderation.ts' },
  { name: '/latest', category: 'General', file: 'src/bot/commands/General/latest.general.ts' },
  {
    name: '/levels',
    category: 'Community',
    file: 'src/bot/commands/Community/levels.community.ts',
  },
  { name: '/lock', category: 'Moderation', file: 'src/bot/commands/Moderation/lock.moderation.ts' },
  {
    name: '/logging',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/logging.moderation.ts',
  },
  { name: '/logs', category: 'Developer', file: 'src/bot/commands/Developer/logs.developer.ts' },
  { name: '/marry', category: 'Community', file: 'src/bot/commands/Community/marry.community.ts' },
  {
    name: '/membercount',
    category: 'General',
    file: 'src/bot/commands/General/membercount.general.ts',
  },
  {
    name: '/membership',
    category: 'Developer',
    file: 'src/bot/commands/Developer/membership.developer.ts',
  },
  { name: '/meme-war', category: 'Game', file: 'src/bot/commands/Game/memeWar.game.ts' },
  {
    name: '/mod-ai',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/modAi.moderation.ts',
  },
  {
    name: '/modal-builder',
    category: 'Other',
    file: 'src/bot/commands/Other/modalBuilder.other.ts',
  },
  { name: '/modals', category: 'Other', file: 'src/bot/commands/Other/modals.other.ts' },
  { name: '/music', category: 'Community', file: 'src/bot/commands/Community/music.community.ts' },
  { name: '/mute', category: 'Moderation', file: 'src/bot/commands/Moderation/mute.moderation.ts' },
  {
    name: '/nickname',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/nickname.moderation.ts',
  },
  { name: '/note', category: 'Moderation', file: 'src/bot/commands/Moderation/note.moderation.ts' },
  { name: '/nuke', category: 'Moderation', file: 'src/bot/commands/Moderation/nuke.moderation.ts' },
  {
    name: '/permission',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/permission.moderation.ts',
  },
  {
    name: '/permissions',
    category: 'Developer',
    file: 'src/bot/commands/Developer/permissions.developer.ts',
  },
  { name: '/ping', category: 'General', file: 'src/bot/commands/General/ping.general.ts' },
  { name: '/poll', category: 'Community', file: 'src/bot/commands/Community/poll.community.ts' },
  {
    name: '/profile',
    category: 'Community',
    file: 'src/bot/commands/Community/profile.community.ts',
  },
  {
    name: '/purge',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/purge.moderation.ts',
  },
  { name: '/qr-code', category: 'General', file: 'src/bot/commands/General/qrCode.general.ts' },
  { name: '/quiz', category: 'Community', file: 'src/bot/commands/Community/quiz.community.ts' },
  { name: '/quote', category: 'General', file: 'src/bot/commands/General/quote.general.ts' },
  {
    name: '/quote-wall',
    category: 'Community',
    file: 'src/bot/commands/Community/quoteWall.community.ts',
  },
  { name: '/race', category: 'Game', file: 'src/bot/commands/Game/race.game.ts' },
  {
    name: '/raid-protect',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/raidProtect.moderation.ts',
  },
  {
    name: '/reaction-role',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/reactionRole.moderation.ts',
  },
  {
    name: '/reload',
    category: 'Developer',
    file: 'src/bot/commands/Developer/reload.developer.ts',
  },
  { name: '/reminder', category: 'General', file: 'src/bot/commands/General/reminder.general.ts' },
  { name: '/report', category: 'General', file: 'src/bot/commands/General/report.general.ts' },
  {
    name: '/reputation',
    category: 'Community',
    file: 'src/bot/commands/Community/reputation.community.ts',
  },
  { name: '/roast', category: 'Community', file: 'src/bot/commands/Community/roast.community.ts' },
  {
    name: '/role-give',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/role.moderation.ts',
  },
  { name: '/roleinfo', category: 'General', file: 'src/bot/commands/General/roleinfo.general.ts' },
  { name: '/rps', category: 'Game', file: 'src/bot/commands/Game/rps.game.ts' },
  {
    name: '/serverinfo',
    category: 'General',
    file: 'src/bot/commands/General/serverinfo.general.ts',
  },
  { name: '/setup', category: 'General', file: 'src/bot/commands/General/setup.general.ts' },
  { name: '/shard', category: 'Developer', file: 'src/bot/commands/Developer/shard.developer.ts' },
  { name: '/ship', category: 'Game', file: 'src/bot/commands/Game/ship.game.ts' },
  {
    name: '/short-link',
    category: 'General',
    file: 'src/bot/commands/General/shortLink.general.ts',
  },
  {
    name: '/slowmode-enable',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/slowmode.moderation.ts',
  },
  { name: '/snipe', category: 'General', file: 'src/bot/commands/General/snipe.general.ts' },
  { name: '/stats', category: 'General', file: 'src/bot/commands/General/stats.general.ts' },
  {
    name: '/status',
    category: 'Developer',
    file: 'src/bot/commands/Developer/status.developer.ts',
  },
  {
    name: '/steal-sticker',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/sticker.moderation.ts',
  },
  { name: '/story', category: 'Community', file: 'src/bot/commands/Community/story.community.ts' },
  {
    name: '/streak',
    category: 'Community',
    file: 'src/bot/commands/Community/streak.community.ts',
  },
  {
    name: '/suggest',
    category: 'Community',
    file: 'src/bot/commands/Community/suggest.community.ts',
  },
  {
    name: '/suspicious',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/suspicious.moderation.ts',
  },
  {
    name: '/system',
    category: 'Developer',
    file: 'src/bot/commands/Developer/system.developer.ts',
  },
  { name: '/test', category: 'Developer', file: 'src/bot/commands/Developer/test.developer.ts' },
  { name: '/tic-tac-toe', category: 'Game', file: 'src/bot/commands/Game/tictactoe.game.ts' },
  {
    name: '/ticket',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/ticket.moderation.ts',
  },
  { name: '/time', category: 'General', file: 'src/bot/commands/General/time.general.ts' },
  {
    name: '/timeout',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/timeout.moderation.ts',
  },
  { name: '/topic', category: 'Community', file: 'src/bot/commands/Community/topic.community.ts' },
  {
    name: '/translate',
    category: 'Community',
    file: 'src/bot/commands/Community/translator.community.ts',
  },
  {
    name: '/translate-consent',
    category: 'Community',
    file: 'src/bot/commands/Community/translateConsent.community.ts',
  },
  { name: '/trivia', category: 'Game', file: 'src/bot/commands/Game/trivia.game.ts' },
  { name: '/truth-or-dare', category: 'Game', file: 'src/bot/commands/Game/truthordare.game.ts' },
  {
    name: '/uptime',
    category: 'Developer',
    file: 'src/bot/commands/Developer/uptime.developer.ts',
  },
  { name: '/userinfo', category: 'General', file: 'src/bot/commands/General/userinfo.general.ts' },
  {
    name: '/verify',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/verify.moderation.ts',
  },
  { name: '/warn', category: 'Moderation', file: 'src/bot/commands/Moderation/warn.moderation.ts' },
  { name: '/weather', category: 'General', file: 'src/bot/commands/General/weather.general.ts' },
  {
    name: '/webhook',
    category: 'Developer',
    file: 'src/bot/commands/Developer/webhook.developer.ts',
  },
  {
    name: '/welcome',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/welcome.moderation.ts',
  },
  { name: '/word-chain', category: 'Game', file: 'src/bot/commands/Game/wordChain.game.ts' },
  {
    name: '/would-you-rather',
    category: 'Game',
    file: 'src/bot/commands/Game/wouldyourather.game.ts',
  },
];

const ICONS = {
  chat: 'M4 4h16v11H9l-5 4V4z',
  people:
    'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8 0a3.5 3.5 0 1 0-1-6.7M2 20c0-3.3 2.7-5 6-5s6 1.7 6 5H2zm13.5.2c.3-2.3 1.8-3.9 4-4.4.9.8 1.5 1.9 1.5 3.4h-5.5z',
  gear: 'M10.3 3h3.4l.6 3.2 2.8-1.6 2.4 2.4-1.6 2.8L21 10.3v3.4l-3.1.5 1.6 2.8-2.4 2.4-2.8-1.6-.6 3.2h-3.4l-.6-3.2-2.8 1.6-2.4-2.4 1.6-2.8L3 13.7v-3.4l3.1-.5L4.5 7l2.4-2.4 2.8 1.6.6-3.2zm1.7 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};

function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' +
    ICONS[name] +
    '"/></svg>'
  );
}

function mockTag() {
  return ' <span class="mock-tag">' + esc(t('mock')) + '</span>';
}

const NAV = [
  ['#/', 'home'],
  ['#/news', 'news'],
  ['#/status', 'status'],
  ['#/versions', 'versions'],
  ['#/about', 'about'],
  ['#/contact', 'contact'],
  ['#/helpdesk', 'helpdesk'],
  ['#/dashboard', 'dashboard'],
  ['#/login', 'login'],
];

function renderChrome(route) {
  document.documentElement.lang = locale;
  document.getElementById('demo-banner').innerHTML =
    esc(t('demoBanner')) +
    ' <a href="https://github.com/VectoDE/NodCord">' +
    esc(t('demoBannerLink')) +
    '</a>';
  const links = NAV.map(
    ([href, key]) =>
      '<a href="' +
      href +
      '"' +
      (route === href.slice(1) ? ' class="active" aria-current="page"' : '') +
      '>' +
      esc(t(key)) +
      '</a>',
  ).join('');
  const lang =
    '<span class="lang-switch" role="group" aria-label="' +
    esc(t('language')) +
    '"><button type="button" data-lang="en"' +
    (locale === 'en' ? ' class="active" aria-current="true"' : '') +
    '>' +
    esc(t('english')) +
    '</button><span aria-hidden="true">|</span><button type="button" data-lang="de"' +
    (locale === 'de' ? ' class="active" aria-current="true"' : '') +
    '>' +
    esc(t('german')) +
    '</button></span>';
  document.getElementById('site-header').innerHTML =
    '<header class="site-header"><div class="bar">' +
    '<a class="brand" href="#/"><img src="./assets/nodcord-logo.svg" alt="NodCord Logo" />' +
    '<span>NodCord</span></a>' +
    '<button class="burger" id="burger" aria-label="Menu" aria-expanded="false">' +
    '<span></span><span></span><span></span></button>' +
    '<nav class="main-nav" aria-label="Main">' +
    links +
    lang +
    '</nav></div>' +
    '<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile">' +
    links +
    lang +
    '</nav></header>';
  const burger = document.getElementById('burger');
  const mobile = document.getElementById('mobile-nav');
  burger.addEventListener('click', () => {
    const open = mobile.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  for (const button of document.querySelectorAll('[data-lang]')) {
    button.addEventListener('click', () => {
      locale = button.dataset.lang;
      try {
        localStorage.setItem('nodcord-demo-lang', locale);
      } catch (error) {
        // Language choice simply does not persist without storage access.
      }
      render();
    });
  }
  document.getElementById('site-footer').innerHTML =
    '<footer class="site-footer"><div class="container"><div class="footer-grid">' +
    '<div><h4>' +
    esc(t('contactPosition')) +
    '</h4><p><strong>' +
    esc(t('email')) +
    ':</strong> <a href="#/contact">nodcord@hauknetz.de</a></p>' +
    '<p class="muted">' +
    esc(t('mock')) +
    '</p></div>' +
    '<div><h4>' +
    esc(t('followUs')) +
    '</h4><div class="social-row">' +
    '<a href="https://github.com/VectoDE/NodCord">GitHub</a>' +
    '<a href="#/discord-bots">Discord</a><a href="#/news">YouTube</a>' +
    '<a href="#/news">Twitch</a><a href="#/news">Instagram</a>' +
    '<a href="#/news">TikTok</a><a href="#/news">Twitter (X)</a>' +
    '<a href="#/news">LinkedIn</a></div></div>' +
    '<div><h4>' +
    esc(t('importantLinks')) +
    '</h4><ul>' +
    '<li><a href="#/documentation">' +
    esc(t('documentation')) +
    '</a></li>' +
    '<li><a href="#/info">' +
    esc(t('info')) +
    '</a></li><hr />' +
    '<li><a href="#/discord-bots">' +
    esc(t('discordBots')) +
    '</a></li>' +
    '<li><a href="#/discord-servers">' +
    esc(t('discordServers')) +
    '</a></li>' +
    '<li><a href="#/discord-members">' +
    esc(t('discordMembers')) +
    '</a></li><hr />' +
    '<li><a href="#/legal/imprint">' +
    esc(t('imprint')) +
    '</a></li>' +
    '<li><a href="#/legal/privacy">' +
    esc(t('privacy')) +
    '</a></li>' +
    '<li><a href="#/legal/terms">' +
    esc(t('terms')) +
    '</a></li></ul></div></div>' +
    '<p class="copyright">&copy; ' +
    new Date().getFullYear() +
    ' <a href="#/">NodCord</a>. ' +
    esc(t('rights')) +
    '</p></div></footer>';
}

function pageShell(titleKey, inner) {
  return (
    '<div class="page"><div class="container"><h1>' +
    esc(t(titleKey)) +
    mockTag() +
    '</h1>' +
    inner +
    '</div></div>'
  );
}

function table(headers, rows) {
  return (
    '<div class="table-wrap"><table><thead><tr>' +
    headers.map((header) => '<th>' + esc(header) + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.join('') +
    '</tbody></table></div>'
  );
}

function badge(state) {
  return (
    '<span class="badge ' + (state === 'active' ? 'ok' : 'warn') + '">' + esc(t(state)) + '</span>'
  );
}

function homeView() {
  const feature = (iconName, titleKey, textKey) =>
    '<div class="card center">' +
    icon(iconName) +
    '<h3>' +
    esc(t(titleKey)) +
    '</h3><p>' +
    esc(t(textKey)) +
    '</p></div>';
  const testimonial = (name, quote) =>
    '<div class="card center"><img class="avatar" src="' +
    IMG +
    '/default-profile.png" alt="" /><h3>' +
    esc(name) +
    '</h3><p>&quot;' +
    esc(quote) +
    '&quot;</p></div>';
  const faq = (q, a) =>
    '<div class="card"><h3>' + esc(t(q)) + '</h3><p>' + esc(t(a)) + '</p></div>';
  return (
    '<section class="hero"><div class="container"><h1>' +
    esc(t('heroTitle')) +
    '</h1><p>' +
    esc(t('heroText')) +
    '</p><a class="btn" href="#/about">' +
    esc(t('learnMore')) +
    '</a></div></section>' +
    '<section class="section"><div class="container"><div class="center"><h2>' +
    esc(t('features')) +
    '</h2><p class="lede">' +
    esc(t('featuresText')) +
    '</p></div><div class="grid-3">' +
    feature('chat', 'feature1Title', 'feature1Text') +
    feature('people', 'feature2Title', 'feature2Text') +
    feature('gear', 'feature3Title', 'feature3Text') +
    '</div><div class="tech-row">' +
    '<figure><img src="' +
    IMG +
    '/nodejs.png" alt="Node.js" /><figcaption>Node.js</figcaption></figure>' +
    '<figure><img src="' +
    IMG +
    '/discordjs.png" alt="discord.js" /><figcaption>discord.js</figcaption></figure>' +
    '<figure><img src="' +
    IMG +
    '/tailwind-css.png" alt="Tailwind CSS" /><figcaption>Tailwind CSS</figcaption></figure>' +
    '<figure><img src="' +
    IMG +
    '/html.png" alt="HTML" /><figcaption>HTML</figcaption></figure>' +
    '</div></div></section>' +
    '<section class="cta"><div class="container"><h2>' +
    esc(t('ctaTitle')) +
    '</h2><p>' +
    esc(t('ctaText')) +
    '</p><a class="btn" href="#/login">' +
    esc(t('getStarted')) +
    '</a></div></section>' +
    '<section class="section"><div class="container"><div class="center"><h2>' +
    esc(t('testimonials')) +
    '</h2><p class="lede">' +
    esc(t('testimonialsText')) +
    '</p><p class="muted">' +
    esc(t('testimonialNote')) +
    '</p></div><div class="grid-3">' +
    testimonial(
      'Alex Johnson',
      'NodCord has completely transformed how I manage my community. It is simply the best!',
    ) +
    testimonial(
      'Emily Davis',
      'The real-time chat feature keeps me connected with my community at all times.',
    ) +
    testimonial(
      'Michael Brown',
      "Customizable settings make it easy to tailor the platform to our community's needs.",
    ) +
    '</div></div></section>' +
    '<section class="cta"><div class="container"><h2>' +
    esc(t('joinTitle')) +
    '</h2><p>' +
    esc(t('joinText')) +
    '</p><a class="btn" href="#/discord-servers">' +
    esc(t('joinDiscord')) +
    '</a></div></section>' +
    '<section class="section"><div class="container"><div class="center"><h2>' +
    esc(t('faq')) +
    '</h2><p class="lede">' +
    esc(t('faqText')) +
    '</p></div><div class="grid-2">' +
    faq('faq1Q', 'faq1A') +
    faq('faq2Q', 'faq2A') +
    faq('faq3Q', 'faq3A') +
    faq('faq4Q', 'faq4A') +
    '</div></div></section>' +
    commandsSection()
  );
}

function commandsSection() {
  const categories = [...new Set(COMMANDS.map((command) => command.category))].sort();
  return (
    '<section class="section" id="commands"><div class="container"><h2>' +
    esc(t('commandsTitle')) +
    '</h2><p class="lede">' +
    esc(t('commandsText')) +
    '</p><div class="controls"><div class="field"><label for="command-search">' +
    esc(t('search')) +
    '</label><input id="command-search" type="search" placeholder="ban, ping, translate" /></div>' +
    '<div class="field"><label for="command-category">' +
    esc(t('category')) +
    '</label><select id="command-category"><option value="">' +
    esc(t('allCategories')) +
    '</option>' +
    categories
      .map((category) => '<option value="' + esc(category) + '">' + esc(category) + '</option>')
      .join('') +
    '</select></div></div><p id="command-count" class="muted" aria-live="polite"></p>' +
    '<ul id="command-list" class="command-list"></ul>' +
    '<p id="command-empty" class="muted" hidden>' +
    esc(t('noMatch')) +
    '</p></div></section>'
  );
}

function bindCommands() {
  const search = document.getElementById('command-search');
  if (!search) return;
  const select = document.getElementById('command-category');
  const list = document.getElementById('command-list');
  const count = document.getElementById('command-count');
  const empty = document.getElementById('command-empty');
  const draw = () => {
    const query = search.value.trim().toLowerCase();
    const visible = COMMANDS.filter(
      (command) =>
        (query === '' ||
          command.name.toLowerCase().includes(query) ||
          command.file.toLowerCase().includes(query)) &&
        (select.value === '' || command.category === select.value),
    );
    list.innerHTML = visible
      .map(
        (command) =>
          '<li><code>' +
          esc(command.name) +
          '</code><span>' +
          esc(command.category) +
          ' · ' +
          esc(command.file) +
          '</span></li>',
      )
      .join('');
    count.textContent = t('showing')
      .replace('{shown}', String(visible.length))
      .replace('{total}', String(COMMANDS.length));
    empty.hidden = visible.length !== 0;
  };
  search.addEventListener('input', draw);
  select.addEventListener('change', draw);
  draw();
}

function newsView() {
  const posts = [1, 2, 3].map(
    (index) =>
      '<article class="card"><img src="' +
      IMG +
      '/feature-bg.png" alt="" /><h3>Mock Blog Post ' +
      index +
      '</h3><p>2026-12-' +
      String(20 + index) +
      ' · ' +
      esc(t('mock')) +
      '</p><p><a href="#/news/post-' +
      index +
      '">' +
      esc(t('readMore')) +
      '</a></p></article>',
  );
  return pageShell('newsTitle', '<div class="grid-3">' + posts.join('') + '</div>');
}

function blogPostView(id) {
  return pageShell(
    'newsTitle',
    '<div class="panel"><h2>Mock Blog Post ' +
      esc(id.replace(/[^0-9]/g, '')) +
      '</h2><img src="' +
      IMG +
      '/feature-bg.png" alt="" /><p>' +
      esc(t('mock')) +
      '</p><p><a href="#/news">' +
      esc(t('back')) +
      '</a></p></div>',
  );
}

function statusView() {
  const rows = [
    ['apiStatus', 'operational'],
    ['botStatus', 'operational'],
    ['dbStatus', 'operational'],
  ].map(
    ([label, state]) =>
      '<tr><td>' +
      esc(t(label)) +
      '</td><td><span class="badge ok">' +
      esc(t(state)) +
      '</span></td></tr>',
  );
  return pageShell(
    'systemStatus',
    '<p class="lede">' +
      esc(t('statusText')) +
      '</p><div class="panel">' +
      table([t('name'), t('state')], rows) +
      '</div>',
  );
}

function versionsView() {
  const rows = ['1.0.0-beta.1', '0.9.9', '0.9.0'].map(
    (version, index) =>
      '<tr><td><code>' +
      version +
      '</code></td><td>2026-12-' +
      String(25 - index * 7) +
      '</td><td>' +
      badge('active') +
      '</td></tr>',
  );
  return pageShell(
    'versionsTitle',
    '<div class="panel">' + table([t('version'), t('released'), t('state')], rows) + '</div>',
  );
}

function aboutView() {
  const card = (titleKey) =>
    '<div class="card center">' +
    icon('people') +
    '<h3>' +
    esc(t(titleKey)) +
    '</h3><p>' +
    esc(t('aboutText')) +
    '</p></div>';
  return pageShell(
    'aboutTitle',
    '<div class="panel"><h2>' +
      esc(t('whoWeAre')) +
      '</h2><p>' +
      esc(t('aboutText')) +
      '</p><img src="' +
      RAW +
      '/public/nodcord_banner.png" alt="NodCord banner" /></div>' +
      '<div class="grid-3">' +
      card('connecting') +
      card('technology') +
      card('openSource') +
      '</div>',
  );
}

function mockForm(fields, submitKey) {
  return (
    '<form aria-describedby="form-note">' +
    fields
      .map(
        ([id, labelKey, type]) =>
          '<div class="field"><label for="' +
          id +
          '">' +
          esc(t(labelKey)) +
          '</label>' +
          (type === 'textarea'
            ? '<textarea id="' + id + '" rows="5" disabled></textarea>'
            : '<input id="' + id + '" type="' + type + '" disabled />') +
          '</div>',
      )
      .join('') +
    '<p class="notice" id="form-note">' +
    esc(t('formNote')) +
    '</p><button class="btn btn-blue" type="button" disabled>' +
    esc(t(submitKey)) +
    '</button></form>'
  );
}

function contactView() {
  return pageShell(
    'contactTitle',
    '<p class="lede">' +
      esc(t('contactText')) +
      '</p><div class="panel"><h2>' +
      esc(t('contact')) +
      '</h2>' +
      mockForm(
        [
          ['contact-name', 'yourName', 'text'],
          ['contact-email', 'yourEmail', 'email'],
          ['contact-message', 'message', 'textarea'],
        ],
        'sendMock',
      ) +
      '</div>',
  );
}

function loginView() {
  return pageShell(
    'loginTitle',
    '<div class="panel">' +
      mockForm(
        [
          ['login-email', 'yourEmail', 'email'],
          ['login-password', 'password', 'password'],
        ],
        'sendMock',
      ) +
      '<p class="notice">' +
      esc(t('loginNote')) +
      '</p><div class="actions"><a class="btn btn-blue" href="#/dashboard">' +
      esc(t('openDashboard')) +
      '</a><a class="btn btn-gray" href="#/register">' +
      esc(t('register')) +
      '</a></div></div>',
  );
}

function registerView() {
  return pageShell(
    'register',
    '<div class="panel">' +
      mockForm(
        [
          ['register-name', 'yourName', 'text'],
          ['register-email', 'yourEmail', 'email'],
          ['register-password', 'password', 'password'],
        ],
        'sendMock',
      ) +
      '<p class="notice">' +
      esc(t('loginNote')) +
      '</p></div>',
  );
}

function docsView() {
  return pageShell(
    'documentation',
    '<div class="panel"><h2>' +
      esc(t('docsTitle')) +
      '</h2><p>' +
      esc(t('docsText')) +
      '</p><p><a href="https://github.com/VectoDE/NodCord/tree/main/docs">docs/</a> · ' +
      '<a href="https://github.com/VectoDE/NodCord/blob/main/docs/reference/bot-commands.md">' +
      'bot-commands.md</a></p></div>' +
      commandsSection(),
  );
}

function infoView() {
  return pageShell(
    'infoTitle',
    '<div class="panel"><p>' +
      esc(t('infoText')) +
      '</p><img src="' +
      RAW +
      '/public/nodcord_full_logo.png" alt="NodCord logo" /></div>',
  );
}

function discordView(kind) {
  const titleKey =
    kind === 'bots' ? 'discordBots' : kind === 'servers' ? 'discordServers' : 'discordMembers';
  const rows = [1, 2, 3, 4].map((index) => {
    const label =
      kind === 'bots'
        ? 'Mock Bot ' + index
        : kind === 'servers'
          ? 'Mock Server ' + index
          : 'Mock Member ' + index;
    return (
      '<tr><td><img class="avatar avatar-inline" src="' +
      (kind === 'members' ? IMG + '/default-profile.png' : './assets/nodcord-logo.svg') +
      '" alt="" /> ' +
      label +
      '</td><td>' +
      badge(index % 3 === 0 ? 'pending' : 'active') +
      '</td><td>' +
      (kind === 'bots' ? '42 ms' : kind === 'servers' ? String(index * 128) : '2026-01-0' + index) +
      '</td></tr>'
    );
  });
  const third = kind === 'bots' ? t('latency') : kind === 'servers' ? t('members') : t('joined');
  return pageShell(
    titleKey,
    '<div class="panel">' + table([t('name'), t('state'), third], rows) + '</div>',
  );
}

function helpdeskView() {
  const card = (titleKey, href) =>
    '<div class="card center">' +
    icon('chat') +
    '<h3>' +
    esc(t(titleKey)) +
    '</h3><p><a href="' +
    href +
    '">' +
    esc(t('view')) +
    '</a></p></div>';
  return pageShell(
    'helpdeskTitle',
    '<div class="grid-3">' +
      card('howToGetHelp', '#/support') +
      card('browseArticles', '#/support') +
      card('submitTicket', '#/helpdesk/create') +
      '</div><div class="panel"><h2>' +
      esc(t('commonIssues')) +
      '</h2><ul><li>Mock: Integration Issues</li><li>Mock: Payment &amp; Billing</li>' +
      '<li>Mock: Account &amp; Security</li></ul>' +
      '<p><a href="#/helpdesk/ticket-1">' +
      esc(t('ticket')) +
      ' #1 (Mock)</a></p></div>',
  );
}

function supportView() {
  return pageShell(
    'supportTitle',
    '<div class="panel"><h2>' +
      esc(t('browseCategories')) +
      '</h2><ul><li>Integration Issues (Mock)</li><li>Payment &amp; Billing (Mock)</li>' +
      '<li>Account &amp; Security (Mock)</li></ul></div>',
  );
}

function ticketCreateView() {
  return pageShell(
    'submitTicket',
    '<div class="panel">' +
      mockForm(
        [
          ['ticket-title', 'name', 'text'],
          ['ticket-message', 'message', 'textarea'],
        ],
        'sendMock',
      ) +
      '</div>',
  );
}

function ticketView(id) {
  return pageShell(
    'ticket',
    '<div class="panel"><h2>' +
      esc(t('ticket')) +
      ' #' +
      esc(id.replace(/[^0-9]/g, '')) +
      ' (Mock)</h2><h3>' +
      esc(t('ticketDetails')) +
      '</h3><p>' +
      badge('pending') +
      '</p><h3>' +
      esc(t('messages')) +
      '</h3><p>Mock message from the demo user.</p><p>Mock reply from support.</p></div>',
  );
}

function profileView() {
  return pageShell(
    'profileTitle',
    '<div class="panel center"><img class="avatar" src="' +
      IMG +
      '/default-profile.png" alt="" /><h2>' +
      esc(t('demoUser')) +
      '</h2><p>' +
      esc(t('role')) +
      ': Admin (Mock) · ' +
      esc(t('joined')) +
      ': 2026-01-01</p><div class="actions actions-center">' +
      '<a class="btn btn-blue" href="#/profile/edit">' +
      esc(t('editProfile')) +
      '</a><a class="btn btn-gray" href="#/profile/settings">' +
      esc(t('settingsTitle')) +
      '</a></div></div>',
  );
}

function profileEditView() {
  return pageShell(
    'editProfile',
    '<div class="panel">' +
      mockForm(
        [
          ['profile-name', 'yourName', 'text'],
          ['profile-email', 'yourEmail', 'email'],
          ['profile-bio', 'description', 'textarea'],
        ],
        'saveMock',
      ) +
      '</div>',
  );
}

function settingsView() {
  const block = (titleKey, fields) =>
    '<div class="panel"><h2>' +
    esc(t(titleKey)) +
    '</h2>' +
    mockForm(fields, 'saveMock') +
    '</div>';
  return pageShell(
    'settingsTitle',
    block('changePassword', [
      ['settings-password', 'password', 'password'],
      ['settings-password2', 'password', 'password'],
    ]) +
      block('address', [['settings-address', 'address', 'text']]) +
      block('phoneNumbers', [['settings-phone', 'phoneNumbers', 'tel']]) +
      block('paymentMethods', [['settings-payment', 'paymentMethods', 'text']]),
  );
}

function legalView(kind) {
  const titleKey = kind === 'imprint' ? 'imprint' : kind === 'privacy' ? 'privacy' : 'terms';
  return pageShell(
    titleKey,
    '<div class="panel"><p class="notice">' + esc(t('legalNote')) + '</p></div>',
  );
}

function verifyView(kind) {
  const titleKey =
    kind === 'beta' ? 'betaVerify' : kind === 'email' ? 'emailVerified' : 'verifyTitle';
  return pageShell(
    titleKey,
    '<div class="panel">' +
      (kind === 'email'
        ? '<p><span class="badge ok">' + esc(t('emailVerified')) + ' (Mock)</span></p>'
        : mockForm([['verify-code', 'name', 'text']], 'sendMock')) +
      '</div>',
  );
}

function maintenanceView() {
  return pageShell(
    'maintenance',
    '<div class="panel center"><img src="' +
      RAW +
      '/public/nodcord_partnered.png" alt="" /><p>' +
      esc(t('maintenanceText')) +
      '</p></div>',
  );
}

function notFoundView() {
  return pageShell(
    'notFound',
    '<div class="panel center"><img src="' +
      IMG +
      '/404.png" alt="404" /><p>' +
      esc(t('notFoundText')) +
      '</p><p><a class="btn btn-blue" href="#/">' +
      esc(t('home')) +
      '</a></p></div>',
  );
}

// Dashboard views: fixed dark sidebar plus content, mirroring
// dashboardHeader.ejs and dashboard.ejs (CRUD/Keys/Shipping/Discord count
// cards, system status, file upload, combined log).
function sidebar(activeSlug) {
  const groups = SECTIONS.map(
    (section) =>
      '<hr /><h5>' +
      esc(section.group) +
      '</h5>' +
      section.items
        .map(
          ([slug, label]) =>
            '<a href="#/dashboard/' +
            slug +
            '"' +
            (slug === activeSlug ? ' class="active" aria-current="page"' : '') +
            '><span class="dot" aria-hidden="true"></span><span class="label">' +
            esc(label) +
            '</span></a>',
        )
        .join(''),
  ).join('');
  return (
    '<aside class="sidebar"><div class="sidebar-head">' +
    '<a class="brand" href="#/"><img src="./assets/nodcord-logo.svg" alt="NodCord Logo" />' +
    '<span>' +
    esc(t('dashboard')) +
    '</span></a></div><nav aria-label="Dashboard">' +
    '<a href="#/dashboard"' +
    (activeSlug === '' ? ' class="active" aria-current="page"' : '') +
    '><span class="dot" aria-hidden="true"></span><span class="label">' +
    esc(t('overview')) +
    '</span></a>' +
    groups +
    '<hr /><h5>Account</h5>' +
    '<a href="#/profile"><span class="dot" aria-hidden="true"></span><span class="label">' +
    esc(t('profile')) +
    '</span></a>' +
    '<a href="#/profile/settings"><span class="dot" aria-hidden="true"></span>' +
    '<span class="label">' +
    esc(t('settings')) +
    '</span></a>' +
    '<a href="#/"><span class="dot" aria-hidden="true"></span><span class="label">' +
    esc(t('home')) +
    '</span></a></nav></aside>'
  );
}

function dashboardShell(activeSlug, title, inner) {
  return (
    '<div class="dashboard">' +
    sidebar(activeSlug) +
    '<div class="dash-main"><h1>' +
    esc(title) +
    mockTag() +
    '</h1>' +
    inner +
    '</div></div>'
  );
}

function countCards(slugs) {
  return (
    '<div class="count-grid">' +
    slugs
      .map((slug) => {
        const section = SECTION_MAP.get(slug);
        return (
          '<a class="count-card" href="#/dashboard/' +
          slug +
          '"><h4>' +
          esc(section.label) +
          '</h4><p>' +
          esc(t('count')) +
          ': ' +
          mockCount(slug) +
          '</p></a>'
        );
      })
      .join('') +
    '</div>'
  );
}

function dashboardOverview() {
  const crud = SECTIONS[0].items.map(([slug]) => slug);
  const logRows = [
    '[mock] API request handled in 12 ms',
    '[mock] Bot guild event processed',
    '[mock] Database query completed',
    '[mock] Web view rendered',
  ]
    .map((line) => '<tr><td>' + esc(line) + '</td></tr>')
    .join('');
  return dashboardShell(
    '',
    t('dashboard'),
    '<section class="panel"><h2>CRUD</h2>' +
      countCards(crud) +
      '<h2>' +
      esc(t('keys')) +
      '</h2>' +
      countCards(['beta-keys', 'api-keys']) +
      '<h2>' +
      esc(t('shipping')) +
      '</h2>' +
      countCards(['products', 'customers', 'customer-orders', 'orders', 'payments', 'returns']) +
      '<h2>' +
      esc(t('discord')) +
      '</h2>' +
      countCards(['bot-guilds', 'bot-members']) +
      '</section>' +
      '<section class="panel"><h2>' +
      esc(t('systemStatus')) +
      '</h2><p>' +
      esc(t('apiStatus')) +
      ': <strong>' +
      esc(t('operational')) +
      '</strong></p><p>' +
      esc(t('botStatus')) +
      ': <strong>' +
      esc(t('operational')) +
      '</strong></p><p>' +
      esc(t('dbStatus')) +
      ': <strong>' +
      esc(t('operational')) +
      '</strong></p></section>' +
      '<section class="panel"><h2>' +
      esc(t('fileUpload')) +
      '</h2><form><div class="field"><label for="upload-file">' +
      esc(t('chooseFile')) +
      '</label><input id="upload-file" type="file" disabled /></div>' +
      '<p class="notice">' +
      esc(t('uploadNote')) +
      '</p><button class="btn btn-blue" type="button" disabled>' +
      esc(t('upload')) +
      '</button></form></section>' +
      '<section class="panel"><h2>' +
      esc(t('combinedLog')) +
      '</h2>' +
      table([t('logs')], [logRows]) +
      '</section>',
  );
}

function sectionListView(section) {
  const rows = mockRows(section);
  const body = rows
    .map(
      (row) =>
        '<tr data-name="' +
        esc(row.name.toLowerCase()) +
        '"><td>' +
        row.id +
        '</td><td>' +
        esc(row.name) +
        '</td><td>' +
        badge(row.state) +
        '</td><td>' +
        row.updated +
        '</td><td><a href="#/dashboard/' +
        section.slug +
        '/edit-' +
        row.id +
        '">' +
        esc(t('edit')) +
        '</a></td></tr>',
    )
    .join('');
  return dashboardShell(
    section.slug,
    section.label,
    '<div class="actions"><a class="btn btn-blue" href="#/dashboard/' +
      section.slug +
      '/create">' +
      esc(t('create')) +
      ' ' +
      esc(section.label) +
      '</a></div>' +
      '<div class="controls"><div class="field"><label for="section-search">' +
      esc(t('search')) +
      '</label><input id="section-search" type="search" placeholder="' +
      esc(t('searchPlaceholder')) +
      '" /></div></div>' +
      '<p class="muted">' +
      esc(t('entries').replace('{count}', String(rows.length))) +
      ' · ' +
      esc(section.group) +
      '</p><section class="panel">' +
      table(['ID', t('name'), t('state'), t('updated'), t('actions')], [body]) +
      '</section>',
  );
}

function sectionFormView(section, mode, id) {
  const title = (mode === 'create' ? t('create') : t('edit')) + ' ' + section.label;
  return dashboardShell(
    section.slug,
    title,
    '<p><a href="#/dashboard/' +
      section.slug +
      '">' +
      esc(t('back')) +
      '</a></p><section class="panel">' +
      (mode === 'edit'
        ? '<p class="muted">ID ' +
          esc(id) +
          ' · Mock ' +
          esc(section.label) +
          ' ' +
          esc(id) +
          '</p>'
        : '') +
      mockForm(
        [
          ['section-name', 'name', 'text'],
          ['section-description', 'description', 'textarea'],
        ],
        'saveMock',
      ) +
      '</section>',
  );
}

function bindSectionSearch() {
  const search = document.getElementById('section-search');
  if (!search) return;
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    for (const row of document.querySelectorAll('tr[data-name]')) {
      row.hidden = query !== '' && !row.dataset.name.includes(query);
    }
  });
}

function routeView(route) {
  switch (route) {
    case '/':
      return homeView();
    case '/news':
      return newsView();
    case '/status':
      return statusView();
    case '/versions':
      return versionsView();
    case '/about':
      return aboutView();
    case '/contact':
      return contactView();
    case '/login':
      return loginView();
    case '/register':
      return registerView();
    case '/documentation':
      return docsView();
    case '/info':
      return infoView();
    case '/discord-bots':
      return discordView('bots');
    case '/discord-servers':
      return discordView('servers');
    case '/discord-members':
      return discordView('members');
    case '/helpdesk':
      return helpdeskView();
    case '/support':
      return supportView();
    case '/helpdesk/create':
      return ticketCreateView();
    case '/profile':
      return profileView();
    case '/profile/edit':
      return profileEditView();
    case '/profile/settings':
      return settingsView();
    case '/legal/imprint':
      return legalView('imprint');
    case '/legal/privacy':
      return legalView('privacy');
    case '/legal/terms':
      return legalView('terms');
    case '/verify':
      return verifyView('code');
    case '/verify/beta':
      return verifyView('beta');
    case '/verify/email':
      return verifyView('email');
    case '/maintenance':
      return maintenanceView();
    case '/dashboard':
      return dashboardOverview();
    default:
      return null;
  }
}

function render() {
  const route = location.hash.replace(/^#/, '') || '/';
  renderChrome(route);
  let html;
  const routed = routeView(route);
  if (routed !== null) {
    html = routed;
  } else if (route.startsWith('/news/post-')) {
    html = blogPostView(route.slice('/news/'.length));
  } else if (route.startsWith('/helpdesk/ticket-')) {
    html = ticketView(route.slice('/helpdesk/'.length));
  } else if (route.startsWith('/dashboard/')) {
    const parts = route.slice('/dashboard/'.length).split('/');
    const section = SECTION_MAP.get(parts[0]);
    if (!section) {
      html = notFoundView();
    } else if (parts.length === 1) {
      html = sectionListView(section);
    } else if (parts[1] === 'create') {
      html = sectionFormView(section, 'create', '');
    } else if (parts[1].startsWith('edit-')) {
      html = sectionFormView(
        section,
        'edit',
        parts[1].slice('edit-'.length).replace(/[^0-9]/g, ''),
      );
    } else {
      html = notFoundView();
    }
  } else {
    html = notFoundView();
  }
  document.getElementById('app').innerHTML = html;
  bindCommands();
  bindSectionSearch();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
render();
