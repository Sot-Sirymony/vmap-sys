import { useEffect, useState } from 'react';
import { personNow, subscribePersonZone } from '../utils/localDate';

const MINUTE_MS = 60_000;

/** The person's own clock, new at each minute, when a sleeping tab wakes and when their time zone changes. */
export function useMinute(running = true): Date {
  const [now, setNow] = useState(() => personNow());
  useEffect(() => {
    if (!running) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const moment = personNow();
      setNow(moment);
      timer = setTimeout(tick, MINUTE_MS - (moment.getSeconds() * 1000 + moment.getMilliseconds()) + 20);
    };
    const woke = () => {
      if (document.visibilityState === 'visible') tick();
    };
    tick();
    const forgetZone = subscribePersonZone(tick);
    document.addEventListener('visibilitychange', woke);
    return () => {
      clearTimeout(timer);
      forgetZone();
      document.removeEventListener('visibilitychange', woke);
    };
  }, [running]);
  return now;
}
