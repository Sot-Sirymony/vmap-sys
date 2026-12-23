import { useCallback, useEffect, useRef, useState } from 'react';
import { getBehaviourStatus, sendBehaviourBlock } from '../api/behaviourCheckApi';
import type { BehaviourStatus } from '../types/behaviourCheck';
import { hasKeyboardAndMouse } from '../utils/rhythm/device';
import { MouseCollector } from '../utils/rhythm/mouseRhythm';
import type { BehaviourBlock } from '../utils/rhythm/summary';
import { TypingCollector } from '../utils/rhythm/typingRhythm';

/** NFR-92-03: at most one block request a minute. */
export const SEND_EVERY_MS = 60_000;
/** The status is asked again this often while signed in (FR-92-11: a switch turned off stops collecting). */
export const STATUS_EVERY_MS = 5 * 60_000;
/** How often a waiting block is looked at; it is still sent at most once a minute. */
const LOOK_EVERY_MS = 15_000;
/** Blocks waiting to be sent; older ones are dropped, never piled up. */
const MOST_WAITING = 2;

/**
 * V92 (BRD V92.0.0, FR-92-10 to FR-92-12, FR-92-20 to FR-92-24): collects
 * typing and mouse timings in this tab, only while the person agreed, the
 * switches allow it and the device has a keyboard and mouse. Single timings
 * stay in memory until a block of 100 key presses is summarised; only the
 * summary is sent, at most once a minute. "Stop" from the server, signing out
 * or the switch going off forgets everything held.
 */
export function useBehaviourCheck(token: string | null | undefined) {
  const [status, setStatus] = useState<BehaviourStatus | null>(null);
  const [verifyRequired, setVerifyRequired] = useState(false);
  const waiting = useRef<BehaviourBlock[]>([]);
  const lastSent = useRef(0);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const next = await getBehaviourStatus(token);
      setStatus(next);
      setVerifyRequired(next.verifyRequired);
    } catch {
      // NFR-92-04: no answer means no collecting, never a blocked page.
      setStatus(null);
    }
  }, [token]);

  useEffect(() => {
    setStatus(null);
    setVerifyRequired(false);
    waiting.current = [];
    if (!token) return undefined;
    void refresh();
    const timer = window.setInterval(() => void refresh(), STATUS_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [token, refresh]);

  const collect = Boolean(token && status?.collect && hasKeyboardAndMouse());

  useEffect(() => {
    if (!collect || !token) return undefined;
    const mouse = new MouseCollector();
    let stopped = false;

    const flush = async () => {
      if (stopped || waiting.current.length === 0 || Date.now() - lastSent.current < SEND_EVERY_MS) return;
      const block = waiting.current.shift() as BehaviourBlock;
      lastSent.current = Date.now();
      const next = await sendBehaviourBlock(token, block);
      if (next === 'STOP') {
        waiting.current = [];
        void refresh();
      } else if (next === 'VERIFY') {
        setVerifyRequired(true);
      }
    };
    const typing = new TypingCollector((summary, script) => {
      waiting.current = [...waiting.current, { script, typing: summary, mouse: mouse.take() }].slice(-MOST_WAITING);
      void flush();
    });

    const onKeyDown = (event: KeyboardEvent) => typing.keyDown(event);
    const onKeyUp = (event: KeyboardEvent) => typing.keyUp(event);
    const onMove = (event: PointerEvent) => mouse.move(event);
    const onDown = (event: PointerEvent) => mouse.down(event);
    const onUp = (event: PointerEvent) => mouse.up(event);
    // A hidden tab or a lost focus would turn into one long, meaningless pause.
    const onLeave = () => typing.reset();
    const options = { capture: true, passive: true } as const;
    window.addEventListener('keydown', onKeyDown, options);
    window.addEventListener('keyup', onKeyUp, options);
    window.addEventListener('pointermove', onMove, options);
    window.addEventListener('pointerdown', onDown, options);
    window.addEventListener('pointerup', onUp, options);
    window.addEventListener('blur', onLeave);
    const timer = window.setInterval(() => void flush(), LOOK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown, options);
      window.removeEventListener('keyup', onKeyUp, options);
      window.removeEventListener('pointermove', onMove, options);
      window.removeEventListener('pointerdown', onDown, options);
      window.removeEventListener('pointerup', onUp, options);
      window.removeEventListener('blur', onLeave);
      typing.reset();
      mouse.reset();
      waiting.current = [];
    };
  }, [collect, token, refresh]);

  return { status, collecting: collect, verifyRequired, setVerifyRequired, refresh };
}
