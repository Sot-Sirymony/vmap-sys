import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportExcelWorkbook } from './excelApi';

describe('exportExcelWorkbook', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('gives up with a clear message when the export takes too long', async () => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    await expect(exportExcelWorkbook('token', 20)).rejects.toThrow('The export is taking too long. Please try again in a minute.');
  });

  it('passes on a network failure that is not the time limit', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(exportExcelWorkbook('token', 10_000)).rejects.toThrow('VMS could not be reached. Check your internet connection and try again.');
  });

  it('returns the workbook and reports a failed status', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('xlsx', { status: 200 }))));
    expect(await (await exportExcelWorkbook('token')).text()).toBe('xlsx');
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('nope', { status: 500 }))));
    await expect(exportExcelWorkbook('token')).rejects.toThrow('Export failed with status 500');
  });
});
