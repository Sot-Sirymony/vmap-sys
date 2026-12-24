import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { proposePlanDates } from '../../api/aiPlanApi';
import { tr } from '../../i18n/translate';
import { toFailure } from '../../utils/formErrors';
import type { DateProposal, FillDatesMode, PlanDraftContent } from '../../types/vision';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Modal } from '../common/Modal';
import { type DraftUpdate, applyDateChanges } from './draftModel';
import { day } from './TaskChips';
import { useUndo } from './useUndo';

/** Saves the dream's own date. Rejects when it could not be saved. */
export type MoveDreamDate = (date: string) => Promise<unknown>;

type Args = {
  onChange: (update: DraftUpdate) => void;
  token: string;
  dreamId: number;
  dreamDate?: string | null;
  onMoveDreamDate: MoveDreamDate;
  saveDraft: () => Promise<void>;
};

type Confirm = { date: string; proposal?: DateProposal };

/**
 * V76 (FR-76-32, FR-76-33, FR-76-38): dates the server proposes, shown old to
 * new before anything changes, then put in with ten seconds to undo. A later
 * date for the dream itself is a saved field, so it is asked for on its own.
 */
export function useDateProposal({ onChange, token, dreamId, dreamDate, onMoveDreamDate, saveDraft }: Args) {
  const [busy, setBusy] = useState<FillDatesMode | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [proposal, setProposal] = useState<DateProposal | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const undo = useUndo();

  async function ask(mode: FillDatesMode) {
    setBusy(mode);
    setError('');
    setNote('');
    undo.clear();
    try {
      // The server works on the stored draft.
      await saveDraft();
      const answer = await proposePlanDates(token, dreamId, mode);
      if (answer.changes.length === 0 && answer.notFixed.length === 0 && !answer.dreamDate) {
        setNote(tr('No date needs to change.'));
      } else {
        setProposal(answer);
      }
    } catch (askError) {
      setError(askError instanceof Error ? tr(askError.message) : tr('Unable to work out the dates.'));
    } finally {
      setBusy(null);
    }
  }

  function put(changes: DateProposal['changes'], movedFrom?: string | null) {
    onChange((current: PlanDraftContent) => applyDateChanges(current, changes));
    const message = changes.length === 0 ? tr("Your dream's date was moved.")
      : changes.length === 1 ? tr('1 date set.') : tr('{count} dates set.', { count: changes.length });
    undo.offerUndo(message, () => {
      onChange((current: PlanDraftContent) => applyDateChanges(current, changes, true));
      if (movedFrom) {
        onMoveDreamDate(movedFrom).catch((moveError: unknown) => setError(toFailure(moveError, tr('Unable to save your dream.')).message));
      }
    });
  }

  function apply(answer: DateProposal) {
    setProposal(null);
    if (answer.dreamDate) {
      setConfirm({ date: answer.dreamDate, proposal: answer });
    } else {
      put(answer.changes);
    }
  }

  /** V94: the question waits for the answer, and shows a refusal itself. */
  async function moveDream({ date, proposal: waiting }: Confirm) {
    await onMoveDreamDate(date);
    put(waiting?.changes ?? [], dreamDate);
  }

  return { ask, busy, error, note, proposal, confirm, undo, apply, moveDream, dreamDate,
    askDreamDate: (date: string) => setConfirm({ date }), close: () => setProposal(null), closeConfirm: () => setConfirm(null) };
}

export type DateFlow = ReturnType<typeof useDateProposal>;

/** The messages, the preview and the question of one useDateProposal. */
export function DateFlowViews({ flow }: Readonly<{ flow: DateFlow }>) {
  const { offer } = flow.undo;
  return (
    <>
      {flow.error && <Alert severity="error">{flow.error}</Alert>}
      {flow.note && <Typography variant="body2" role="status">{flow.note}</Typography>}
      {offer && (
        <Alert severity="info" role="status" action={<MuiButton color="inherit" size="small" onClick={() => { offer.undo(); flow.undo.clear(); }}>{tr('Undo')}</MuiButton>}>
          {offer.message}
        </Alert>
      )}
      {flow.proposal && <Preview proposal={flow.proposal} dreamDate={flow.dreamDate} onApply={flow.apply} onClose={flow.close} />}
      {flow.confirm && (
        <ConfirmDialog title={tr("Move your dream's date?")} confirmLabel={tr('Move the date')}
          message={tr("Move your dream's date to {date}? This changes the dream itself.", { date: day(flow.confirm.date) })}
          onConfirm={() => flow.moveDream(flow.confirm as Confirm)} onClose={flow.closeConfirm} />
      )}
    </>
  );
}

function Preview({ proposal, dreamDate, onApply, onClose }: Readonly<{
  proposal: DateProposal;
  dreamDate?: string | null;
  onApply: (proposal: DateProposal) => void;
  onClose: () => void;
}>) {
  const { changes, notFixed } = proposal;
  const useful = changes.length > 0 || !!proposal.dreamDate;
  return (
    <Modal title={useful ? tr('Check these dates') : tr('Nothing could be moved')} onClose={onClose} fullScreenOnPhone
      footer={useful ? (
        <>
          <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
          <Button onClick={() => onApply(proposal)}>{tr('Apply')}</Button>
        </>
      ) : <Button variant="secondary" onClick={onClose}>{tr('Close')}</Button>}>
      <Box sx={{ display: 'grid', gap: 2 }}>
        {proposal.dreamDate && (
          <Typography variant="body2">
            {tr("Your dream's date would move from {from} to {to}.", { from: dreamDate ? day(dreamDate) : tr('No date'), to: day(proposal.dreamDate) })}
          </Typography>
        )}
        {changes.length > 0 && (
          <Box component="ul" aria-label={tr('Dates that would change')} sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
            {changes.map((change) => (
              <Box component="li" key={change.itemKey} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr auto' }, columnGap: 2 }}>
                <Typography variant="body2" sx={{ overflowWrap: 'anywhere', fontWeight: change.itemType === 'GOAL' ? 600 : 400,
                  pl: change.itemType === 'GOAL' ? 0 : change.itemType === 'STEP' ? 1.5 : 3 }}>
                  {change.title || tr('Untitled')}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ pl: { xs: 3, sm: 0 }, fontVariantNumeric: 'tabular-nums' }}>
                  {tr('{from} → {to}', { from: change.from ? day(change.from) : tr('No date'), to: day(change.to) })}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
        {notFixed.length > 0 && (
          <Box component="section" aria-labelledby="pb-not-fixed">
            <Typography id="pb-not-fixed" variant="subtitle2" component="h3">{tr('What this does not fix')}</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {notFixed.map((item, index) => (
                <Typography component="li" variant="body2" key={item.itemKey ?? index}>
                  {item.title ? `${item.title}: ` : ''}{tr(item.reason)}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
        <Typography variant="caption" color="text.secondary">{tr('Nothing is saved to your plan until you add it.')}</Typography>
      </Box>
    </Modal>
  );
}
