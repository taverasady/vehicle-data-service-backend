import { z } from 'zod';

const booleanFromString = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') {
      return value;
    }
    return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  });

const optionalPositiveInt = z
  .union([z.string(), z.number()])
  .optional()
  .transform((value) => {
    if (value === undefined || value === '') {
      return undefined;
    }
    const parsed =
      typeof value === 'number' ? value : Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      throw new Error('Expected a positive integer');
    }
    return parsed;
  });

export const configSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  DATABASE_HOST: z.string().default('localhost'),
  DATABASE_PORT: z.coerce.number().int().positive().default(5432),
  DATABASE_USER: z.string().default('vehicles'),
  DATABASE_PASSWORD: z.string().default('vehicles'),
  DATABASE_NAME: z.string().default('vehicles'),
  DATABASE_SSL: booleanFromString.default(false),
  DATABASE_SYNCHRONIZE: booleanFromString.optional(),

  VPIC_BASE_URL: z
    .string()
    .url()
    .default('https://vpic.nhtsa.dot.gov/api/vehicles'),
  VPIC_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  VPIC_MAX_RETRIES: z.coerce.number().int().nonnegative().default(3),
  VPIC_RETRY_BASE_DELAY_MS: z.coerce.number().int().positive().default(500),

  INGEST_ON_STARTUP: booleanFromString.default(true),
  INGEST_FORCE: booleanFromString.default(false),
  INGEST_CONCURRENCY: z.coerce.number().int().positive().default(10),
  INGEST_MAKES_LIMIT: optionalPositiveInt,
});

export type EnvConfig = z.infer<typeof configSchema>;

export type AppConfig = {
  env: EnvConfig['NODE_ENV'];
  port: number;
  logLevel: EnvConfig['LOG_LEVEL'];
  database: {
    host: string;
    port: number;
    username: string;
    password: string;
    name: string;
    ssl: boolean;
    synchronize: boolean;
  };
  vpic: {
    baseUrl: string;
    requestTimeoutMs: number;
    maxRetries: number;
    retryBaseDelayMs: number;
  };
  ingest: {
    onStartup: boolean;
    force: boolean;
    concurrency: number;
    makesLimit?: number;
  };
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = configSchema.safeParse(env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid configuration: ${details}`);
  }

  const raw = parsed.data;
  const synchronize = raw.DATABASE_SYNCHRONIZE ?? raw.NODE_ENV !== 'production';

  const makesLimit =
    raw.INGEST_MAKES_LIMIT ?? (raw.NODE_ENV === 'production' ? undefined : 25);

  return {
    env: raw.NODE_ENV,
    port: raw.PORT,
    logLevel: raw.LOG_LEVEL,
    database: {
      host: raw.DATABASE_HOST,
      port: raw.DATABASE_PORT,
      username: raw.DATABASE_USER,
      password: raw.DATABASE_PASSWORD,
      name: raw.DATABASE_NAME,
      ssl: raw.DATABASE_SSL,
      synchronize,
    },
    vpic: {
      baseUrl: raw.VPIC_BASE_URL.replace(/\/$/, ''),
      requestTimeoutMs: raw.VPIC_REQUEST_TIMEOUT_MS,
      maxRetries: raw.VPIC_MAX_RETRIES,
      retryBaseDelayMs: raw.VPIC_RETRY_BASE_DELAY_MS,
    },
    ingest: {
      onStartup: raw.INGEST_ON_STARTUP,
      force: raw.INGEST_FORCE,
      concurrency: raw.INGEST_CONCURRENCY,
      makesLimit,
    },
  };
}
