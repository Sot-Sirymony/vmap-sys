import { useState } from 'react';
import { checkPlanDraft, fixPlanDraft } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import type { DraftFix, DraftIssue } from '../../types/vision';
import { aiId } from './reviewList';

/**
 * V76 (FR-76-45, D-76-8): the AI review of the draft, run only when the user
 * asks. The page holds it, so its items are still there after going to fix one.
 */
export function useAiReview({ dreamId, token, language, saveDraft }: {
  dreamId: number;
  token: string;
  language: string;
  saveDraft: () => Promise<void>;
}) {
  const [issues, setIssues] = useState<DraftIssue[] | null>(null);
  const [requestId, setRequestId] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [proposals, setProposals] = useState<Record<string, DraftFix>>({});

  async function attempt(name: string, action: () => Promise<void>, fallback: string) {
    setBusy(name);
    setError('');
    try {
      await saveDraft();
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? tr(failure.message) : tr(fallback));
    } finally {
      setBusy(null);
    }
  }

  const ask = () => attempt('check', async () => {
    const result = await checkPlanDraft(token, dreamId, language);
    setProposals({});
    setUnavailable(!result.aiChecked);
    setRequestId(result.requestId ?? null);
    setIssues(result.aiChecked ? result.issues.filter((issue) => issue.fromAi) : null);
  }, 'Unable to check your draft.');

  const fix = (issue: DraftIssue) => attempt(aiId(issue), async () => {
    const proposal = await fixPlanDraft(token, dreamId, language, { itemKey: issue.itemKey, kind: issue.kind, problem: issue.problem });
    setProposals((current) => ({ ...current, [aiId(issue)]: proposal }));
  }, 'AI help is temporarily unavailable.');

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
