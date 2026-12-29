import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { approvePlanBatch, cancelPlanBatch, retryPlanBatch, undoPlanBatch } from '../../../../api/planBatchApi';
import { currentLanguage, tr } from '../../../../i18n/translate';
import type { PlanBatch } from '../../../../types/planBatch';
import { Button } from '../../../common/Button';
import { ProgressBar } from '../../../common/ProgressBar';
import { PlanBatchRows } from './PlanBatchRows';
import { isActive, progressOf, putBatch, useBatch } from './planBatchStore';
import { batchTitle, fixable, fixMessage, progressText, reasonText, STATE_WORDS } from './planBatchText';

/** NFR-90-06: a screen reader hears the progress at most this often, and at the end. */
export const SAY_EVERY_MS = 10_000;

type Props = {
  token: string;
  batch: PlanBatch;
  /** Sends the failed rows and their reasons to the chat (FR-90-22); left out where there is no chat. */
  onFix?: (message: string) => void;
  /** The chat is busy with another message. */
  busyChat?: boolean;
  /** The assistant wrote its end message (FR-90-25). */
  onSummary?: (messageId: number) => void;
  /** Without its own border, inside another card. */
  plain?: boolean;
};

/**
 * V90 (FR-90-07 to FR-90-11, FR-90-22 to FR-90-26): one batch of changes.
 * Before approval, a table to tick; after it, how each row is going, and what
 * the person can do when it ends.
 */
export function PlanBatchCard({ token, batch: given, onFix, busyChat = false, onSummary, plain = false }: Props) {
  const batch = useBatch(token, given);
  // Rows the person left out; a row that waits for another one goes with it.
  const [unticked, setUnticked] = useState<ReadonlySet<number>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [askUndo, setAskUndo] = useState(false);
  const [notUndone, setNotUndone] = useState<string[]>([]);

  const expired = batch.state === 'EXPIRED' || (batch.state === 'PLANNED' && new Date(batch.expiresAt).getTime() < Date.now());
  const choosing = batch.state === 'PLANNED' && !expired;
  const active = isActive(batch);
  const ended = batch.state === 'DONE' || batch.state === 'PARTLY_DONE' || batch.state === 'CANCELLED';
  const declined = batch.state === 'CANCELLED' && batch.counts.done + batch.counts.failed === 0;
  const choices = batch.rows.filter((row) => row.canTick).map((row) => row.row);
  const ticked = new Set(choices.filter((number) => !unticked.has(number)));
  const toFix = ended ? fixable(batch) : [];
  const title = batchTitle(batch);

  const told = useRef(false);
  useEffect(() => {
    if (batch.summaryMessageId !== null && !told.current) {
      told.current = true;
      onSummary?.(batch.summaryMessageId);
    }
  }, [batch.summaryMessageId, onSummary]);

  async function run(action: () => Promise<PlanBatch>) {
    setBusy(true);
    setError('');
    try {
      const next = await action();
      // After a retry the end message comes again.
      told.current = next.summaryMessageId !== null;
      putBatch(next);
    } catch (actionError) {
      setError(actionError instanceof Error ? reasonText(actionError.message) : tr('Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  function handleUndo() {
    setAskUndo(false);
    void run(async () => {
      const answer = await undoPlanBatch(token, batch.id);
      setNotUndone(answer.notUndone);
      return answer.batch;
    });
  }

  return (
    <Box
      component="section"
      aria-label={title}
      // The chat reads new text aloud; this card says its own progress, not every row (NFR-90-06).
      aria-live="off"
      className="plan-batch"
      sx={plain ? { display: 'grid', gap: 1, minWidth: 0 }
        : { border: 1, borderColor: 'divider', borderRadius: 'var(--assistant-card-radius)', bgcolor: 'var(--style-card-bg)', p: 1.5, display: 'grid', gap: 1, minWidth: 0 }}
    >
      {!plain && <Typography variant="subtitle2" component="h4" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>}
      {choosing && <Typography variant="body2" color="text.secondary">{chosenText(batch, ticked.size)}</Typography>}
      {declined && <Typography variant="body2" color="text.secondary">{tr('Not now. Nothing was changed.')}</Typography>}
      {expired && <Typography variant="body2" color="text.secondary">{tr('This plan expired. Ask again to see it fresh.')}</Typography>}
      {batch.rows.length > 0 && !declined && !expired && (
        <PlanBatchRows
          rows={batch.rows}
          ticked={choosing ? ticked : null}
          onTick={(next) => setUnticked(new Set(choices.filter((number) => !next.has(number))))}
          disabled={busy}
          maxTries={batch.maxTries}
          label={tr('Changes to approve')}
        />
      )}
      {/* Under the rows, where Approve and run was: that is the part of a long card the person sees. */}
      {(active || ended) && !declined && <Progress batch={batch} />}
      {notUndone.length > 0 && (
        <Alert severity="warning">
          {tr('These could not be undone:')}
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>{notUndone.map((line) => <li key={line}>{line}</li>)}</Box>
        </Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {choosing && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            disabled={busy || ticked.size === 0}
            onClick={() => void run(() => approvePlanBatch(token, batch.id, choices.filter((number) => !ticked.has(number)), currentLanguage()))}
          >
            {busy ? tr('Starting…') : tr('Approve and run')}
          </Button>
          <Button variant="text" disabled={busy} onClick={() => void run(() => cancelPlanBatch(token, batch.id))}>{tr('Not now')}</Button>
        </Box>
      )}
      {active && (
        <Box>
          <Button variant="secondary" disabled={busy} onClick={() => void run(() => cancelPlanBatch(token, batch.id))}>{tr('Stop the rest')}</Button>
        </Box>
      )}
      {ended && askUndo && (
        <Box role="group" aria-label={tr('Undo all')} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2">{tr('Undo the {count} saved changes?', { count: batch.counts.done })}</Typography>
          <Button variant="secondary" onClick={handleUndo}>{tr('Yes, undo them')}</Button>
          <Button variant="text" onClick={() => setAskUndo(false)}>{tr('Keep them')}</Button>
        </Box>
      )}
      {ended && !askUndo && !batch.undone && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {batch.canRetry && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => retryPlanBatch(token, batch.id))}>{tr('Retry failed')}</Button>
          )}
          {onFix && toFix.length > 0 && (
            <Button variant="secondary" disabled={busy || busyChat} onClick={() => onFix(fixMessage(toFix))}>{tr('Fix with the assistant')}</Button>
          )}
          {batch.canUndo && (
            <Button variant="text" disabled={busy} onClick={() => setAskUndo(true)}>{busy ? tr('Undoing…') : tr('Undo all')}</Button>
          )}
        </Box>
      )}
    </Box>
  );
}

