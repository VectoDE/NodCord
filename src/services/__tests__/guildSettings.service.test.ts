import { setBotSettingsCacheForTests } from '@/bot/services/botConfig.service';
import prisma from '@/services/prisma.service';
import { prismaGuildSettingsRepository } from '@/services/guildSettings.service';

jest.mock('@/services/prisma.service', () => ({
  __esModule: true,
  default: {
    prefix: { findUnique: jest.fn() },
    antilink: { findUnique: jest.fn() },
    joinRole: { findFirst: jest.fn() },
  },
}));

const prefixFind = prisma.prefix.findUnique as unknown as jest.Mock;
const antiLinkFind = prisma.antilink.findUnique as unknown as jest.Mock;
const joinRoleFind = prisma.joinRole.findFirst as unknown as jest.Mock;

describe('prisma guild settings load', () => {
  it('preserves anti-link and join role configured through their own commands', async () => {
    antiLinkFind.mockResolvedValue({ isEnabled: true });
    joinRoleFind.mockResolvedValue({ roleId: '123456789012345678' });

    const settings = await prismaGuildSettingsRepository.load('guild-1');

    expect(settings.antiLinkEnabled).toBe(true);
    expect(settings.joinRoleId).toBe('123456789012345678');
  });

  it('feature tables win over a stale setup snapshot', async () => {
    prefixFind.mockResolvedValue({
      prefix: '?',
      metadata: { setup: { antiLinkEnabled: true, joinRoleId: '123456789012345678' } },
    });
    antiLinkFind.mockResolvedValue({ isEnabled: false });
    joinRoleFind.mockResolvedValue(null);

    const settings = await prismaGuildSettingsRepository.load('guild-1');

    expect(settings.prefix).toBe('?');
    expect(settings.antiLinkEnabled).toBe(false);
    expect(settings.joinRoleId).toBeNull();
  });

  it('uses the database defaultPrefix setting for unconfigured guilds', async () => {
    setBotSettingsCacheForTests({ defaultPrefix: '?' });

    const settings = await prismaGuildSettingsRepository.load('guild-1');

    expect(settings.prefix).toBe('?');
  });
});
