# Deployment and operations

## Build and start

```sh
npm ci
npm run build
npm start
```

`npm start` builds first (`prestart`) and runs `dist/src/server.js`. API, bot and dashboard start together; use a process manager such as PM2 or a systemd unit to keep them running.

## Database

- MySQL 8.x or compatible.
- Apply the committed migrations in `prisma/migrations/` with `npx prisma migrate deploy` in production. `npm run prisma:push` (`prisma db push`) is for local development only.
- Keep `DATABASE_URL` secret and back up the database regularly.

## Reverse proxy

Terminate TLS in front of the app and set `TRUST_PROXY_HOPS` to the real number of proxies. Behind Cloudflare plus your own proxy that is `2`. Only accept connections from Cloudflare's IP ranges in your proxy. See [`docs/guides/reverse-proxy.md`](https://github.com/VectoDE/NodCord/blob/main/docs/guides/reverse-proxy.md).

## Health and monitoring

- `GET /system/health`: liveness.
- `GET /system/ready`: dependency readiness.
- `GET /system/metrics`: memory and event-loop metrics, admin bearer token only.

## Releases

The version lives in `package.json`, the history in `CHANGELOG.md` and on the [Changelog](Changelog) wiki page, which is generated from it automatically. Every published release is also announced in [Discussions](https://github.com/VectoDE/NodCord/discussions). A release is a tag `v<version>`; the release workflow checks the tag against `package.json`, runs typecheck, tests and build, packs the npm tarball and publishes a GitHub release. The full process is in [`RELEASING.md`](https://github.com/VectoDE/NodCord/blob/main/RELEASING.md).

## Operations checklist

- [ ] Strong `SESSION_SECRET` set
- [ ] `DATABASE_URL` and backups configured
- [ ] `TRUST_PROXY_HOPS` matches the deployment
- [ ] `.env` not committed
- [ ] Health endpoints monitored
- [ ] Log and retention concept in place (translation consent retention included)
