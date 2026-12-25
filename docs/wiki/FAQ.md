# FAQ

**Which Node version do I need?**
The version declared under `engines` in `package.json` (`.nvmrc` matches).

**Which database?**
MySQL 8.x or compatible; MariaDB ≥ 10.6 is verified.

**Do I need a Discord bot token to start?**
No. The API and dashboard start without it; the bot only logs in when `BOT_TOKEN` is set.

**Why does the app refuse to start in production?**
Most likely `SESSION_SECRET` is missing or too weak. It needs at least 32 characters and no placeholder.

**Where do I see the API documentation?**
In [`docs/openapi.yml`](https://github.com/VectoDE/NodCord/blob/main/docs/openapi.yml). The API runs under `/api/v1`.

**Why is `/translate` not available?**
The `libretranslateUrl` database bot setting is empty or invalid. Only a self-hosted LibreTranslate server is accepted.

**How do I withdraw translation consent?**
In Discord with `/translate-consent revoke`. See [Translation-and-Privacy](Translation-and-Privacy).

**Where do I report bugs?**
As an issue: <https://github.com/VectoDE/NodCord/issues>. Security problems privately (see [Security](Security)).

**More questions?**
Read [`docs/guides/faq.md`](https://github.com/VectoDE/NodCord/blob/main/docs/guides/faq.md) or open a discussion: <https://github.com/VectoDE/NodCord/discussions>.

**Where do release announcements appear?**
In the Announcements category of [Discussions](https://github.com/VectoDE/NodCord/discussions), automatically for every published release. Questions belong in Q&A, feature ideas in Ideas.

**What is the official website?**
<https://nodcord.uplytech.de>
