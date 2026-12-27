# Web client

The dashboard is an EJS application in `src/client`, served separately from the API on `CLIENT_PORT` (default `4000`).

## Structure

- `src/client/routers`: Express routers for public pages and the dashboard.
- `src/client/views`: EJS templates (pages, partials, dashboard sections).
- `src/client/lib`: small helpers shared by the views.
- `src/assets`: CSS and client-side TypeScript.

## Login

Users sign in with Discord OAuth2. The session is stored server-side and protected by `SESSION_SECRET`; cookie flags follow the `cookieSecure`/`cookieDomain` database bot settings (`cookieSecure` null = Secure in production). Dashboard areas check roles before rendering.

## Assets and CSP

All frontend assets are self-hosted: Bootstrap, jQuery, Popper, Quill, Bootstrap Icons and the Roboto font live under `public/assets`, and Tailwind is compiled at build time. The Content Security Policy can therefore stay strict (`script-src 'self'`). The asset list and update procedure are in [`docs/guides/client-assets.md`](https://github.com/VectoDE/NodCord/blob/main/docs/guides/client-assets.md).

## Development

The client reloads with nodemon like the rest of the app. For CSS work run `npm run dev:css`; `npm run build:css` produces the minified stylesheet that `npm run build` includes.
