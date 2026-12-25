/**
 * ------------------------------------------------------------
 * CRUD Factory - Generic Prisma-backed controllers
 * ------------------------------------------------------------
 *
 * Provides configurable request handlers for common REST
 * resources backed by Prisma delegates. Designed to minimise
 * boilerplate across the API layer while keeping strict typing
 * and consistent responses.
 *
 * Every controller needs a CrudPolicy (crud.policy.ts):
 * - permission check per operation (401 without user, 403 without role),
 * - record scope (owner, tenant, public visibility) in every
 *   query; other people's records return 404,
 * - output filter (omit) for secrets,
 * - input allowlist for create and update.
 */

import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';

import logger from '@/services/logger.service';
import { safeAsync } from '@/utils/async.util';
import { standardResponse } from '@/utils/response.util';
import {
  authorize,
  buildOmitArg,
  buildScopeWhere,
  buildWriteData,
  findUnknownFields,
  listFieldsFor,
  resolvePrincipal,
  stripOmitted,
  type CrudListFieldType,
  type CrudOperation,
  type CrudPolicy,
  type CrudPrincipal,
} from '@/api/shared/crud.policy';

type Handler = (req: Request, res: Response, next: NextFunction) => Promise<void | undefined>;

export interface CrudDelegate<TRecord = Record<string, unknown>> {
  findMany(args?: unknown): Promise<TRecord[]>;
  count(args?: unknown): Promise<number>;
  findFirst(args: unknown): Promise<TRecord | null>;
  create(args: unknown): Promise<TRecord>;
  update(args: unknown): Promise<TRecord>;
  delete(args: unknown): Promise<TRecord>;
}

export interface CrudControllerOptions<TRecord = Record<string, unknown>> {
  resource: string;
  plural?: string;
  /** Access and field rules (required, fail-closed). */
  /** Zugriffs- und Feldregeln (Pflicht, fail-closed). */
  policy: CrudPolicy;
  /** Express path parameter used for lookups (default: "id"). */
  idParam?: string;
  /** Prisma field used for lookups (default: same as idParam). */
  idField?: string;
  /** Optional id parser (e.g. Number). */
  parseId?: (raw: string) => string | number;
  /** Default order for index queries. */
  defaultOrderBy?: Record<string, 'asc' | 'desc'>;
  /** Additional include for list queries (select/omit/where are ignored). */
  listQueryArgs?: (req: Request) => Record<string, unknown> | undefined;
  /** Additional include for detail queries (select/omit/where are ignored). */
  detailQueryArgs?: (req: Request) => Record<string, unknown> | undefined;
  /** Build Prisma where clause for list queries (combined with the policy scope). */
  where?: (req: Request) => Record<string, unknown> | undefined;
  /** Disable mutating operations. */
  readOnly?: boolean;
  /** Disable deletions explicitly. */
  allowDelete?: boolean;
  /**
   * Validates references before creation (for example comment: blogId/parentId in
   * the readable slice, #108). Returns an error message (400) or null.
   */
  validateCreate?: (
    data: Record<string, unknown>,
    principal: CrudPrincipal,
    privileged: boolean,
  ) => Promise<string | null>;
}

export interface CrudController {
  list: Handler;
  get: Handler;
  create: Handler;
  update: Handler;
  remove: Handler;
  /** The associated policy (read-only, for example for docs and tests). */
  readonly policy: CrudPolicy;
}

function ensureObject(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Payload must be a JSON object');
  }
  return input as Record<string, unknown>;
}

function parsePositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === 'string' ? Number.parseInt(value, 10) : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(Math.trunc(parsed), min), max);
}

function isRecordNotFound(err: unknown): boolean {
  return !!err && typeof err === 'object' && (err as Record<string, unknown>)['code'] === 'P2025';
}

/**
 * Do not pass through extra arguments that could bypass omit/scope:
 * select/omit/where and include (nested relations without omit,
 * #108) are removed.
 */
function sanitizeExtraArgs(
  extra: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!extra) return undefined;
  const rest: Record<string, unknown> = { ...extra };
  delete rest['select'];
  delete rest['omit'];
  delete rest['where'];
  delete rest['include'];
  return rest;
}

function combineWhere(
  ...parts: Array<Record<string, unknown> | undefined>
): Record<string, unknown> {
  const filled = parts.filter(
    (part): part is Record<string, unknown> => !!part && Object.keys(part).length > 0,
  );
  if (filled.length === 0) return {};
  if (filled.length === 1) return filled[0] ?? {};
  return { AND: filled };
}

