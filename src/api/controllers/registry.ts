import prisma from '@/services/prisma.service';
import {
  createCrudController,
  type CrudController,
  type CrudDelegate,
} from '@/api/shared/crud.factory';
import { crudPolicies, type CrudResource } from '@/api/shared/crud.policy';

export type { CrudResource } from '@/api/shared/crud.policy';

const delegate = (value: unknown): CrudDelegate => value as CrudDelegate;

type FindFirst = (args: unknown) => Promise<unknown>;
const findFirst = (value: unknown): FindFirst =>
  (value as { findFirst: FindFirst }).findFirst.bind(value);

/** Tenant-Bedingung: globaler Admin ohne Tenant sieht alles (the access-control and tenant-scope work). */
const tenantWhere = (tenantId: string | null, privileged: boolean) =>
  privileged && tenantId === null ? {} : { tenantId };

/**
 * Discord-ID (feedback/ticket.userId) mit dem User verknuepfen:
 * Besitzer-Anlage setzt userId aus User.discordId, Admin-Anlage loest
 * die angegebene Discord-ID auf ownerUserId auf. Ohne Verknuepfung
 * bleibt ownerUserId leer und nur Admins sehen den Datensatz.
 */
export const resolveDiscordOwner = async (
  data: Record<string, unknown>,
  principal: { id: string },
  privileged: boolean,
): Promise<string | null> => {
  if (data['metadata'] === undefined) data['metadata'] = {};
  if (!privileged) {
    const me = (await findFirst(prisma.user)({
      where: { id: principal.id },
      select: { discordId: true },
    })) as { discordId: string | null } | null;
    if (!me?.discordId) return 'Discord account is not linked';
    data['userId'] = me.discordId;
    data['ownerUserId'] = principal.id;
    return null;
  }
  const discordId = data['userId'];
  if (typeof discordId !== 'string' || !discordId) return 'userId (Discord ID) is required';
  if (typeof data['ownerUserId'] !== 'string' || !data['ownerUserId']) {
    const owner = (await findFirst(prisma.user)({
      where: { discordId },
      select: { id: true },
    })) as { id: string } | null;
    if (owner) data['ownerUserId'] = owner.id;
  }
  return null;
};

