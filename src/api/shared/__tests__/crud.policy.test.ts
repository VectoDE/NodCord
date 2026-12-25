import fs from 'fs';
import path from 'path';

import {
  SERVER_CONTROLLED_FIELDS,
  crudListFields,
  authorize,
  buildScopeWhere,
  buildWriteData,
  crudPolicies,
  findUnknownFields,
  resolvePrincipal,
  stripOmitted,
  type CrudPolicy,
  type CrudResource,
} from '@/api/shared/crud.policy';

const entries = Object.entries(crudPolicies) as Array<[CrudResource, CrudPolicy]>;

describe('crudPolicies (Rechtematrix)', () => {
  it('deckt alle 27 generischen Ressourcen ab', () => {
    expect(entries).toHaveLength(27);
  });

  it('jede owner-Ressource hat ein Besitzerfeld', () => {
    const missingOwnerField = entries
      .filter(([, policy]) => policy.access === 'owner')
      .filter(([, policy]) => typeof policy.ownerField !== 'string' || policy.ownerField === '')
      .map(([name]) => name);
    expect(missingOwnerField).toEqual([]);
  });

  it('keine Allowlist enthält serverseitige Felder', () => {
    for (const [name, policy] of entries) {
      const lists = [
        ...policy.writable,
        ...(policy.createOnly ?? []),
        ...(policy.privilegedWritable ?? []),
      ];
      const forbidden = lists.filter((field) => SERVER_CONTROLLED_FIELDS.includes(field));
      expect({ name, forbidden }).toEqual({ name, forbidden: [] });
    }
  });

  it('Besitzerfeld ist für Nicht-Admins nie frei beschreibbar', () => {
    for (const [name, policy] of entries) {
      if (!policy.ownerField) continue;
      const open = [...policy.writable, ...(policy.createOnly ?? [])];
      expect({ name, open: open.includes(policy.ownerField) }).toEqual({ name, open: false });
    }
  });

  it('blendet Passwörter, Tokens und Schlüssel aus', () => {
    expect(crudPolicies.user.omit).toEqual(
      expect.arrayContaining(['password', 'verificationToken', 'accessToken', 'refreshToken']),
    );
    expect(crudPolicies.apiKey.omit).toContain('key');
    expect(crudPolicies.user.writable).not.toContain('password');
  });

  it('Verwaltungsressourcen sind admin-only', () => {
    const adminOnly: CrudResource[] = [
      'user',
      'role',
      'apiKey',
      'log',
      'invoice',
      'payment',
      'order',
      'subscriber',
      'newsletter',
    ];
    for (const name of adminOnly) {
      expect({ name, access: crudPolicies[name].access }).toEqual({ name, access: 'admin' });
    }
  });
});

describe('resolvePrincipal', () => {
  it('liefert null ohne gültige Nutzer-ID', () => {
    expect(resolvePrincipal(undefined)).toBeNull();
    expect(resolvePrincipal({})).toBeNull();
    expect(resolvePrincipal({ id: '' })).toBeNull();
    expect(resolvePrincipal({ id: 42 })).toBeNull();
  });

  it('normalisiert Rollen und liest den Tenant', () => {
    const p = resolvePrincipal({ id: 'u1', role: 'ADMIN', roles: ['Manager'], tenantId: 't1' });
    expect(p?.roles.has('admin')).toBe(true);
    expect(p?.roles.has('manager')).toBe(true);
    expect(p?.tenantId).toBe('t1');
  });

  it('wertet Scopes nicht als Rollen', () => {
    const p = resolvePrincipal({ id: 'u1', scopes: ['admin'] });
    expect(p?.roles.size).toBe(0);
  });
});