interface ParsedListQuery {
  where?: Record<string, unknown> | undefined;
  orderBy?: Record<string, 'asc' | 'desc'> | undefined;
  error?: string;
}

/** Einzelwert aus der Query (Arrays/Nested-Objekte sind hier Fehler). */
function singleQueryValue(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function coerceFilterValue(
  raw: string,
  type: CrudListFieldType,
): { value: unknown } | { error: string } {
  if (raw === 'null') return { value: null };
  switch (type) {
    case 'boolean':
      if (raw === 'true') return { value: true };
      if (raw === 'false') return { value: false };
      return { error: 'expected true or false' };
    case 'number': {
      const parsed = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(parsed)) return { error: 'expected a number' };
      return { value: parsed };
    }
    case 'date': {
      const parsed = new Date(raw);
      if (Number.isNaN(parsed.getTime())) return { error: 'expected an ISO date' };
      return { value: parsed };
    }
    default:
      return { value: raw };
  }
}

/**
 * List parameters (#39): filter[field]=value (repeated = IN),
 * sort=<field>&order=asc|desc, search=<text> (alias q). Only fields
 * from the allowlist (crudListFields); everything else is 400 instead of
 * being silently ignored. The scope (tenant/owner) is then combined
 * with AND and can never be widened by filters.
 */
export function parseListQuery(
  query: Record<string, unknown>,
  resource: string,
  policy: CrudPolicy,
): ParsedListQuery {
  const fields = listFieldsFor(resource, policy);
  const conditions: Array<Record<string, unknown>> = [];

  const rawFilter = query['filter'];
  const filterEntries: Array<[string, unknown]> = [];
  if (rawFilter !== undefined) {
    if (!rawFilter || typeof rawFilter !== 'object' || Array.isArray(rawFilter)) {
      return { error: 'filter must use filter[field]=value' };
    }
    filterEntries.push(...Object.entries(rawFilter as Record<string, unknown>));
  }
  for (const [key, value] of Object.entries(query)) {
    if (key.startsWith('filter.')) filterEntries.push([key.slice('filter.'.length), value]);
  }

  for (const [field, raw] of filterEntries) {
    // Canonical key from the allowlist itself, never the raw
    // user value as property name (CodeQL: remote property injection).
    const canonical = Object.keys(fields.filterable).find((key) => key === field);
    const type = canonical ? fields.filterable[canonical] : undefined;
    if (!canonical || !type) return { error: `Unknown filter field: ${field}` };
    const values = Array.isArray(raw) ? raw : [raw];
    const coerced: unknown[] = [];
    for (const entry of values) {
      if (typeof entry !== 'string') return { error: `Invalid filter value for ${field}` };
      const allowedEnumValues = fields.enums[canonical];
      if (allowedEnumValues && entry !== 'null' && !allowedEnumValues.includes(entry)) {
        return {
          error: `Invalid filter value for ${field}: expected one of ${allowedEnumValues.join(', ')}`,
        };
      }
      const result = coerceFilterValue(entry, type);
      if ('error' in result) return { error: `Invalid filter value for ${field}: ${result.error}` };
      coerced.push(result.value);
    }
    conditions.push({ [canonical]: coerced.length === 1 ? coerced[0] : { in: coerced } });
  }

  const searchRaw = singleQueryValue(query['search']) ?? singleQueryValue(query['q']);
  if (searchRaw !== undefined && searchRaw.trim() !== '') {
    const term = searchRaw.trim();
    if (term.length > 200) return { error: 'search must be at most 200 characters' };
    if (fields.searchable.length === 0) {
      return { error: `Search is not supported for ${resource}` };
    }
    conditions.push({
      OR: fields.searchable.map((field) => ({ [field]: { contains: term } })),
    });
  }

  let orderBy: Record<string, 'asc' | 'desc'> | undefined;
  const sort = singleQueryValue(query['sort']);
  const order = singleQueryValue(query['order']);
  if (sort !== undefined) {
    const canonicalSort = Object.keys(fields.filterable).find((key) => key === sort);
    if (!canonicalSort) return { error: `Unknown sort field: ${sort}` };
    if (order !== undefined && order !== 'asc' && order !== 'desc') {
      return { error: 'order must be asc or desc' };
    }
    orderBy = { [canonicalSort]: order ?? 'asc' };
  } else if (order !== undefined) {
    return { error: 'order requires sort' };
  }

  return {
    where: conditions.length > 0 ? { AND: conditions } : undefined,
    orderBy,
  };
}