const controllers: Record<CrudResource, CrudController> = {
  apiKey: createCrudController({
    resource: 'apiKey',
    plural: 'API keys',
    delegate: delegate(prisma.apiKey),
    policy: crudPolicies.apiKey,
    defaultOrderBy: { id: 'desc' },
  }),
  blog: createCrudController({
    resource: 'blog',
    plural: 'blogs',
    delegate: delegate(prisma.blog),
    policy: crudPolicies.blog,
    defaultOrderBy: { id: 'desc' },
  }),
  bug: createCrudController({
    resource: 'bug',
    plural: 'bugs',
    delegate: delegate(prisma.bug),
    policy: crudPolicies.bug,
    defaultOrderBy: { id: 'desc' },
    // Projekt muss im Tenant-Ausschnitt liegen.
    validateCreate: async (data, principal, privileged) => {
      const projectId = data['projectId'];
      if (typeof projectId !== 'string' || !projectId) return 'projectId is required';
      const project = await findFirst(prisma.project)({
        where: { id: projectId, ...tenantWhere(principal.tenantId, privileged) },
        select: { id: true },
      });
      return project ? null : 'Referenced project not found';
    },
  }),
  category: createCrudController({
    resource: 'category',
    plural: 'categories',
    delegate: delegate(prisma.category),
    policy: crudPolicies.category,
    defaultOrderBy: { id: 'desc' },
  }),
  chat: createCrudController({
    resource: 'chat',
    plural: 'chats',
    delegate: delegate(prisma.chat),
    policy: crudPolicies.chat,
    defaultOrderBy: { id: 'desc' },
  }),
  comment: createCrudController({
    resource: 'comment',
    plural: 'comments',
    delegate: delegate(prisma.comment),
    policy: crudPolicies.comment,
    defaultOrderBy: { id: 'desc' },
    // blogId/parentId muessen veroeffentlicht und im selben Tenant
    // liegen (the access-control and tenant-scope work); unbekannte IDs ergeben 400 statt 500.
    validateCreate: async (data, principal, privileged) => {
      const blogId = data['blogId'];
      if (typeof blogId !== 'string' || !blogId) return 'blogId is required';
      const blog = (await findFirst(prisma.blog)({
        where: { id: blogId, ...tenantWhere(principal.tenantId, privileged) },
        select: { id: true, tenantId: true, publishedAt: true, isArchived: true, deletedAt: true },
      })) as {
        tenantId: string | null;
        publishedAt: Date | null;
        isArchived: boolean;
        deletedAt: Date | null;
      } | null;
      if (!blog) return 'Referenced blog not found';
      if (!blog.publishedAt || blog.isArchived || blog.deletedAt) {
        return 'Referenced blog is not published';
      }
      // Kommentar erbt den Tenant des Blogs (auch beim globalen Admin).
      data['tenantId'] = blog.tenantId;
      const parentId = data['parentId'];
      if (parentId !== undefined && parentId !== null) {
        if (typeof parentId !== 'string' || !parentId) return 'parentId is invalid';
        const parent = await findFirst(prisma.comment)({
          where: {
            id: parentId,
            blogId,
            tenantId: blog.tenantId,
            // Antworten nur auf freigegebene Kommentare.
            status: 'APPROVED',
          },
          select: { id: true },
        });
        if (!parent) return 'Referenced parent comment not found';
      }
      return null;
    },
  }),
  company: createCrudController({
    resource: 'company',
    plural: 'companies',
    delegate: delegate(prisma.company),
    policy: crudPolicies.company,
    defaultOrderBy: { id: 'desc' },
  }),
  developerProgram: createCrudController({
    resource: 'developerProgram',
    plural: 'developer programs',
    delegate: delegate(prisma.developerProgram),
    policy: crudPolicies.developerProgram,
    defaultOrderBy: { id: 'desc' },
    // Bewerbungsweg fuer Nicht-Mitglieder: genau eine Bewerbung
    // je Nutzer, Freischaltung (isActive) nur durch Admins.
    validateCreate: async (data, principal, privileged) => {
      const userId =
        privileged && typeof data['userId'] === 'string' ? data['userId'] : principal.id;
      const existing = await findFirst(prisma.developerProgram)({
        where: { userId },
        select: { id: true },
      });
      return existing ? 'Developer program application already exists' : null;
    },
  }),
  favorite: createCrudController({
    resource: 'favorite',
    plural: 'favorites',
    delegate: delegate(prisma.favorite),
    policy: crudPolicies.favorite,
    defaultOrderBy: { id: 'desc' },
  }),
  feedback: createCrudController({
    resource: 'feedback',
    plural: 'feedback entries',
    delegate: delegate(prisma.feedback),
    policy: crudPolicies.feedback,
    defaultOrderBy: { id: 'desc' },
    validateCreate: resolveDiscordOwner,
  }),
  file: createCrudController({
    resource: 'file',
    plural: 'files',
    delegate: delegate(prisma.file),
    policy: crudPolicies.file,
    defaultOrderBy: { id: 'desc' },
  }),
  group: createCrudController({
    resource: 'group',
    plural: 'groups',
    delegate: delegate(prisma.group),
    policy: crudPolicies.group,
    defaultOrderBy: { id: 'desc' },
  }),
  invoice: createCrudController({
    resource: 'invoice',
    plural: 'invoices',
    delegate: delegate(prisma.invoice),
    policy: crudPolicies.invoice,
    defaultOrderBy: { id: 'desc' },
  }),
  log: createCrudController({
    resource: 'log',
    plural: 'logs',
    delegate: delegate(prisma.log),
    policy: crudPolicies.log,
    defaultOrderBy: { id: 'desc' },
    readOnly: true,
    allowDelete: false,
  }),
  newsletter: createCrudController({
    resource: 'newsletter',
    plural: 'newsletter entries',
    delegate: delegate(prisma.newsletter),
    policy: crudPolicies.newsletter,
    defaultOrderBy: { id: 'desc' },
  }),
  order: createCrudController({
    resource: 'order',
    plural: 'orders',
    delegate: delegate(prisma.order),
    policy: crudPolicies.order,
    defaultOrderBy: { id: 'desc' },
  }),
  organization: createCrudController({
    resource: 'organization',
    plural: 'organizations',
    delegate: delegate(prisma.organization),
    policy: crudPolicies.organization,
    defaultOrderBy: { id: 'desc' },
  }),
  payment: createCrudController({
    resource: 'payment',
    plural: 'payments',
    delegate: delegate(prisma.payment),
    policy: crudPolicies.payment,
    defaultOrderBy: { id: 'desc' },
  }),
  product: createCrudController({
    resource: 'product',
    plural: 'products',
    delegate: delegate(prisma.product),
    policy: crudPolicies.product,
    defaultOrderBy: { id: 'desc' },
  }),
  project: createCrudController({
    resource: 'project',
    plural: 'projects',
    delegate: delegate(prisma.project),
    policy: crudPolicies.project,
    defaultOrderBy: { id: 'desc' },
  }),
  role: createCrudController({
    resource: 'role',
    plural: 'roles',
    delegate: delegate(prisma.role),
    policy: crudPolicies.role,
    defaultOrderBy: { id: 'desc' },
  }),
  subscriber: createCrudController({
    resource: 'subscriber',
    plural: 'subscribers',
    delegate: delegate(prisma.subscriber),
    policy: crudPolicies.subscriber,
    defaultOrderBy: { id: 'desc' },
  }),
  tag: createCrudController({
    resource: 'tag',
    plural: 'tags',
    delegate: delegate(prisma.tag),
    policy: crudPolicies.tag,
    defaultOrderBy: { id: 'desc' },
  }),
  task: createCrudController({
    resource: 'task',
    plural: 'tasks',
    delegate: delegate(prisma.task),
    policy: crudPolicies.task,
    defaultOrderBy: { id: 'desc' },
  }),
  team: createCrudController({
    resource: 'team',
    plural: 'teams',
    delegate: delegate(prisma.team),
    policy: crudPolicies.team,
    defaultOrderBy: { id: 'desc' },
  }),
  ticket: createCrudController({
    resource: 'ticket',
    plural: 'tickets',
    delegate: delegate(prisma.ticket),
    policy: crudPolicies.ticket,
    defaultOrderBy: { id: 'desc' },
    validateCreate: async (data, principal, privileged) => {
      if (data['messages'] === undefined) data['messages'] = [];
      return resolveDiscordOwner(data, principal, privileged);
    },
  }),
  user: createCrudController({
    resource: 'user',
    plural: 'users',
    delegate: delegate(prisma.user),
    policy: crudPolicies.user,
    defaultOrderBy: { id: 'desc' },
  }),
};

export const controllerRegistry: Record<CrudResource, CrudController> = controllers;

export function getController<R extends CrudResource>(resource: R): CrudController {
  return controllers[resource];
}

export default controllers;
