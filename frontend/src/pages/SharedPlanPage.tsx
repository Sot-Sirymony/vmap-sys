import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { getSharedPlan } from '../api/planShareApi';
import { Button } from '../components/common/Button';
import { SharedPageFrame } from '../components/common/SharedPageFrame';
import { SharedPlanView } from '../components/vision-map/SharedPlanView';
import { usePrivatePage } from '../hooks/usePrivatePage';
import { tr } from '../i18n/translate';
import type { SharedPlan } from '../types/vision';
import { sharedLinkProblem, type SharedLinkProblem } from '../utils/sharedLinkProblem';

/**
 * V9 (v0.1 FR-10): what a partner or mentor sees through a share link, without
 * an account. Read-only: one dream, its goals and steps, and the owner's ask.
 * V108 (FR-108-24 to FR-108-29): in the reader's language, with the day it
 * shows and the day the link ends, and on paper.
 */
export function SharedPlanPage() {
  const shareToken = useParams().token ?? '';
  const [plan, setPlan] = useState<SharedPlan | null>(null);
  const [problem, setProblem] = useState<SharedLinkProblem | null>(null);
  usePrivatePage();

  const load = useCallback(() => {
    setProblem(null);
    getSharedPlan(shareToken).then(setPlan).catch((error: unknown) => setProblem(sharedLinkProblem(error, {
      gone: tr('This link has ended or was stopped.'), offline: tr('No connection. The plan could not be loaded.'),
    })));
  }, [shareToken]);

  useEffect(load, [load]);

  return (
    <SharedPageFrame maxWidth="md" problem={problem} onRetry={load} loading={!plan}>
      {plan && (
        <SharedPlanView plan={plan} action={(
          <Button variant="secondary" className="no-print" onClick={() => window.print()}>{tr('Print or save as PDF')}</Button>
        )} />
      )}
    </SharedPageFrame>
  );
}
