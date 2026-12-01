'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { staffLoginPath } from '@/server/security/staff-gate';
import type { LoginState } from './login-state';

// Role vocabulary: keep in sync with src/app/(admin)/admin/_auth.ts and
// src/lib/supabase/middleware.ts (consolidation is pending a backend ruling —
// see docs/TASKS.md NEEDS-BACKEND entries).
const STAFF_ROLES: readonly string[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
  'sales',
];

/** True when a signed-in user carries a staff role: the staff access page
 * uses this to skip the credential form for an already-authenticated staff
 * member instead of asking them to sign in twice. */
export async function isStaffAuthenticated(): Promise<boolean> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = user?.app_metadata?.role;
  return Boolean(user) && typeof role === 'string' && STAFF_ROLES.includes(role);
}

/** Clears the Supabase session server-side, then returns to the staff access
 * page. A plain link cannot do this: the session cookie would survive. */
export async function signOutAction(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect(staffLoginPath());
}

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(200),
});

export async function signInAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Enter a valid staff email address and password.',
      },
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // One generic message for every failure mode (including wrong email,
    // wrong password and unconfirmed email): never reveal whether an
    // account exists. The Supabase error code stays server-side only.
    return {
      ok: false,
      error: {
        code: 'AUTH_FAILED',
        message: 'Invalid email or password. Please try again.',
      },
    };
  }

  redirect('/admin/dashboard');
}
