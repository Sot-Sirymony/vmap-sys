import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { loadKhmerTexts } from '../i18n/khmerTexts';

// V100: the app waits for these only when the language is Khmer; tests change the language as they go.
await loadKhmerTexts();

afterEach(() => {
  cleanup();
});
