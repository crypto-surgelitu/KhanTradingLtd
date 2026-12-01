// Creates the first admin user for local/dev use, bypassing email confirmation.
// Run: node --env-file=.env.local src/scripts/seed-admin.ts
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local,
// plus SEED_ADMIN_PASSWORD (there is deliberately NO default password:
// a known default credential would be an internet-facing admin).
// The service role key is server-only: never put it in a NEXT_PUBLIC_ variable.

import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@khanstrading.co.ke';
const password = process.env.SEED_ADMIN_PASSWORD;

if (!url || !serviceRoleKey) {
  console.error(
    'Missing env vars. Run: node --env-file=.env.local src/scripts/seed-admin.ts\n' +
      'Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_ADMIN_PASSWORD',
  );
  process.exit(1);
}

if (!password || password.length < 10) {
  console.error(
    'SEED_ADMIN_PASSWORD is required and must be at least 10 characters.\n' +
      'Example: SEED_ADMIN_PASSWORD="..." node --env-file=.env.local src/scripts/seed-admin.ts\n' +
      'Store it in .env.local and change it after first login.',
  );
  process.exit(1);
}

const adminClient = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    // app_metadata is the service-controlled location: end users cannot
    // edit it via auth.updateUser() the way they can user_metadata.
    app_metadata: { role: 'ADMIN' },
  });

  if (error) {
    if (
      error.code === 'email_exists' ||
      /already.*(registered|exists)/i.test(error.message)
    ) {
      console.log('Admin user already exists; nothing to do.');
      process.exit(0);
    }
    console.error('Failed to create admin user:', error.message);
    process.exit(1);
  }

  console.log('Admin user created:', data.user?.email);
}

void main();
