import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SaveNews } from '../components/layout/SaveNews';
import { useReachBanner } from '../hooks/useReachBanner';
import { BannerProvider } from '../context/BannerContext';
import { SystemBanner } from '../components/layout/SystemBanner';
import { currentLocation, renderPage } from '../test/render';
import { STILL_SAVING_AFTER_MS } from '../utils/slowSaves';
import { apiClient, clearApiCache, onApiFailure } from './apiClient';
import { createOnce } from './createOnce';
import { ANSWER_WITHIN_MS, NoAnswerError } from './noAnswer';
import { ASK_AGAIN_MS, BACK_SHOWN_MS, resetReach } from './reach';
import { forgetSaveNumbers } from './saveNumber';

const OFFLINE = 'VMS could not be reached. Check your internet connection and try again.';
const NOT_READY = 'VMS is not ready. Wait a minute and try again.';
const SAFE = 'No answer yet. Trying again is safe: it is saved only once.';
const AWAY = 'VMS cannot be reached. Changes are not saved until it is back.';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body),
  { status, headers: { 'Content-Type': 'application/json', ...headers } });
const never = () => new Promise<Response>(() => undefined);
const gone = () => Promise.reject(new TypeError('Failed to fetch'));

let fetchMock: ReturnType<typeof vi.fn>;
const keys = () => fetchMock.mock.calls.map(([, init]) => new Headers((init as RequestInit).headers).get('Idempotency-Key'));

beforeEach(() => {
  clearApiCache();
  forgetSaveNumbers();
  resetReach();
  fetchMock = vi.fn(async () => json({ id: 7 }, 201));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  act(() => resetReach());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Clear words when a request fails (V118 FR-118-08 to FR-118-11)', () => {
  it('says that VMS could not be reached, and tells diagnostics', async () => {
    const told = vi.fn();
    const stop = onApiFailure(told);
    fetchMock.mockImplementation(gone);
    await expect(apiClient('/dreams', { token: 't' })).rejects.toThrow(OFFLINE);
    expect(told).toHaveBeenCalledWith(expect.objectContaining({ path: '/dreams', status: 0 }));
    stop();
  });

  it.each([[502], [500], [200]])('shows no web page of a gateway (%i), only that VMS is not ready', async (status) => {
    const told = vi.fn();
    const stop = onApiFailure(told);
    fetchMock.mockResolvedValue(new Response(`<html><h1>Bad Gateway</h1>${'x'.repeat(500)}</html>`, { status }));
    await expect(apiClient('/dreams', { token: 't' })).rejects.toThrow(NOT_READY);
    expect(told.mock.calls[0][0].message).toContain('Bad Gateway');
    expect(told.mock.calls[0][0].message.length).toBeLessThanOrEqual(300);
    stop();
  });

  it('keeps the sentence of VMS itself', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'A task needs a title.' }, 400));
    await expect(apiClient('/tasks', { method: 'POST', token: 't', body: '{}' })).rejects.toThrow('A task needs a title.');
  });

  it('keeps an aborted request as it is', async () => {
    fetchMock.mockRejectedValue(new DOMException('Stopped', 'AbortError'));
    await expect(apiClient('/dreams', { token: 't' })).rejects.toThrow('Stopped');
  });
});

describe('No answer within 30 seconds (V118 FR-118-15, FR-118-16)', () => {
  const waited = async (work: Promise<unknown>) => {
    const outcome = work.catch((error: unknown) => error);
    await act(() => vi.advanceTimersByTimeAsync(ANSWER_WITHIN_MS));
    return outcome;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(never);
  });

  it('says so for a page, a change and a create', async () => {
    expect(await waited(apiClient('/dreams', { token: 't' }))).toMatchObject({ kind: 'slow', message: 'This is taking long.' });
    expect(await waited(apiClient('/tasks/7', { method: 'PUT', token: 't', body: '{}' }))).toMatchObject({ message: 'No answer yet.' });
    const failure = await waited(createOnce('/tasks', 't', { title: 'A' }));
    expect(failure).toBeInstanceOf(NoAnswerError);
    expect(failure).toMatchObject({ message: SAFE });
  });

  it('leaves work with its own limit alone', async () => {
    const settled = vi.fn();
    void apiClient('/ai/answers', { method: 'POST', token: 't', body: '{}' }).then(settled, settled);
    await act(() => vi.advanceTimersByTimeAsync(ANSWER_WITHIN_MS * 2));
    expect(settled).not.toHaveBeenCalled();
  });
});

