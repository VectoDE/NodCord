# NodCord demo page (GitHub Pages)

Static demo/landing page for NodCord. It presents the real features documented
in the repository README and `docs/`, lists the implemented bot commands from
`docs/reference/bot-commands.md`, and clearly labels mock example data as a
demo. It has no backend, no build step and no tokens or secrets.

## Files

- `index.html` — page content
- `styles.css` — styling (brand colours from `public/branding/`)
- `app.js` — implemented-command explorer (search + category filter)
- `assets/nodcord-logo.svg` — copy of `public/branding/nodcord-logo.svg`

## Local preview

```bash
python3 -m http.server 8000 --directory pages
# then open http://localhost:8000/
```

## Deployment

`.github/workflows/pages.yml` publishes this directory with GitHub Actions
whenever `pages/**` changes on `main` (or on manual dispatch).

One-time repository setup: **Settings → Pages → Build and deployment →
Source: GitHub Actions**. After the first successful run the demo is available
at <https://vectode.github.io/NodCord/>.

Keep the command list in `app.js` in sync with
`docs/reference/bot-commands.md`: only implemented (registered) commands
belong on the demo page, planned placeholders do not.
