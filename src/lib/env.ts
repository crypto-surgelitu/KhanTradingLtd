import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET_PUBLIC: z.string().min(1),
  R2_BUCKET_PRIVATE: z.string().min(1),
  R2_PUBLIC_BASE_URL: z.string().url(),
  BREVO_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().email(),
  EMAIL_REPLY_TO: z.string().email(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  TRACKER_SESSION_SECRET: z.string().min(1),
  CRON_SECRET: z.string().min(1).optional(),
  SENTRY_DSN: z.string().url().optional(),
  STITCH_API_KEY: z.string().min(1).optional(),
  // Phase 3d auth hardening. STAFF_LOGIN_PATH replaces /admin/login (the old
  // path now returns 404); it must be path-safe and must not live under
  // /admin (where it would collide with the admin gate). STAFF_GATE_PIN is
  // the pre-login PIN compared server-side by POST /api/staff-gate; unset
  // (or empty, or below 6 characters) means the gate fails closed with 503.
  // NOTE: the runtime readers use src/server/security/staff-gate.ts
  // (middleware cannot import this module); keep the rules in sync.
  STAFF_LOGIN_PATH: z
    .string()
    .regex(
      /^\/[a-z0-9-_]+(?:\/[a-z0-9-_]+)*$/,
      'STAFF_LOGIN_PATH must be a lowercase path starting with "/"'
    )
    .refine(
      (value) => value !== '/admin' && !value.startsWith('/admin/'),
      'STAFF_LOGIN_PATH must not live under /admin'
    )
    .default('/staff-access'),
  STAFF_GATE_PIN: z
    .preprocess(
      (value) =>
        typeof value === 'string' && value.trim() === '' ? undefined : value,
      z.string().min(6, 'STAFF_GATE_PIN must be at least 6 characters').max(64).optional()
    ),
});

export const env = envSchema.parse(process.env);
