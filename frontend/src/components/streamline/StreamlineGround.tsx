import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  addStreamlineBelief, addStreamlineOption, addStreamlinePart, archiveStreamlineGroundAnswer, completeStreamlineGround,
  restoreStreamlineGroundAnswer, saveStreamlineGround, skipStreamlineGround, testStreamlineOption, updateStreamlineBelief,
  updateStreamlineOption, updateStreamlinePart,
} from '../../api/streamlineApi';
import { useToast } from '../../context/ToastContext';
import { useDialogAction } from '../../hooks/useDialogAction';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { CostUnit, StreamlineGround as Ground, StreamlineOption, StreamlinePart, StreamlineReview } from '../../types/streamline';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Modal } from '../common/Modal';
import { statusLabel } from '../common/StatusChip';
import { beliefInput, GroundBeliefs, type BeliefActions } from './GroundBeliefs';
import { GroundSuggestions } from './GroundSuggestions';
import { gapSentence, startsWithTool } from './groundLabels';

const PART_COUNT = 4;
const MAX_PARTS = 12;
const MAX_OPTIONS = 5;
type Kind = 'beliefs' | 'parts' | 'options';
type Drafts = { belief: string; part: string; option: string };
const EMPTY: Drafts = { belief: '', part: '', option: '' };

/** FR-82-19: unsaved lines are kept in this browser until saved. */
function useDrafts(reviewId: number): [Drafts, (patch: Partial<Drafts>) => void] {
  const key = `vms-streamline-ground-${reviewId}`;
  const [drafts, setDrafts] = useState<Drafts>(() => {
    try {
      return { ...EMPTY, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<Drafts>) };
    } catch {
      return EMPTY;
    }
  });
  const update = useCallback((patch: Partial<Drafts>) => {
    setDrafts((current) => {
      const next = { ...current, ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // A private window may refuse; the line then lives only on the page, which is harmless.
      }
      return next;
    });
  }, [key]);
  return [drafts, update];
}

export const PART_TITLES = (): string[] => [tr('The real goal'), tr('What you believe'), tr('What it is made of (optional)'), tr('A new answer')];

/**
 * V82 (FR-82-13 to FR-82-19): Boil it down, before stage 1. One screen in four
 * short parts with Back and Next; focus moves to the part's title. Every
 * answer is saved as it is given, so leaving half-way keeps it (as V46).
 * A coach sees the same parts read-only (FR-82-24).
 */
