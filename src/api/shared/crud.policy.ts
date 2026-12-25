/**
 * ------------------------------------------------------------
 * CRUD Policy - access and field rules per resource
 * ------------------------------------------------------------
 *
 * Central, typed permission matrix for the generic
 * CRUD controllers (see crud.factory.ts and registry.ts).
 *
 * Principles:
 * - Fail-closed: 401 without a signed-in user, 403 without a matching
 *   role. Every resource MUST have a policy.
 * - access 'admin':       privileged roles only (default: admin).
 * - access 'owner':       users see and change only their own records
 *                         (owner field). Privileged roles may do everything.
 *                         Other people's records return 404 so their
 *                         existence is not detectable.
 * - access 'public-read': every signed-in user may read, but only
 *                         records matching publicWhere. Writing is
 *                         privileged roles only.
 * - access 'member':      members (member table, #107) may read,
 *                         writing is privileged roles only. With
 *                         'owner' plus memberRelation, members may read
 *                         in addition to the owner.
 * - Tenant scope: models with tenantId are restricted to the user's tenant.
 *   A privileged user without a tenant counts as global.
 * - Output filter: omit fields (passwords, tokens, keys) never leave
 *   the server.
 * - Input allowlist: only listed fields are taken from the body.
 *   Owner, tenant and audit fields are set by the server.
 *
 * This module deliberately has no runtime dependencies (no
 * Prisma, no logger) so it can be tested in isolation.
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
  /** Roles with full access (case-insensitive comparison). Default: ['admin']. */
  privilegedRoles?: readonly string[];
  /** Owner field (required for access 'owner'), references User.id. */
  ownerField?: string;
  /** Operations a non-privileged owner may perform. Default: all. */
  ownerOperations?: readonly CrudOperation[];
  /** Model has tenantId: queries and creation are limited to the user's tenant. */
  tenantScoped: boolean;
  /** Extra filter for non-privileged readers with access 'public-read'. */
  publicWhere?: Readonly<Record<string, unknown>>;
  /** Fields that are never output. Must exist in the Prisma model. */
  omit: readonly string[];
  /** Fields every authorized caller may set on create and update. */
  writable: readonly string[];
  /** Additional fields on create only (for example a parent record reference). */
  createOnly?: readonly string[];
  /** Additional fields for privileged roles only. */
  privilegedWritable?: readonly string[];
  /** Field the server writes the user ID into on create. */
  createdByField?: string;
  /** Field the server writes the user ID into on update. */
  updatedByField?: string;
  /** Creation through the generic API is blocked (dedicated flow required). */
  allowCreate?: boolean;
  /**
   * Relation to a model with tenantId (for example bug -> project): admins with
   * a tenant are limited to their tenant through the relation (#108).
   */
  tenantRelation?: string;
  /** Global admins only (without tenant), for example file without tenant reference (#108). */
  globalAdminOnly?: boolean;
  /**
   * Member table for member read access (#107), for example
   * project -> memberRecords (ProjectMember). The Json field members is
   * therefore no longer authoritative and not settable through the API.
   */
  memberRelation?: string;
}

const DEFAULT_PRIVILEGED_ROLES: readonly string[] = ['admin'];

