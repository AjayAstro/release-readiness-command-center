/**
 * Shared form action result type. Kept in a plain module because a "use server"
 * file may only export async functions, not values like the idle state below.
 */
export interface FormState {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
}

export const idleFormState: FormState = { ok: false };
