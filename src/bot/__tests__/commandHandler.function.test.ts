import {
  reconcileApplicationCommands,
  sanitizeCommandPayload,
} from '@/bot/functions/commandHandler.function';

describe('sanitizeCommandPayload', () => {
  it('removes Discord-managed read-only fields and undefined values', () => {
    expect(
      sanitizeCommandPayload({
        id: '123',
        application_id: '456',
        version: '789',
        guild_id: '111',
        name: 'ping',
        description: undefined,
        options: [],
      }),
    ).toEqual({ name: 'ping', options: [] });
  });
});

describe('reconcileApplicationCommands', () => {
  it('publishes only local commands and reports the stale ones', () => {
    const existing = [
      {
        id: '1',
        application_id: 'app',
        version: '1',
        name: 'ping',
        description: 'old description',
        type: 1,
      },
      {
        id: '2',
        application_id: 'app',
        version: '1',
        name: 'unlock',
        description: 'command removed from the codebase',
        type: 1,
      },
    ];
    const local = [{ name: 'ping', description: 'new description', type: 1 }];

    const { payload, removed } = reconcileApplicationCommands(existing, local);

    expect(payload).toEqual([{ description: 'new description', name: 'ping', type: 1 }]);
    expect(removed).toEqual(['unlock']);
  });

  it('does not treat a command of another type as stale', () => {
    const existing = [{ name: 'context', type: 2 }];
    const local = [{ name: 'context', type: 3 }];

    const { payload, removed } = reconcileApplicationCommands(existing, local);

    expect(payload).toEqual([{ name: 'context', type: 3 }]);
    expect(removed).toEqual(['context']);
  });

  it('publishes an empty list when no command is implemented', () => {
    const { payload, removed } = reconcileApplicationCommands(
      [{ name: 'ping', type: 1 }],
      [],
    );

    expect(payload).toEqual([]);
    expect(removed).toEqual(['ping']);
  });
});
