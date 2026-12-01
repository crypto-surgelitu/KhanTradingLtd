'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import type { LoginState } from './login-state';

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
