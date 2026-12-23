export interface DatabaseConnectionOptions {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

/**
 * Splits a MySQL/MariaDB connection string into the options the
 * MariaDB driver adapter expects. Credentials may be URL-encoded.
 */
export function parseDatabaseUrl(databaseUrl: string): DatabaseConnectionOptions {
  const parsed = new URL(databaseUrl);
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: parsed.pathname.replace(/^\//, ''),
  };
}