export function StreamlineGround({ token, review, readOnly, onReview, onFinished, ai = false }: {
  token: string;
  review: StreamlineReview;
  readOnly: boolean;
  onReview: (review: StreamlineReview) => void;
  /** Done or skipped: the page moves on to stage 1. */
  onFinished: () => void;
  /** FR-82-28, FR-82-29: offer AI suggestions (never to a coach, D-30-11). */
  ai?: boolean;
}) {
  const ground = review.ground as Ground;
  const { showToast } = useToast();
  const [part, setPart] = useState(0);
  const [error, setError] = useState('');
  const [doneError, setDoneError] = useState('');
  const [skipOpen, setSkipOpen] = useState(false);
  const [skipReason, setSkipReason] = useState('');
  const skipAction = useDialogAction();
  const [drafts, setDraft] = useDrafts(review.id);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const first = useRef(true);
  const pending = ground.state === 'PENDING';
  const editable = !readOnly && review.status === 'OPEN';
  const suggesting = ai && editable && pending;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    heading.current?.focus();
  }, [part]);

  /** Runs one save; a refusal keeps the typed text and says why (FR-82-19). */
  const run = useCallback(async (action: () => Promise<StreamlineReview>) => {
    setError('');
    try {
      onReview(await action());
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? tr(failure.message) : tr('That did not work. Try again.'));
      return false;
    }
  }, [onReview]);

  const remove = useCallback((kind: Kind, id: number, label: string) => {
    void run(() => archiveStreamlineGroundAnswer(token, review.id, kind, id)).then((saved) => saved && showToast(tr('{label} removed.', { label }), {
      action: { label: tr('Undo'), onClick: () => void run(() => restoreStreamlineGroundAnswer(token, review.id, kind, id)) },
    }));
  }, [run, showToast, token, review.id]);

  const beliefActions: BeliefActions = {
    add: (text) => run(() => addStreamlineBelief(token, review.id, { text, basis: null, limit: false })),
    update: (belief, patch) => run(() => updateStreamlineBelief(token, review.id, belief.id, beliefInput(belief, patch))),
    remove: (belief) => remove('beliefs', belief.id, tr('Belief')),
  };

  function finish() {
    setDoneError('');
    completeStreamlineGround(token, review.id)
      .then((updated) => { onReview(updated); onFinished(); })
      .catch((refusal: unknown) => setDoneError(refusal instanceof Error ? tr(refusal.message) : tr('That did not work. Try again.')));
  }

  function closeSkip() {
    skipAction.close();
    setSkipOpen(false);
  }

  const titles = PART_TITLES();
  return (
    <Box component="section" aria-labelledby="ground-title" sx={{ ...surface('card'), display: 'grid', gap: 2 }} data-testid="streamline-ground">
      <Box sx={{ display: 'grid', gap: 0.5 }}>
        <Typography id="ground-title" variant="h2">{tr('Before you start: Boil it down')}</Typography>
        <Typography variant="body1">
          {tr('Strip the problem to what you are sure is true, then build an answer up from there. The five stages come after.')}
        </Typography>
        {ground.state === 'NOT_NEEDED' && <Alert severity="info">{tr('Skipped: {reason}', { reason: tr(ground.reason ?? '') })}</Alert>}
        {ground.state === 'DONE' && <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Done')}</Typography>}
      </Box>

      <div>
        <Typography variant="body2" color="text.secondary">{tr('{current} of {total}', { current: part + 1, total: PART_COUNT })}</Typography>
        <Typography variant="h6" component="h3" tabIndex={-1} ref={heading} sx={{ outline: 'none' }} data-testid="ground-part-title">
          {titles[part]}
        </Typography>
      </div>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      {part === 0 && <RealGoalPart key={review.id} ground={ground} review={review} editable={editable} onSave={(realGoal) => run(() =>
        saveStreamlineGround(token, review.id, { realGoal, usualCost: ground.usualCost, costUnit: ground.costUnit }))} />}
      {part === 1 && (
        <>
          <Typography variant="body2">{tr('Write what you believe about this, one line each. Then mark how you know it.')}</Typography>
          {suggesting && (
            <GroundSuggestions token={token} reviewId={review.id} kind="BELIEF"
              onAdd={(card) => run(() => addStreamlineBelief(token, review.id, { text: card.detail, basis: 'NOT_SURE', limit: false, itemId: card.itemId ?? null }))} />
          )}
          <GroundBeliefs beliefs={ground.beliefs} items={review.items} readOnly={!editable} draft={drafts.belief}
            onDraft={(belief) => setDraft({ belief })} actions={beliefActions} />
        </>
      )}
      {part === 2 && (
        <PartsPart ground={ground} editable={editable} draft={drafts.part} onDraft={(text) => setDraft({ part: text })}
          suggestions={suggesting ? (
            <GroundSuggestions token={token} reviewId={review.id} kind="PART"
              onAdd={(card) => run(() => addStreamlinePart(token, review.id, { name: card.detail, cost: null }))} />
          ) : null}
          onCost={(usualCost, costUnit) => run(() => saveStreamlineGround(token, review.id, { realGoal: ground.realGoal, usualCost, costUnit }))}
          onAdd={(name, cost) => run(() => addStreamlinePart(token, review.id, { name, cost }))}
          onUpdate={(item, name, cost) => run(() => updateStreamlinePart(token, review.id, item.id, { name, cost }))}
          onRemove={(item) => remove('parts', item.id, tr('Part'))} />
      )}
      {part === 3 && (
        <OptionsPart ground={ground} review={review} editable={editable} draft={drafts.option} onDraft={(text) => setDraft({ option: text })}
          onAdd={(text) => run(() => addStreamlineOption(token, review.id, { text, nobodyUses: false }))}
          onUpdate={(item, text, nobodyUses) => run(() => updateStreamlineOption(token, review.id, item.id, { text, nobodyUses }))}
          onRemove={(item) => remove('options', item.id, tr('Answer'))}
          onTest={async (item, dueDate, stepId) => onReview(await testStreamlineOption(token, review.id, item.id, { dueDate, stepId }))} />
      )}

      {/* NFR-82-01: one solid button, Next on parts 1 to 3 and Done on part 4. */}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', borderTop: '1px solid var(--divider)', pt: 2 }}>
        {part > 0 && <Button variant="text" onClick={() => setPart(part - 1)}>{tr('Back')}</Button>}
        {part < PART_COUNT - 1 && <Button onClick={() => setPart(part + 1)}>{tr('Next')}</Button>}
        {part === 2 && <Button variant="text" onClick={() => setPart(3)}>{tr('Skip this part')}</Button>}
        {part === PART_COUNT - 1 && editable && pending && <Button onClick={finish}>{tr('Done')}</Button>}
        {editable && pending && <Button variant="secondary" onClick={() => setSkipOpen(true)}>{tr('Skip Boil it down…')}</Button>}
        {part === PART_COUNT - 1 && !pending && editable && <Button variant="secondary" onClick={onFinished}>{tr('Go to stage 1')}</Button>}
        {doneError && <Alert severity="warning" role="alert" sx={{ flexBasis: '100%' }} data-testid="ground-done-refused">{doneError}</Alert>}
      </Box>

      {skipOpen && (
        <Modal onClose={closeSkip} locked={skipAction.locked} title={tr('Why skip Boil it down?')}>
          <Box component="form" sx={{ display: 'grid', gap: 2 }} onSubmit={(event) => {
            event.preventDefault();
            void skipAction.run(async () => onReview(await skipStreamlineGround(token, review.id, skipReason.trim())), tr('That did not work. Try again.'))
              .then((skipped) => {
                if (!skipped) return;
                setSkipOpen(false);
                onFinished();
              });
          }}>
            <TextField multiline minRows={2} label={tr('Reason (at least 10 characters)')} value={skipReason}
              onChange={(event) => setSkipReason(event.target.value)} autoFocus />
            <FormError failure={skipAction.failure} slow={skipAction.slow} />
            <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
              <Button type="submit" disabled={skipAction.running || skipReason.trim().length < 10}>{tr('Skip Boil it down')}</Button>
              <Button variant="secondary" disabled={skipAction.locked} onClick={closeSkip}>{tr('Cancel')}</Button>
            </Box>
          </Box>
        </Modal>
      )}
    </Box>
  );
}

