import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment schema. Everything the app reads from `process.env` is declared,
 * coerced and validated here exactly once at boot. Consumers import the typed
 * `env` object instead of reaching into `process.env` directly.
 */
const booleanish = z
  .string()
  .transform((v) => ['1', 'true', 'yes', 'on'].includes(v.toLowerCase()))
  .pipe(z.boolean());

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().positive().default(4000),

  // Comma-separated list of allowed origins, or "*" for any.
  CORS_ORIGIN: z.string().default('*'),

  // ---- AI mapping ----
  // `mock` runs a deterministic, network-free heuristic mapper so the whole
  // pipeline is runnable and testable without an API key. Set to `openai` in
  // production.
  LLM_PROVIDER: z.enum(['openai', 'mock']).default('openai'),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_BASE_URL: z.string().url().optional(),

  // Number of CSV rows sent to the LLM per request. Tunable for cost/latency.
  BATCH_SIZE: z.coerce.number().int().positive().max(200).default(25),

  // Retry policy for a batch whose LLM response fails Zod validation.
  LLM_MAX_RETRIES: z.coerce.number().int().min(0).max(10).default(3),
  LLM_RETRY_BASE_MS: z.coerce.number().int().positive().default(500),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),

  // How many batches to map in parallel. Keep modest to respect provider rate
  // limits; 1 = fully sequential/deterministic ordering of API calls.
  LLM_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(4),

  // ---- Upload limits ----
  MAX_FILE_SIZE_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(10 * 1024 * 1024), // 10 MB

  MAX_ROWS: z.coerce.number().int().positive().default(50_000),

  // ---- Rate limiting ----
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),

  // ---- Logging ----
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  PRETTY_LOGS: booleanish.default('false'),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    // Fail fast and loud: a mis-configured server should never start.
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const env = parsed.data;

  // Cross-field guard: the real provider needs a key.
  if (env.LLM_PROVIDER === 'openai' && !env.OPENAI_API_KEY) {
    throw new Error(
      'LLM_PROVIDER=openai requires OPENAI_API_KEY. Set the key, or use LLM_PROVIDER=mock for offline/dev runs.'
    );
  }

  return env;
}

export const env = loadEnv();

export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
