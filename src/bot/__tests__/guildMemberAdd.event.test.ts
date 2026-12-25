import type { GuildMember } from 'discord.js';

import guildMemberAddEvent, { applyJoinRole } from '@/bot/events/guildMemberAdd.event';
import prismaGuildSettingsRepository from '@/services/guildSettings.service';
import prisma from '@/services/prisma.service';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: { joinRole: { findFirst: jest.fn() } },
}));

jest.mock('@/services/guildSettings.service', () => ({
  __esModule: true,
  default: { load: jest.fn() },
}));

jest.mock('@/services/logger.service', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

const findFirst = prisma.joinRole.findFirst as unknown as jest.Mock;
const loadSettings = prismaGuildSettingsRepository.load as unknown as jest.Mock;

interface MemberOptions {
  bot?: boolean;
  roleInCache?: boolean;
  canManageRoles?: boolean;
  rolePosition?: number;
  botRolePosition?: number;
}

function fakeMember(options: MemberOptions = {}) {
  const {
    bot = false,
    roleInCache = true,
    canManageRoles = true,
    rolePosition = 1,
    botRolePosition = 5,
  } = options;

  const role = { id: 'role-1', position: rolePosition };
  const add = jest.fn().mockResolvedValue(undefined);

  const member = {
    id: 'user-1',
    user: { bot },
    guild: {
      id: 'guild-1',
      roles: {
        cache: new Map(roleInCache ? [['role-1', role]] : []),
        fetch: jest.fn().mockResolvedValue(roleInCache ? role : null),
      },
      members: {
        me: {
          permissions: { has: () => canManageRoles },
          roles: { highest: { position: botRolePosition } },
        },
      },
    },
    roles: { add },
  } as unknown as GuildMember;

  return { member, add };
}

describe('join role assignment', () => {
  beforeEach(() => {
    findFirst.mockReset();
  });

  it('does nothing when no join role is configured', async () => {
    findFirst.mockResolvedValue(null);
    const { member, add } = fakeMember();

    await expect(applyJoinRole(member)).resolves.toBeNull();
    expect(add).not.toHaveBeenCalled();
  });

  it('never assigns a role to bots', async () => {
    const { member, add } = fakeMember({ bot: true });

    await expect(applyJoinRole(member)).resolves.toBeNull();
    expect(findFirst).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('assigns the configured role', async () => {
    findFirst.mockResolvedValue({ roleId: 'role-1' });
    const { member, add } = fakeMember();

    await expect(applyJoinRole(member)).resolves.toBe('role-1');
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'role-1' }),
      'Automatic join role',
    );
  });

  it('skips a role that no longer exists', async () => {
    findFirst.mockResolvedValue({ roleId: 'role-1' });
    const { member, add } = fakeMember({ roleInCache: false });

    await expect(applyJoinRole(member)).resolves.toBeNull();
    expect(add).not.toHaveBeenCalled();
  });

  it('skips when the bot may not manage roles', async () => {
    findFirst.mockResolvedValue({ roleId: 'role-1' });
    const { member, add } = fakeMember({ canManageRoles: false });

    await expect(applyJoinRole(member)).resolves.toBeNull();
    expect(add).not.toHaveBeenCalled();
  });

  it('skips when the role is above the bot role', async () => {
    findFirst.mockResolvedValue({ roleId: 'role-1' });
    const { member, add } = fakeMember({ rolePosition: 10, botRolePosition: 5 });

    await expect(applyJoinRole(member)).resolves.toBeNull();
    expect(add).not.toHaveBeenCalled();
  });
});

describe('welcome message independence', () => {
  it('still sends the welcome card when role assignment throws', async () => {
    findFirst.mockRejectedValue(new Error('db down'));
    loadSettings.mockResolvedValue({
      locale: 'en',
      welcomeEnabled: true,
      welcomeChannelId: 'channel-1',
    });
    const send = jest.fn().mockResolvedValue(undefined);
    const { member } = fakeMember();
    const guild = member.guild as unknown as Record<string, unknown>;
    guild['name'] = 'Test Guild';
    guild['channels'] = {
      cache: new Map([['channel-1', { isTextBased: () => true, isDMBased: () => false, send }]]),
    };

    await guildMemberAddEvent.execute({} as never, member);

    expect(send).toHaveBeenCalledTimes(1);
  });
});
