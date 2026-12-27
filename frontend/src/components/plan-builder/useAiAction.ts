import { useRef, useState } from 'react';
import { aiFailureText, useAfterAiRequest } from '../ai/aiState';

type Action = (live: () => boolean) => Promise<{ question?: string | null; requestId?: number | null }>;

/**
 * One AI action inside a stage: busy, error, the last clarifying question and
 * the last answer's request id (for the rating). Suggestions themselves go
 * straight into the draft through the action's own callback.
 *
 * V58 (FR-58-10): Cancel ends the wait. The action is given `live()`; once it
 * says false, the action must not change the draft, so a late answer is
 * ignored (it is not charged twice: the request was already counted).
 *
 * V113 (FR-113-14, FR-113-15): after each request the page reads the AI state and
 * the counts again; `retry` sends the action that failed once more.
 */
export function useAiAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  // Which action the question and request id belong to, for stages with one action per goal.
  const [lastId, setLastId] = useState<string | null>(null);
  const current = useRef(0);
  const failed = useRef<{ id: string; action: Action } | null>(null);
  const afterRequest = useAfterAiRequest();

  async function run(id: string, action: Action) {
    const mine = ++current.current;
    const live = () => current.current === mine;
    setBusy(id);
    setError('');
    failed.current = null;
    setQuestion(null);
    try {
      const answer = await action(live);
      if (!live()) {
        return;
      }
      setLastId(id);
      setQuestion(answer.question ?? null);
      setRequestId(answer.requestId ?? null);
    } catch (runError) {
      if (live()) {
        failed.current = { id, action };
        setError(aiFailureText(runError));
      }
    } finally {
      if (live()) {
        setBusy(null);
      }
      afterRequest();
    }
  }

  function retry() {
    const again = failed.current;
    return again ? run(again.id, again.action) : Promise.resolve();
  }

  function cancel() {
    current.current++;
    setBusy(null);
  }

  return { busy, error, question, requestId, lastId, run, retry, failedId: () => failed.current?.id ?? null, cancel };
}
