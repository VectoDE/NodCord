/**
 * ------------------------------------------------------------
 * CRUD Policy - Zugriffs- und Feldregeln je Ressource
 * ------------------------------------------------------------
 *
 * Zentrale, typisierte Rechtematrix für die generischen
 * CRUD-Controller (siehe crud.factory.ts und registry.ts).
 *
 * Grundsätze:
 * - Fail-closed: ohne angemeldeten Nutzer 401, ohne passende
 *   Rolle 403. Jede Ressource MUSS eine Policy haben.
 * - access 'admin':       nur privilegierte Rollen (Standard: admin).
 * - access 'owner':       Nutzer sieht und ändert nur eigene Datensätze
 *                         (Besitzerfeld). Privilegierte Rollen dürfen alles.
 *                         Fremde Datensätze liefern 404, damit ihre
 *                         Existenz nicht erkennbar ist.
 * - access 'public-read': jeder angemeldete Nutzer darf lesen, aber nur
 *                         Datensätze, die publicWhere erfüllen. Schreiben
 *                         nur für privilegierte Rollen.
 * - access 'member':      Mitglieder (Member-Tabelle, #107) dürfen lesen,
 *                         Schreiben nur für privilegierte Rollen. Bei
 *                         'owner' mit memberRelation dürfen Mitglieder
 *                         zusätzlich zum Besitzer lesen.
 * - Tenant-Scope: Modelle mit tenantId werden auf den Tenant des Nutzers
 *   eingeschränkt. Ein privilegierter Nutzer ohne Tenant gilt als global.
 * - Ausgabefilter: omit-Felder (Passwörter, Tokens, Schlüssel) verlassen
 *   den Server nie.
 * - Eingabe-Allowlist: nur gelistete Felder werden aus dem Body
 *   übernommen. Besitzer-, Tenant- und Audit-Felder setzt der Server.
 *
 * Dieses Modul ist bewusst frei von Laufzeit-Abhängigkeiten (kein
 * Prisma, kein Logger), damit es isoliert getestet werden kann.
 */

export type CrudResource =
  | 'apiKey'
  | 'blog'
  | 'bug'
  | 'category'
  | 'chat'
  | 'comment'
  | 'company'
  | 'developerProgram'
  | 'favorite'
  | 'feedback'
  | 'file'
  | 'group'
  | 'invoice'
  | 'log'
  | 'newsletter'
  | 'order'
  | 'organization'
  | 'payment'
  | 'product'
  | 'project'
  | 'role'
  | 'subscriber'
  | 'tag'
  | 'task'
  | 'team'
  | 'ticket'
  | 'user';

export type CrudAccess = 'admin' | 'owner' | 'public-read' | 'member';

export type CrudOperation = 'list' | 'get' | 'create' | 'update' | 'delete';

export interface CrudPolicy {
  access: CrudAccess;
  /** Rollen mit Vollzugriff (Vergleich ohne Groß-/Kleinschreibung). Standard: ['admin']. */
  privilegedRoles?: readonly string[];
  /** Besitzerfeld (Pflicht bei access 'owner'), verweist auf User.id. */
  ownerField?: string;
  /** Operationen, die ein nicht privilegierter Besitzer ausführen darf. Standard: alle. */
  ownerOperations?: readonly CrudOperation[];
  /** Modell hat tenantId: Abfragen und Anlage werden auf den Tenant des Nutzers begrenzt. */
  tenantScoped: boolean;
  /** Zusatzfilter für nicht privilegierte Leser bei access 'public-read'. */
  publicWhere?: Readonly<Record<string, unknown>>;
  /** Felder, die nie ausgegeben werden. Müssen im Prisma-Modell existieren. */
  omit: readonly string[];
  /** Felder, die jeder berechtigte Aufrufer bei create und update setzen darf. */
  writable: readonly string[];
  /** Zusätzliche Felder nur bei create (z. B. Bezug auf Elterndatensatz). */
  createOnly?: readonly string[];
  /** Zusätzliche Felder nur für privilegierte Rollen. */
  privilegedWritable?: readonly string[];
  /** Feld, in das der Server beim create die Nutzer-ID schreibt. */
  createdByField?: string;
  /** Feld, in das der Server beim update die Nutzer-ID schreibt. */
  updatedByField?: string;
  /** Anlage über die generische API gesperrt (eigener Ablauf nötig). */
  allowCreate?: boolean;
  /**
   * Relation zu einem Modell mit tenantId (z. B. bug -> project): Admins mit
   * Tenant werden über die Relation auf ihren Tenant begrenzt (#108).
   */
  tenantRelation?: string;
  /** Nur globale Admins (ohne Tenant), z. B. file ohne Tenant-Bezug (#108). */
  globalAdminOnly?: boolean;
  /**
   * Member-Tabelle fuer Lesezugriff von Mitgliedern (#107), z. B.
   * project -> memberRecords (ProjectMember). Das Json-Feld members ist
   * damit nicht mehr massgeblich und nicht mehr ueber die API setzbar.
   */
  memberRelation?: string;
}

