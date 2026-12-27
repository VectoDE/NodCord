import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI configuration for Prisma ORM 7.
 * The datasource URL is no longer read from schema.prisma, so it is wired here.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node --import ./scripts/register-dev-loaders.mjs --experimental-specifier-resolution=node prisma/seeds/index.ts',
  },
  datasource: {
    url: process.env['DATABASE_URL'] ?? '',
  },
});