describe('authorize', () => {
  const user = resolvePrincipal({ id: 'u1', role: 'user' });
  const admin = resolvePrincipal({ id: 'a1', role: 'admin' });

  it('401 ohne Nutzer', () => {
    expect(authorize(crudPolicies.tag, null, 'list')).toEqual({ allowed: false, status: 401 });
  });

  it('403 für Nicht-Admins auf admin-Ressourcen', () => {
    expect(authorize(crudPolicies.user, user, 'get')).toEqual({ allowed: false, status: 403 });
    expect(authorize(crudPolicies.user, admin, 'get')).toEqual({ allowed: true, privileged: true });
  });

  it('public-read erlaubt nur Lesen', () => {
    expect(authorize(crudPolicies.tag, user, 'list')).toEqual({ allowed: true, privileged: false });
    expect(authorize(crudPolicies.tag, user, 'create')).toEqual({ allowed: false, status: 403 });
  });

  it('beachtet ownerOperations', () => {
    expect(authorize(crudPolicies.task, user, 'update')).toEqual({
      allowed: true,
      privileged: false,
    });
    expect(authorize(crudPolicies.task, user, 'create')).toEqual({ allowed: false, status: 403 });
    expect(authorize(crudPolicies.developerProgram, user, 'update')).toEqual({
      allowed: false,
      status: 403,
    });
  });

  it('erkennt zusätzliche privilegierte Rollen je Ressource', () => {
    const finance = resolvePrincipal({ id: 'f1', role: 'finance' });
    expect(authorize(crudPolicies.payment, finance, 'list')).toEqual({
      allowed: true,
      privileged: true,
    });
    expect(authorize(crudPolicies.invoice, finance, 'list')).toEqual({
      allowed: false,
      status: 403,
    });
  });

  it('405, wenn Anlage über die generische API gesperrt ist', () => {
    expect(authorize(crudPolicies.apiKey, admin, 'create')).toEqual({
      allowed: false,
      status: 405,
    });
  });
});

describe('buildScopeWhere', () => {
  it('Besitzer- und Tenant-Filter für normale Nutzer', () => {
    const p = resolvePrincipal({ id: 'u1', tenantId: 't1' });
    if (!p) throw new Error('principal');
    expect(buildScopeWhere(crudPolicies.team, p, false)).toEqual({ tenantId: 't1', ownerId: 'u1' });
  });

  it('Nutzer ohne Tenant sieht nur Datensätze ohne Tenant', () => {
    const p = resolvePrincipal({ id: 'u1' });
    if (!p) throw new Error('principal');
    // Lesen: Besitzer oder Chat-Teilnehmer (#107), Tenant bleibt null.
    expect(buildScopeWhere(crudPolicies.chat, p, false)).toEqual({
      tenantId: null,
      OR: [{ createdById: 'u1' }, { participantRecords: { some: { userId: 'u1', leftAt: null } } }],
    });
    // Schreiben: nur Besitzer.
    expect(buildScopeWhere(crudPolicies.chat, p, false, 'update')).toEqual({
      tenantId: null,
      createdById: 'u1',
    });
  });

  it('Admin mit Tenant bleibt im Tenant, globaler Admin ohne Filter', () => {
    const tenantAdmin = resolvePrincipal({ id: 'a1', role: 'admin', tenantId: 't1' });
    const globalAdmin = resolvePrincipal({ id: 'a2', role: 'admin' });
    if (!tenantAdmin || !globalAdmin) throw new Error('principal');
    expect(buildScopeWhere(crudPolicies.user, tenantAdmin, true)).toEqual({ tenantId: 't1' });
    expect(buildScopeWhere(crudPolicies.user, globalAdmin, true)).toEqual({});
  });

  it('public-read zeigt Nicht-Admins nur veröffentlichte Datensätze', () => {
    const p = resolvePrincipal({ id: 'u1', tenantId: 't1' });
    if (!p) throw new Error('principal');
    expect(buildScopeWhere(crudPolicies.blog, p, false)).toEqual({
      tenantId: 't1',
      publishedAt: { not: null },
      isArchived: false,
      deletedAt: null,
    });
  });
});

