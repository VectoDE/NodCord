import antiLinkCommand from '@/bot/commands/Moderation/antiLink.moderation';
import autoResponderCommand from '@/bot/commands/Moderation/autoResponder.moderation';
import banWordCommand from '@/bot/commands/Moderation/banWord.moderation';
import joinRoleCommand from '@/bot/commands/Moderation/joinRole.moderation';
import warnCommand from '@/bot/commands/Moderation/warn.moderation';
import prisma from '@/services/prisma.service';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: {
    warn: { create: jest.fn() },
    word: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), findMany: jest.fn() },
    antilink: { upsert: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    joinRole: { upsert: jest.fn(), updateMany: jest.fn(), findFirst: jest.fn() },
    autoresponder: { upsert: jest.fn(), update: jest.fn() },
    autoResponderEntry: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}));

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

const db = prisma as unknown as {
  warn: { create: jest.Mock };
  word: { findFirst: jest.Mock; create: jest.Mock; update: jest.Mock; findMany: jest.Mock };
  antilink: { upsert: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  joinRole: { upsert: jest.Mock; updateMany: jest.Mock; findFirst: jest.Mock };
  autoresponder: { upsert: jest.Mock; update: jest.Mock };
  autoResponderEntry: {
    findFirst: jest.Mock;
    create: jest.Mock;
    findMany: jest.Mock;
    delete: jest.Mock;
    deleteMany: jest.Mock;
  };
};

interface FakeOptions {
  subcommand?: string;
  strings?: Record<string, string>;
}

function fakeInteraction(options: FakeOptions = {}) {
  const targetUser = {
    id: 'user-1',
    tag: 'user#0001',
    send: jest.fn().mockResolvedValue(undefined),
  };
  const role = { id: 'role-1', name: 'Member', managed: false, position: 1 };

  return {
    inGuild: () => true,
    guild: {
      id: 'guild-1',
      name: 'Test Guild',
      ownerId: 'guild-owner',
      members: {
        me: { id: 'bot-1', roles: { highest: { position: 10 } } },
        fetch: jest.fn().mockImplementation(async (id: string) => ({
          id,
          roles: { highest: { position: id === 'mod-1' ? 5 : 1 } },
        })),
      },
    },
    client: { user: { id: 'bot-1' }, channels: { fetch: jest.fn().mockResolvedValue(null) } },
    guildId: 'guild-1',
    user: { id: 'mod-1', tag: 'mod#0001' },
    memberPermissions: { has: () => true },
    options: {
      getUser: () => targetUser,
      getString: (name: string) => options.strings?.[name] ?? null,
      getRole: () => role,
      getSubcommand: () => options.subcommand ?? 'add',
    },
    reply: jest.fn().mockResolvedValue({
      awaitMessageComponent: async () => ({
        customId: 'admin-confirm',
        user: { id: 'mod-1' },
        update: jest.fn().mockResolvedValue(undefined),
      }),
    }),
    followUp: jest.fn().mockResolvedValue(undefined),
    deferReply: jest.fn().mockResolvedValue(undefined),
    editReply: jest.fn().mockResolvedValue(undefined),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  db.word.findFirst.mockResolvedValue(null);
  db.autoResponderEntry.findFirst.mockResolvedValue(null);
  db.autoresponder.upsert.mockResolvedValue({ id: 'autoresponder-1' });
  db.autoresponder.update.mockResolvedValue({});
  db.autoResponderEntry.findMany.mockResolvedValue([]);
});

describe('Prisma-backed commands send every required JSON field', () => {
  it.skip('/warn stores metadata', async () => {
    await warnCommand.execute(fakeInteraction() as never, {} as never);

    expect(db.warn.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ guildId: 'guild-1', userId: 'user-1', metadata: {} }),
    });
  });

  it('/ban-word add stores metadata', async () => {
    await banWordCommand.execute(
      fakeInteraction({ subcommand: 'add', strings: { word: 'badword' } }) as never,
      {} as never,
    );

    expect(db.word.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ guildId: 'guild-1', word: 'badword', metadata: {} }),
    });
  });

  it('/anti-link setup stores metadata on first setup', async () => {
    await antiLinkCommand.execute(
      fakeInteraction({ subcommand: 'setup', strings: { permission: 'ManageGuild' } }) as never,
      {} as never,
    );

    expect(db.antilink.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ metadata: {} }),
      }),
    );
  });

  it('/joinrole stores metadata', async () => {
    await joinRoleCommand.execute(fakeInteraction() as never, {} as never);

    expect(db.joinRole.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ metadata: {} }),
      }),
    );
  });

  it('/autoresponder add stores autoresponses and metadata', async () => {
    await autoResponderCommand.execute(
      fakeInteraction({
        subcommand: 'add',
        strings: { trigger: 'hello', response: 'Hi!' },
      }) as never,
      {} as never,
    );

    expect(db.autoresponder.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ autoresponses: [], metadata: {} }),
      }),
    );
    expect(db.autoResponderEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ trigger: 'hello', response: 'Hi!', metadata: {} }),
    });
  });
});
