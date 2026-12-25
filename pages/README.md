# NodCord demo page (GitHub Pages)

Static demo of the official NodCord web interface, published at
<https://vectode.github.io/NodCord/>. Design, layout, colours, typography
and structure mirror the official interface in `src/client/views`
(EJS + Tailwind partials for header, hero, cards, dashboard sidebar and
footer, Arial from `src/assets/css/styles.css`, Tailwind gray/blue/yellow
palette). All views of the official interface are rebuilt as a static demo
where that is possible without a backend:

- Public pages: home (hero, features, call to action, testimonials, FAQ,
  implemented-command explorer), news/blog, status, versions, about,
  contact, login, register, documentation, info, Discord bots/servers/
  members, helpdesk/support/tickets, profile, account settings, legal
  pages (placeholder), verification and maintenance pages.
- Dashboard: overview with the official CRUD/Keys/Shipping/Discord count
  cards, system status, file-upload and combined-log panels, plus list,
  create and edit views for every dashboard section in the official
  sidebar (CRUD, Keys, Shopping, Tournament Planner, Services, Control,
  CMS, Protocol).

Every value is clearly labelled mock data. The demo has no backend, no
login and no tokens or secrets; forms and uploads are disabled and store
nothing. User-facing text is available in English and German (language
switch in the header, like the official interface). Real graphics are the
project's own images from `src/assets/img/` and `public/`, loaded from the
repository. The command explorer lists the implemented slash commands from
`docs/reference/bot-commands.md` (133 registered, 0 planned placeholders);
keep it in sync with that document.

## Files

- `index.html` — page shell
- `styles.css` — styling mirroring the official interface
- `app.js` — hash-routed demo views, mock data, English/German texts,
  implemented-command explorer
- `assets/nodcord-logo.svg` — copy of `public/branding/nodcord-logo.svg`

## Local preview

```bash
python3 -m http.server 8000 --directory pages
# then open http://localhost:8000/
```

## Deployment

`.github/workflows/pages.yml` publishes this directory with GitHub Actions
whenever `pages/**` changes on `main` (or on manual dispatch).
