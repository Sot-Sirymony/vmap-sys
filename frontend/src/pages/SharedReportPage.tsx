import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { downloadSharedReportPdf, getSharedReport } from '../api/sharedReportApi';
import { Button } from '../components/common/Button';
import { SharedPageFrame } from '../components/common/SharedPageFrame';
import { SharedReportView } from '../components/report/SharedReportView';
import { usePrivatePage } from '../hooks/usePrivatePage';
import { currentLanguage, tr } from '../i18n/translate';
import type { SharedReport } from '../types/vision';
import { chosenLanguage, reopenIn, takeKept } from '../utils/reportLanguage';
import { saveBlob } from '../utils/saveBlob';
import { sharedLinkProblem, type SharedLinkProblem } from '../utils/sharedLinkProblem';

const problemOf = (error: unknown) => sharedLinkProblem(error, {
  gone: tr('This report is no longer shared.'), offline: tr('No connection. The report could not be loaded.'),
});

/**
 * V19 (BRD 19.0.0, RM-FR-47, RM-FR-48): a final report shared by a read-only
 * link, opened without an account. Only what the participant chose to share,
 * from the figures frozen on the day: no links into the plan.
 * V110 (FR-110-14 to FR-110-16): it says what went wrong and offers Try again,
 * and it opens in the language of the report until the reader chooses one.
 */
export function SharedReportPage() {
  const shareToken = useParams().token ?? '';
  const [shared, setShared] = useState<SharedReport | null>(null);
  const [problem, setProblem] = useState<SharedLinkProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  usePrivatePage();

  const load = useCallback(() => {
    const kept = takeKept(shareToken);
    if (kept) {
      setShared(kept);
      return;
    }
    const chosen = chosenLanguage();
    setProblem(null);
    getSharedReport(shareToken, chosen ? currentLanguage() : undefined).then((next) => {
      if (!chosen && next.language && next.language !== currentLanguage()) reopenIn(next.language, shareToken, next);
      else setShared(next);
    }).catch((failure: unknown) => setProblem(problemOf(failure)));
  }, [shareToken]);

  useEffect(load, [load]);

  async function downloadPdf() {
    setBusy(true);
    setError('');
    try {
      const { blob, fileName } = await downloadSharedReportPdf(shareToken, currentLanguage());
      saveBlob(blob, fileName);
    } catch (failure) {
      setError(problemOf(failure).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SharedPageFrame maxWidth="lg" problem={problem} onRetry={load} loading={!shared}>
      {shared && (
        <SharedReportView shared={shared} reloadKey={shareToken} error={error}
          action={<Button onClick={() => void downloadPdf()} busy={busy}>{busy ? tr('Preparing…') : tr('Download PDF')}</Button>} />
      )}
    </SharedPageFrame>
  );
}
