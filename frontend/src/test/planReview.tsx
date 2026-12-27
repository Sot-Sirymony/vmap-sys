import { AddPlanBar } from '../components/plan-builder/AddPlanBar';
import type { DraftUpdate } from '../components/plan-builder/draftModel';
import { type FixTarget, planProblems } from '../components/plan-builder/problems';
import { ReviewStage } from '../components/plan-builder/ReviewStage';
import { useAiReview } from '../components/plan-builder/useAiReview';
import { useBeforeAdding } from '../components/plan-builder/useBeforeAdding';
import { useRuleCheck } from '../components/plan-builder/useRuleCheck';
import type { AcceptedItem, Dream, PlanDraftContent } from '../types/vision';

const aDream = { id: 5, title: 'Own a home' } as Dream;

/** Check and add as Build my plan runs it: one rule check, its list, and Add plan below. */
export function TestReview({ content, change, saveDraft, onAdd, onOpen, dream = aDream, aiReady = false }: Readonly<{
  content: PlanDraftContent;
  change: (update: DraftUpdate) => void;
  saveDraft: () => Promise<void>;
  onAdd?: (accepted: AcceptedItem[]) => void;
  onOpen?: (target: FixTarget) => void;
  dream?: Dream;
  aiReady?: boolean;
}>) {
  const check = useRuleCheck({ content, dreamId: 5, token: 't', language: 'en', saveDraft });
  const before = useBeforeAdding({ content, problems: planProblems(content, check.issues), check, dream, busy: false });
  const aiReview = useAiReview({ dreamId: 5, token: 't', language: 'en', saveDraft, onRequested: () => undefined });
  return (
    <>
      <ReviewStage content={content} onChange={change} existingSteps={[]} dream={dream} token="t" aiReady={aiReady} check={check}
        before={before} aiReview={aiReview} onOpen={(target) => onOpen?.(target)} />
      <AddPlanBar state={before.state} error={before.somethingNew ? 'Something changed since your last check.' : ''}
        onAdd={() => onAdd?.(before.accepted())} />
      <button type="button" onClick={before.refused}>Refuse the add</button>
    </>
  );
}