const DEFAULT_PRIVILEGED_ROLES: readonly string[] = ['admin'];

/** Felder, die in keiner Allowlist stehen dürfen (Prüfung im Test). */
export const SERVER_CONTROLLED_FIELDS: readonly string[] = [
  'id',
  'tenantId',
  'password',
  'passwordHash',
  'accessToken',
  'refreshToken',
  'verificationToken',
  'key',
  'apiKeyId',
  'betaKeyId',
  'loginAttempts',
  'mfaEnabled',
  'isAuthenticated',
  'createdById',
  'updatedById',
  'createdAt',
  'updatedAt',
  'deletedAt',
];

export const crudPolicies: Readonly<Record<CrudResource, CrudPolicy>> = Object.freeze({
  apiKey: {
    access: 'admin',
    tenantScoped: true,
    omit: ['key'],
    writable: ['name', 'expiresAt', 'metadata'],
    // Schlüssel müssen serverseitig erzeugt und nur einmal angezeigt werden.
    allowCreate: false,
  },
  blog: {
    access: 'public-read',
    tenantScoped: true,
    publicWhere: { publishedAt: { not: null }, isArchived: false, deletedAt: null },
    omit: [],
    writable: [
      'picture',
      'title',
      'shortDescription',
      'detailDescription',
      'projectId',
      'author',
      'tags',
      'publishedAt',
      'isArchived',
      'metadata',
    ],
  },
  bug: {
    access: 'admin',
    tenantScoped: false,
    tenantRelation: 'project',
    omit: [],
    writable: ['title', 'description', 'severity', 'status', 'projectId'],
  },
  category: {
    access: 'public-read',
    tenantScoped: true,
    publicWhere: { isActive: true },
    omit: [],
    writable: ['name', 'slug', 'description', 'icon', 'isActive', 'metadata'],
    createdByField: 'createdById',
    updatedByField: 'updatedById',
  },
  chat: {
    access: 'owner',
    ownerField: 'createdById',
    memberRelation: 'participantRecords',
    tenantScoped: true,
    omit: [],
    // participants (Json) ist Legacy; massgeblich ist ChatParticipant (#107).
    writable: ['type', 'title', 'topic', 'isArchived', 'archivedAt', 'metadata'],
    updatedByField: 'updatedById',
  },
  comment: {
    // Entscheidung #107 (fail-closed): Auch freigegebene Kommentare sind
    // NICHT oeffentlich lesbar; Lesen bleibt Besitzer/Admin vorbehalten,
    // bis der Inhaber Oeffentlichkeit ausdruecklich freigibt.
    access: 'owner',
    ownerField: 'authorId',
    tenantScoped: true,
    omit: [],
    writable: ['content', 'metadata'],
    createOnly: ['blogId', 'parentId'],
    privilegedWritable: ['authorId', 'status'],
    updatedByField: 'updatedById',
  },
  company: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: [
      'name',
      'description',
      'industry',
      'headquarters',
      'foundedDate',
      'employees',
      'website',
      'isArchived',
      'metadata',
    ],
  },
  developerProgram: {
    access: 'owner',
    ownerField: 'userId',
    tenantRelation: 'user',
    // Besitzer darf sich bewerben und den eigenen Status lesen, aber nicht freischalten.
    ownerOperations: ['list', 'get', 'create'],
    tenantScoped: false,
    omit: [],
    writable: [],
    privilegedWritable: ['userId', 'isActive'],
  },
  favorite: {
    access: 'owner',
    ownerField: 'userId',
    tenantScoped: false,
    tenantRelation: 'user',
    omit: [],
    writable: ['type', 'itemId', 'metadata'],
    privilegedWritable: ['userId'],
  },
  feedback: {
    // Besitzerbezug ueber ownerUserId (Discord-ID in userId wird beim
    // Anlegen auf User.discordId aufgeloest, #107).
    access: 'owner',
    ownerField: 'ownerUserId',
    ownerOperations: ['list', 'get', 'create'],
    tenantScoped: true,
    omit: [],
    writable: ['guildId', 'feedbackText', 'category', 'metadata'],
    privilegedWritable: ['userId', 'resolvedAt', 'ownerUserId'],
  },
  file: {
    access: 'admin',
    tenantScoped: false,
    globalAdminOnly: true,
    omit: [],
    // path bleibt dem Upload-Ablauf vorbehalten.
    writable: ['filename', 'url'],
    allowCreate: false,
  },
  group: {
    access: 'owner',
    ownerField: 'createdById',
    memberRelation: 'memberRecords',
    tenantScoped: true,
    omit: [],
    // members (Json) ist Legacy; massgeblich ist GroupMember (#107).
    writable: ['name', 'description', 'visibility', 'isArchived', 'metadata'],
    updatedByField: 'updatedById',
  },
  invoice: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: [
      'billingProfileId',
      'subscriptionId',
      'number',
      'status',
      'issuedAt',
      'dueDate',
      'paidAt',
      'currency',
      'subtotal',
      'taxTotal',
      'discountTotal',
      'total',
      'deliveryMethod',
      'notes',
      'metadata',
    ],
  },
  log: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: [],
  },
  newsletter: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: ['email', 'name', 'status', 'source', 'unsubscribedAt', 'metadata'],
  },
  order: {
    access: 'admin',
    privilegedRoles: ['admin', 'manager'],
    tenantScoped: true,
    omit: [],
    writable: [
      'customerId',
      'products',
      'totalAmount',
      'status',
      'trackingNumber',
      'isArchived',
      'metadata',
    ],
  },
  organization: {
    access: 'member',
    memberRelation: 'memberRecords',
    tenantScoped: true,
    omit: [],
    // members (Json) ist Legacy; massgeblich ist OrganizationMember (#107).
    writable: ['name', 'description', 'foundedDate', 'isArchived', 'metadata'],
  },
  payment: {
    access: 'admin',
    privilegedRoles: ['admin', 'finance'],
    tenantScoped: true,
    omit: [],
    writable: [
      'userId',
      'amount',
      'method',
      'status',
      'transactionId',
      'billingProfileId',
      'invoiceId',
      'processedAt',
      'isArchived',
      'metadata',
    ],
  },
  product: {
    // Entscheidung #107 (fail-closed): Produkte sind NICHT oeffentlich
    // lesbar, solange der Inhaber das nicht ausdruecklich freigibt.
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: [
      'picture',
      'title',
      'shortDescription',
      'detailDescription',
      'price',
      'category',
      'stock',
      'sku',
      'currency',
      'isArchived',
      'metadata',
    ],
  },
  project: {
    access: 'member',
    memberRelation: 'memberRecords',
    tenantScoped: true,
    omit: [],
    // members (Json) ist Legacy; massgeblich ist ProjectMember (#107).
    writable: [
      'picture',
      'title',
      'shortDescription',
      'detailDescription',
      'status',
      'startDate',
      'endDate',
      'tags',
      'isArchived',
      'metadata',
    ],
  },
  role: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    // isSystem bleibt serverseitig, damit Systemrollen nicht über die API entstehen.
    writable: [
      'name',
      'displayName',
      'color',
      'description',
      'permissions',
      'isDefault',
      'metadata',
    ],
    createdByField: 'createdById',
    updatedByField: 'updatedById',
  },
  subscriber: {
    access: 'admin',
    tenantScoped: true,
    omit: [],
    writable: ['email', 'name', 'status', 'source', 'unsubscribedAt', 'metadata'],
    createdByField: 'createdById',
    updatedByField: 'updatedById',
  },
  tag: {
    access: 'public-read',
    tenantScoped: true,
    publicWhere: { isActive: true },
    omit: [],
    writable: ['name', 'slug', 'description', 'color', 'isActive', 'metadata'],
    createdByField: 'createdById',
    updatedByField: 'updatedById',
  },
  task: {
    access: 'owner',
    ownerField: 'assignedToId',
    // Zugewiesene Person darf eigene Aufgaben lesen und den Status pflegen.
    ownerOperations: ['list', 'get', 'update'],
    tenantScoped: true,
    omit: [],
    writable: ['status'],
    privilegedWritable: [
      'title',
      'description',
      'category',
      'assignedToId',
      'teamId',
      'dueDate',
      'priority',
      'estimateHours',
      'isArchived',
      'metadata',
    ],
  },
  team: {
    access: 'owner',
    ownerField: 'ownerId',
    tenantScoped: true,
    omit: [],
    writable: [
      'name',
      'description',
      'members',
      'status',
      'type',
      'logo',
      'isArchived',
      'metadata',
    ],
    privilegedWritable: ['ownerId'],
  },
  ticket: {
    // Besitzerbezug ueber ownerUserId (Discord-ID in userId wird beim
    // Anlegen auf User.discordId aufgeloest, #107). Besitzer duerfen
    // lesen, anlegen und eigene Angaben pflegen; Status/Zuweisung nur Admin.
    access: 'owner',
    ownerField: 'ownerUserId',
    ownerOperations: ['list', 'get', 'create', 'update'],
    tenantScoped: true,
    omit: [],
    writable: ['guildId', 'title', 'description', 'category', 'metadata'],
    privilegedWritable: [
      'userId',
      'status',
      'messages',
      'assignedToId',
      'priority',
      'slaDueAt',
      'isArchived',
      'ownerUserId',
    ],
  },
  user: {
    access: 'admin',
    tenantScoped: true,
    omit: ['password', 'verificationToken', 'accessToken', 'refreshToken'],
    // Passwörter und Tokens laufen nie über die generische API.
    writable: ['fullname', 'username', 'email', 'bio', 'profilePicture'],
    // Rechte-relevante Felder zusätzlich explizit nur für Admins.
    privilegedWritable: ['role', 'isVerified', 'isBetaTester'],
  },
} satisfies Record<CrudResource, CrudPolicy>);