/** Part 1 (FR-82-14): the result, not the tool. The hint never blocks. */
function RealGoalPart({ ground, review, editable, onSave }: {
  ground: Ground; review: StreamlineReview; editable: boolean; onSave: (realGoal: string | null) => Promise<boolean>;
}) {
  const [text, setText] = useState(ground.realGoal ?? '');
  const anchor = review.anchorType === 'GOAL' ? tr('Goal') : tr('Step');
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2">{tr('What result do you want? Write the result, not the tool.')}</Typography>
      <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
        {tr('{anchor} {code}: {title}', { anchor, code: review.anchorCode, title: review.anchorTitle })}
      </Typography>
      {editable ? (
        <TextField label={tr('The real goal')} value={text} multiline minRows={2} slotProps={{ htmlInput: { maxLength: 300 } }}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => {
            const trimmed = text.trim();
            if (trimmed !== (ground.realGoal ?? '')) void onSave(trimmed || null);
          }}
          helperText={startsWithTool(text) ? tr('Is that the result, or one way to get it?') : ' '} />
      ) : (
        <Typography variant="body1" sx={{ fontWeight: 600 }}>{ground.realGoal ?? tr('No real goal written.')}</Typography>
      )}
    </Box>
  );
}

/** Part 3 (FR-82-17): the usual cost, the parts, and the gap in words as it is typed. */
function PartsPart({ ground, editable, draft, onDraft, suggestions, onCost, onAdd, onUpdate, onRemove }: {
  ground: Ground; editable: boolean; draft: string; onDraft: (text: string) => void; suggestions: ReactNode;
  onCost: (cost: number | null, unit: CostUnit | null) => Promise<boolean>;
  onAdd: (name: string, cost: number | null) => Promise<boolean>;
  onUpdate: (part: StreamlinePart, name: string, cost: number | null) => Promise<boolean>;
  onRemove: (part: StreamlinePart) => void;
}) {
  const [usual, setUsual] = useState(ground.usualCost === null ? '' : String(ground.usualCost));
  const [unit, setUnit] = useState<CostUnit>(ground.costUnit ?? 'MONEY');
  const [draftCost, setDraftCost] = useState('');
  const full = ground.parts.length >= MAX_PARTS;
  const number = (value: string) => (value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value));

  // The sentence follows what is typed, before it is saved.
  const typedUsual = number(usual);
  const total = ground.parts.reduce((sum, item) => sum + (item.cost ?? 0), 0) + (number(draftCost) ?? 0);
  const share = typedUsual && typedUsual > 0 && (ground.parts.length > 0 || number(draftCost) !== null) ? Math.round((total * 100) / typedUsual) : null;
  const sentence = gapSentence(share === null ? null : total, typedUsual, share);

  async function add() {
    const name = draft.trim();
    if (!name || full) return;
    if (await onAdd(name, number(draftCost))) {
      onDraft('');
      setDraftCost('');
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="body2">{tr('What does it usually cost, and what is it made of? The gap shows where assumptions hide.')}</Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <TextField size="small" type="number" label={tr('Usual cost')} value={usual} disabled={!editable} sx={{ width: 160 }}
          slotProps={{ htmlInput: { min: 0, step: 'any' } }}
          onChange={(event) => setUsual(event.target.value)}
          onBlur={() => { if (number(usual) !== ground.usualCost) void onCost(number(usual), number(usual) === null ? null : unit); }} />
        <TextField select size="small" label={tr('In')} value={unit} disabled={!editable} sx={{ width: 140 }}
          onChange={(event) => {
            const chosen = event.target.value as CostUnit;
            setUnit(chosen);
            if (number(usual) !== null) void onCost(number(usual), chosen);
          }}>
          <MenuItem value="MONEY">{tr('Money')}</MenuItem>
          <MenuItem value="HOURS">{tr('Hours')}</MenuItem>
        </TextField>
      </Box>
      {suggestions}
      <Box component="ol" aria-label={tr('Parts')} sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.75 }}>
        {ground.parts.map((item) => <PartRow key={item.id} part={item} editable={editable} onUpdate={onUpdate} onRemove={onRemove} />)}
      </Box>
      {editable && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField size="small" label={tr('A part')} value={draft} disabled={full} sx={{ flex: '1 1 200px' }}
            slotProps={{ htmlInput: { maxLength: 120 } }}
            helperText={full ? tr('Up to {count} parts. Remove one to add another.', { count: MAX_PARTS }) : ' '}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void add(); } }} />
          <TextField size="small" type="number" label={tr('Cost')} value={draftCost} disabled={full} sx={{ width: 120 }}
            slotProps={{ htmlInput: { min: 0, step: 'any' } }}
            onChange={(event) => setDraftCost(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void add(); } }} />
          <Button variant="secondary" onClick={() => void add()} disabled={full || !draft.trim()}>{tr('Add')}</Button>
        </Box>
      )}
      {sentence && <Typography variant="body2" sx={{ fontWeight: 600 }} role="status" aria-live="polite" data-testid="ground-gap">{sentence}</Typography>}
    </Box>
  );
}

