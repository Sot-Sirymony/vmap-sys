import { useState } from 'react';
import type { Dream, PlanDraftContent } from '../../types/vision';
import { countNew } from './draftModel';
import type { Problem } from './problems';
import { type Kept, acceptedItems, addState, fingerprint, isKept } from './reviewList';
import type { RuleCheck } from './useRuleCheck';

/**
 * V76 (FR-76-45 to FR-76-50): what stands between the draft and Add plan. The
 * page holds it, so a kept item stays kept after going to fix another one.
 */
export function useBeforeAdding({ content, problems, check, dream, busy }: {
  content: PlanDraftContent;
  problems: Problem[];
  check: RuleCheck;
  dream?: Dream;
  busy: boolean;
}) {
  const [kept, setKept] = useState<Kept>({});
  // FR-76-49: the items known when an add was refused; anything else is new since then.
  const [known, setKnown] = useState<Set<string> | null>(null);
  const isDone = (problem: Problem) => isKept(content, kept, problem, dream);
  const fixing = problems.filter((problem) => problem.level === 'error');
  const calls = problems.filter((problem) => problem.level === 'warning');
  const found = known && check.current ? [...fixing, ...calls].filter((problem) => !known.has(problem.id)) : [];

  function toggle(problem: Problem) {
    const done = isDone(problem);
    setKept(({ [problem.id]: _old, ...rest }) => (done ? rest : { ...rest, [problem.id]: fingerprint(content, problem, dream) }));
  }

  return {
    fixing,
    calls,
    ideas: problems.filter((problem) => problem.level === 'info'),
    isDone,
    toggle,
    accepted: () => acceptedItems(content, kept, problems, dream),
    /** Called when an add is refused: checks again, and marks what was not on the list before. */
    refused: () => {
      setKnown(new Set([...fixing, ...calls].map((problem) => problem.id)));
      check.retry();
    },
    isNew: (problem: Problem) => found.some((item) => item.id === problem.id),
    somethingNew: found.length > 0,
    forget: () => {
      setKnown(null);
      setKept({});
    },
    startAdding: () => setKnown(null),
    state: addState({
      total: countNew(content).total, busy, error: !!check.error, current: check.current,
      fixing: fixing.length, calls: calls.filter((problem) => !isDone(problem)).length,
    }),
  };
}

export type BeforeAdding = ReturnType<typeof useBeforeAdding>;
