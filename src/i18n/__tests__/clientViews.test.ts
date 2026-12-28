import fs from 'node:fs';
import path from 'node:path';

import ejs from 'ejs';

import { de } from '@/i18n/catalogs/de';
import { en, type MessageKey } from '@/i18n/catalogs/en';
import { createTranslator } from '@/i18n';

const projectRoot = process.cwd();
const partials = [
  'src/client/views/partials/header/dashboardHeader.ejs',
  'src/client/views/partials/footer/footer.ejs',
];

function read(relativePath: string): string {
  return fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
}

function catalogCalls(template: string): { key: string; fallback: string }[] {
  return [...template.matchAll(/\btr\('([^']+)',\s*'([^']*)'\)/g)].map((match) => ({
    key: match[1] as string,
    fallback: match[2] as string,
  }));
}

describe('shared client view partials', () => {
  it.each(partials)('%s renders every label from the catalogs', (partial) => {
    const calls = catalogCalls(read(partial));
    expect(calls.length).toBeGreaterThan(10);
    for (const { key, fallback } of calls) {
      expect(key in en).toBe(true);
      expect(key in de).toBe(true);
      expect(en[key as MessageKey]).toBe(fallback);
      expect(de[key as MessageKey].trim()).not.toBe('');
    }
  });

  it('keeps no hard-coded sidebar or footer label', () => {
    const sidebar = read(partials[0] as string);
    const footer = read(partials[1] as string);
    expect(sidebar).not.toMatch(/<span class="hidden lg:inline">[^<]/);
    expect(sidebar).not.toMatch(/<p class="hidden lg:block[^"]*">[^<]/);
    expect(footer).not.toMatch(/<h4 class="text-lg font-semibold mb-4">[^<]/);
    expect(footer).not.toContain('All rights reserved.\n');
  });

  it('renders the dashboard sidebar in German and English', async () => {
    const data = {
      logoImage: '/assets/img/logo.png',
      currentPage: 'overview',
      user: { username: 'tester', profilePicture: '', role: 'admin' },
      locals: { cspNonce: '' },
    };
    const german = await ejs.renderFile(path.join(projectRoot, partials[0] as string), {
      ...data,
      t: createTranslator('de'),
      locale: 'de',
    });
    expect(german).toContain('Übersicht');
    expect(german).toContain('API-Schlüssel');
    expect(german).toContain('Turnierplaner');
    expect(german).toContain('Abmelden');
    expect(german).not.toContain('>Overview<');

    const english = await ejs.renderFile(path.join(projectRoot, partials[0] as string), {
      ...data,
      t: createTranslator('en'),
      locale: 'en',
    });
    expect(english).toContain('>Overview<');
    expect(english).toContain('Tournament Planner');
  });

  it('renders the footer in German and English', async () => {
    const german = await ejs.renderFile(path.join(projectRoot, partials[1] as string), {
      t: createTranslator('de'),
      locale: 'de',
    });
    expect(german).toContain('Kontakt und Standort');
    expect(german).toContain('Wichtige Links');
    expect(german).toContain('Alle Rechte vorbehalten.');

    const english = await ejs.renderFile(path.join(projectRoot, partials[1] as string), {
      t: createTranslator('en'),
      locale: 'en',
    });
    expect(english).toContain('Contact &amp; Position');
    expect(english).toContain('All rights reserved.');
  });
});

