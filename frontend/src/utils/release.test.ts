import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { afterReload, openTab, releasedBuild } from '../test/release';
import { askRelease, askReleaseIfDue, CHECK_EVERY_MS, reloadForNewBuild, reloadForPage, reloadNow, routeOf, runningBuild, waitingBuild } from './release';
import { claimUnsaved } from './unsavedWork';

/** V100 (FR-100-08 to FR-100-11): knowing about a new release, and never reloading in a circle. */
describe('release', () => {
  let reload: MockInstance;
  beforeEach(() => { reload = openTab(); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('knows a newer build from the version file, asked for without any stored copy', async () => {
    const fetched = releasedBuild({ build: 'new' });
    expect(await askRelease()).toBe('newer');
    expect(waitingBuild()).toBe('new');
    expect(fetched).toHaveBeenCalledWith('/version.json', expect.objectContaining({ cache: 'no-store', credentials: 'omit' }));
  });

  it('tells the same build, a missing file and no connection apart', async () => {
    releasedBuild({ build: 'old' });
    expect(await askRelease()).toBe('same');
    // A host that answers every address with index.html.
    releasedBuild({ text: '<!doctype html>' });
    expect(await askRelease()).toBe('unknown');
    releasedBuild({ text: '{}' });
    expect(await askRelease()).toBe('unknown');
    releasedBuild('offline');
    expect(await askRelease()).toBe('unreachable');
    expect(waitingBuild()).toBeNull();
  });

  it('never sees a new release in development, where builds have no name', async () => {
    document.querySelector('meta[name="vms-build"]')?.remove();
    releasedBuild({ build: 'new' });
    expect(runningBuild()).toBeNull();
    expect(await askRelease()).toBe('unknown');
  });

  it('asks only when the last check is a while ago', async () => {
    const fetched = releasedBuild({ build: 'new' });
    await askReleaseIfDue();
    expect(fetched).not.toHaveBeenCalled();
    openTab(CHECK_EVERY_MS);
    await askReleaseIfDue();
    await askReleaseIfDue();
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it('reloads for a page once, however often its file stays missing (FR-100-11)', () => {
    expect(reloadForPage('/goals/12')).toBe(true);
    for (let round = 0; round < 5; round += 1) {
      afterReload();
      expect(reloadForPage('/goals/13')).toBe(false);
    }
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reloadForPage('/steps')).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('reloads for a build once, when the browser keeps getting the old one', async () => {
    releasedBuild({ build: 'new' });
    expect(reloadForNewBuild('/goals')).toBe(false);
    await askRelease();
    expect(reloadForNewBuild('/goals')).toBe(true);
    for (const page of ['/goals', '/steps', '/tasks']) {
      afterReload();
      await askRelease();
      expect(reloadForNewBuild(page)).toBe(false);
    }
    // The page that was already reloaded for the build is not reloaded again for its file.
    expect(reloadForPage('/goals')).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('starts only one reload at a time', () => {
    expect(reloadForPage('/goals')).toBe(true);
    expect(reloadForPage('/steps')).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads by itself while something is not saved (BR-100-2)', async () => {
    releasedBuild({ build: 'new' });
    await askRelease();
    const end = claimUnsaved(() => true);
    expect(reloadForPage('/goals')).toBe(false);
    expect(reloadForNewBuild('/goals')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    end();
    expect(reloadForNewBuild('/goals')).toBe(true);
  });

  it('does not reload by itself when it cannot remember that it did', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('refused'); });
    expect(reloadForPage('/goals')).toBe(false);
    write.mockRestore();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('refused'); });
    expect(reloadForPage('/goals')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    reloadNow();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('names a page without record numbers or link tokens', () => {
    expect(routeOf('/goals/12')).toBe('/goals/:id');
    expect(routeOf('/shared/abcdefghijklmnopqrstuvwxyz0123')).toBe('/shared/:token');
  });
});
