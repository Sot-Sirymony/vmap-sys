import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveAccountTimeZone } from '../api/accountApi';
import { TimeZonePicker } from '../components/common/TimeZonePicker';
import { TimeZoneNotice } from '../components/today/TimeZoneNotice';
import { ToastProvider } from '../context/ToastContext';
import { useFirstZone } from '../hooks/usePersonZone';
import { browserZone, dayOfMoment, localDateIso, personNow, personZone, setPersonZone } from './localDate';
import { allZones, keptZones, sameTime, zoneCity, zoneTime } from './timeZones';

vi.mock('../api/accountApi', () => ({ saveAccountTimeZone: vi.fn() }));

/** A zone that shows another time than this machine's all year. */
const FAR = browserZone() === 'Asia/Tokyo' ? 'Pacific/Honolulu' : 'Asia/Tokyo';

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.mocked(saveAccountTimeZone).mockImplementation((_token, timeZone) => Promise.resolve({ timeZone }));
});
afterEach(() => {
  act(() => setPersonZone(null));
  vi.useRealTimers();
});

describe("The person's own day (V111, FR-111-01)", () => {
  it.each([
    ['Asia/Phnom_Penh', '2027-01-06', '01:30'],
    ['America/Los_Angeles', '2027-01-05', '10:30'],
    ['Pacific/Kiritimati', '2027-01-06', '08:30'],
  ])('in %s it is %s, %s', (zone, day, time) => {
    vi.useFakeTimers({ now: new Date('2027-01-05T18:30:00Z') });
    setPersonZone(zone);
    expect(localDateIso()).toBe(day);
    expect(dayOfMoment('2027-01-05T18:30:00Z')).toBe(day);
    expect(zoneTime(zone)).toBe(time);
  });

  it('follows the browser with no zone, an own zone, or a zone it does not know', () => {
    const now = new Date('2027-01-05T18:30:00Z');
    expect(personNow(now)).toBe(now);
    setPersonZone(browserZone());
    expect(personNow(now)).toBe(now);
    setPersonZone('Moon/Base');
    expect(personNow(now)).toBe(now);
  });

  it('asks the browser for its zone once, not once per row, and again after a second', () => {
    vi.useFakeTimers({ now: new Date('2027-01-05T18:30:00Z') });
    setPersonZone(FAR);
    localDateIso();
    vi.advanceTimersByTime(1000);
    const asked = vi.spyOn(Intl, 'DateTimeFormat');
    const days = Array.from({ length: 600 }, () => localDateIso());
    expect(new Set(days).size).toBe(1);
    expect(asked).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1000);
    localDateIso();
    expect(asked).toHaveBeenCalledTimes(2);
    asked.mockRestore();
  });

  it('moves to another zone at once', () => {
    const moment = new Date('2027-01-05T18:30:00Z');
    setPersonZone('Asia/Tokyo');
    expect(localDateIso(personNow(moment))).toBe('2027-01-06');
    setPersonZone('Pacific/Honolulu');
    expect(localDateIso(personNow(moment))).toBe('2027-01-05');
  });

  it('names zones by their city and compares them by their clock', () => {
    expect(zoneCity('Asia/Phnom_Penh')).toBe('Phnom Penh');
    expect(sameTime('Asia/Phnom_Penh', 'Asia/Bangkok')).toBe(true);
    expect(sameTime('Asia/Phnom_Penh', 'Asia/Tokyo')).toBe(false);
    expect(allZones('My/Zone', '')).toEqual(expect.arrayContaining(['UTC', 'My/Zone']));
  });

  it('forgives a broken list of kept zones', () => {
    localStorage.setItem('vms.timeZone.kept.1', '{');
    expect(keptZones(1)).toEqual([]);
  });
});

