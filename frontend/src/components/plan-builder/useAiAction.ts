import { useRef, useState } from 'react';
import { tr } from '../../i18n/translate';

/**
 * One AI action inside a stage: busy, error, the last clarifying question and
 * the last answer's request id (for the rating). Suggestions themselves go
 * straight into the draft through the action's own callback.
 *
 * V58 (FR-58-10): Cancel ends the wait. The action is given `live()`; once it
 * says false, the action must not change the draft, so a late answer is
 * ignored (it is not charged twice: the request was already counted).
 */
export function useAiAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [question, setQuestion] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  // Which action the question and request id belong to, for stages with one action per goal.
  const [lastId, setLastId] = useState<string | null>(null);
  const current = useRef(0);

  async function run(id: string, action: (live: () => boolean) => Promise<{ question?: string | null; requestId?: number | null }>) {
    const mine = ++current.current;
    const live = () => current.current === mine;
    setBusy(id);
    setError('');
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
        setError(runError instanceof Error ? tr(runError.message) : tr('AI help is temporarily unavailable.'));
      }
    } finally {
      if (live()) {
        setBusy(null);
      }
    }
  }

  function cancel() {
    current.current++;
    setBusy(null);
  }

  return { busy, error, question, requestId, lastId, run, cancel };
}
