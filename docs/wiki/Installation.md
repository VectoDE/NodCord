# Installation

## Requirements

- Node.js and npm in the versions declared under `engines` in `package.json` (`.nvmrc` matches)
- MySQL 8.x or compatible (MariaDB ≥ 10.6 works)
- Git

A local MySQL via Docker:

```sh
docker run --name nodcord-mysql -e MYSQL_ROOT_PASSWORD=secret -p 3306:3306 -d mysql:8
```

## Steps

```sh
git clone https://github.com/VectoDE/NodCord.git
cd NodCord
npm install
npx prisma generate
npx prisma db push
```

Then copy `.env.example` to `.env`, set at least `DATABASE_URL` (MySQL URL, for example `mysql://user:password@localhost:3306/nodcord`) and the Discord credentials, and start the development server:

```sh
npm run dev
```

The API listens on `PORT` (default `8080`), the dashboard on `CLIENT_PORT` (default `4000`).

## Production

```sh
npm run build
npm start
```

`npm start` runs the build first (`prestart`) and then launches `dist/src/server.js`. See [Deployment-and-Operations](Deployment-and-Operations) and the full guide in [`docs/guides/installation.md`](https://github.com/VectoDE/NodCord/blob/main/docs/guides/installation.md).

## Troubleshooting

- **Prisma client missing**: run `npx prisma generate` after changing the schema or dependencies.
- **Database connection errors**: check `DATABASE_URL`, that MySQL is running and that the schema was pushed.
- **Bot not responding**: check `DISCORD_BOT_TOKEN` in the environment and the `discordClientId` database bot setting, plus `discordDevGuildId` for a test guild.
- **Dashboard login fails**: the Discord OAuth redirect URI must match `BASE_URL`/`CLIENT_BASE_URL` and the app settings in the Discord developer portal.