/** Fields that must not appear in any allowlist (checked in tests). */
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
    // Keys must be generated server-side and shown only once.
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
    // participants (Json) is legacy; ChatParticipant is authoritative (#107).
    writable: ['type', 'title', 'topic', 'isArchived', 'archivedAt', 'metadata'],
    updatedByField: 'updatedById',
  },
  comment: {
    // Decision #107 (fail-closed): even approved comments are
    // NOT publicly readable; reading stays owner/admin only
    // until the owner explicitly allows public access.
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
    // Owners may apply and read their own status, but not approve themselves.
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
    // Owner reference via ownerUserId (Discord ID in userId is resolved
    // to User.discordId on creation, #107).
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
    // path stays reserved for the upload flow.
    writable: ['filename', 'url'],
    allowCreate: false,
  },
  group: {
    access: 'owner',
    ownerField: 'createdById',
    memberRelation: 'memberRecords',
    tenantScoped: true,
    omit: [],
    // members (Json) is legacy; GroupMember is authoritative (#107).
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
    // members (Json) is legacy; OrganizationMember is authoritative (#107).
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
    // Decision #107 (fail-closed): products are NOT publicly
    // readable unless the owner explicitly allows it.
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
    // members (Json) is legacy; ProjectMember is authoritative (#107).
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
    // isSystem stays server-side so system roles cannot arise through the API.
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
    // The assignee may read their own tasks and maintain the status.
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
    // Owner reference via ownerUserId (Discord ID in userId is resolved
    // to User.discordId on creation, #107). Owners may
    // read, create and maintain their own details; status/assignment admin only.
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
    // Passwords and tokens never go through the generic API.
    writable: ['fullname', 'username', 'email', 'bio', 'profilePicture'],
    // Permission-relevant fields additionally explicitly admin-only.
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
 * Reads the signed-in user from req.user. Returns null when
 * no valid user ID is present (leads to 401).
 * Scopes deliberately do not count as roles.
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
// Decisions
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
  // #108: non-admins get 403 instead of 405 (apiKey/file) so the
  // blocked creation does not replace permission information.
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
 * Filter limiting every query (list, get, update, delete) to the
 * allowed slice: tenant, owner, public visibility.
 */
export function buildScopeWhere(
  policy: CrudPolicy,
  principal: CrudPrincipal,
  privileged: boolean,
  operation: CrudOperation = 'get',
): Record<string, unknown> {
  const scope: Record<string, unknown> = {};

  if (policy.tenantScoped) {
    // A privileged user without a tenant is global; everyone else
    // sees only their tenant or records without a tenant.
    if (!(privileged && principal.tenantId === null)) {
      scope['tenantId'] = principal.tenantId;
    }
  }

  // Only privileged users with a tenant are limited through the relation;
  // owners are already limited by ownerField, global admins see everything.
  if (policy.tenantRelation && privileged && principal.tenantId !== null) {
    scope[policy.tenantRelation] = { tenantId: principal.tenantId };
  }

  if (!privileged) {
    const isRead = operation === 'list' || operation === 'get';
    // Members read through the member table (#107); writing stays
    // owner/admin only, hence no OR in the write scope (Prisma
    // does not allow OR in the unique where of update/delete).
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
 * Takes only allowed fields from the body and sets owner,
 * tenant and audit fields server-side.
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
      // Only privileged roles may create records for other users.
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

/** Allowed body fields for an operation (allowlist including privileges). */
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
 * Decision #107: unknown fields are rejected with 400 instead of
 * silently dropped, so typos and mass-assignment attempts
 * become visible. Returns the field names (never values).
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

/** Prisma omit argument, or undefined when there is nothing to hide. */
export function buildOmitArg(policy: CrudPolicy): Record<string, true> | undefined {
  if (policy.omit.length === 0) return undefined;
  const omit: Record<string, true> = {};
  for (const field of policy.omit) omit[field] = true;
  return omit;
}

/** Removes omit fields additionally in memory (defense in depth). */
export function stripOmitted<T>(policy: CrudPolicy, record: T): T {
  if (policy.omit.length === 0 || !record || typeof record !== 'object') return record;
  const copy: Record<string, unknown> = { ...(record as Record<string, unknown>) };
  for (const field of policy.omit) delete copy[field];
  return copy as T;
}

/** Field type for list filters/sorting (#39). */
export type CrudListFieldType = 'string' | 'number' | 'boolean' | 'date';

export interface CrudListFields {
  /** Filterable and sortable fields with type (allowlist). */
  filterable: Readonly<Record<string, CrudListFieldType>>;
  /** Allowed values for enum fields; other values give 400 instead of Prisma 500. */
  enums: Readonly<Record<string, readonly string[]>>;
  /** Text fields searched by search (search/q). */
  searchable: readonly string[];
}

/**
 * List allowlists per resource (#39): writable scalar fields
 * (including createOnly/privilegedWritable, visible in output anyway)
 * plus id/createdAt/updatedAt (where present in the model), without
 * omit fields. A drift-guard test compares this table with
 * prisma/schema.prisma and the policies.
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

/** List allowlist of a resource; unknown resources fall back to
 * the writable fields (as text), omit stays blocked. */
export function listFieldsFor(resource: string, policy: CrudPolicy): CrudListFields {
  const known = (crudListFields as Record<string, CrudListFields>)[resource];
  if (known) return known;
  const filterable: Record<string, CrudListFieldType> = {};
  for (const field of [...policy.writable, ...(policy.createOnly ?? []), 'id']) {
    if (!policy.omit.includes(field)) filterable[field] = 'string';
  }
  return { filterable, enums: {}, searchable: Object.keys(filterable).filter((f) => f !== 'id') };
}