/** FR-90-07: how many rows are ticked, already there and refused. */
function chosenText(batch: PlanBatch, ticked: number): string {
  const parts = [tr('{count} of {total} ticked', { count: ticked, total: batch.counts.total })];
  if (batch.counts.skipped > 0) parts.push(tr('{count} already in your plan', { count: batch.counts.skipped }));
  const refused = batch.rows.filter((row) => row.state === 'UNTICKED' && row.failureKind !== null).length;
  if (refused > 0) parts.push(tr('{count} cannot be saved as they are', { count: refused }));
  return parts.join(' · ');
}

/** FR-90-24: the bar and the counts, said aloud at most every 10 seconds and at the end. */
function Progress({ batch }: { batch: PlanBatch }) {
  const { percent } = progressOf(batch);
  const state = tr(batch.undone ? 'Undone' : STATE_WORDS[batch.state]);
  const words = progressText(batch);
  const ended = !isActive(batch);
  const said = useSaid(`${state}. ${words}`, ended);
  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      {!ended && <ProgressBar value={percent} label={tr('{percent}% saved', { percent })} />}
      <Typography variant="body2">
        <Box component="span" sx={{ fontWeight: 600 }}>{state}</Box>
        {` · ${words}`}
      </Typography>
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
    </Box>
  );
}

function useSaid(text: string, now: boolean): string {
  const [said, setSaid] = useState(now ? '' : text);
  const last = useRef(Date.now());
  const wasRunning = useRef(!now);
  useEffect(() => {
    if (now) {
      // A batch that had ended before this page opened is not news.
      if (wasRunning.current) {
        setSaid(text);
      }
      wasRunning.current = false;
      return undefined;
    }
    wasRunning.current = true;
    const timer = window.setTimeout(() => {
      last.current = Date.now();
      setSaid(text);
    }, Math.max(0, SAY_EVERY_MS - (Date.now() - last.current)));
    return () => window.clearTimeout(timer);
  }, [text, now]);
  return said;
}