function PartRow({ part, editable, onUpdate, onRemove }: {
  part: StreamlinePart; editable: boolean;
  onUpdate: (part: StreamlinePart, name: string, cost: number | null) => Promise<boolean>; onRemove: (part: StreamlinePart) => void;
}) {
  const [name, setName] = useState(part.name);
  const [cost, setCost] = useState(part.cost === null ? '' : String(part.cost));
  const save = () => {
    const value = cost.trim() === '' ? null : Number(cost);
    if (name.trim() && (name.trim() !== part.name || value !== part.cost)) void onUpdate(part, name.trim(), value);
  };
  if (!editable) {
    return <Box component="li"><Typography variant="body2">{part.name}{part.cost !== null && ` · ${part.cost}`}</Typography></Box>;
  }
  return (
    <Box component="li" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      <TextField size="small" label={tr('Part')} value={name} sx={{ flex: '1 1 200px' }} slotProps={{ htmlInput: { maxLength: 120 } }}
        onChange={(event) => setName(event.target.value)} onBlur={save} />
      <TextField size="small" type="number" label={tr('Cost')} value={cost} sx={{ width: 120 }} slotProps={{ htmlInput: { min: 0, step: 'any' } }}
        onChange={(event) => setCost(event.target.value)} onBlur={save} />
      <Button variant="text" onClick={() => onRemove(part)} aria-label={tr('Remove part {name}', { name: part.name })}>{tr('Remove')}</Button>
    </Box>
  );
}

