import 'server-only';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { staffLoginPath } from '@/server/security/staff-gate';

// Role vocabulary shared by the middleware, the admin page guard and the
// feature-level admin queries: DESIGN.md Section 7.4 plus the seeded 'ADMIN'
// value. Consolidation into one exported constant is still pending (see
// docs/TASKS.md); the values here must stay in sync with
// src/lib/supabase/middleware.ts and src/app/(admin)/admin/_auth.ts.
//
// SECURITY: roles are read from `app_metadata`, NEVER `user_metadata`.
// `user_metadata` is writable by the signed-in user, so trusting it would let
// any authenticated account promote itself to owner (AGENTS.md Section 8:
// never trust client-side role checks).
export type Role = 'ADMIN' | 'owner' | 'manager' | 'accounts' | 'sales';

export const STAFF_ROLES: readonly Role[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
  'sales',
];

/** Roles allowed to see costing, payments and financing (DESIGN.md 7.4). */
export const FINANCE_ROLES: readonly Role[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
];

function readRole(appMetadata: unknown): string | null {
  if (typeof appMetadata !== 'object' || appMetadata === null) return null;

  const role = (appMetadata as Record<string, unknown>).role;
  return typeof role === 'string' ? role : null;
}

function isAllowed(role: string | null, allowed: readonly Role[]): boolean {
  if (role === null) return false;
  return (allowed as readonly string[]).includes(role);
}

/**
 * Requires a signed-in user. Unauthenticated callers are sent to the hidden
 * staff login path, never to the decommissioned `/admin/login` (Phase 3d).
 * `redirect()` throws, so this is only for pages and actions.
 */
export async function requireAuth() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect(staffLoginPath());
  }

  return user;
}

/**
 * Requires a signed-in user carrying one of `roles`. Throws on refusal, which
 * surfaces as the route's error boundary. Prefer `checkStaff` in code that
 * must return a typed `ActionResult` instead of throwing.
 */
export async function requireRole(roles: readonly Role[]) {
  const user = await requireAuth();
  const role = readRole(user.app_metadata);

  if (!isAllowed(role, roles)) {
    throw new Error('UNAUTHORIZED');
  }

  return user;
}

/**
 * Non-throwing staff check for queries and server actions that return an
 * `ActionResult` (AGENTS.md Section 7: never throw raw errors at the UI).
 * Also usable from React Server Components, where `redirect()` is not wanted.
 *
 * `roles` is deliberately required: a default of "every staff role" means a
 * future finance query that forgets `FINANCE_ROLES` would silently hand
 * costing and profit to sales (DESIGN.md Section 7.4). Callers must name the
 * roles they accept.
 */
export async function checkStaff(
  roles: readonly Role[],
): Promise<
  | { ok: true; userId: string }
  | { ok: false; error: { code: 'UNAUTHORIZED'; message: string } }
> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = readRole(user?.app_metadata);

  if (!user || !isAllowed(role, roles)) {
    return {
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'You do not have permission to view this data.',
      },
    };
  }

  return { ok: true, userId: user.id };
}
