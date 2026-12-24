import { afterEach, describe, expect, it, vi } from 'vitest';
import { emailBrowserId } from './emailBrowserId';

/** V93 (FR-93-27): one random key per browser, kept. */
describe('emailBrowserId', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('makes a key once and keeps it, and replaces a damaged one', () => {
    const first = emailBrowserId();
    expect(first).toMatch(/^[0-9a-f]{48}$/);
    expect(emailBrowserId()).toBe(first);
    localStorage.setItem('vms.emailSignInBrowser', 'bad key!');
    expect(emailBrowserId()).not.toBe('bad key!');
  });

  it('still answers when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(emailBrowserId()).toMatch(/^[0-9a-f]{48}$/);
  });
});
