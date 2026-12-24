import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { clearApiCache } from '../../../../api/apiClient';
import { getPlanBatch, openPlanBatchEvents } from '../../../../api/planBatchApi';
import type { PlanBatch } from '../../../../types/planBatch';

/**
 * V90 (FR-90-24, FR-90-27): the newest state of each batch on this page, shared
 * by the card in the chat, the list under Account → AI and the ring on the
 * Assistant button. A running batch is followed once, however many show it.
 */

/** Between looks when the live stream is not available. */
export const POLL_MS = 2000;
/** How long after a batch ended its end message may still come. */
const SUMMARY_WAIT_MS = 60_000;

const batches = new Map<string, PlanBatch>();
const following = new Map<string, AbortController>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isActive(batch: PlanBatch): boolean {
  return batch.state === 'QUEUED' || batch.state === 'RUNNING';
}

/** Nothing more will change by itself: it ended, and its end message came or will not come. */
export function isSettled(batch: PlanBatch, now = Date.now()): boolean {
  return !isActive(batch) && (batch.summaryMessageId !== null || batch.conversationId === null || batch.finishedAt === null
    || now - new Date(batch.finishedAt).getTime() > SUMMARY_WAIT_MS);
}

export function putBatch(batch: PlanBatch) {
  const before = batches.get(batch.id);
  if (before && (before.counts.done !== batch.counts.done || before.state !== batch.state || before.summaryMessageId !== batch.summaryMessageId)) {
    // New items are in the plan: the next page to open reads them, not a list from before.
    clearApiCache();
  }
  batches.set(batch.id, batch);
  listeners.forEach((listener) => listener());
}

/** For tests and sign-out: forgets every batch and stops following. */
export function resetBatches() {
  following.forEach((stop) => stop.abort());
  following.clear();
  batches.clear();
  listeners.forEach((listener) => listener());
}

/** Reads one stream to its end; true when the server ended it, false when it was lost. */
async function readEvents(response: Response): Promise<boolean> {
  if (!response.ok || !response.body) {
    return false;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return false;
    }
    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf('\n\n');
    while (boundary >= 0) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const event = /^event: ?(.*)$/m.exec(frame)?.[1];
      const data = /^data: ?(.*)$/m.exec(frame)?.[1];
      if (event === 'batch' && data) {
        putBatch(JSON.parse(data) as PlanBatch);
      } else if (event === 'end') {
        return true;
      }
      boundary = buffer.indexOf('\n\n');
    }
  }
}

function pause(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, POLL_MS);
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}

async function follow(token: string, id: string, signal: AbortSignal) {
  while (!signal.aborted) {
    let ended = false;
    try {
      ended = await readEvents(await openPlanBatchEvents(token, id, signal));
    } catch {
      // The stream was lost: look every 2 seconds below.
    }
    if (!ended && !signal.aborted) {
      try {
        putBatch(await getPlanBatch(token, id, signal));
      } catch {
        // Offline for a moment, or signed out: try again.
      }
    }
    const now = batches.get(id);
    if (signal.aborted || !now || isSettled(now)) {
      return;
    }
    if (!ended) {
      await pause(signal);
    }
  }
}

/** Follows a batch until it is settled; a hidden tab stops, so the person gets the phone message instead (FR-90-27). */
export function followBatch(token: string, id: string) {
  if (following.has(id) || document.hidden) {
    return;
  }
  const stop = new AbortController();
  following.set(id, stop);
  void follow(token, id, stop.signal).finally(() => {
    if (following.get(id) === stop) {
      following.delete(id);
    }
  });
}

/** Follows every running batch on this page, and stops while the tab is hidden. */
export function useFollowBatches(token: string | null) {
  const running = useSyncExternalStore(subscribe, activeIds, () => '');
  useEffect(() => {
    if (!token) {
      return undefined;
    }
    const start = () => {
      if (document.hidden) {
        following.forEach((stop) => stop.abort());
        following.clear();
      } else {
        unsettledIds().forEach((id) => followBatch(token, id));
      }
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => document.removeEventListener('visibilitychange', start);
  }, [token, running]);
}

function unsettledIds(): string[] {
  return [...batches.values()].filter((batch) => batch.state !== 'PLANNED' && batch.state !== 'EXPIRED' && !isSettled(batch)).map((batch) => batch.id);
}

function activeIds(): string {
  return [...batches.values()].filter(isActive).map((batch) => batch.id).join(' ');
}

/** The newest state of a batch: the store's, or the one given when it is not there yet. */
export function useBatch(token: string, given: PlanBatch): PlanBatch {
  const latest = useSyncExternalStore(subscribe, () => batches.get(given.id) ?? given, () => given);
  const { id } = given;
  useEffect(() => {
    const known = batches.get(id);
    if (!known || (known.state === given.state && known.rows.length === 0 && given.rows.length > 0)) {
      putBatch(given);
    } else if (known.state !== given.state && !following.has(id)) {
      // Two answers disagree: ask the server.
      getPlanBatch(token, id).then(putBatch).catch(() => undefined);
    }
  }, [token, id, given]);
  useFollowBatches(token);
  return latest;
}

/** FR-90-27: the batch that is being saved now, for the ring on the Assistant button. */
export function useRunningBatch(): PlanBatch | null {
  const read = useCallback(() => [...batches.values()].find(isActive) ?? null, []);
  return useSyncExternalStore(subscribe, read, () => null);
}

/** How much of a batch is finished, 0 to 100; rows left out or already in the plan do not count. */
export function progressOf(batch: PlanBatch): { all: number; percent: number } {
  const { done, open, failed, skipped, cancelled } = batch.counts;
  const all = done + open + failed + skipped + cancelled;
  return { all, percent: all === 0 ? 100 : Math.round(((all - open) / all) * 100) };
}
