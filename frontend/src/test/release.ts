import { vi } from 'vitest';
import { browser, resetRelease } from '../utils/release';

/** V100: a tab that runs build "old", with reloads counted instead of done. */
export function openTab(sinceLastCheck = 0) {
  sessionStorage.clear();
  resetRelease(sinceLastCheck);
  document.querySelector('meta[name="vms-build"]')?.remove();
  const meta = document.createElement('meta');
  meta.name = 'vms-build';
  meta.content = 'old';
  document.head.append(meta);
  return vi.spyOn(browser, 'reload').mockImplementation(() => undefined);
}

/** What /version.json answers: a build name, 'offline', or any other text as the file. */
export function releasedBuild(answer: { build: string } | { text: string } | 'offline') {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    if (answer === 'offline') throw new TypeError('Failed to fetch');
    return new Response('build' in answer ? JSON.stringify({ version: '8.0.0', build: answer.build }) : answer.text);
  });
}

/** The page as it is after a reload in the same tab: what sessionStorage holds stays. */
export function afterReload() {
  resetRelease();
}
