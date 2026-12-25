import modalSubmitEvent, {
  CARD_BUILDER_MODAL_ID,
  buildCardFromModal,
  isHttpUrl,
  parseHexColor,
} from '@/bot/events/modalSubmit.event';

describe('modalSubmit event helpers', () => {
  it('parses hex colours with and without a leading #', () => {
    expect(parseHexColor('#5865f2')).toBe(0x5865f2);
    expect(parseHexColor('5865F2')).toBe(0x5865f2);
    expect(parseHexColor('#fff')).toBeNull();
    expect(parseHexColor('blurple')).toBeNull();
  });

  it('accepts only http(s) URLs', () => {
    expect(isHttpUrl('https://example.com/image.png')).toBe(true);
    expect(isHttpUrl('http://example.com')).toBe(true);
    expect(isHttpUrl('ftp://example.com')).toBe(false);
    expect(isHttpUrl('not a url')).toBe(false);
  });

  it('builds a Components V2 card from the modal fields', () => {
    const { card, error } = buildCardFromModal({
      title: 'Release',
      description: 'Version 1.0 is out.',
      color: '#57f287',
      image: 'https://example.com/image.png',
      thumbnail: 'https://example.com/thumb.png',
    });

    expect(error).toBeUndefined();
    const text = card?.toText() ?? '';
    expect(text).toContain('## Release');
    expect(text).toContain('Version 1.0 is out.');
    const json = JSON.stringify(card?.toContainer().toJSON());
    expect(json).toContain('https://example.com/image.png');
    expect(json).toContain('https://example.com/thumb.png');
  });

  it('ignores an invalid image URL instead of failing', () => {
    const { card } = buildCardFromModal({
      title: 'Release',
      description: 'Version 1.0 is out.',
      color: '#57f287',
      image: 'javascript:alert(1)',
    });

    expect(JSON.stringify(card?.toContainer().toJSON())).not.toContain('javascript:');
  });

  it('rejects an invalid colour and empty texts', () => {
    expect(buildCardFromModal({ title: 'a', description: 'b', color: 'red' }).error).toMatch(
      /hex/i,
    );
    expect(buildCardFromModal({ title: ' ', description: 'b', color: '#000000' }).error).toMatch(
      /empty/i,
    );
  });
});

describe('modalSubmit event', () => {
  function fakeModal(customId: string, values: Record<string, string>) {
    return {
      isModalSubmit: () => true,
      customId,
      fields: {
        getTextInputValue: (name: string) => values[name] ?? '',
      },
      reply: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('answers the card builder modal with the built card', async () => {
    const interaction = fakeModal(CARD_BUILDER_MODAL_ID, {
      title: 'Hello',
      description: 'World',
      color: '#00ffff',
      image: '',
      thumbnail: '',
    });

    await modalSubmitEvent.execute({} as never, interaction as never);

    const payload = interaction.reply.mock.calls[0]?.[0] as {
      components: Array<{ toJSON: () => unknown }>;
      flags: number;
    };
    expect(payload.flags & (1 << 15)).toBe(1 << 15);
    expect(JSON.stringify(payload.components[0]?.toJSON())).toContain('Hello');
  });

  it('ignores modals with another custom id', async () => {
    const interaction = fakeModal('other.modal', {});

    await modalSubmitEvent.execute({} as never, interaction as never);

    expect(interaction.reply).not.toHaveBeenCalled();
  });

  it('reports a validation error instead of crashing', async () => {
    const interaction = fakeModal(CARD_BUILDER_MODAL_ID, {
      title: 'Hello',
      description: 'World',
      color: 'not-a-colour',
    });

    await modalSubmitEvent.execute({} as never, interaction as never);

    const payload = interaction.reply.mock.calls[0]?.[0] as {
      components: Array<{ toJSON: () => unknown }>;
    };
    expect(JSON.stringify(payload.components[0]?.toJSON())).toMatch(/hex/i);
  });
});