// ============================================================
// Principal
// ============================================================

export interface CrudPrincipal {
  id: string;
  roles: ReadonlySet<string>;
  tenantId: string | null;
}

/**
 * Liest den angemeldeten Nutzer aus req.user. Gibt null zurück, wenn
 * keine gültige Nutzer-ID vorhanden ist (führt zu 401).
 * Scopes zählen bewusst nicht als Rollen.
 */
export function resolvePrincipal(user: unknown): CrudPrincipal | null {
  if (!user || typeof user !== 'object') return null;
  const record = user as Record<string, unknown>;
  const id = record['id'];
  if (typeof id !== 'string' || id.trim().length === 0) return null;

  const roles = new Set<string>();
  const role = record['role'];
  if (typeof role === 'string' && role.length > 0) roles.add(role.toLowerCase());
  const roleList = record['roles'];
  if (Array.isArray(roleList)) {
    for (const entry of roleList) {
      if (typeof entry === 'string' && entry.length > 0) roles.add(entry.toLowerCase());
    }
  }

  const tenant = record['tenantId'];
  const tenantId = typeof tenant === 'string' && tenant.length > 0 ? tenant : null;

  return { id, roles, tenantId };
}

export function isPrivileged(policy: CrudPolicy, principal: CrudPrincipal): boolean {
  const required = policy.privilegedRoles ?? DEFAULT_PRIVILEGED_ROLES;
  for (const role of required) {
    if (principal.roles.has(role.toLowerCase())) return true;
  }
  return false;
}

