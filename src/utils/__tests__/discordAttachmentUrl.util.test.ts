import { isDiscordAttachmentUrl } from '@/utils/discordAttachmentUrl.util';

describe('isDiscordAttachmentUrl', () => {
  it('accepts Discord CDN attachment URLs', () => {
    expect(
      isDiscordAttachmentUrl('https://cdn.discordapp.com/attachments/1/2/backup.json?ex=abc'),
    ).toBe(true);
    expect(isDiscordAttachmentUrl('https://media.discordapp.net/attachments/1/2/banner.png')).toBe(
      true,
    );
  });

  it('rejects other hosts, schemes and lookalikes', () => {
    expect(isDiscordAttachmentUrl('https://example.com/attachments/1/2/backup.json')).toBe(false);
    expect(isDiscordAttachmentUrl('http://cdn.discordapp.com/attachments/1/2/backup.json')).toBe(
      false,
    );
    expect(
      isDiscordAttachmentUrl('https://cdn.discordapp.com.evil.example/attachments/1/2/x'),
    ).toBe(false);
    expect(isDiscordAttachmentUrl('https://127.0.0.1/admin')).toBe(false);
    expect(isDiscordAttachmentUrl('https://169.254.169.254/latest/meta-data')).toBe(false);
  });

  it('rejects credentials, non-default ports and non-strings', () => {
    expect(isDiscordAttachmentUrl('https://user:pass@cdn.discordapp.com/attachments/1/2/x')).toBe(
      false,
    );
    expect(isDiscordAttachmentUrl('https://cdn.discordapp.com:8443/attachments/1/2/x')).toBe(false);
    expect(isDiscordAttachmentUrl('not a url')).toBe(false);
    expect(isDiscordAttachmentUrl(undefined)).toBe(false);
    expect(isDiscordAttachmentUrl(null)).toBe(false);
    expect(isDiscordAttachmentUrl(42)).toBe(false);
  });
});
