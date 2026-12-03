'use server';

import { createClient } from '@/lib/supabase/server';

// Thin server action exposing the visitor's auth state to server components'
// client leaves' pages that must distinguish "log in to see X" from "no data
// yet". Same pattern as login-actions.ts: the Supabase session is read
// server-side and only a boolean leaves (no identifiers cross the boundary).

export async function isVisitorAuthenticated(): Promise<boolean> {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  return !error && Boolean(user);
}