// ============================================================
// Entscheidungen
// ============================================================

export type AccessDecision =
  { allowed: true; privileged: boolean } | { allowed: false; status: 401 | 403 | 405 };

export function authorize(
  policy: CrudPolicy,
  principal: CrudPrincipal | null,
  operation: CrudOperation,
): AccessDecision {
  if (!principal) return { allowed: false, status: 401 };

  const privileged = isPrivileged(policy, principal);
  // #108: Nicht-Admins bekommen 403 statt 405 (apiKey/file), damit die
  // gesperrte Anlage keine Rechte-Informationen ersetzt.
  if (!privileged && policy.access === 'admin') {
    return { allowed: false, status: 403 };
  }
  if (privileged && policy.globalAdminOnly && principal.tenantId !== null) {
    return { allowed: false, status: 403 };
  }
  if (operation === 'create' && policy.allowCreate === false) {
    return { allowed: false, status: 405 };
  }
  if (privileged) return { allowed: true, privileged: true };

  switch (policy.access) {
    case 'admin':
      return { allowed: false, status: 403 };
    case 'public-read':
    case 'member':
      return operation === 'list' || operation === 'get'
        ? { allowed: true, privileged: false }
        : { allowed: false, status: 403 };
    case 'owner': {
      if (!policy.ownerField) return { allowed: false, status: 403 };
      const ops = policy.ownerOperations;
      if (ops && !ops.includes(operation)) return { allowed: false, status: 403 };
      return { allowed: true, privileged: false };
    }
    default:
      return { allowed: false, status: 403 };
  }
}

