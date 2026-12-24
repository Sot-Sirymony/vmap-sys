import { tr } from './i18n/translate';
import { browser } from './utils/release';

/**
 * V100 (FR-100-05): shown when the app's own files cannot be loaded, so not
 * even React may be there. Part of the first file; needs no other one.
 */
export function showStartProblem(root: HTMLElement) {
  const offline = navigator.onLine === false;
  const page = document.createElement('main');
  page.className = 'app-problem';
  page.setAttribute('role', 'alert');
  const title = document.createElement('h1');
  title.textContent = tr('Vision Map could not be shown');
  const text = document.createElement('p');
  text.textContent = offline
    ? tr('You are offline. This page opens when the connection is back.')
    : tr('The connection was lost. Your saved work is safe.');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = tr('Reload');
  button.addEventListener('click', () => browser.reload());
  page.append(title, text, button);
  root.replaceChildren(page);
  // Once, when the connection comes back; a page that opens and fails again waits for the next time.
  window.addEventListener('online', () => browser.reload(), { once: true });
}
