import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getChainAssessments } from '../../api/chainAssessmentApi';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';

const SKIP_KEY = 'vms.preDreamCard.skippedAt';
const SKIP_DAYS = 30;
const DAY_MS = 86_400_000;

/** True while a "Skip for now" from the last 30 days is remembered. */
export function quickCheckSkipped(now: number = Date.now()): boolean {
  try {
    const skippedAt = Number(localStorage.getItem(SKIP_KEY));
    return Number.isFinite(skippedAt) && skippedAt > 0 && now - skippedAt < SKIP_DAYS * DAY_MS;
  } catch {
    return false;
  }
}

function rememberSkip() {
  try {
    localStorage.setItem(SKIP_KEY, String(Date.now()));
  } catch {
    // Without storage the card simply shows again next time.
  }
}

/**
 * V17 BL-FR-33, moved by V99 (FR-99-19): a short invitation to the two-minute
 * chain check, on Build my plan, after the first dream. Shown only while there
 * is no chain check yet. Never required: "Skip for now" hides it for 30 days,
 * and nothing waits on it (BL-NFR-03).
 */
export function QuickCheckCard({ token }: Readonly<{ token: string }>) {
  const navigate = useNavigate();
  const [hasCheck, setHasCheck] = useState<boolean | null>(null);
  const [skipped, setSkipped] = useState(quickCheckSkipped);

  useEffect(() => {
    if (skipped || !token) {
      return;
    }
    let active = true;
    getChainAssessments(token)
      .then((summary) => active && setHasCheck(summary.assessments.length > 0))
      // If the check cannot be read, say nothing rather than nag.
      .catch(() => active && setHasCheck(true));
    return () => {
      active = false;
    };
  }, [token, skipped]);

  if (skipped || hasCheck !== false) {
    return null;
  }

  return (
    <section className="coaching-panel pre-dream-card" aria-label={tr('What might hold you back?')}>
      <strong>{tr('What might hold you back?')}</strong>
      <p>{tr('Before you plan further, take two minutes to see what might hold you back inside.')}</p>
      <div className="row-actions">
        <Button type="button" variant="secondary" onClick={() => navigate('/assessment')}>{tr('Take the 2-minute check')}</Button>
        <Button type="button" variant="text" onClick={() => { rememberSkip(); setSkipped(true); }}>{tr('Skip for now')}</Button>
      </div>
    </section>
  );
}
