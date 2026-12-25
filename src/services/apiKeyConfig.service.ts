import prisma from '@/services/prisma.service';

export interface ApiKeyIssueConfig {
  defaultValidityDays: number;
  maxNameLength: number;
}

export const API_KEY_SETTING_KEYS = {
  defaultValidityDays: 'apiKey.defaultValidityDays',
  maxNameLength: 'apiKey.maxNameLength',
} as const;

const DEFAULTS: ApiKeyIssueConfig = { defaultValidityDays: 90, maxNameLength: 100 };
const MAXIMUMS: ApiKeyIssueConfig = { defaultValidityDays: 3650, maxNameLength: 255 };

function environment(): 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT' | 'TEST' {
  switch ((process.env['NODE_ENV'] ?? '').toLowerCase()) {
    case 'staging':
      return 'STAGING';
    case 'development':
      return 'DEVELOPMENT';
    case 'test':
      return 'TEST';
    default:
      return 'PRODUCTION';
  }
}

function validValue(value: unknown, fallback: number, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max
    ? value
    : fallback;
}

/**
 * Issuance limits live in the database (`system_setting`, per tenant and
 * environment) so they can change at runtime without a redeploy. Code
 * defaults only apply when no tenant row exists or a value is invalid.
 * Secrets stay in the environment; these limits are not secrets.
 */
export async function resolveApiKeyIssueConfig(
  tenantId: string | null | undefined,
): Promise<ApiKeyIssueConfig> {
  if (!tenantId) return { ...DEFAULTS };
  const rows = await prisma.systemSetting.findMany({
    where: {
      tenantId,
      environment: environment(),
      key: { in: [API_KEY_SETTING_KEYS.defaultValidityDays, API_KEY_SETTING_KEYS.maxNameLength] },
    },
    select: { key: true, value: true },
  });
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  return {
    defaultValidityDays: validValue(
      byKey.get(API_KEY_SETTING_KEYS.defaultValidityDays),
      DEFAULTS.defaultValidityDays,
      MAXIMUMS.defaultValidityDays,
    ),
    maxNameLength: validValue(
      byKey.get(API_KEY_SETTING_KEYS.maxNameLength),
      DEFAULTS.maxNameLength,
      MAXIMUMS.maxNameLength,
    ),
  };
}