/**
 * Filter, der jede Abfrage (list, get, update, delete) auf den
 * zulässigen Ausschnitt begrenzt: Tenant, Besitzer, öffentliche Sicht.
 */
export function buildScopeWhere(
  policy: CrudPolicy,
  principal: CrudPrincipal,
  privileged: boolean,
  operation: CrudOperation = 'get',
): Record<string, unknown> {
  const scope: Record<string, unknown> = {};

  if (policy.tenantScoped) {
    // Ein privilegierter Nutzer ohne Tenant ist global; alle anderen
    // sehen nur ihren Tenant bzw. Datensätze ohne Tenant.
    if (!(privileged && principal.tenantId === null)) {
      scope['tenantId'] = principal.tenantId;
    }
  }

  // Nur privilegierte Nutzer mit Tenant werden über die Relation begrenzt;
  // Besitzer sind bereits über ownerField begrenzt, globale Admins sehen alles.
  if (policy.tenantRelation && privileged && principal.tenantId !== null) {
    scope[policy.tenantRelation] = { tenantId: principal.tenantId };
  }

  if (!privileged) {
    const isRead = operation === 'list' || operation === 'get';
    // Mitglieder lesen ueber die Member-Tabelle (#107); Schreiben bleibt
    // Besitzer/Admin vorbehalten, daher kein OR im Schreib-Scope (Prisma
    // erlaubt kein OR im Unique-Where von update/delete).
    const memberWhere = policy.memberRelation
      ? {
          [policy.memberRelation]: {
            some: { userId: principal.id, leftAt: null },
          },
        }
      : null;
    if (policy.access === 'member') {
      if (memberWhere) Object.assign(scope, memberWhere);
      else scope['id'] = '__no_member_relation__';
    } else if (policy.access === 'owner' && policy.ownerField) {
      if (isRead && memberWhere) {
        scope['OR'] = [{ [policy.ownerField]: principal.id }, memberWhere];
      } else {
        scope[policy.ownerField] = principal.id;
      }
    }
    if (policy.access === 'public-read' && policy.publicWhere) {
      Object.assign(scope, policy.publicWhere);
    }
  }

  return scope;
}

/**
 * Übernimmt nur erlaubte Felder aus dem Body und setzt Besitzer-,
 * Tenant- und Audit-Felder serverseitig.
 */
export function buildWriteData(
  policy: CrudPolicy,
  principal: CrudPrincipal,
  privileged: boolean,
  body: Record<string, unknown>,
  operation: 'create' | 'update',
): Record<string, unknown> {
  const allowed = new Set<string>(policy.writable);
  if (operation === 'create') for (const f of policy.createOnly ?? []) allowed.add(f);
  if (privileged) for (const f of policy.privilegedWritable ?? []) allowed.add(f);
  for (const f of SERVER_CONTROLLED_FIELDS) allowed.delete(f);

  const data: Record<string, unknown> = {};
  for (const field of allowed) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      data[field] = body[field];
    }
  }

  if (operation === 'create') {
    if (policy.ownerField) {
      const provided = data[policy.ownerField];
      // Nur privilegierte Rollen dürfen für andere Nutzer anlegen.
      if (!(privileged && typeof provided === 'string' && provided.length > 0)) {
        data[policy.ownerField] = principal.id;
      }
    }
    if (policy.createdByField) data[policy.createdByField] = principal.id;
    if (policy.tenantScoped && principal.tenantId !== null) {
      data['tenantId'] = principal.tenantId;
    }
  } else {
    if (policy.ownerField && !privileged) delete data[policy.ownerField];
    if (policy.updatedByField) data[policy.updatedByField] = principal.id;
  }

  return data;
}