const dashboardCrudViews: { path: string; english: string; german: string }[] = [
  {
    path: 'src/client/views/pages/dashboard/categories/categories.ejs',
    english: 'Categories Overview',
    german: 'Kategorienübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/categories/createCategory.ejs',
    english: 'Create New Category',
    german: 'Neue Kategorie erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/categories/editCategory.ejs',
    english: 'Update Category',
    german: 'Kategorie aktualisieren',
  },
  {
    path: 'src/client/views/pages/dashboard/tags/tags.ejs',
    english: 'Create New Tag',
    german: 'Neuen Tag erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/tags/createTag.ejs',
    english: 'Create Tag',
    german: 'Tag erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/tags/editTag.ejs',
    english: 'Edit Tag',
    german: 'Tag bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/groups/groups.ejs',
    english: 'Groups Overview',
    german: 'Gruppenübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/groups/createGroup.ejs',
    english: 'Create New Group',
    german: 'Neue Gruppe erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/groups/editGroup.ejs',
    english: 'Edit Group',
    german: 'Gruppe bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/roles/roles.ejs',
    english: 'Add New Role',
    german: 'Neue Rolle hinzufügen',
  },
  {
    path: 'src/client/views/pages/dashboard/roles/createRole.ejs',
    english: 'Create Role',
    german: 'Rolle erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/roles/editRole.ejs',
    english: 'Edit Role',
    german: 'Rolle bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/favorites/favorites.ejs',
    english: 'Favorites Overview',
    german: 'Favoritenübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/favorites/createFavorite.ejs',
    english: 'Create New Favorite',
    german: 'Neuen Favoriten erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/favorites/editFavorite.ejs',
    english: 'Edit Favorite',
    german: 'Favorit bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/comments/comments.ejs',
    english: 'Comments for Blog:',
    german: 'Kommentare zum Blog:',
  },
  {
    path: 'src/client/views/pages/dashboard/comments/createComment.ejs',
    english: 'Create Comment for Blog:',
    german: 'Kommentar zum Blog erstellen:',
  },
  {
    path: 'src/client/views/pages/dashboard/comments/editComment.ejs',
    english: 'Edit Comment for Blog:',
    german: 'Kommentar zum Blog bearbeiten:',
  },
  {
    path: 'src/client/views/pages/dashboard/bugs/bugs.ejs',
    english: 'Bugs Overview',
    german: 'Bugübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/bugs/createBug.ejs',
    english: 'Create New Bug',
    german: 'Neuen Bug erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/bugs/editBug.ejs',
    english: 'Update Bug',
    german: 'Bug aktualisieren',
  },
  {
    path: 'src/client/views/pages/dashboard/companies/companies.ejs',
    english: 'Companies Overview',
    german: 'Firmenübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/companies/createCompany.ejs',
    english: 'Create New Company',
    german: 'Neue Firma erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/companies/editCompany.ejs',
    english: 'Edit Company',
    german: 'Firma bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/customerOrders/customerOrders.ejs',
    english: 'Orders for',
    german: 'Bestellungen für',
  },
  {
    path: 'src/client/views/pages/dashboard/customerOrders/createCustomerOrder.ejs',
    english: 'Create New Order for',
    german: 'Neue Bestellung erstellen für',
  },
  {
    path: 'src/client/views/pages/dashboard/customerOrders/editCustomerOrder.ejs',
    english: 'Edit Order for',
    german: 'Bestellung bearbeiten für',
  },
  {
    path: 'src/client/views/pages/dashboard/customers/customers.ejs',
    english: 'Customers Overview',
    german: 'Kundenübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/customers/createCustomer.ejs',
    english: 'Create New Customer',
    german: 'Neuen Kunden erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/customers/editCustomer.ejs',
    english: 'Edit Customer',
    german: 'Kunden bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/features/features.ejs',
    english: 'Features Overview',
    german: 'Featureübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/features/createFeature.ejs',
    english: 'Create Feature',
    german: 'Feature erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/features/editFeature.ejs',
    english: 'Edit Feature',
    german: 'Feature bearbeiten',
  },
  {
    path: 'src/client/views/pages/dashboard/feedbacks/feedbacks.ejs',
    english: 'Feedbacks Overview',
    german: 'Feedbackübersicht',
  },
  {
    path: 'src/client/views/pages/dashboard/feedbacks/createFeedback.ejs',
    english: 'Create New Feedback',
    german: 'Neues Feedback erstellen',
  },
  {
    path: 'src/client/views/pages/dashboard/feedbacks/editFeedback.ejs',
    english: 'Edit Feedback',
    german: 'Feedback bearbeiten',
  },
];