/** Part 4 (FR-82-18): up to 5 new answers, each can be tested small. */
function OptionsPart({ ground, review, editable, draft, onDraft, onAdd, onUpdate, onRemove, onTest }: {
  ground: Ground; review: StreamlineReview; editable: boolean; draft: string; onDraft: (text: string) => void;
  onAdd: (text: string) => Promise<boolean>;
  onUpdate: (option: StreamlineOption, text: string, nobodyUses: boolean) => Promise<boolean>;
  onRemove: (option: StreamlineOption) => void;
  /** V94: rejects with the reason, for the dialog. */
  onTest: (option: StreamlineOption, dueDate: string, stepId?: number) => Promise<void>;
}) {
  const [testing, setTesting] = useState<StreamlineOption | null>(null);
  const full = ground.options.length >= MAX_OPTIONS;
  async function add() {
    const text = draft.trim();
    if (text && !full && (await onAdd(text))) onDraft('');
  }
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="body2">{tr('Built from your checked facts, what would you try if nobody had done this before?')}</Typography>
      <Box component="ol" aria-label={tr('New answers')} sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
        {ground.options.map((option) => (
          <OptionRow key={option.id} option={option} editable={editable} onUpdate={onUpdate} onRemove={onRemove} onTest={() => setTesting(option)} />
        ))}
      </Box>
      {ground.options.length === 0 && !editable && <Typography variant="body2">{tr('No new answers written.')}</Typography>}
      {editable && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <TextField size="small" label={tr('A new answer')} value={draft} disabled={full} sx={{ flex: '1 1 260px' }}
            slotProps={{ htmlInput: { maxLength: 300 } }}
            helperText={full ? tr('Up to {count} new answers. Remove one to add another.', { count: MAX_OPTIONS }) : ' '}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void add(); } }} />
          <Button variant="secondary" onClick={() => void add()} disabled={full || !draft.trim()}>{tr('Add')}</Button>
        </Box>
      )}
      {testing && (
        <TestDialog option={testing} review={review} onClose={() => setTesting(null)}
          onTest={(dueDate, stepId) => onTest(testing, dueDate, stepId)} />
      )}
    </Box>
  );
}

