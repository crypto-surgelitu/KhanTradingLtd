// Shared login state shapes. Kept OUTSIDE actions.ts on purpose:
// 'use server' modules may only export async functions.

export type LoginState =
  | { ok: true }
  | { ok: false; error: { code: string; message: string } };

export const initialLoginState: LoginState = { ok: true };
