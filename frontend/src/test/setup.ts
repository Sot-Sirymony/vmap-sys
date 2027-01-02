import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach } from 'vitest';
import { resetReach } from '../api/reach';
import { forgetKeptLists } from '../hooks/useKeptList';
import { loadKhmerTexts } from '../i18n/khmerTexts';

/** The real one, also when a test left fake timers on. */
const later = globalThis.setTimeout;

// V100: the app waits for these only when the language is Khmer; tests change the language as they go.
await loadKhmerTexts();

/**
 * There is no server in these tests. A request nobody answers for a test fails at once, as it did before after a moment:
 * a real one could be refused only after the test file had ended, and failed the whole run although every test passed.
 */
globalThis.fetch = () => Promise.reject(new TypeError('fetch failed: this request has no answer in the test'));

afterEach(() => {
  cleanup();
  // Otherwise the question "is VMS back?" goes on after the page is gone.
  resetReach();
  // V158: a list kept by one test is not the next one's.
  forgetKeptLists();
});

// What the last test started and nobody waits for ends here, while there still is a page.
afterAll(() => new Promise<void>((done) => { later(done, 0); }));
