/**
 * Validates Discord attachment download URLs before the server fetches
 * them (SSRF guard). Attachment URLs come from Discord interaction
 * payloads; only HTTPS URLs on the Discord CDN hosts are accepted, so a
 * forged payload cannot make the server request internal or arbitrary
 * external addresses. Credentials and non-default ports are rejected.
 */
const DISCORD_ATTACHMENT_HOSTS = new Set(['cdn.discordapp.com', 'media.discordapp.net']);

export function isDiscordAttachmentUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === 'https:' &&
    DISCORD_ATTACHMENT_HOSTS.has(url.hostname) &&
    url.username === '' &&
    url.password === '' &&
    (url.port === '' || url.port === '443')
  );
}
