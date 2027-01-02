import { useEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

const STORE = 'vms-list-scroll';
const KEPT = 100;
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

/** The lists of the page that can scroll by themselves, such as a long table. Not those of a window over the page. */
const ownLists = () => [...document.querySelectorAll<HTMLElement>('[data-keep-list]')].filter((list) => !list.closest('[role="dialog"]'));
const addressOf = (address: string, list: HTMLElement) => `${address}|${list.dataset.keepList}`;

/** Something to bring back to its place. Answers true when that is done. */
type Return = (late: boolean) => boolean;

function returnPage(top: number): Return {
  return (late) => {
    const reachable = document.documentElement.scrollHeight - window.innerHeight;
    if (reachable < top && !late) return false;
    window.scrollTo(0, Math.min(top, Math.max(0, reachable)));
    return true;
  };
}

function returnList(name: string, top: number): Return {
  return (late) => {
    const list = ownLists().find((candidate) => candidate.dataset.keepList === name);
    if (list && (late || list.scrollHeight - list.clientHeight >= top)) {
      list.scrollTop = top;
      return true;
    }
    return late;
  };
}

/**
 * V98 (FR-98-08): Back, Forward and a reload return to the same place on a list page. The place is
 * kept per step of the browser history, in this tab only. The list loads after the page opens, so
 * the place is reached as soon as the page is long enough, unless the person has begun to scroll.
 * A table that scrolls by itself returns to its own place in the same way.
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
    if (opened.current && current.current !== address && !returning.current) {
      keep(address, window.scrollY);
      ownLists().filter((list) => list.scrollTop > 0).forEach((list) => keep(addressOf(address, list), list.scrollTop));
    }
    opened.current = true;
    current.current = address;
  }, [address]);

  useEffect(() => {
    if (!remembers) return undefined;
    const remember = ({ target }: Event) => {
      if (returning.current) return;
      if (!(target instanceof HTMLElement)) keep(current.current, window.scrollY);
      else if (ownLists().includes(target)) keep(addressOf(current.current, target), target.scrollTop);
    };
    // The scrolling of a list does not bubble, so it is caught on the way down.
    window.addEventListener('scroll', remember, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', remember, { capture: true });
  }, [remembers]);

  useEffect(() => {
    if (!remembers || arrivedBy !== NavigationType.Pop) return;
    let waiting: Return[] = places().filter(([, top]) => top > 0).flatMap(([kept, top]) => {
      if (kept === address) return [returnPage(top)];
      return kept.startsWith(`${address}|`) ? [returnList(kept.slice(address.length + 1), top)] : [];
    });
    if (waiting.length === 0) return;
    returning.current = true;
    const stop = () => {
      returning.current = false;
      clearInterval(timer);
      PERSON.forEach((event) => window.removeEventListener(event, stop));
    };
    const deadline = Date.now() + PATIENCE_MS;
    const timer = setInterval(() => {
      const late = Date.now() > deadline;
      waiting = waiting.filter((bringBack) => !bringBack(late));
      if (waiting.length === 0) stop();
    }, 50);
    PERSON.forEach((event) => window.addEventListener(event, stop, { passive: true }));
    return stop;
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const PERSON = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