describe('A create is saved once (V118 FR-118-01 to FR-118-06)', () => {
  it('sends the same number for the same words after a lost answer, and a new one after an answer', async () => {
    fetchMock.mockImplementationOnce(gone);
    await expect(createOnce('/tasks', 't', { title: 'A' })).rejects.toThrow(OFFLINE);
    await createOnce('/tasks', 't', { title: 'A' });
    await createOnce('/tasks', 't', { title: 'A' });
    const [first, second, third] = keys();
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(third).not.toBe(first);
  });

  it('forgets the number when VMS refused, and uses the number of a form as it is', async () => {
    fetchMock.mockResolvedValueOnce(json({ detail: 'No.' }, 400));
    await expect(createOnce('/tasks', 't', { title: 'A' })).rejects.toThrow('No.');
    await createOnce('/tasks', 't', { title: 'A' });
    await createOnce('/tasks', 't', { title: 'B' }, 'of-the-form');
    const [first, second, third] = keys();
    expect(second).not.toBe(first);
    expect(third).toBe('of-the-form');
  });

  it('tells when an earlier save was found and the form had changed, with Open it', async () => {
    renderPage(<SaveNews />);
    fetchMock.mockResolvedValue(json({ id: 7 }, 201, { 'Idempotency-Saved-At': '2026-12-27T08:05:00Z', 'Idempotency-Changed': 'true' }));
    await act(async () => { await createOnce('/tasks', 't', { title: 'B' }, 'n'); });
    expect(await screen.findByText(/^This was already saved at \d\d:05\. Your later changes are not in it\.$/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Open it' }));
    expect(currentLocation()).toBe('/tasks/7');
  });

  it('says nothing when the same words were sent twice', async () => {
    renderPage(<SaveNews />);
    fetchMock.mockResolvedValue(json({ id: 7 }, 201, { 'Idempotency-Saved-At': '2026-12-27T08:05:00Z', 'Idempotency-Changed': 'false' }));
    await act(async () => { await createOnce('/tasks', 't', { title: 'A' }, 'n'); });
    expect(screen.queryByText(/already saved/)).not.toBeInTheDocument();
  });
});

describe('Still saving, and VMS away (V118 FR-118-14, FR-118-17)', () => {
  it('says Still saving… after five seconds for a control without its own line', async () => {
    vi.useFakeTimers();
    let answer: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => { answer = resolve; }));
    renderPage(<SaveNews />);
    const save = apiClient('/tasks/7', { method: 'PUT', token: 't', body: '{}' });
    await act(() => vi.advanceTimersByTimeAsync(STILL_SAVING_AFTER_MS - 100));
    expect(screen.queryByText('Still saving…')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByText('Still saving…')).toHaveAttribute('role', 'status');
    await act(async () => { answer(json({ id: 7 })); await save; });
    expect(screen.queryByText('Still saving…')).not.toBeInTheDocument();
  });

  function Top() {
    useReachBanner();
    return <SystemBanner />;
  }

  it('says that VMS is away after two requests, asks without a token, and says when it is back', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(gone);
    renderPage(<BannerProvider><Top /></BannerProvider>);
    await act(async () => { await apiClient('/dreams', { token: 't' }).catch(() => undefined); });
    expect(screen.queryByText(AWAY)).not.toBeInTheDocument();
    await act(async () => { await apiClient('/goals', { token: 't' }).catch(() => undefined); });
    expect(screen.getByText(AWAY)).toBeInTheDocument();

    fetchMock.mockClear();
    fetchMock.mockResolvedValue(json({ status: 'UP' }));
    await act(() => vi.advanceTimersByTimeAsync(ASK_AGAIN_MS));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toMatch(/\/api\/health$/);
    expect(init).toMatchObject({ credentials: 'omit' });
    expect(init.headers).toBeUndefined();
    expect(screen.getByText('You are connected again.')).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(BACK_SHOWN_MS));
    expect(screen.queryByText('You are connected again.')).not.toBeInTheDocument();
    fetchMock.mockClear();
    await act(() => vi.advanceTimersByTimeAsync(ASK_AGAIN_MS * 2));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks nothing while the page is out of view', async () => {
    vi.useFakeTimers();
    const seen = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fetchMock.mockImplementation(gone);
    render(<p />);
    await act(async () => { for (const path of ['/a', '/b']) await apiClient(path).catch(() => undefined); });
    fetchMock.mockClear();
    await act(() => vi.advanceTimersByTimeAsync(ASK_AGAIN_MS * 4));
    expect(fetchMock).not.toHaveBeenCalled();
    seen.mockReturnValue('visible');
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    seen.mockRestore();
  });
});
