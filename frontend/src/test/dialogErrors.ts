import { screen, within } from '@testing-library/react';
import { expect } from 'vitest';
import { ApiError, type FieldError } from '../api/apiClient';

/** V94: the server's 400 answer with the fields it refused. */
export function refusedFields(...errors: FieldError[]) {
  return new ApiError('Validation failed', 400, undefined, undefined, undefined, undefined, { fieldErrors: errors });
}

/** V94 (FR-94-39): the refusal is said in the window it was started in, which stays open; nothing says it behind. */
export async function expectErrorInDialog(message: string) {
  const text = await screen.findByText(message);
  expect(text.closest('[role="dialog"]')).not.toBeNull();
  expect(text.closest('[role="alert"]')).not.toBeNull();
  expect(screen.getAllByText(message)).toHaveLength(1);
  return within(text.closest<HTMLElement>('[role="dialog"]')!);
}
