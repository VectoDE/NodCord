import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { parseDatabaseUrl } from './database-url';

const PRISMA_DISABLED = process.env['DISABLE_PRISMA'] === 'true';

function createStubClient(): PrismaClient {
  const noopAsync = async () => undefined;

  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '$disconnect' || prop === '$connect' || prop === '$on' || prop === '$use') {
          return noopAsync;
        }
        if (prop === 'then' || prop === 'catch' || prop === 'finally') {
          return undefined;
        }
        return new Proxy(noopAsync, {
          apply: () => Promise.resolve(undefined),
          get: () => noopAsync,
        });
      },
    },
  ) as unknown as PrismaClient;
}

function initPrismaClient(): PrismaClient {
  if (PRISMA_DISABLED) {
    console.warn('[Prisma] DISABLE_PRISMA is set. Returning stub client.');
    return createStubClient();
  }

  try {
    const databaseUrl = process.env['DATABASE_URL'];
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not set');
    }
    const adapter = new PrismaMariaDb(parseDatabaseUrl(databaseUrl));
    return new PrismaClient({
      adapter,
      log:
        process.env['NODE_ENV'] === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
    });
  } catch (error) {
    console.warn('[Prisma] Failed to initialize PrismaClient. Falling back to stub.', error);
    return createStubClient();
  }
}

export const prisma = initPrismaClient();
export default prisma;
