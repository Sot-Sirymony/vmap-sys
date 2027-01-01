import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getAiStatus } from './aiApi';
import { API_BASE_URL, clearApiCache } from './apiClient';
import { getGrowthSettings, saveGrowthSettings } from './growthApi';
import { getNavAttention, getSidebarChoices } from './navApi';
import { askTogether } from './pageStart';

const ALL = { sidebar: { pinned: ['/goals'] }, attention: { today: 3 }, growthSettings: { hideWisdom: true }, ai: { available: true } };
let answers: Record<string, () => Response>;
const asked = () => vi.mocked(fetch).mock.calls.map(([url]) => String(url).replace(API_BASE_URL, ''));
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  answers = { '/page-start': () => json(ALL) };
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (answers[url.replace(API_BASE_URL, '')] ?? (() => json({ own: true })))()));
  clearApiCache();
  askTogether(true);
});

afterEach(() => {
  askTogether(false);
  clearApiCache();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('asks once for all the parts', async () => {
  expect(await Promise.all([getSidebarChoices('t'), getNavAttention('t'), getGrowthSettings('t'), getAiStatus('t')]))
    .toEqual([ALL.sidebar, ALL.attention, ALL.growthSettings, ALL.ai]);
  expect(asked()).toEqual(['/page-start']);
});

it('asks for a part alone when it is wanted again', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await getNavAttention('t');
  vi.setSystemTime(Date.now() + 31_000);
  expect(await getNavAttention('t')).toEqual({ own: true });
  expect(await getGrowthSettings('t')).toEqual({ own: true });
  expect(asked()).toEqual(['/page-start', '/nav/attention', '/growth/settings']);
});

it.each([
  ['refused', () => json({ code: 'BEHAVIOUR_CHECK_REQUIRED' }, 403)],
  ['broken', () => new Response('<html>', { status: 200 })],
  ['without the part', () => json({})],
  ['not reached', () => { throw new TypeError('Failed to fetch'); }],
])('asks each part by itself when the shared answer is %s', async (_name, answer) => {
  answers['/page-start'] = answer;
  expect(await Promise.all([getNavAttention('t'), getGrowthSettings('t')])).toEqual([{ own: true }, { own: true }]);
  expect(asked()).toEqual(['/page-start', '/nav/attention', '/growth/settings']);
});

it('gives out nothing from before a save', async () => {
  await getNavAttention('t');
  await saveGrowthSettings('t', { hideWisdom: false });
  expect(await getGrowthSettings('t')).toEqual({ own: true });
});

it('never gives one person the answer of another', async () => {
  await getNavAttention('t');
  answers['/page-start'] = () => json({ growthSettings: { hideWisdom: false } });
  expect(await getGrowthSettings('other')).toEqual({ hideWisdom: false });
  expect(asked()).toEqual(['/page-start', '/page-start']);
});