/** Erlaubte Body-Felder fuer eine Operation (Allowlist inkl. Privilegien). */
export function allowedWriteFields(
  policy: CrudPolicy,
  privileged: boolean,
  operation: 'create' | 'update',
): ReadonlySet<string> {
  const allowed = new Set<string>(policy.writable);
  if (operation === 'create') for (const f of policy.createOnly ?? []) allowed.add(f);
  if (privileged) for (const f of policy.privilegedWritable ?? []) allowed.add(f);
  for (const f of SERVER_CONTROLLED_FIELDS) allowed.delete(f);
  return allowed;
}

/**
 * Entscheidung #107: Unbekannte Felder werden mit 400 abgelehnt statt
 * still verworfen, damit Tippfehler und Mass-Assignment-Versuche
 * sichtbar werden. Liefert die Feldnamen (nie Werte).
 */
export function findUnknownFields(
  policy: CrudPolicy,
  privileged: boolean,
  body: Record<string, unknown>,
  operation: 'create' | 'update',
): string[] {
  const allowed = allowedWriteFields(policy, privileged, operation);
  return Object.keys(body).filter((field) => !allowed.has(field));
}

/** Prisma-omit-Argument oder undefined, wenn nichts auszublenden ist. */
export function buildOmitArg(policy: CrudPolicy): Record<string, true> | undefined {
  if (policy.omit.length === 0) return undefined;
  const omit: Record<string, true> = {};
  for (const field of policy.omit) omit[field] = true;
  return omit;
}

/** Entfernt omit-Felder zusätzlich im Speicher (Verteidigung in der Tiefe). */
export function stripOmitted<T>(policy: CrudPolicy, record: T): T {
  if (policy.omit.length === 0 || !record || typeof record !== 'object') return record;
  const copy: Record<string, unknown> = { ...(record as Record<string, unknown>) };
  for (const field of policy.omit) delete copy[field];
  return copy as T;
}

/** Feldtyp fuer Listen-Filter/Sortierung (#39). */
export type CrudListFieldType = 'string' | 'number' | 'boolean' | 'date';

export interface CrudListFields {
  /** Filter- und sortierbare Felder mit Typ (Allowlist). */
  filterable: Readonly<Record<string, CrudListFieldType>>;
  /** Erlaubte Werte fuer Enum-Felder; andere Werte ergeben 400 statt Prisma-500. */
  enums: Readonly<Record<string, readonly string[]>>;
  /** Textfelder, die die Suche (search/q) durchsucht. */
  searchable: readonly string[];
}

/**
 * Listen-Allowlisten je Ressource (#39): beschreibbare skalare Felder
 * (inkl. createOnly/privilegedWritable, in der Ausgabe ohnehin sichtbar)
 * plus id/createdAt/updatedAt (falls im Modell vorhanden), ohne
 * omit-Felder. Ein Drift-Guard-Test gleicht die Tabelle mit
 * prisma/schema.prisma und den Policies ab.
 */