function OptionRow({ option, editable, onUpdate, onRemove, onTest }: {
  option: StreamlineOption; editable: boolean;
  onUpdate: (option: StreamlineOption, text: string, nobodyUses: boolean) => Promise<boolean>;
  onRemove: (option: StreamlineOption) => void; onTest: () => void;
}) {
  const [text, setText] = useState(option.text);
  const tested = option.testCode !== null;
  const test = tested && (
    <Typography variant="body2" data-testid="option-test">
      {tr('Test {code}: {status}, due {date}', { code: option.testCode ?? '', status: option.testStatus ? statusLabel(option.testStatus) : '', date: option.testDueDate ?? '—' })}
    </Typography>
  );
  if (!editable) {
    return (
      <Box component="li" sx={{ ...surface('inset'), p: 1 }}>
        <Typography variant="body2">{option.text}{option.nobodyUses && ` · ${tr('Nobody I know does it this way')}`}</Typography>
        {test}
      </Box>
    );
  }
  return (
    <Box component="li" sx={{ ...surface('inset'), p: 1, display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField size="small" label={tr('New answer')} value={text} sx={{ flex: '1 1 260px' }} slotProps={{ htmlInput: { maxLength: 300 } }}
          onChange={(event) => setText(event.target.value)}
          onBlur={() => { if (text.trim() && text.trim() !== option.text) void onUpdate(option, text.trim(), option.nobodyUses); }} />
        {!tested && <Button variant="secondary" onClick={onTest}>{tr('Test it small')}</Button>}
        <Button variant="text" onClick={() => onRemove(option)} aria-label={tr('Remove answer {text}', { text: option.text })}>{tr('Remove')}</Button>
      </Box>
      <FormControlLabel control={<Checkbox size="small" checked={option.nobodyUses}
        onChange={(event) => void onUpdate(option, option.text, event.target.checked)} />} label={tr('Nobody I know does it this way')} />
      {test}
    </Box>
  );
}

/** FR-82-06: a due date, and a step when the review is of a goal (none makes a new step). */
function TestDialog({ option, review, onClose, onTest }: {
  option: StreamlineOption; review: StreamlineReview; onClose: () => void; onTest: (dueDate: string, stepId?: number) => Promise<void>;
}) {
  const [dueDate, setDueDate] = useState('');
  const [stepId, setStepId] = useState<number | ''>('');
  const action = useDialogAction();
  const steps = review.items.filter((item) => item.kind === 'STEP' && !item.archived && item.status !== 'COMPLETED');
  return (
    <Modal title={tr('Test it small')} onClose={onClose} locked={action.locked}>
      <Box component="form" sx={{ display: 'grid', gap: 2 }} onSubmit={(event) => {
        event.preventDefault();
        void action.run(() => onTest(dueDate, stepId === '' ? undefined : stepId), tr('That did not work. Try again.')).then((added) => added && onClose());
      }}>
        <Typography variant="body2">{tr('This adds "{text}" to your plan as a trial, with you as the owner.', { text: option.text })}</Typography>
        <TextField type="date" label={tr('Due date')} value={dueDate} onChange={(event) => setDueDate(event.target.value)}
          slotProps={{ inputLabel: { shrink: true } }} required autoFocus />
        {review.anchorType === 'GOAL' && (
          <TextField select label={tr('On which step?')} value={stepId} onChange={(event) => setStepId(event.target.value === '' ? '' : Number(event.target.value))}>
            <MenuItem value="">{tr('A new step on this goal')}</MenuItem>
            {steps.map((item) => <MenuItem key={item.id} value={item.stepId ?? item.id}>{item.code} · {item.title}</MenuItem>)}
          </TextField>
        )}
        <FormError failure={action.failure} slow={action.slow} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={action.running || !dueDate}>{tr('Add the trial')}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{tr('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}

/**
 * FR-82-13: the stepper's entry ahead of the five stages, "Before you start:
 * Boil it down", with its state in words. Nothing for a review started before V82.
 */
export function GroundStepLink({ review, selected, onChoose }: { review: StreamlineReview; selected: boolean; onChoose: () => void }) {
  if (!review.ground) return null;
  const state = review.ground.state === 'DONE' ? tr('Done') : review.ground.state === 'NOT_NEEDED' ? tr('Skipped') : tr('Not started');
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <Button variant="text" onClick={onChoose} aria-current={selected ? 'step' : undefined}>
        {tr('Before you start: Boil it down')}
      </Button>
      <Typography variant="caption" sx={{ color: 'var(--text-secondary)' }} data-testid="ground-state">{state}</Typography>
    </Box>
  );
}