describe('The first zone comes from the browser (V111, FR-111-02)', () => {
  it('saves it once, and never over a saved one', async () => {
    const { result, rerender } = renderHook(({ token }: { token: string | null }) => useFirstZone(token, false), { initialProps: { token: null as string | null } });
    expect(result.current).toBe(false);
    rerender({ token: 'token' });
    expect(result.current).toBe(true);
    await waitFor(() => expect(personZone()).toBe(browserZone()));
    expect(result.current).toBe(false);
    expect(saveAccountTimeZone).toHaveBeenCalledExactlyOnceWith('token', browserZone(), true);
  });

  it('opens the pages all the same when it cannot be saved', async () => {
    vi.mocked(saveAccountTimeZone).mockRejectedValue(new Error('down'));
    const { result } = renderHook(() => useFirstZone('token', false));
    await waitFor(() => expect(result.current).toBe(false));
    expect(personZone()).toBeNull();
    expect(saveAccountTimeZone).toHaveBeenCalledTimes(1);
  });
});

describe('The line on a trip (V111, FR-111-03)', () => {
  const notice = () => render(<ToastProvider><TimeZoneNotice token="token" userId={1} /></ToastProvider>);

  it('says nothing on the same time', () => {
    act(() => setPersonZone(browserZone()));
    notice();
    expect(screen.queryByTestId('time-zone-notice')).not.toBeInTheDocument();
  });

  it('changes the days only on a press, with Undo', async () => {
    act(() => setPersonZone(FAR));
    notice();
    const here = zoneCity(browserZone());
    expect(screen.getByTestId('time-zone-notice')).toHaveTextContent(`Your device is on ${here} time. Your days follow ${zoneCity(FAR)}.`);
    expect(saveAccountTimeZone).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: `Use ${here} time` }));
    expect(await screen.findByText('Your days and reminders now follow this time.')).toBeInTheDocument();
    expect(screen.queryByTestId('time-zone-notice')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(personZone()).toBe(FAR));
  });

  it('does not ask again for a zone that was kept, and shows a refusal', async () => {
    act(() => setPersonZone(FAR));
    vi.mocked(saveAccountTimeZone).mockRejectedValueOnce(new Error('Server busy'));
    const { unmount } = notice();
    await userEvent.click(screen.getByRole('button', { name: /^Use / }));
    expect(await screen.findByText('Server busy')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByTestId('time-zone-notice')).not.toBeInTheDocument();
    unmount();
    notice();
    expect(screen.queryByTestId('time-zone-notice')).not.toBeInTheDocument();
    expect(personZone()).toBe(FAR);
  });
});

describe('Choosing the zone (V111, FR-111-04)', () => {
  it('shows the time there, finds a place by its name and saves it', async () => {
    act(() => setPersonZone('Asia/Phnom_Penh'));
    render(<ToastProvider><TimeZonePicker token="token" /></ToastProvider>);
    const field = () => screen.getByRole('combobox', { name: 'Time zone' });
    expect(field()).toHaveValue('Phnom Penh (Asia)');
    expect(screen.getByText(new RegExp(`It is ${zoneTime('Asia/Phnom_Penh')}`))).toBeInTheDocument();
    await userEvent.clear(field());
    await userEvent.type(field(), 'tokyo');
    vi.mocked(saveAccountTimeZone).mockRejectedValueOnce(new Error('Server busy'));
    await userEvent.click(within(await screen.findByRole('listbox')).getByRole('option', { name: /Tokyo/ }));
    expect(await screen.findByText('Server busy')).toBeInTheDocument();
    expect(field()).toHaveValue('Phnom Penh (Asia)');
    await userEvent.clear(field());
    await userEvent.type(field(), 'tokyo');
    await userEvent.click(within(await screen.findByRole('listbox')).getByRole('option', { name: /Tokyo/ }));
    await waitFor(() => expect(personZone()).toBe('Asia/Tokyo'));
    expect(saveAccountTimeZone).toHaveBeenLastCalledWith('token', 'Asia/Tokyo');
  });
});
