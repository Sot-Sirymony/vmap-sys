import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadFirstKhmer, loadKhmerTexts } from './i18n/khmerTexts';
import { currentLanguage, khmerCouldNotLoad, setCurrentLanguage } from './i18n/translate';
import { startApp } from './start';
import { startUp } from './startUp';
import { browser } from './utils/release';
import { SESSION_KEY } from './utils/sessionKey';

vi.mock('./start', () => ({ startApp: vi.fn() }));
vi.mock('./i18n/khmerTexts', async (original) => ({ ...await original<typeof import('./i18n/khmerTexts')>(), loadFirstKhmer: vi.fn(async () => undefined), loadKhmerTexts: vi.fn(async () => undefined) }));
const frameAsked = vi.hoisted(() => vi.fn());
vi.mock('./components/layout/AppFrame', () => {
  frameAsked();
  return { AppFrame: () => null };
});

/** V100 (FR-100-05, FR-100-12 to FR-100-14): the order in which the first file loads the rest. */
describe('startUp', () => {
  let root: HTMLElement;
  beforeEach(() => {
    vi.clearAllMocks();
    root = document.createElement('div');
  });
  afterEach(() => {
    setCurrentLanguage('en');
    // Uses up the one reload a problem page of an earlier test still waits for.
    vi.spyOn(browser, 'reload').mockImplementation(() => undefined);
    window.dispatchEvent(new Event('online'));
    vi.restoreAllMocks();
  });

  it('in English the Khmer texts are never asked for', async () => {
    await startUp(root);
    expect(loadFirstKhmer).not.toHaveBeenCalled();
    expect(loadKhmerTexts).not.toHaveBeenCalled();
    expect(startApp).toHaveBeenCalledWith(root);
  });

  it('asks for the menu and top bar together with the app, but only where somebody was signed in', async () => {
    await startUp(root);
    await vi.dynamicImportSettled();
    expect(frameAsked).not.toHaveBeenCalled();
    sessionStorage.setItem(SESSION_KEY, '{}');
    await startUp(root);
    await vi.dynamicImportSettled();
    expect(frameAsked).toHaveBeenCalledTimes(1);
    expect(startApp).toHaveBeenCalledTimes(2);
    sessionStorage.removeItem(SESSION_KEY);
  });

  it('in Khmer the app waits for the texts of its first page', async () => {
    setCurrentLanguage('km');
    let arrive: () => void = () => undefined;
    vi.mocked(loadFirstKhmer).mockReturnValueOnce(new Promise((resolve) => { arrive = () => resolve(); }));
    const started = startUp(root);
    await Promise.resolve();
    expect(startApp).not.toHaveBeenCalled();
    expect(document.documentElement.lang).toBe('km');
    arrive();
    await started;
    expect(startApp).toHaveBeenCalledTimes(1);
    expect(khmerCouldNotLoad()).toBe(false);
  });

  it('the other Khmer texts come once the first page is open, and a failure there is no problem', async () => {
    vi.useFakeTimers();
    try {
      setCurrentLanguage('km');
      vi.mocked(loadKhmerTexts).mockRejectedValueOnce(new Error('gone'));
      await startUp(root);
      expect(loadKhmerTexts).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(3000);
      expect(loadKhmerTexts).toHaveBeenCalledTimes(1);
      expect(khmerCouldNotLoad()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('without the Khmer texts it opens in English and remembers why', async () => {
    setCurrentLanguage('km');
    vi.mocked(loadFirstKhmer).mockRejectedValueOnce(new Error('gone'));
    await startUp(root);
    expect(startApp).toHaveBeenCalledTimes(1);
    expect(currentLanguage()).toBe('en');
    expect(khmerCouldNotLoad()).toBe(true);
  });

  it('when the app cannot be loaded, a simple page with Reload is left', async () => {
    vi.mocked(startApp).mockImplementationOnce(() => { throw new Error('gone'); });
    const reload = vi.spyOn(browser, 'reload').mockImplementation(() => undefined);
    await startUp(root);
    expect(root.querySelector('h1')).toHaveTextContent('Vision Map could not be shown');
    expect(root).toHaveTextContent('The connection was lost. Your saved work is safe.');
    root.querySelector('button')!.click();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('offline it says so, in Khmer too, and reloads once when the connection is back', async () => {
    setCurrentLanguage('km');
    vi.mocked(startApp).mockImplementationOnce(() => { throw new Error('gone'); });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const reload = vi.spyOn(browser, 'reload').mockImplementation(() => undefined);
    await startUp(root);
    expect(root).toHaveTextContent('អ្នកគ្មានអ៊ីនធឺណិតទេ។');
    window.dispatchEvent(new Event('online'));
    window.dispatchEvent(new Event('online'));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
