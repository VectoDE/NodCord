// Implemented slash commands, mirroring docs/reference/bot-commands.md.
// Planned placeholder commands are intentionally not listed as available.
const COMMANDS = [
  { name: '/afk', category: 'Community', file: 'src/bot/commands/Community/afk.community.ts' },
  { name: '/ai', category: 'Community', file: 'src/bot/commands/Community/aiChat.community.ts' },
  {
    name: '/avatar',
    category: 'Community',
    file: 'src/bot/commands/Community/avatar.community.ts',
  },
  { name: '/emoji', category: 'Community', file: 'src/bot/commands/Community/emoji.community.ts' },
  {
    name: '/impersonate',
    category: 'Community',
    file: 'src/bot/commands/Community/impersonate.community.ts',
  },
  {
    name: '/translate-consent',
    category: 'Community',
    file: 'src/bot/commands/Community/translateConsent.community.ts',
  },
  {
    name: '/translate',
    category: 'Community',
    file: 'src/bot/commands/Community/translator.community.ts',
  },
  {
    name: '/bot-banner',
    category: 'Developer',
    file: 'src/bot/commands/Developer/bot.developer.ts',
  },
  { name: '/bug', category: 'General', file: 'src/bot/commands/General/bug.general.ts' },
  { name: '/help', category: 'General', file: 'src/bot/commands/General/help.general.ts' },
  {
    name: '/checkinvites',
    category: 'General',
    file: 'src/bot/commands/General/invite.general.ts',
  },
  {
    name: '/membercount',
    category: 'General',
    file: 'src/bot/commands/General/membercount.general.ts',
  },
  { name: '/ping', category: 'General', file: 'src/bot/commands/General/ping.general.ts' },
  {
    name: '/serverinfo',
    category: 'General',
    file: 'src/bot/commands/General/serverinfo.general.ts',
  },
  { name: '/stats', category: 'General', file: 'src/bot/commands/General/stats.general.ts' },
  { name: '/userinfo', category: 'General', file: 'src/bot/commands/General/userinfo.general.ts' },
  {
    name: '/anti-link',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/antiLink.moderation.ts',
  },
  {
    name: '/autoresponder',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/autoResponder.moderation.ts',
  },
  { name: '/ban', category: 'Moderation', file: 'src/bot/commands/Moderation/ban.moderation.ts' },
  {
    name: '/ban-word',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/banWord.moderation.ts',
  },
  {
    name: '/addemoji',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/emoji.moderation.ts',
  },
  {
    name: '/joinrole',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/joinRole.moderation.ts',
  },
  { name: '/kick', category: 'Moderation', file: 'src/bot/commands/Moderation/kick.moderation.ts' },
  { name: '/lock', category: 'Moderation', file: 'src/bot/commands/Moderation/lock.moderation.ts' },
  {
    name: '/purge',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/purge.moderation.ts',
  },
  {
    name: '/role-give',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/role.moderation.ts',
  },
  {
    name: '/slowmode-enable',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/slowmode.moderation.ts',
  },
  {
    name: '/steal-sticker',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/sticker.moderation.ts',
  },
  {
    name: '/timeout',
    category: 'Moderation',
    file: 'src/bot/commands/Moderation/timeout.moderation.ts',
  },
  { name: '/warn', category: 'Moderation', file: 'src/bot/commands/Moderation/warn.moderation.ts' },
  { name: '/buttons', category: 'Other', file: 'src/bot/commands/Other/buttons.other.ts' },
  {
    name: '/embed-builder',
    category: 'Other',
    file: 'src/bot/commands/Other/embedBuilder.other.ts',
  },
];

const searchInput = document.getElementById('command-search');
const categorySelect = document.getElementById('command-category');
const commandList = document.getElementById('command-list');
const commandCount = document.getElementById('command-count');
const commandEmpty = document.getElementById('command-empty');

const categories = [...new Set(COMMANDS.map((command) => command.category))].sort();
for (const category of categories) {
  const option = document.createElement('option');
  option.value = category;
  option.textContent = category;
  categorySelect.appendChild(option);
}

function renderCommands() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const visible = COMMANDS.filter((command) => {
    const matchesQuery =
      query === '' ||
      command.name.toLowerCase().includes(query) ||
      command.file.toLowerCase().includes(query);
    const matchesCategory = category === '' || command.category === category;
    return matchesQuery && matchesCategory;
  });

  commandList.replaceChildren(
    ...visible.map((command) => {
      const item = document.createElement('li');
      const name = document.createElement('code');
      name.className = 'command-name';
      name.textContent = command.name;
      const meta = document.createElement('span');
      meta.className = 'command-meta';
      meta.textContent = command.category + ' · ' + command.file;
      item.append(name, meta);
      return item;
    }),
  );
  commandCount.textContent =
    'Showing ' + visible.length + ' of ' + COMMANDS.length + ' implemented commands.';
  commandEmpty.hidden = visible.length !== 0;
}

searchInput.addEventListener('input', renderCommands);
categorySelect.addEventListener('change', renderCommands);
renderCommands();
