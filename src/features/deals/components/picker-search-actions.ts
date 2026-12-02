'use server';

import { searchVehicles } from '@/features/admin/queries';
import { searchCustomers } from '@/features/customers/queries';
import type { PickerOption } from '@/components/shared/search-picker';

// Client-callable wrappers for the Phase B3 picker search queries. The
// queries live in `server-only` modules, so the client pickers reach them
// through these thin server actions (the login-actions.ts precedent). Both
// delegate straight through — every guard and honest-empty fallback stays in
// the backend contracts (AGENTS.md Section 8).

export async function searchCustomerOptions(
  query: string,
): Promise<PickerOption[]> {
  return searchCustomers(query);
}

export async function searchVehicleOptions(
  query: string,
): Promise<PickerOption[]> {
  return searchVehicles(query);
}
