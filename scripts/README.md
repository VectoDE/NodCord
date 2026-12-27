# Scripts

## Application process

NodCord runs as one process: `src/server.ts` starts the API, the web
client and dashboard, and the Discord bot together. There is no separate
bot-only or API-only entry point. The supported start command is
`npm start`, which builds first and then launches `dist/src/server.js`
with the alias loader.

The shell scripts in this directory are PM2 helpers around that same
entry point, for operators who run NodCord under PM2:

- `start.sh` - build output must exist (`npm run build`); starts the
  `nodcord` PM2 process from `dist/src/server.js`.
- `stop.sh` - stops the `nodcord` PM2 process.
- `restart.sh` - restarts the `nodcord` PM2 process.
- `bot_start.sh`, `bot_stop.sh`, `bot_restart.sh` - kept for existing
  operator setups. Because the bot runs inside the same process, these
  start, stop and restart the whole `nodcord` process; they cannot run
  the bot alone.

## Build and runtime helpers

- `build.mjs` - production build (esbuild), run by `npm run build`.
- `generate-import-map.mjs` - generates the client import map during the
  build.
- `alias-loader.mjs`, `register-alias-loader.mjs`,
  `register-dev-loaders.mjs` - Node module loaders for the `@/` path
  alias in production and development (`nodemon.json`).
  GitHub-only guard and release scripts (i18n, emoji, doc-link and version
  checks, weekly release planning, release banner generation) live in
  `.github/scripts/`; see `.github/README.md`.
