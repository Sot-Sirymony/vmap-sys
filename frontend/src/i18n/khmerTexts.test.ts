import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const files = vi.hoisted(() => ({ rest: vi.fn<() => Record<string, string>>() }));
vi.mock('virtual:km-start', () => ({ texts: { 'Sign in': 'ចូល' } }));
vi.mock('virtual:km-pages', () => ({ texts: { 'Sign in': 'ចូល', Today: 'ថ្ងៃនេះ' } }));
vi.mock('virtual:km-often', () => ({ texts: {} }));
vi.mock('virtual:km-rest', () => ({ get texts() { return files.rest(); } }));

/** The Khmer texts arrive in parts: the first page's first, the others while it is in use. */
describe('khmerTexts', () => {
  let khmer: typeof import('./khmerTexts');
  let afterTexts: typeof import('./afterTexts').afterTexts;
  let setLanguage: typeof import('./translate').setCurrentLanguage;
  beforeEach(async () => {
    vi.resetModules();
    files.rest.mockReset().mockReturnValue({ Reviews: 'ការពិនិត្យឡើងវិញ' });
    khmer = await import('./khmerTexts');
    ({ afterTexts } = await import('./afterTexts'));
    ({ setCurrentLanguage: setLanguage } = await import('./translate'));
  });
  afterEach(() => setLanguage('en'));

  it('the sign-in page gets its own few texts, a signed-in person those of the first pages', async () => {
    await khmer.loadFirstKhmer(false);
    expect(khmer.khmerFor('Sign in')).toBe('ចូល');
    expect(khmer.khmerFor('Today')).toBeUndefined();
    await khmer.loadFirstKhmer(true);
    expect(khmer.khmerFor('Today')).toBe('ថ្ងៃនេះ');
    expect(khmer.khmerFor('Reviews')).toBeUndefined();
  });

  it('calls back once when a text arrives that was already shown in English', async () => {
    const drawAgain = vi.fn();
    const stop = khmer.onLateKhmer(drawAgain);
    await khmer.loadFirstKhmer(true);
    khmer.khmerFor('My own dream');
    expect(drawAgain).not.toHaveBeenCalled();
    khmer.khmerFor('Reviews');
    await khmer.loadKhmerTexts();
    expect(drawAgain).toHaveBeenCalledTimes(1);
    expect(khmer.khmerFor('Reviews')).toBe('ការពិនិត្យឡើងវិញ');
    stop();
  });

  it('a part that failed is asked for again', async () => {
    files.rest.mockImplementationOnce(() => { throw new Error('gone'); });
    await expect(khmer.loadKhmerTexts()).rejects.toThrow('gone');
    await khmer.loadKhmerTexts();
    expect(khmer.khmerFor('Reviews')).toBe('ការពិនិត្យឡើងវិញ');
  });

  it('in Khmer a page waits for every text, and one of the first pages only for the first', async () => {
    setLanguage('km');
    await expect(afterTexts(async () => khmer.khmerFor('Today'), true)).resolves.toBe('ថ្ងៃនេះ');
    expect(files.rest).not.toHaveBeenCalled();
    await expect(afterTexts(async () => khmer.khmerFor('Reviews'))).resolves.toBe('ការពិនិត្យឡើងវិញ');
  });

  it('in English a page waits for nothing', async () => {
    await afterTexts(async () => undefined);
    expect(files.rest).not.toHaveBeenCalled();
    expect(khmer.khmerFor('Today')).toBeUndefined();
  });
});
