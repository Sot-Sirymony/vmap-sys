import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../api/apiClient';
import { getAiStatus } from '../../api/aiApi';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { AiStatus } from '../../types/vision';

/** V113 (FR-113-11 to FR-113-14): what a page knows about AI. `failed` when the state could not be read at all. */
export type AiState = {
  status: AiStatus | null;
  failed: boolean;
  /** The answer is there, or it is known that there is none. */
  known: boolean;
  ready: boolean;
  refresh: () => Promise<void>;
  setStatus: (status: AiStatus) => void;
};

/** One consent or one used-up limit counts for every AI place on screen, so each place hears of a new state. */
const listeners = new Set<(status: AiStatus) => void>();

export function publishAiStatus(status: AiStatus) {
  listeners.forEach((listener) => listener(status));
}

/** Reads the state once, again when the person comes back to the tab, and whenever `refresh` is called (FR-113-14). */
export function useAiState(token: string | null | undefined): AiState {
  const [status, setOwn] = useState<AiStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const live = useRef(true);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const next = await getAiStatus(token);
      if (next) publishAiStatus(next);
    } catch {
      // A state read before stays; without one the page says that it could not check.
      if (live.current) setFailed(true);
    }
  }, [token]);

  useEffect(() => {
    live.current = true;
    const hear = (next: AiStatus) => {
      setOwn(next);
      setFailed(false);
    };
    listeners.add(hear);
    void refresh();
    const back = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', back);
    return () => {
      live.current = false;
      listeners.delete(hear);
      document.removeEventListener('visibilitychange', back);
    };
  }, [refresh]);

  return { status, failed: failed && status === null, known: status !== null || failed, ready: status?.available === true, refresh, setStatus: publishAiStatus };
}

/** The first day of the next month, when the month's budget starts again. */
function nextMonth(today = new Date()) {
  return formatDate(new Date(today.getFullYear(), today.getMonth() + 1, 1));
}

/** FR-113-11: the one sentence for each state, or null when AI can be used. `draftLimit` when the draft's requests are used up. */
export function aiStateText(state: Pick<AiState, 'status' | 'failed'>, draftLimit?: number | null): string | null {
  if (state.failed) return tr('We could not check if AI is available.');
  if (!state.status) return null;
  switch (state.status.reason) {
    case 'NO_CONSENT': return tr('AI can suggest here if you allow it.');
    case 'DAILY_LIMIT': return tr("You have used today's AI requests. They come back tomorrow.");
    case 'BUDGET_REACHED': return tr('AI is used up for this month. It comes back on {date}.', { date: nextMonth() });
    case 'OFF': return tr('AI suggestions are off.');
    default: break;
  }
  if (!state.status.available) return tr('AI suggestions are off.');
  return draftLimit ? tr('This draft has used its {limit} AI requests. Go on with the questions here.', { limit: draftLimit }) : null;
}

/** FR-113-15: why a request brought nothing. A reason the person can act on, such as "Try rewording it", stays. */
export function aiFailureText(error: unknown): string {
  if (error instanceof ApiError && error.status >= 400 && error.status < 429 && error.status !== 408) {
    return `${tr(error.message)} ${tr('Nothing in your plan changed.')}`;
  }
  return tr('AI could not answer. Nothing in your plan changed.');
}

/** FR-113-14, FR-113-19: told after every AI request, whatever came of it, so the state and the counts are read again. */
export const AiRequestContext = createContext<() => void>(() => undefined);
export const useAfterAiRequest = () => useContext(AiRequestContext);

/** Parts of the assistant are also shown where no account is loaded, such as in a test. */
export function useUserKey(): string {
  try {
    return String(useAuth().user?.id ?? 'me');
  } catch {
    return 'me';
  }
}

const HIDDEN_KEY = 'vms.aiLineHidden:';
const hideListeners = new Set<() => void>();

/** FR-113-12: a person who does not want AI can hide the offer, on this device. Account settings still has the switch. */
export function useAiOfferHidden(): [boolean, () => void] {
  const key = HIDDEN_KEY + useUserKey();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const hear = () => setHidden(true);
    hideListeners.add(hear);
    return () => {
      hideListeners.delete(hear);
    };
  }, []);
  const hide = useCallback(() => {
    hideListeners.forEach((listener) => listener());
    try {
      localStorage.setItem(key, '1');
    } catch {
      // Without storage the line is hidden until the page is left.
    }
  }, [key]);
  return [hidden, hide];
}
