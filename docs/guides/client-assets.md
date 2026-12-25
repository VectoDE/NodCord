# Client Assets (EJS Views)

The views under `src/client/views` are rendered by EJS and served with the static
root `public/` (`public/assets/...` is reachable as `/assets/...`). All third-party
frontend assets are self-hosted so the Content Security Policy can stay on
`script-src 'self'` and no CDN can change what a view loads.

## Tailwind CSS

The Tailwind Play CDN (`cdn.tailwindcss.com`) is not meant for production and
cannot be pinned with SRI. Tailwind is therefore compiled at build time:

| Item   | Path                                                     |
| ------ | -------------------------------------------------------- |
| Config | `tailwind.config.cjs`                                    |
| Input  | `src/assets/css/tailwind.css`                            |
| Output | `public/assets/css/tailwind.css` (generated, gitignored) |

```sh
npm run build:css   # one-off, minified
npm run dev:css     # watch mode while developing views
```

`npm run build` runs `build:css` before `scripts/build.mjs`, so `dist/public`
always contains the compiled stylesheet. Views load it with
`<link rel="stylesheet" href="/assets/css/tailwind.css">`.

The `content` globs in the config cover the EJS views plus the client TypeScript
and templates, so classes that are only built dynamically in EJS expressions are
still detected as long as they appear as literal strings.

## Self-hosted libraries

| Library         | Version | File                                                           | Original source                   |
| --------------- | ------- | -------------------------------------------------------------- | --------------------------------- |
| Bootstrap Icons | 1.10.5  | `public/assets/vendor/bootstrap-icons/` (CSS + woff/woff2)     | cdnjs                             |
| jQuery          | 3.6.0   | `public/assets/vendor/jquery/jquery-3.6.0.min.js`              | code.jquery.com                   |
| Popper          | 2.11.8  | `public/assets/vendor/popper/popper-2.11.8.min.js`             | cdn.jsdelivr.net (@popperjs/core) |
| Bootstrap JS    | 4.6.2   | `public/assets/vendor/bootstrap/bootstrap-4.6.2.min.js`        | cdn.jsdelivr.net (bootstrap)      |
| Quill           | 1.3.6   | `public/assets/vendor/quill/quill-1.3.6.js`, `.snow-1.3.6.css` | cdn.quilljs.com                   |

Roboto 400/500/700 (latin and latin-ext subsets) is self-hosted as well:
`public/assets/fonts/roboto/*.woff2`, declared in `public/assets/css/roboto.css`
instead of loading from Google Fonts.

## Updating a library

1. Download the exact version from the upstream project.
2. Replace the file under `public/assets/vendor/<library>/` and keep the path, or
   update the path in every view that references it.
3. Do not add `integrity`/`crossorigin` for same-origin files; they are only
   needed for cross-origin resources.

## Content Security Policy

`src/middlewares/securityHeader.middleware.ts` sets the client CSP. With the
self-hosted assets above:

- `script-src 'self'` covers every loaded script (no external script host).
- `style-src 'self'` plus a per-response nonce: external styles are
  self-hosted and inline `<style>` blocks carry the nonce. There is no
  `'unsafe-inline'` anywhere: `style-src-attr 'none'` forbids `style`
  attributes in the views (#174); dynamic badge colours use nonce `<style>`
  rules with validated values instead.
- `font-src 'self'` covers Bootstrap Icons and Roboto.

Inline `<script>` blocks and inline event handlers (`onclick`, ...) are still
present in some views and are blocked by `script-src 'self'`; moving them to
external files or nonces is a separate follow-up.