export function createCrudController<TRecord = Record<string, unknown>>(
  opts: CrudControllerOptions<TRecord>,
): CrudController {
  const {
    resource,
    plural = `${resource}s`,
    delegate,
    policy,
    idParam = 'id',
    idField = idParam,
    parseId,
    defaultOrderBy = { id: 'asc' },
    listQueryArgs,
    detailQueryArgs,
    where,
    readOnly = false,
    allowDelete = true,
    validateCreate,
  } = opts;

  if (!policy) {
    throw new Error(`CRUD controller "${resource}" requires a policy`);
  }

  const resourceLabel = resource.charAt(0).toUpperCase() + resource.slice(1);
  const omitArg = buildOmitArg(policy);
  const withOmit = (args: Record<string, unknown>): Record<string, unknown> =>
    omitArg ? { ...args, omit: omitArg } : args;

  const getId = (req: Request): string | number => {
    const raw = req.params[idParam];
    if (typeof raw !== 'string' || raw.trim().length === 0) {
      throw new TypeError(`Missing path parameter "${idParam}"`);
    }
    return parseId ? parseId(raw) : raw;
  };

  const buildWhere = (req: Request): Record<string, unknown> | undefined => {
    try {
      return where ? where(req) : undefined;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.warn('[CRUD] where builder failed', { resource, error: error.message });
      return undefined;
    }
  };

  /**
   * Checks sign-in and role. Sends the response itself on rejection
   * and returns null.
   */
  const guard = (
    req: Request,
    res: Response,
    operation: CrudOperation,
  ): { principal: CrudPrincipal; privileged: boolean } | null => {
    const principal = resolvePrincipal(req.user);
    const decision = authorize(policy, principal, operation);
    if (!decision.allowed || !principal) {
      const status = decision.allowed ? 401 : decision.status;
      const message =
        status === 401 ? 'Unauthorized' : status === 405 ? 'Method Not Allowed' : 'Forbidden';
      standardResponse(res, status, { error: message }, message);
      return null;
    }
    return { principal, privileged: decision.privileged };
  };

  const notFound = (res: Response, id: string | number) =>
    standardResponse(res, 404, { id }, `${resourceLabel} not found`);

  /** Finds a record in the allowed slice (for update and delete). */
  const findScoped = (id: string | number, scope: Record<string, unknown>) =>
    delegate.findFirst({
      where: combineWhere({ [idField]: id }, scope),
      select: { [idField]: true },
    } as unknown);

  const list: Handler = safeAsync(
    async (req, res) => {
      const ctx = guard(req, res, 'list');
      if (!ctx) return;

      const page = parsePositiveInt(req.query['page'], 1, 1, 10_000);
      const limit = parsePositiveInt(req.query['limit'], 25, 1, 250);
      const skip = (page - 1) * limit;

      const parsed = parseListQuery(req.query as Record<string, unknown>, resource, policy);
      if (parsed.error) {
        return standardResponse(res, 400, { error: parsed.error }, parsed.error);
      }

      const scope = buildScopeWhere(policy, ctx.principal, ctx.privileged, 'list');
      const whereClause = combineWhere(buildWhere(req), scope, parsed.where);
      const extra = sanitizeExtraArgs(listQueryArgs ? listQueryArgs(req) : undefined);

      const queryArgs = withOmit({
        ...(extra ?? {}),
        where: whereClause,
        orderBy: parsed.orderBy ?? defaultOrderBy,
        take: limit,
        skip,
      });

      const [items, total] = await Promise.all([
        delegate.findMany(queryArgs as unknown),
        delegate.count({ where: whereClause } as unknown),
      ]);

      return standardResponse(
        res,
        200,
        {
          items: items.map((item) => stripOmitted(policy, item)),
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        },
        `${plural} fetched`,
      );
    },
    { label: `${resource}#list` },
  ) as Handler;

  const get: Handler = safeAsync(
    async (req, res) => {
      const ctx = guard(req, res, 'get');
      if (!ctx) return;

      const id = getId(req);
      const scope = buildScopeWhere(policy, ctx.principal, ctx.privileged, 'get');
      const extra = sanitizeExtraArgs(detailQueryArgs ? detailQueryArgs(req) : undefined);
      const record = await delegate.findFirst(
        withOmit({
          ...(extra ?? {}),
          where: combineWhere({ [idField]: id }, scope),
        }) as unknown,
      );

      if (!record) return notFound(res, id);

      return standardResponse(res, 200, stripOmitted(policy, record), `${resourceLabel} fetched`);
    },
    { label: `${resource}#get` },
  ) as Handler;

  const create: Handler = safeAsync(
    async (req, res) => {
      const ctx = guard(req, res, 'create');
      if (!ctx) return;
      if (readOnly) {
        return standardResponse(
          res,
          405,
          { error: 'Read only resource' },
          `${resourceLabel} creation disabled`,
        );
      }

      const body = ensureObject(req.body);
      // Unknown fields: 400 instead of silently dropping (#107).
      const unknownCreate = findUnknownFields(policy, ctx.privileged, body, 'create');
      if (unknownCreate.length > 0) {
        const message = `Unknown fields: ${unknownCreate.join(', ')}`;
        return standardResponse(res, 400, { error: message }, message);
      }
      const data = buildWriteData(policy, ctx.principal, ctx.privileged, body, 'create');
      if (validateCreate) {
        const problem = await validateCreate(data, ctx.principal, ctx.privileged);
        if (problem) {
          return standardResponse(res, 400, { error: problem }, problem);
        }
      }
      try {
        const created = await delegate.create(withOmit({ data }) as unknown);
        return standardResponse(
          res,
          201,
          stripOmitted(policy, created),
          `${resourceLabel} created`,
        );
      } catch (err) {
        // An unknown foreign-key ID is a client error, not a 500 (#108).
        const code =
          err && typeof err === 'object' ? (err as Record<string, unknown>)['code'] : undefined;
        if (code === 'P2003' || code === 'P2025') {
          return standardResponse(
            res,
            400,
            { error: 'Referenced record not found' },
            'Referenced record not found',
          );
        }
        throw err;
      }
    },
    { label: `${resource}#create` },
  ) as Handler;

  const update: Handler = safeAsync(
    async (req, res) => {
      const ctx = guard(req, res, 'update');
      if (!ctx) return;
      if (readOnly) {
        return standardResponse(
          res,
          405,
          { error: 'Read only resource' },
          `${resourceLabel} updates disabled`,
        );
      }

      const id = getId(req);
      const body = ensureObject(req.body);
      const unknownUpdate = findUnknownFields(policy, ctx.privileged, body, 'update');
      if (unknownUpdate.length > 0) {
        const message = `Unknown fields: ${unknownUpdate.join(', ')}`;
        return standardResponse(res, 400, { error: message }, message);
      }
      const scope = buildScopeWhere(policy, ctx.principal, ctx.privileged, 'update');

      const existing = await findScoped(id, scope);
      if (!existing) return notFound(res, id);

      const data = buildWriteData(policy, ctx.principal, ctx.privileged, body, 'update');
      try {
        // Scope inside the update itself, so no foreign record can be
        // hit between check and write.
        const updated = await delegate.update(
          withOmit({ where: { ...scope, [idField]: id }, data }) as unknown,
        );
        return standardResponse(
          res,
          200,
          stripOmitted(policy, updated),
          `${resourceLabel} updated`,
        );
      } catch (err) {
        if (isRecordNotFound(err)) return notFound(res, id);
        throw err;
      }
    },
    { label: `${resource}#update` },
  ) as Handler;

  const remove: Handler = safeAsync(
    async (req, res) => {
      const ctx = guard(req, res, 'delete');
      if (!ctx) return;
      if (readOnly || !allowDelete) {
        return standardResponse(
          res,
          405,
          { error: 'Deletion disabled' },
          `${resourceLabel} deletion disabled`,
        );
      }

      const id = getId(req);
      const scope = buildScopeWhere(policy, ctx.principal, ctx.privileged, 'delete');

      const existing = await findScoped(id, scope);
      if (!existing) return notFound(res, id);

      try {
        await delegate.delete({ where: { ...scope, [idField]: id } } as unknown);
      } catch (err) {
        if (isRecordNotFound(err)) return notFound(res, id);
        throw err;
      }
      return standardResponse(res, 200, { id }, `${resourceLabel} removed`);
    },
    { label: `${resource}#remove` },
  ) as Handler;

  return { list, get, create, update, remove, policy };
}

export function createCrudRouter(controller: CrudController, options?: { idParam?: string }) {
  const router = Router();
  const idParam = options?.idParam ?? 'id';

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get(`/:${idParam}`, controller.get);
  router.put(`/:${idParam}`, controller.update);
  router.patch(`/:${idParam}`, controller.update);
  router.delete(`/:${idParam}`, controller.remove);

  return router;
}

export default Object.freeze({
  createCrudController,
  createCrudRouter,
});