describe('buildWriteData', () => {
  const p = resolvePrincipal({ id: 'u1', tenantId: 't1' });
  const admin = resolvePrincipal({ id: 'a1', role: 'admin', tenantId: 't1' });

  it('verwirft nicht erlaubte Felder und setzt Besitzer und Tenant', () => {
    if (!p) throw new Error('principal');
    const data = buildWriteData(
      crudPolicies.favorite,
      p,
      false,
      {
        type: 'BLOG',
        itemId: 'i1',
        metadata: {},
        userId: 'u2',
        tenantId: 't2',
        role: 'admin',
        id: 'x',
      },
      'create',
    );
    expect(data).toEqual({ type: 'BLOG', itemId: 'i1', metadata: {}, userId: 'u1' });
  });

  it('Tenant kommt immer vom Server', () => {
    if (!p) throw new Error('principal');
    const data = buildWriteData(
      crudPolicies.team,
      p,
      false,
      { name: 'A', description: 'B', members: [], tenantId: 't2', ownerId: 'u2' },
      'create',
    );
    expect(data).toEqual({
      name: 'A',
      description: 'B',
      members: [],
      ownerId: 'u1',
      tenantId: 't1',
    });
  });

  it('Besitzer kann Besitzerfeld beim Update nicht ändern', () => {
    if (!p) throw new Error('principal');
    const data = buildWriteData(
      crudPolicies.team,
      p,
      false,
      { name: 'N', ownerId: 'u2' },
      'update',
    );
    expect(data).toEqual({ name: 'N' });
  });

  it('Admin darf für andere Nutzer anlegen, Audit-Felder setzt der Server', () => {
    if (!admin) throw new Error('principal');
    const data = buildWriteData(
      crudPolicies.comment,
      admin,
      true,
      { content: 'c', blogId: 'b1', authorId: 'u9', updatedById: 'u9' },
      'create',
    );
    expect(data).toEqual({ content: 'c', blogId: 'b1', authorId: 'u9', tenantId: 't1' });

    const upd = buildWriteData(
      crudPolicies.role,
      admin,
      true,
      { name: 'r', isSystem: true },
      'update',
    );
    expect(upd).toEqual({ name: 'r', updatedById: 'a1' });
  });

  it('createOnly-Felder gelten nicht beim Update', () => {
    if (!p) throw new Error('principal');
    const data = buildWriteData(
      crudPolicies.comment,
      p,
      false,
      { content: 'c', blogId: 'b2' },
      'update',
    );
    expect(data).toEqual({ content: 'c', updatedById: 'u1' });
  });

  it('Passwort, Rolle und Rechte-Felder sind ohne Admin-Rolle nie setzbar', () => {
    if (!p || !admin) throw new Error('principal');
    const body = {
      fullname: 'X',
      password: 'secret',
      role: 'ADMIN',
      isVerified: true,
      isAdmin: true,
      verified: true,
      balance: 100,
    };
    expect(buildWriteData(crudPolicies.user, p, false, body, 'update')).toEqual({ fullname: 'X' });
    expect(buildWriteData(crudPolicies.user, admin, true, body, 'update')).toEqual({
      fullname: 'X',
      role: 'ADMIN',
      isVerified: true,
    });
  });
});

describe('stripOmitted', () => {
  it('entfernt Geheimnisse aus Datensätzen', () => {
    const out = stripOmitted(crudPolicies.user, {
      id: 'u1',
      email: 'a@example.test',
      password: 'hash',
      refreshToken: 'r',
    });
    expect(out).toEqual({ id: 'u1', email: 'a@example.test' });
  });
});

describe('Security-Reste #107/#108', () => {
  const user = resolvePrincipal({ id: 'u1', role: 'user' });

  it('member-Ressourcen: Lesen erlaubt, Schreiben nur Admin', () => {
    expect(authorize(crudPolicies.project, user, 'list')).toEqual({
      allowed: true,
      privileged: false,
    });
    expect(authorize(crudPolicies.organization, user, 'get')).toEqual({
      allowed: true,
      privileged: false,
    });
    expect(authorize(crudPolicies.project, user, 'update')).toEqual({
      allowed: false,
      status: 403,
    });
    expect(crudPolicies.project.writable).not.toContain('members');
    expect(crudPolicies.organization.writable).not.toContain('members');
    expect(crudPolicies.group.writable).not.toContain('members');
    expect(crudPolicies.chat.writable).not.toContain('participants');
  });

  it('Member-Scope nutzt die Member-Tabelle mit leftAt null', () => {
    if (!user) throw new Error('principal');
    expect(buildScopeWhere(crudPolicies.project, user, false, 'list')).toEqual({
      tenantId: null,
      memberRecords: { some: { userId: 'u1', leftAt: null } },
    });
    expect(buildScopeWhere(crudPolicies.group, user, false, 'get')).toEqual({
      tenantId: null,
      OR: [{ createdById: 'u1' }, { memberRecords: { some: { userId: 'u1', leftAt: null } } }],
    });
    expect(buildScopeWhere(crudPolicies.organization, user, false, 'list')).toEqual({
      tenantId: null,
      memberRecords: { some: { userId: 'u1', leftAt: null } },
    });
    expect(buildScopeWhere(crudPolicies.chat, user, false, 'get')).toEqual({
      tenantId: null,
      OR: [{ createdById: 'u1' }, { participantRecords: { some: { userId: 'u1', leftAt: null } } }],
    });
    // Schreib-Scope ohne OR: nur Besitzer.
    expect(buildScopeWhere(crudPolicies.group, user, false, 'update')).toEqual({
      tenantId: null,
      createdById: 'u1',
    });
  });

  it('feedback/ticket haben Besitzerbezug ueber ownerUserId', () => {
    expect(crudPolicies.feedback.access).toBe('owner');
    expect(crudPolicies.feedback.ownerField).toBe('ownerUserId');
    expect(crudPolicies.ticket.ownerField).toBe('ownerUserId');
    expect(authorize(crudPolicies.feedback, user, 'delete')).toEqual({
      allowed: false,
      status: 403,
    });
    expect(crudPolicies.ticket.writable).not.toContain('status');
  });

  it('Produkte und Kommentare sind nicht oeffentlich (fail-closed)', () => {
    expect(crudPolicies.product.access).toBe('admin');
    expect(crudPolicies.comment.access).toBe('owner');
  });

  it('unbekannte Felder werden benannt, erlaubte nicht', () => {
    expect(
      findUnknownFields(crudPolicies.favorite, false, { type: 'BLOG', role: 'ADMIN' }, 'create'),
    ).toEqual(['role']);
    expect(findUnknownFields(crudPolicies.favorite, false, { type: 'BLOG' }, 'create')).toEqual([]);
    // Privilegierte Felder nur fuer Admins.
    expect(findUnknownFields(crudPolicies.user, false, { role: 'ADMIN' }, 'update')).toEqual([
      'role',
    ]);
    expect(findUnknownFields(crudPolicies.user, true, { role: 'ADMIN' }, 'update')).toEqual([]);
  });
});

