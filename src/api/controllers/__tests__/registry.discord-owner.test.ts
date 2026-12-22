/**
 * Discord-ID-Verknuepfung fuer feedback/ticket (#107).
 *
 * userId haelt die Discord-ID, ownerUserId den verknuepften User.
 * Besitzer-Anlage loest ueber User.discordId auf, Admin-Anlage ueber
 * die angegebene Discord-ID.
 */
jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: { user: { findFirst: jest.fn() } },
}));

import prisma from '@/services/prisma.service';
import { resolveDiscordOwner } from '@/api/controllers/registry';

const findFirstMock = prisma.user.findFirst as unknown as jest.Mock;

describe('resolveDiscordOwner (#107)', () => {
  it('verknuepft die Besitzer-Anlage ueber User.discordId', async () => {
    findFirstMock.mockResolvedValue({ discordId: 'discord-1' });
    const data: Record<string, unknown> = {};

    expect(await resolveDiscordOwner(data, { id: 'user-1' }, false)).toBeNull();

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { discordId: true },
    });
    expect(data).toEqual({ metadata: {}, userId: 'discord-1', ownerUserId: 'user-1' });
  });

  it('verweigert die Anlage ohne verknuepften Discord-Account', async () => {
    findFirstMock.mockResolvedValue({ discordId: null });
    const data: Record<string, unknown> = {};

    expect(await resolveDiscordOwner(data, { id: 'user-1' }, false)).toBe(
      'Discord account is not linked',
    );
    expect(data['userId']).toBeUndefined();
    expect(data['ownerUserId']).toBeUndefined();
  });

  it('Admin loest die angegebene Discord-ID auf ownerUserId auf', async () => {
    findFirstMock.mockResolvedValue({ id: 'owner-1' });
    const data: Record<string, unknown> = { userId: 'discord-9' };

    expect(await resolveDiscordOwner(data, { id: 'admin-1' }, true)).toBeNull();

    expect(findFirstMock).toHaveBeenCalledWith({
      where: { discordId: 'discord-9' },
      select: { id: true },
    });
    expect(data['ownerUserId']).toBe('owner-1');
  });

  it('Admin-Anlage braucht eine Discord-ID', async () => {
    const data: Record<string, unknown> = {};

    expect(await resolveDiscordOwner(data, { id: 'admin-1' }, true)).toBe(
      'userId (Discord ID) is required',
    );
  });

  it('unbekannte Discord-ID laesst ownerUserId leer', async () => {
    findFirstMock.mockResolvedValue(null);
    const data: Record<string, unknown> = { userId: 'discord-unknown' };

    expect(await resolveDiscordOwner(data, { id: 'admin-1' }, true)).toBeNull();
    expect(data['ownerUserId']).toBeUndefined();
  });
});
