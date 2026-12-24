import { screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { ApiError, clearApiCache, type FieldError } from '../api/apiClient';
import { pageOf } from './apiMocks';

/** V94: the server's 400 answer with the fields it refused. */
export function refusedFields(...errors: FieldError[]) {
  return new ApiError('Validation failed', 400, undefined, undefined, undefined, undefined, { fieldErrors: errors });
}

/** The messages of kind "alert" that say this, wherever they are. */
export function alertsSaying(message: string) {
  return screen.queryAllByRole('alert', { hidden: true }).filter((alert) => alert.textContent?.includes(message));
}

/** V94 (FR-94-39): the refusal is said in the window it was started in, which stays open; nothing says it behind. */
export async function expectErrorInDialog(message: string) {
  await waitFor(() => expect(alertsSaying(message)).toHaveLength(1));
  const dialog = alertsSaying(message)[0].closest<HTMLElement>('[role="dialog"]');
  expect(dialog).not.toBeNull();
  return within(dialog!);
}

function answer(body: unknown, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

/**
 * V94 (FR-94-40): replaces only the network, so a refusal is read the way the
 * app reads the server's own answer. `records` is what each GET path answers;
 * other paths answer an empty list. Every change is refused while `refuse` is
 * in force. Undo it with `vi.unstubAllGlobals()`.
 */
export function serve(records: Record<string, unknown>) {
  clearApiCache();
  let refusal: { status: number; body: unknown } | 'offline' | null = null;
  const sent = vi.fn<(method: string, path: string) => void>();
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(String(input), 'http://localhost');
    const path = pathname.replace(/^\/api\/(v1\/)?/, '');
    const method = init?.method ?? 'GET';
    if (method === 'GET' || path === 'client-errors') {
      const body = path in records ? records[path] : [];
      return Promise.resolve(answer(searchParams.has('size') && Array.isArray(body) ? pageOf(body) : body));
    }
    sent(method, path);
    if (refusal === 'offline') return Promise.reject(new TypeError('Failed to fetch'));
    return Promise.resolve(refusal ? answer(refusal.body, refusal.status) : answer(records[`${method} ${path}`] ?? { id: 1 }));
  }));
  return {
    sent,
    refuse: (detail: string, status = 409, errors?: FieldError[]) => { refusal = { status, body: { detail, errors } }; },
    goOffline: () => { refusal = 'offline'; },
    accept: () => { refusal = null; },
  };
}
