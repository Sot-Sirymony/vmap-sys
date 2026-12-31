import { useEffect, useState } from 'react';
import type { Daylight } from '../design/serenity/light';
import type { SerenityLighting } from '../types/serenity';
import { personNow, subscribePersonZone } from '../utils/localDate';

const HOUR_MS = 3_600_000;

/** BRD V146 (FR-146-12): the light of an hour of the day. */
export function daylightAt(hour: number): Daylight {
  if (hour >= 5 && hour < 8) return 'SUNRISE';
  if (hour >= 8 && hour < 12) return 'MORNING';
  if (hour >= 12 && hour < 17) return 'AFTERNOON';
  if (hour >= 17 && hour < 19) return 'SUNSET';
  return 'NIGHT';
}

/** A chosen light, or the one of the person's own clock (D-146-11). */
export function daylightOf(lighting: SerenityLighting, now: Date = personNow()): Daylight {
  if (lighting === 'AUTO') return daylightAt(now.getHours());
  return lighting === 'DAY' ? 'AFTERNOON' : lighting;
}

/** Calls back at the start of each hour of the person's clock, when a sleeping tab wakes and when their time zone changes. */
export function everyHour(onHour: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    const now = personNow();
    const past = (now.getMinutes() * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
    timer = setTimeout(tick, HOUR_MS - past + 20);
  };
  const tick = () => {
    clearTimeout(timer);
    onHour();
    wait();
  };
  const woke = () => {
    if (document.visibilityState === 'visible') tick();
  };
  wait();
  const forgetZone = subscribePersonZone(tick);
  document.addEventListener('visibilitychange', woke);
  return () => {
    clearTimeout(timer);
    forgetZone();
    document.removeEventListener('visibilitychange', woke);
  };
}

export function useDaylight(lighting: SerenityLighting): Daylight {
  const [clock, setClock] = useState(() => daylightOf('AUTO'));
  useEffect(() => {
    if (lighting !== 'AUTO') return undefined;
    const read = () => setClock(daylightOf('AUTO'));
    read();
    return everyHour(read);
  }, [lighting]);
  return lighting === 'AUTO' ? clock : daylightOf(lighting);
}
