import modalSubmitEvent, {
  EMBED_BUILDER_MODAL_ID,
  buildEmbedFromModal,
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

  it('builds an embed from the modal fields', () => {
    const { embed, error } = buildEmbedFromModal({
      title: 'Release',
      description: 'Version 1.0 is out.',
      color: '#57f287',
      image: 'https://example.com/image.png',
      thumbnail: 'https://example.com/thumb.png',
    });

    expect(error).toBeUndefined();
    const json = embed?.toJSON();
    expect(json?.title).toBe('Release');
    expect(json?.description).toBe('Version 1.0 is out.');
    expect(json?.color).toBe(0x57f287);
    expect(json?.image?.url).toBe('https://example.com/image.png');
    expect(json?.thumbnail?.url).toBe('https://example.com/thumb.png');
  });

  it('ignores an invalid image URL instead of failing', () => {
    const { embed } = buildEmbedFromModal({
      title: 'Release',
      description: 'Version 1.0 is out.',
      color: '#57f287',
      image: 'javascript:alert(1)',
    });

    expect(embed?.toJSON().image).toBeUndefined();
  });

  it('rejects an invalid colour and empty texts', () => {
    expect(
      buildEmbedFromModal({ title: 'a', description: 'b', color: 'red' }).error,
    ).toMatch(/hex/i);
    expect(
      buildEmbedFromModal({ title: ' ', description: 'b', color: '#000000' }).error,
    ).toMatch(/empty/i);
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

  it('answers the embed builder modal with the built embed', async () => {
    const interaction = fakeModal(EMBED_BUILDER_MODAL_ID, {
      title: 'Hello',
      description: 'World',
      color: '#00ffff',
      image: '',
      thumbnail: '',
    });

    await modalSubmitEvent.execute({} as never, interaction as never);

    const payload = interaction.reply.mock.calls[0]?.[0] as {
      embeds: Array<{ toJSON: () => { title?: string } }>;
      ephemeral?: boolean;
    };
    expect(payload.ephemeral).toBe(true);
    expect(payload.embeds[0]?.toJSON().title).toBe('Hello');
  });

  it('ignores modals with another custom id', async () => {
    const interaction = fakeModal('other.modal', {});

    await modalSubmitEvent.execute({} as never, interaction as never);

    expect(interaction.reply).not.toHaveBeenCalled();
  });

  it('reports a validation error instead of crashing', async () => {
    const interaction = fakeModal(EMBED_BUILDER_MODAL_ID, {
      title: 'Hello',
      description: 'World',
      color: 'not-a-colour',
    });

    await modalSubmitEvent.execute({} as never, interaction as never);

    expect(interaction.reply).toHaveBeenCalledWith({
      content: expect.stringMatching(/hex/i),
      ephemeral: true,
    });
  });
});
