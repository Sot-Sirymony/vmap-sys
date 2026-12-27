import { useEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

const STORE = 'vms-list-scroll';
const KEPT = 50;
/** How long a list may take to load before its place on the page is given up. */
const PATIENCE_MS = 4000;

type Places = [address: string, top: number][];

function places(): Places {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(STORE) ?? '[]');
    return Array.isArray(kept) ? (kept as Places) : [];
  } catch {
    return [];
  }
}

function keep(address: string, top: number) {
  try {
    const others = places().filter(([kept]) => kept !== address);
    sessionStorage.setItem(STORE, JSON.stringify([...others, [address, Math.round(top)]].slice(-KEPT)));
  } catch {
    // Storage full or unavailable: the page opens at its top.
  }
}

/**
 * V98 (FR-98-08): Back, Forward and a reload return to the same place on a list page. The place is
 * kept per step of the browser history, in this tab only. The list loads after the page opens, so
 * the place is reached as soon as the page is long enough, unless the person has begun to scroll.
 */
export function useScrollMemory(remembers = true) {
  const { key, pathname } = useLocation();
  const arrivedBy = useNavigationType();
  const address = `${pathname}#${key}`;
  const current = useRef(address);
  const opened = useRef(false);
  const returning = useRef(false);

  useEffect(() => {
    // The same page under a new address, as after a filter: it is still where it was.
    if (opened.current && current.current !== address && !returning.current) keep(address, window.scrollY);
    opened.current = true;
    current.current = address;
  }, [address]);

  useEffect(() => {
    if (!remembers) return undefined;
    const remember = () => {
      if (!returning.current) keep(current.current, window.scrollY);
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [remembers]);

  useEffect(() => {
    const top = remembers && arrivedBy === NavigationType.Pop ? places().find(([kept]) => kept === address)?.[1] : undefined;
    if (!top) return;
    returning.current = true;
    const stop = () => {
      returning.current = false;
      clearInterval(timer);
      PERSON.forEach((event) => window.removeEventListener(event, stop));
    };
    const deadline = Date.now() + PATIENCE_MS;
    const timer = setInterval(() => {
      const reachable = document.documentElement.scrollHeight - window.innerHeight;
      if (reachable >= top || Date.now() > deadline) {
        window.scrollTo(0, Math.min(top, Math.max(0, reachable)));
        stop();
      }
    }, 50);
    PERSON.forEach((event) => window.addEventListener(event, stop, { passive: true }));
    return stop;
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const PERSON = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
