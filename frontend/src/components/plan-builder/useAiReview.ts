import { useState } from 'react';
import { checkPlanDraft, fixPlanDraft } from '../../api/aiPlanApi';
import { aiFailureText } from '../ai/aiState';
import type { DraftFix, DraftIssue } from '../../types/vision';
import { aiId } from './reviewList';

/**
 * V76 (FR-76-45, D-76-8): the AI review of the draft, run only when the user
 * asks. The page holds it, so its items are still there after going to fix one.
 */
export function useAiReview({ dreamId, token, language, saveDraft, onRequested }: {
  dreamId: number;
  token: string;
  language: string;
  saveDraft: () => Promise<void>;
  /** V113 (FR-113-14): told after each request; the page holds this review, outside the context of its stages. */
  onRequested: () => void;
}) {
  const [issues, setIssues] = useState<DraftIssue[] | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [proposals, setProposals] = useState<Record<string, DraftFix>>({});

  async function attempt(name: string, action: () => Promise<void>) {
    setBusy(name);
    setError('');
    try {
      await saveDraft();
      await action();
    } catch (failure) {
      setError(aiFailureText(failure));
    } finally {
      setBusy(null);
      onRequested();
    }
  }

  const ask = () => attempt('check', async () => {
    const result = await checkPlanDraft(token, dreamId, language);
    setProposals({});
    setUnavailable(!result.aiChecked);
    setRequestId(result.requestId ?? null);
    setIssues(result.aiChecked ? result.issues.filter((issue) => issue.fromAi) : null);
  });

  const fix = (issue: DraftIssue) => attempt(aiId(issue), async () => {
    const proposal = await fixPlanDraft(token, dreamId, language, { itemKey: issue.itemKey, kind: issue.kind, problem: issue.problem });
    setProposals((current) => ({ ...current, [aiId(issue)]: proposal }));
  });

  const dismiss = (issue: DraftIssue) => setIssues((current) => current && current.filter((item) => aiId(item) !== aiId(issue)));

  function clear() {
    setIssues(null);
    setRequestId(null);
    setProposals({});
    setError('');
  }

  return { issues, asked: issues !== null, unavailable, requestId, busy, error, proposals, ask, fix, dismiss, clear };
}

export type AiReview = ReturnType<typeof useAiReview>;