describe('crudListFields (Listen-Allowlisten, #39)', () => {
  it('stimmt mit Policies und prisma/schema.prisma ueberein (Drift-Guard)', () => {
    const schema = fs.readFileSync(
      path.join(__dirname, '../../../../prisma/schema.prisma'),
      'utf8',
    );
    const enums = new Map<string, string[]>();
    for (const match of schema.matchAll(/^enum (\w+) \{([\s\S]*?)^\}/gm)) {
      const values: string[] = [];
      for (const line of (match[2] ?? '').split('\n')) {
        const value = line.trim().match(/^(\w+)(\s|$)/);
        if (value && !line.trim().startsWith('//')) values.push(value[1] ?? '');
      }
      enums.set(match[1] ?? '', values);
    }
    const models = new Map<string, Map<string, { type: string; list: boolean }>>();
    for (const match of schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)) {
      const fields = new Map<string, { type: string; list: boolean }>();
      for (const line of (match[2] ?? '').split('\n')) {
        const field = line.trim().match(/^(\w+)\s+(\w+)(\[\]|\?)?(\s|$)/);
        if (field && !line.trim().startsWith('//')) {
          fields.set(field[1] ?? '', { type: field[2] ?? '', list: field[3] === '[]' });
        }
      }
      models.set(match[1] ?? '', fields);
    }
    const typeMap: Record<string, string> = {
      String: 'string',
      Int: 'number',
      Float: 'number',
      Decimal: 'number',
      BigInt: 'number',
      Boolean: 'boolean',
      DateTime: 'date',
    };

    for (const [resource, policy] of entries) {
      const model = models.get(resource.charAt(0).toUpperCase() + resource.slice(1));
      expect(model).toBeDefined();
      const candidates = [
        ...new Set([
          ...policy.writable,
          ...(policy.createOnly ?? []),
          ...(policy.privilegedWritable ?? []),
          'id',
          'createdAt',
          'updatedAt',
        ]),
      ];
      const filterable: Record<string, string> = {};
      const enumFields: Record<string, string[]> = {};
      const searchable: string[] = [];
      for (const field of candidates) {
        const info = model?.get(field);
        if (!info || info.list || policy.omit.includes(field)) continue;
        const kind = typeMap[info.type] ?? (enums.has(info.type) ? 'string' : undefined);
        if (!kind) continue;
        filterable[field] = kind;
        const enumValues = enums.get(info.type);
        if (enumValues) enumFields[field] = enumValues;
        if (
          info.type === 'String' &&
          field !== 'id' &&
          !field.endsWith('Id') &&
          field !== 'picture' &&
          field !== 'icon'
        ) {
          searchable.push(field);
        }
      }
      expect(crudListFields[resource].filterable).toEqual(filterable);
      expect(crudListFields[resource].enums).toEqual(enumFields);
      expect([...crudListFields[resource].searchable]).toEqual(searchable);
      // omit-Felder (Passwoerter, Tokens, Schluessel) nie filter-/suchbar.
      for (const field of policy.omit) {
        expect(crudListFields[resource].filterable).not.toHaveProperty(field);
        expect(crudListFields[resource].searchable).not.toContain(field);
      }
    }
  });
});
