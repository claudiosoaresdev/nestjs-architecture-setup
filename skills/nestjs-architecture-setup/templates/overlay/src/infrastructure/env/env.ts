import { z } from 'zod';

const booleanFromString = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const optionalString = z.string().trim().min(1).optional();

/**
 * Schema ÚNICO do ambiente. Validado na SUBIDA (`EnvModule`): variável faltando
 * derruba o boot, nunca uma request.
 *
 * Cada estratégia (`*_PROVIDER`) tem default SEGURO para desenvolvimento —
 * cache em memória, e-mail no Ethereal, arquivo no disco — e as chaves do
 * provedor real só são exigidas quando ele é escolhido (`superRefine`).
 */
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(3333),

    // Database
    DATABASE_URL: z.url(),

    // Cache
    CACHE_PROVIDER: z.enum(['memory', 'redis']).default('memory'),
    CACHE_KEY_PREFIX: z.string().default('app:'),
    CACHE_DEFAULT_TTL_SECONDS: z.coerce.number().int().positive().optional(),
    REDIS_URL: z.url().optional(),

    // Auth / cryptography
    JWT_PRIVATE_KEY: z.string().min(1),
    JWT_PUBLIC_KEY: z.string().min(1),
    JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(900),
    HASH_PROVIDER: z.enum(['bcrypt', 'scrypt']).default('bcrypt'),
    HASH_BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),

    // Mailer
    MAILER_PROVIDER: z.enum(['ethereal', 'smtp', 'resend']).default('ethereal'),
    MAILER_FROM_EMAIL: z.email(),
    MAILER_FROM_NAME: z.string().min(1),
    MAILER_ETHEREAL_USER: optionalString,
    MAILER_ETHEREAL_PASS: optionalString,
    MAILER_SMTP_HOST: optionalString,
    MAILER_SMTP_PORT: z.coerce.number().int().positive().optional(),
    MAILER_SMTP_SECURE: booleanFromString.default(false),
    MAILER_SMTP_USER: optionalString,
    MAILER_SMTP_PASS: optionalString,
    MAILER_RESEND_API_KEY: optionalString,

    // Storage
    STORAGE_PROVIDER: z.enum(['disk', 'r2', 's3']).default('disk'),
    STORAGE_DISK_PATH: z.string().default('./tmp/uploads'),
    STORAGE_R2_ACCOUNT_ID: optionalString,
    STORAGE_R2_BUCKET: optionalString,
    STORAGE_R2_ACCESS_KEY_ID: optionalString,
    STORAGE_R2_SECRET_ACCESS_KEY: optionalString,
    STORAGE_S3_REGION: optionalString,
    STORAGE_S3_BUCKET: optionalString,
    STORAGE_S3_ACCESS_KEY_ID: optionalString,
    STORAGE_S3_SECRET_ACCESS_KEY: optionalString,
    STORAGE_S3_ENDPOINT: z.url().optional(),
  })
  .superRefine((env, ctx) => {
    const requireKeys = (reason: string, keys: (keyof typeof env)[]) => {
      for (const key of keys) {
        if (env[key] === undefined) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} is required when ${reason}`,
          });
        }
      }
    };

    if (env.CACHE_PROVIDER === 'redis') {
      requireKeys('CACHE_PROVIDER=redis', ['REDIS_URL']);
    }

    if (env.MAILER_PROVIDER === 'smtp') {
      requireKeys('MAILER_PROVIDER=smtp', [
        'MAILER_SMTP_HOST',
        'MAILER_SMTP_PORT',
      ]);
    }

    if (env.MAILER_PROVIDER === 'resend') {
      requireKeys('MAILER_PROVIDER=resend', ['MAILER_RESEND_API_KEY']);
    }

    if (env.STORAGE_PROVIDER === 'r2') {
      requireKeys('STORAGE_PROVIDER=r2', [
        'STORAGE_R2_ACCOUNT_ID',
        'STORAGE_R2_BUCKET',
        'STORAGE_R2_ACCESS_KEY_ID',
        'STORAGE_R2_SECRET_ACCESS_KEY',
      ]);
    }

    if (env.STORAGE_PROVIDER === 's3') {
      requireKeys('STORAGE_PROVIDER=s3', [
        'STORAGE_S3_REGION',
        'STORAGE_S3_BUCKET',
        'STORAGE_S3_ACCESS_KEY_ID',
        'STORAGE_S3_SECRET_ACCESS_KEY',
      ]);
    }

    // Produção nunca usa o que só existe para desenvolvimento: e-mail de
    // caixa descartável e disco efêmero do container.
    if (env.NODE_ENV === 'production') {
      if (env.MAILER_PROVIDER === 'ethereal') {
        ctx.addIssue({
          code: 'custom',
          path: ['MAILER_PROVIDER'],
          message: 'MAILER_PROVIDER=ethereal is not allowed in production',
        });
      }

      if (env.STORAGE_PROVIDER === 'disk') {
        ctx.addIssue({
          code: 'custom',
          path: ['STORAGE_PROVIDER'],
          message: 'STORAGE_PROVIDER=disk is not allowed in production',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/**
 * Valida e devolve o ambiente tipado. A mensagem nomeia cada chave inválida e
 * NUNCA o valor — valor de ambiente pode ser segredo.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment variables:\n${issues}`);
  }

  return result.data;
}
