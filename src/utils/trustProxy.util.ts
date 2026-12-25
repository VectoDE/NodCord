/**
 * Value for Express `trust proxy` from TRUST_PROXY_HOPS.
 *
 * Number of reverse proxies in front of the app (for example 1 = nginx
 * only, 2 = Cloudflare + nginx, as in production; see .env.example and
 * docs/guides/reverse-proxy.md). Without a valid value, 1 applies: a
 * value that is too small counts the proxy IP at worst, one that is too
 * large makes the client IP forgeable.
 * 0 disables trust. Integers 0-10 only, so free text such as "true"
 * cannot make every X-Forwarded-For entry trustworthy.
 */
export function resolveTrustProxyHops(
  raw: string | undefined = process.env['TRUST_PROXY_HOPS'],
): number {
  const value = raw?.trim();
  if (!value || !/^\d{1,2}$/.test(value)) return 1;
  const hops = Number(value);
  return hops <= 10 ? hops : 1;
}
