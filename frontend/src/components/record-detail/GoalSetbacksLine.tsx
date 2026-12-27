import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { listSetbacks } from '../../api/growthApi';
import { tr } from '../../i18n/translate';

/**
 * V107 (FR-107-20): one line that leads to what was tried for this goal. The log answers its owner only, and without
 * an entry there is no line.
 */
export function GoalSetbacksLine({ token, goalId }: Readonly<{ token: string; goalId: number }>) {
  const [counts, setCounts] = useState({ all: 0, open: 0 });

  useEffect(() => {
    let current = true;
    setCounts({ all: 0, open: 0 });
    void (async () => {
      try {
        const own = ((await listSetbacks(token)) ?? []).filter((entry) => entry.goalId === goalId);
        if (current) setCounts({ all: own.length, open: own.filter((entry) => entry.status === 'OPEN').length });
      } catch {
        // The goal reads well without this line.
      }
    })();
    return () => { current = false; };
  }, [token, goalId]);

  if (counts.all === 0) return null;
  return (
    <p>
      <Link to={`/setbacks?goalId=${goalId}`}>
        {tr('Setbacks and attempts: {count}, {open} open', { count: counts.all, open: counts.open })}
      </Link>
    </p>
  );
}
