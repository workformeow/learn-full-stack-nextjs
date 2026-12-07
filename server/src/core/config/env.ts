import { existsSync } from 'node:fs'
import { z } from 'zod'
import { AppEnv } from '@/shared/types'

const ENV_FILE = '.env'
const LOG_LEVELS = ['error', 'warn', 'info', 'http', 'verbose', 'debug'] as const
const splitComma = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

export const envSchema = z
  .object({
    NODE_ENV: z.enum(AppEnv),
    PORT: z.coerce.number().int().positive().max(65535).default(3000),
    BASE_URL: z.string().default('http://localhost:3000'),
    FRONTEND_URL: z.string().default('http://localhost:4000'),
    CORS_ORIGINS: z.string().default('').transform(splitComma),
    LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
    LOG_FILE: z.stringbool().default(false),
    SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    DB_HOST: z.string(),
    DB_PORT: z.coerce.number().int().positive().max(65535),
    DB_USERNAME: z.string(),
    DB_PASSWORD: z.string(),
    DB_DATABASE: z.string(),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().regex(/^\d+[smhdw]$/),
    RESEND_API_KEY: z.string().startsWith('re_').optional(),
    MAIL_FROM: z.string().min(1),
    MAIL_REDIRECT_TO: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === AppEnv.PRODUCTION && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message: 'RESEND_API_KEY is required in production',
      })
    }
  })

type Env = z.infer<typeof envSchema>

const parseEnv = (): Env => {
  const { success, data, error } = envSchema.safeParse(process.env)
  if (!success) {
    console.error('[Config] Invalid environment variables:', `\n${z.prettifyError(error)}`)
    process.exit(1)
  }

  return data
}

const loadEnvFile = () => {
  if (process.env.NODE_ENV === AppEnv.TEST) return

  if (!existsSync(ENV_FILE)) {
    console.info(`[Config] No ${ENV_FILE} found, using process environment`)
    return
  }

  process.loadEnvFile(ENV_FILE)
  console.info(`[Config] Loaded environment from: ${ENV_FILE}`)
}

loadEnvFile()
export const env = parseEnv()