const dashboardCrudData = {
  logoImage: '/assets/img/logo.png',
  currentPage: 'overview',
  user: { username: 'tester', profilePicture: '', role: 'admin' },
  locals: { cspNonce: '' },
  api: { https: 'https', baseURL: 'example.test', port: 443 },
  categories: [{ _id: '1', name: 'News', description: 'News posts' }],
  category: { _id: '1', name: 'News', description: 'News posts' },
  tags: [{ _id: '1', name: 'release' }],
  tag: { _id: '1', name: 'release' },
  groups: [{ _id: '1', id: '1', name: 'Team', description: 'Core team', member: 3 }],
  group: { _id: '1', name: 'Team', description: 'Core team' },
  roles: [{ _id: '1', roleName: 'admin', name: 'admin', displayName: 'Admin', color: '#fff' }],
  role: { _id: '1', name: 'admin' },
  favorites: [{ id: '1', name: 'Docs', description: 'Documentation' }],
  favorite: { id: '1', name: 'Docs', description: 'Documentation' },
  comments: [{ _id: '1', content: 'Nice post', author: { name: 'tester' } }],
  comment: { _id: '1', content: 'Nice post' },
  blogTitle: 'Release notes',
  blogId: '1',
  bugs: [
    {
      _id: '1',
      title: 'Crash',
      description: 'It crashes',
      severity: 'High',
      status: 'Open',
      project: 'Core',
    },
  ],
  bug: {
    _id: '1',
    title: 'Crash',
    description: 'It crashes',
    severity: 'High',
    status: 'Open',
    project: 'Core',
  },
  companies: [
    {
      _id: '1',
      name: 'Acme',
      industry: 'Software',
      headquarters: 'Berlin',
      employees: 10,
      website: 'https://example.test',
      foundedDate: '2020-01-01',
    },
  ],
  company: {
    _id: '1',
    name: 'Acme',
    description: 'Software company',
    industry: 'Software',
    headquarters: 'Berlin',
    employees: 10,
    website: 'https://example.test',
    foundedDate: '2020-01-01',
  },
  customers: [{ id: '1', name: 'Ada', email: 'ada@example.test', phone: '123' }],
  customer: { id: '1', name: 'Ada', email: 'ada@example.test', phone: '123' },
  orders: [{ id: '1', date: '2026-01-01', totalAmount: 42, status: 'Paid' }],
  order: { id: '1', date: '2026-01-01', totalAmount: 42, status: 'Paid' },
  features: [{ _id: '1', id: '1', name: 'Search', description: 'Full text search' }],
  feature: { _id: '1', id: '1', name: 'Search', description: 'Full text search' },
  projects: [{ _id: '1', name: 'Core' }],
  feedbacks: [{ id: '1', user: 'tester', text: 'Great' }],
  feedback: { id: '1', user: 'tester', text: 'Great' },
};

describe('dashboard CRUD client views', () => {
  it.each(dashboardCrudViews)('$path renders every label from the catalogs', ({ path: view }) => {
    const template = read(view);
    const calls = catalogCalls(template);
    expect(calls.length).toBeGreaterThanOrEqual(4);
    for (const { key, fallback } of calls) {
      expect(key in en).toBe(true);
      expect(key in de).toBe(true);
      expect(en[key as MessageKey]).toBe(fallback);
      expect(de[key as MessageKey].trim()).not.toBe('');
    }
    // No hard-coded visible text remains outside EJS tags. Style
    // blocks are the only text nodes carrying CSS braces.
    const withoutEjs = template.replace(/<%[\s\S]*?%>/g, '');
    const visibleText = [...withoutEjs.matchAll(/>([^<]+)</g)]
      .map((match) => match[1] as string)
      .filter((text) => !text.includes('{'));
    for (const text of visibleText) {
      expect(text).not.toMatch(/[A-Za-z]/);
    }
    const hardCodedAttributes = [
      ...template.matchAll(/(?:placeholder|title|aria-label|alt)="([^"]*)"/g),
    ]
      .map((match) => match[1] as string)
      .filter((value) => !value.includes('<%'));
    for (const value of hardCodedAttributes) {
      expect(value).not.toMatch(/[A-Za-z]/);
    }
    expect(template).not.toMatch(/confirm\('[A-Za-z]/);
  });

  it.each(dashboardCrudViews)('$path renders in German and English', async (view) => {
    const german = await ejs.renderFile(path.join(projectRoot, view.path), {
      ...dashboardCrudData,
      t: createTranslator('de'),
      locale: 'de',
    });
    expect(german).toContain(view.german);
    expect(german).toContain('lang="de"');

    const english = await ejs.renderFile(path.join(projectRoot, view.path), {
      ...dashboardCrudData,
      t: createTranslator('en'),
      locale: 'en',
    });
    expect(english).toContain(view.english);
    expect(english).toContain('lang="en"');
  });
});
