import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { staffLoginPath } from '@/server/security/staff-gate';

// Server-side defence in depth behind the middleware gate (AGENTS.md Section 8:
// middleware alone is never enough). Role vocabulary is pending an owner
// ruling (docs/DECISIONS.md 2026-12-01); both the seed value and the
// DESIGN.md Section 7.4 vocabulary are accepted here.

const STAFF_ROLES: readonly string[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
  'sales',
];

// Finance-sensitive screens: costing and payments stay invisible to sales
// (DESIGN.md Section 7.4).
const FINANCE_ROLES: readonly string[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
];

async function requireRole(allowed: readonly string[]) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = user?.app_metadata?.role;

  if (!user || typeof role !== 'string' || !allowed.includes(role)) {
    redirect(staffLoginPath());
  }

  return user;
}

export async function requireStaff() {
  return requireRole(STAFF_ROLES);
}

export async function requireFinanceStaff() {
  return requireRole(FINANCE_ROLES);
}