export const crudListFields: Readonly<Record<CrudResource, CrudListFields>> = Object.freeze({
  apiKey: {
    filterable: {
      name: 'string',
      expiresAt: 'date',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['name'],
  },
  blog: {
    filterable: {
      picture: 'string',
      title: 'string',
      shortDescription: 'string',
      detailDescription: 'string',
      projectId: 'string',
      author: 'string',
      publishedAt: 'date',
      isArchived: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['title', 'shortDescription', 'detailDescription', 'author'],
  },
  bug: {
    filterable: {
      title: 'string',
      description: 'string',
      severity: 'string',
      status: 'string',
      projectId: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {
      severity: ['LOW', 'MEDIUM', 'HIGH'],
      status: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
    },
    searchable: ['title', 'description'],
  },
  category: {
    filterable: {
      name: 'string',
      slug: 'string',
      description: 'string',
      icon: 'string',
      isActive: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['name', 'slug', 'description'],
  },
  chat: {
    filterable: {
      type: 'string',
      title: 'string',
      topic: 'string',
      isArchived: 'boolean',
      archivedAt: 'date',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { type: ['MEMBER_TO_MEMBER', 'MEMBER_TO_ORGANIZATION', 'MEMBER_TO_GROUP'] },
    searchable: ['title', 'topic'],
  },
  comment: {
    filterable: {
      content: 'string',
      blogId: 'string',
      parentId: 'string',
      authorId: 'string',
      status: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { status: ['PENDING', 'APPROVED', 'REJECTED', 'SPAM'] },
    searchable: ['content'],
  },
  company: {
    filterable: {
      name: 'string',
      description: 'string',
      industry: 'string',
      headquarters: 'string',
      foundedDate: 'string',
      employees: 'number',
      website: 'string',
      isArchived: 'boolean',
      id: 'string',
    },
    enums: {},
    searchable: ['name', 'description', 'industry', 'headquarters', 'foundedDate', 'website'],
  },
  developerProgram: {
    filterable: {
      userId: 'string',
      isActive: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: [],
  },
  favorite: {
    filterable: {
      type: 'string',
      itemId: 'string',
      userId: 'string',
      id: 'string',
      updatedAt: 'date',
    },
    enums: { type: ['PROJECT', 'PRODUCT', 'TASK', 'COMPANY'] },
    searchable: [],
  },
  feedback: {
    filterable: {
      guildId: 'string',
      feedbackText: 'string',
      category: 'string',
      userId: 'string',
      resolvedAt: 'date',
      ownerUserId: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['feedbackText', 'category'],
  },
  file: {
    filterable: { filename: 'string', url: 'string', id: 'string', updatedAt: 'date' },
    enums: {},
    searchable: ['filename', 'url'],
  },
  group: {
    filterable: {
      name: 'string',
      description: 'string',
      visibility: 'string',
      isArchived: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { visibility: ['PUBLIC', 'PRIVATE', 'SECRET'] },
    searchable: ['name', 'description'],
  },
  invoice: {
    filterable: {
      billingProfileId: 'string',
      subscriptionId: 'string',
      number: 'string',
      status: 'string',
      issuedAt: 'date',
      dueDate: 'date',
      paidAt: 'date',
      currency: 'string',
      subtotal: 'number',
      taxTotal: 'number',
      discountTotal: 'number',
      total: 'number',
      deliveryMethod: 'string',
      notes: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {
      status: ['DRAFT', 'PENDING', 'SENT', 'PAID', 'OVERDUE', 'VOID', 'REFUNDED'],
      deliveryMethod: ['EMAIL', 'PDF_DOWNLOAD', 'WEBHOOK', 'PORTAL'],
    },
    searchable: ['number', 'currency', 'notes'],
  },
  log: {
    filterable: { id: 'string', createdAt: 'date', updatedAt: 'date' },
    enums: {},
    searchable: [],
  },
  newsletter: {
    filterable: {
      email: 'string',
      name: 'string',
      status: 'string',
      source: 'string',
      unsubscribedAt: 'date',
      id: 'string',
      updatedAt: 'date',
    },
    enums: {
      status: [
        'ACTIVE',
        'TRIALING',
        'PAST_DUE',
        'CANCELLED',
        'SUSPENDED',
        'EXPIRED',
        'UNSUBSCRIBED',
        'BOUNCED',
      ],
    },
    searchable: ['email', 'name', 'source'],
  },
  order: {
    filterable: {
      customerId: 'string',
      totalAmount: 'number',
      status: 'string',
      trackingNumber: 'string',
      isArchived: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { status: ['PENDING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] },
    searchable: ['trackingNumber'],
  },
  organization: {
    filterable: {
      name: 'string',
      description: 'string',
      foundedDate: 'date',
      isArchived: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['name', 'description'],
  },
  payment: {
    filterable: {
      userId: 'string',
      amount: 'number',
      method: 'string',
      status: 'string',
      transactionId: 'string',
      billingProfileId: 'string',
      invoiceId: 'string',
      processedAt: 'date',
      isArchived: 'boolean',
      id: 'string',
      updatedAt: 'date',
    },
    enums: {
      method: [
        'CREDIT_CARD',
        'APPLE_PAY',
        'GOOGLE_PAY',
        'AMAZON_PAY',
        'STRIPE',
        'PAYPAL',
        'BANK_TRANSFER',
      ],
      status: ['PENDING', 'COMPLETED', 'FAILED'],
    },
    searchable: [],
  },
  product: {
    filterable: {
      picture: 'string',
      title: 'string',
      shortDescription: 'string',
      detailDescription: 'string',
      price: 'number',
      category: 'string',
      stock: 'number',
      sku: 'string',
      currency: 'string',
      isArchived: 'boolean',
      id: 'string',
    },
    enums: {},
    searchable: ['title', 'shortDescription', 'detailDescription', 'category', 'sku', 'currency'],
  },
  project: {
    filterable: {
      picture: 'string',
      title: 'string',
      shortDescription: 'string',
      detailDescription: 'string',
      status: 'string',
      startDate: 'date',
      endDate: 'date',
      isArchived: 'boolean',
      id: 'string',
      updatedAt: 'date',
    },
    enums: { status: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD'] },
    searchable: ['title', 'shortDescription', 'detailDescription'],
  },
  role: {
    filterable: {
      name: 'string',
      displayName: 'string',
      color: 'string',
      description: 'string',
      isDefault: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['name', 'displayName', 'color', 'description'],
  },
  subscriber: {
    filterable: {
      email: 'string',
      name: 'string',
      status: 'string',
      source: 'string',
      unsubscribedAt: 'date',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {
      status: [
        'ACTIVE',
        'TRIALING',
        'PAST_DUE',
        'CANCELLED',
        'SUSPENDED',
        'EXPIRED',
        'UNSUBSCRIBED',
        'BOUNCED',
      ],
    },
    searchable: ['email', 'name', 'source'],
  },
  tag: {
    filterable: {
      name: 'string',
      slug: 'string',
      description: 'string',
      color: 'string',
      isActive: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {},
    searchable: ['name', 'slug', 'description', 'color'],
  },
  task: {
    filterable: {
      status: 'string',
      title: 'string',
      description: 'string',
      category: 'string',
      assignedToId: 'string',
      teamId: 'string',
      dueDate: 'date',
      priority: 'string',
      estimateHours: 'number',
      isArchived: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: {
      status: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD'],
      category: ['DEVELOPMENT', 'MARKETING', 'DESIGN', 'MANAGEMENT', 'OTHER'],
      priority: ['LOW', 'MEDIUM', 'HIGH'],
    },
    searchable: ['title', 'description'],
  },
  team: {
    filterable: {
      name: 'string',
      description: 'string',
      status: 'string',
      type: 'string',
      logo: 'string',
      isArchived: 'boolean',
      ownerId: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { status: ['ACTIVE', 'INACTIVE'], type: ['PROJECT', 'DEPARTMENT', 'ESPORTS', 'OTHER'] },
    searchable: ['name', 'description', 'logo'],
  },
  ticket: {
    filterable: {
      guildId: 'string',
      title: 'string',
      description: 'string',
      category: 'string',
      userId: 'string',
      status: 'string',
      assignedToId: 'string',
      priority: 'string',
      slaDueAt: 'date',
      isArchived: 'boolean',
      ownerUserId: 'string',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { status: ['OPEN', 'CLOSED'], priority: ['LOW', 'MEDIUM', 'HIGH'] },
    searchable: ['title', 'description', 'category'],
  },
  user: {
    filterable: {
      fullname: 'string',
      username: 'string',
      email: 'string',
      bio: 'string',
      profilePicture: 'string',
      role: 'string',
      isVerified: 'boolean',
      isBetaTester: 'boolean',
      id: 'string',
      createdAt: 'date',
      updatedAt: 'date',
    },
    enums: { role: ['USER', 'ADMIN', 'MODERATOR'] },
    searchable: ['fullname', 'username', 'email', 'bio', 'profilePicture'],
  },
});

/** Listen-Allowliste einer Ressource; unbekannte Ressourcen fallen auf
 * die beschreibbaren Felder (als Text) zurueck, omit bleibt gesperrt. */
export function listFieldsFor(resource: string, policy: CrudPolicy): CrudListFields {
  const known = (crudListFields as Record<string, CrudListFields>)[resource];
  if (known) return known;
  const filterable: Record<string, CrudListFieldType> = {};
  for (const field of [...policy.writable, ...(policy.createOnly ?? []), 'id']) {
    if (!policy.omit.includes(field)) filterable[field] = 'string';
  }
  return { filterable, enums: {}, searchable: Object.keys(filterable).filter((f) => f !== 'id') };
}
