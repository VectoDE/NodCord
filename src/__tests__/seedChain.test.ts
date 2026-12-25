/**
 * Seed chain ordering: roles first, then users, then bot settings.
 * A failing step must stop the chain so a half-seeded database is never
 * reported as success.
 */

import { runSeeds } from '../../prisma/seeds/runSeeds';

describe('runSeeds', () => {
  it('runs every step in the given order', async () => {
    const order: string[] = [];
    await runSeeds([
      {
        name: 'roles',
        run: async () => {
          order.push('roles');
        },
      },
      {
        name: 'users',
        run: async () => {
          order.push('users');
        },
      },
      {
        name: 'bot settings',
        run: async () => {
          order.push('bot settings');
        },
      },
    ]);
    expect(order).toEqual(['roles', 'users', 'bot settings']);
  });

  it('stops at the first failing step and propagates the error', async () => {
    const order: string[] = [];
    await expect(
      runSeeds([
        {
          name: 'roles',
          run: async () => {
            order.push('roles');
          },
        },
        {
          name: 'users',
          run: async () => {
            order.push('users');
            throw new Error('seed failed');
          },
        },
        {
          name: 'bot settings',
          run: async () => {
            order.push('bot settings');
          },
        },
      ]),
    ).rejects.toThrow('seed failed');
    expect(order).toEqual(['roles', 'users']);
  });

  it('accepts an empty chain', async () => {
    await expect(runSeeds([])).resolves.toBeUndefined();
  });
});
