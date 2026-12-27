import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { clarifyDream, restateDream, saveClarifiedField } from '../../api/aiPlanApi';
import { updateDream } from '../../api/dreamApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import { tr } from '../../i18n/translate';
import type {
  ClarifyField, ClarifyQuestion, Dream, DreamClarity, DreamPart, DreamRestatement, DreamType, PlanDraftContent, Priority, VisionArea,
} from '../../types/vision';
import { dreamRequest } from '../../utils/entityRequests';
import { localToday } from '../../utils/taskBreakdown';
import { AiFailed } from '../ai/AiStateLine';
import { aiFailureText, useAfterAiRequest } from '../ai/aiState';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { DreamPartRow } from './DreamPartRow';
import { DreamQuestion } from './DreamQuestion';
import { type DraftUpdate, addClarification, editClarification, removeClarification } from './draftModel';
import {
  COUNTED_PARTS, DREAM_PARTS, METHOD_QUESTIONS, PART_LABELS, dateHelp, fallbackClarity, partValue, stateOf,
  unclearParts, withPart,
} from './dreamClarity';
import { Disclosure } from './parts';

/** FR-56-02: how long "Saved" and Undo stay under a part. */
export const UNDO_MS = 10_000;
const MAX_QUESTIONS = 3;

const TYPE_LABELS: Record<DreamType, string> = { SHORT_TERM: 'Short Term', LONG_TERM: 'Long Term', LIFETIME: 'Lifetime' };
const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const priorityLabel = (priority: Priority) => tr(priority.charAt(0) + priority.slice(1).toLowerCase());

type Props = {
  dream: Dream;
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  onDreamChange: (dream: Dream) => void;
  token: string;
  language: string;
  aiReady: boolean;
  /** The server's clarity check (FR-56-17), refreshed by the page after each save; null until it answers. */
  clarity?: DreamClarity | null;
  /** Next: goals. */
  onDone: () => void;
  /** FR-56-13: move to Goals and record the choice for the stage mark. */
  onPlanAnyway?: () => void;
  /** FR-56-02: lets the page save a changed field before Next, Back or a stage click. */
  registerFlush?: (flush: (() => Promise<boolean> | null) | null) => void;
};

type Edit = { part: DreamPart; text: string };
type Saved = { part: DreamPart; previous: string };
type Failed = { part: DreamPart; message: string };

/**
 * V56: stage 1 of Build my plan, Your dream. One dream card with five parts
 * that are edited in place (FR-56-01, FR-56-02), each with its clarity state
 * from the server's rule check and one hint (FR-56-03 to FR-56-06). With AI,
 * Help me make it clearer asks up to three questions, each under the part it
 * is about, and an answer fills that part in one tap (FR-56-07, FR-56-08);
 * without AI, each unclear part offers the method's question (FR-56-10).
 * Answers are kept as notes for later suggestions (FR-56-09). The stage ends
 * with one line, never a gate (FR-56-13, BR-56-04).
 */
export function ClarifyStage({ dream, content, onChange, onDreamChange, token, language, aiReady, clarity: given,
  onDone, onPlanAnyway, registerFlush }: Props) {
  const clarity = given ?? fallbackClarity(dream);
  const notes = content.clarifications ?? [];
  const clearCount = COUNTED_PARTS.filter((part) => stateOf(clarity, part) === 'CLEAR').length;
  const allClear = clearCount === COUNTED_PARTS.length;
  const unclear = COUNTED_PARTS.length - clearCount;

  const [edit, setEditState] = useState<Edit | null>(null);
  const editRef = useRef<Edit | null>(null);
  const setEdit = (next: Edit | null) => {
    editRef.current = next;
    setEditState(next);
  };
  const [saving, setSaving] = useState<DreamPart | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);
  const [question, setQuestion] = useState<ClarifyQuestion | null>(null);
  const [asked, setAsked] = useState(0);
  const [ended, setEnded] = useState(false);
  const [method, setMethod] = useState<ClarifyField | null>(null);
  const [restatement, setRestatement] = useState<DreamRestatement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setErrorText] = useState('');
  // V113 (FR-113-15): the AI request that failed, for Try again; none for a failed save.
  const [retry, setRetry] = useState<(() => void) | null>(null);
  const setError = (text: string) => {
    setErrorText(text);
    if (!text) setRetry(null);
  };
  const afterRequest = useAfterAiRequest();
  const [touched, setTouched] = useState(false);
  const [arrivedClear, setArrivedClear] = useState<boolean | null>(given ? given.clearCount === 4 : null);
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [menu, setMenu] = useState<{ kind: 'area' | 'type' | 'priority'; anchor: HTMLElement } | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteEdit, setNoteEdit] = useState<{ index: number; text: string } | null>(null);
  const latestDream = useRef(dream);
  latestDream.current = dream;

  // FR-56-14: "already clear" is decided once, on the first answer of the server's check.
  useEffect(() => {
    if (given && arrivedClear === null) {
      setArrivedClear(given.clearCount === 4);
    }
  }, [given, arrivedClear]);

  useEffect(() => {
    let live = true;
    listVisionAreas(token).then((rows) => live && setAreas(rows ?? [])).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token]);

  useEffect(() => {
    if (!saved) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSaved(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [saved]);

  /** Saves one part to the dream (DC-FR-18: straight to the dream). A failed save keeps the text (FR-56-02). */
  const savePart = useCallback(async (part: DreamPart, raw: string, undoable = true): Promise<boolean> => {
    const current = latestDream.current;
    const value = raw.trim();
    const previous = partValue(current, part);
    if (value === previous) {
      return true;
    }
    if (part === 'TITLE' && !value) {
      setFailed({ part, message: tr('Your dream needs a title.') });
      return false;
    }
    setSaving(part);
    setFailed(null);
    setTouched(true);
    try {
      const next = await updateDream(token, current.id, dreamRequest(withPart(current, part, value)));
      latestDream.current = next;
      onDreamChange(next);
      setSaved(undoable ? { part, previous } : null);
      return true;
    } catch (saveError) {
      setFailed({ part, message: saveError instanceof Error ? tr(saveError.message) : tr('Unable to save your dream.') });
      return false;
    } finally {
      setSaving(null);
    }
  }, [token, onDreamChange]);

  /** Saves the part being typed; the field closes only when the save worked. */
  const commit = useCallback(async () => {
    const current = editRef.current;
    if (!current) {
      return true;
    }
    const ok = await savePart(current.part, current.text);
    if (ok && editRef.current === current) {
      setEdit(null);
    }
    return ok;
  }, [savePart]);

  // FR-56-02: the page asks before Next, Back or a stage click; null when nothing is waiting.
  const commitRef = useRef(commit);
  commitRef.current = commit;
  useEffect(() => {
    registerFlush?.(() => {
      const current = editRef.current;
      return current && current.text.trim() !== partValue(latestDream.current, current.part) ? commitRef.current() : null;
    });
    return () => {
      registerFlush?.(null);
      // Leaving the page with a changed field: save it on the way out.
      const current = editRef.current;
      if (current && current.text.trim() !== partValue(latestDream.current, current.part)) {
        void commitRef.current();
      }
    };
  }, [registerFlush]);

  function startEdit(part: DreamPart) {
    if (edit && edit.part !== part) {
      void commit();
    }
    setEdit({ part, text: partValue(dream, part) });
  }

  async function undo(item: Saved) {
    setSaved(null);
    if (item.part === 'TITLE' && !item.previous) {
      return;
    }
    await savePart(item.part, item.previous, false);
  }

  async function saveContext(change: Partial<Dream>) {
    setMenu(null);
    setTouched(true);
    setFailed(null);
    try {
      const next = await updateDream(token, dream.id, dreamRequest({ ...latestDream.current, ...change }));
      latestDream.current = next;
      onDreamChange(next);
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save your dream.'));
    }
  }

  // ---------- FR-56-07, FR-56-08, FR-56-12: questions that fill the dream ----------

  async function ask(answers = notes) {
    setBusy(true);
    setError('');
    setTouched(true);
    setEnded(false);
    try {
      const next = await clarifyDream(token, dream.id, language, answers, unclearParts(clarity));
      if (next.done || !next.question) {
        setQuestion(null);
        setEnded(true);
      } else {
        setQuestion(next);
        setAsked((count) => count + 1);
      }
    } catch (askError) {
      setRetry(() => () => void ask(answers));
      setError(aiFailureText(askError));
    } finally {
      setBusy(false);
      afterRequest();
    }
  }

  async function answerQuestion(answer: string, useAs: boolean) {
    if (!question?.question) {
      return;
    }
    const item = { question: question.question, answer };
    setBusy(true);
    setError('');
    const field = question.field ?? null;
    if (useAs && field) {
      const previous = partValue(latestDream.current, field);
      try {
        const next = await saveClarifiedField(token, dream.id, field, answer);
        latestDream.current = next;
        onDreamChange(next);
        setSaved({ part: field, previous });
      } catch (saveError) {
        setBusy(false);
        setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save to your dream.'));
        return;
      }
    }
    const kept = addClarification(content, item).clarifications ?? [];
    onChange((draft) => addClarification(draft, item));
    if (asked >= MAX_QUESTIONS) {
      setBusy(false);
      setQuestion(null);
      setEnded(true);
      return;
    }
    await ask(kept);
  }

  function enough() {
    setQuestion(null);
    setEnded(true);
  }

  async function answerMethod(part: ClarifyField, answer: string) {
    const ok = await savePart(part, answer);
    if (ok) {
      setMethod(null);
    }
  }

  // ---------- FR-56-11: the dream in one sentence ----------

  async function restate() {
    setBusy(true);
    setError('');
    setTouched(true);
    try {
      setRestatement(await restateDream(token, dream.id, language, notes));
    } catch (restateError) {
      setRetry(() => () => void restate());
      setError(aiFailureText(restateError));
    } finally {
      setBusy(false);
      afterRequest();
    }
  }

  async function useRestatement(sentence: string) {
    if (await savePart('TITLE', sentence)) {
      setRestatement(null);
    }
  }

  function keepImproving() {
    const first = unclearParts(clarity)[0];
    if (first) {
      startEdit(first);
    }
  }

  const area = areas.find((item) => item.id === dream.visionAreaId);
  const today = localToday();
  const questionFor = (part: DreamPart) => question && question.question && question.field === part ? question : null;
  const looseQuestion = question?.question && !question.field ? question : null;
  const asking = question !== null;

  function partChildren(part: DreamPart) {
    const forPart = questionFor(part);
    if (forPart?.question) {
      return (
        <DreamQuestion question={forPart.question} field={forPart.field} counter={{ number: Math.min(asked, MAX_QUESTIONS), max: MAX_QUESTIONS }}
          useAsDefault={stateOf(clarity, part) !== 'CLEAR'} busy={busy}
          onAnswer={(answer, useAs) => void answerQuestion(answer, useAs)} onEnough={enough} />
      );
    }
    if (part === 'PRIORITY' || aiReady || stateOf(clarity, part) === 'CLEAR') {
      return null;
    }
    if (method === part) {
      return (
        <DreamQuestion question={tr(METHOD_QUESTIONS[part])} field={part} useAsDefault alwaysFill busy={saving !== null}
          answerLabel={tr('Use as {part}', { part: tr(PART_LABELS[part]) })} onAnswer={(answer) => void answerMethod(part, answer)} onCancel={() => setMethod(null)} />
      );
    }
    return (
      <Box>
        <Button variant="text" onClick={() => setMethod(part)}>{tr('Answer a question')}</Button>
      </Box>
    );
  }

  function dateLine() {
    const help = dateHelp(dream.targetDate, today, dream.dreamType);
    if (!help) {
      return null;
    }
    return (
      <>
        <Typography variant="caption" color={help.values ? 'text.secondary' : 'warning.dark'} data-testid="dream-date-help">
          {tr(help.text, help.values)}
        </Typography>
        {help.shortTermFar && (
          <Typography variant="caption" color="text.secondary">
            {tr('Short-term dreams are usually within a year. Change the type or the date?')}
          </Typography>
        )}
      </>
    );
  }

  return (
    <Stack spacing={1.5} data-testid="dream-card">
      {/* FR-56-14: an already clear dream is confirmed in one tap. */}
      {arrivedClear && allClear && !touched && (
        <Alert severity="success" action={<Button onClick={onDone}>{tr('Looks good, plan it')}</Button>}>
          {tr('Your dream is clear.')}
        </Alert>
      )}

      {/* FR-56-01: the context line; each part can be changed from a small menu. */}
      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }} aria-label={tr('Area, type and priority')} role="group">
        <Chip size="small" variant="outlined" label={area?.name ?? tr('Vision area')} aria-haspopup="menu"
          onClick={(event) => setMenu({ kind: 'area', anchor: event.currentTarget })} />
        <Chip size="small" variant="outlined" label={tr(TYPE_LABELS[dream.dreamType] ?? 'Long Term')} aria-haspopup="menu"
          onClick={(event) => setMenu({ kind: 'type', anchor: event.currentTarget })} />
        <Chip size="small" variant="outlined" label={priorityLabel(dream.priority ?? 'MEDIUM')} aria-haspopup="menu"
          onClick={(event) => setMenu({ kind: 'priority', anchor: event.currentTarget })} />
      </Box>
      <Menu anchorEl={menu?.anchor} open={menu !== null} onClose={() => setMenu(null)}>
        {menu?.kind === 'area' && areas.filter((item) => !item.archived).map((item) => (
          <MenuItem key={item.id} selected={item.id === dream.visionAreaId} onClick={() => void saveContext({ visionAreaId: item.id })}>
            {item.name}
          </MenuItem>
        ))}
        {menu?.kind === 'type' && (Object.keys(TYPE_LABELS) as DreamType[]).map((type) => (
          <MenuItem key={type} selected={type === dream.dreamType} onClick={() => void saveContext({ dreamType: type })}>{tr(TYPE_LABELS[type])}</MenuItem>
        ))}
        {menu?.kind === 'priority' && PRIORITIES.map((priority) => (
          <MenuItem key={priority} selected={priority === dream.priority} onClick={() => void saveContext({ priority })}>{priorityLabel(priority)}</MenuItem>
        ))}
      </Menu>

      {/* FR-56-06: the clarity line, announced when it changes. */}
      <Typography id="pb-dream-dream" tabIndex={-1} variant="body2" sx={{ fontWeight: 600 }} role="status" aria-live="polite"
        data-testid="dream-clarity-line">
        {tr('{count} of 4 parts clear', { count: clearCount })}
      </Typography>

      <Box>
        {DREAM_PARTS.map((part) => (
          <DreamPartRow key={part} part={part} value={partValue(dream, part)} state={stateOf(clarity, part)}
            editing={edit?.part === part ? edit.text : null} saving={saving === part} saved={saved?.part === part}
            failed={failed?.part === part ? failed.message : null}
            dateLine={part === 'TARGET_DATE' ? dateLine() : undefined}
            onStartEdit={() => startEdit(part)}
            onEditChange={(text) => setEdit({ part, text })}
            onCommit={() => void commit()}
            onCancelEdit={() => {
              setEdit(null);
              setFailed(null);
            }}
            onUndo={() => saved && void undo(saved)}
            onRetry={() => (editRef.current ? void commit() : undefined)}
            onPriority={(priority) => void savePart('PRIORITY', priority)}>
            {partChildren(part)}
          </DreamPartRow>
        ))}
      </Box>

      {looseQuestion?.question && (
        <DreamQuestion question={looseQuestion.question} counter={{ number: Math.min(asked, MAX_QUESTIONS), max: MAX_QUESTIONS }}
          useAsDefault={false} busy={busy} onAnswer={(answer) => void answerQuestion(answer, false)} onEnough={enough} />
      )}

      {/* FR-56-07 and FR-56-11: AI help, only when the user asks. */}
      {aiReady && !asking && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          {notes.length < MAX_QUESTIONS && asked < MAX_QUESTIONS && (
            <Box>
              <Button variant={allClear ? 'secondary' : 'primary'} disabled={busy} onClick={() => void ask()}>{tr('Help me make it clearer')}</Button>
              <Typography variant="caption" color="text.secondary" component="p" sx={{ m: 0, mt: 0.5 }}>
                {tr('Up to 3 short questions. Uses your AI allowance.')}
              </Typography>
            </Box>
          )}
          <Button variant="secondary" disabled={busy} onClick={() => void restate()}>{tr('Say it in one sentence')}</Button>
        </Box>
      )}
      {busy && <Loading />}
      {error && (aiReady || !retry) && <AiFailed message={error} onRetry={retry ?? undefined} busy={busy} />}

      {/* FR-56-12: That's enough questions never says the dream is clear when it is not. */}
      {ended && !allClear && (
        <Alert severity="info" role="status">
          {unclear === 1
            ? tr('OK. 1 part could still be clearer; you can plan anyway.')
            : tr('OK. {count} parts could still be clearer; you can plan anyway.', { count: unclear })}
        </Alert>
      )}

      {restatement && (
        restatement.sentence ? (
          <Alert severity="info" icon={false} data-testid="dream-restatement">
            <Typography variant="body2">{tr('Your dream in one sentence:')}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, my: 0.5 }}>{restatement.sentence}</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button disabled={saving !== null} onClick={() => void useRestatement(restatement.sentence ?? '')}>{tr('Use as my dream title')}</Button>
              <Button variant="secondary" onClick={() => setRestatement(null)}>{tr('Keep mine')}</Button>
            </Box>
          </Alert>
        ) : (
          <Alert severity="info" onClose={() => setRestatement(null)}>
            {restatement.rejected
              ? tr('That sentence added a detail you did not give, so it is not shown. Try again, or keep your own words.')
              : tr('No sentence this time. Try again, or keep your own words.')}
          </Alert>
        )
      )}

      {/* FR-56-09: the kept answers, which shape the suggestions that follow. */}
      {notes.length > 0 && (
        <Disclosure label={tr('Your notes for the plan ({count})', { count: notes.length })} open={notesOpen} onToggle={setNotesOpen}>
          <Typography variant="caption" color="text.secondary">{tr('These shape your goal suggestions.')}</Typography>
          {notes.map((note, index) => (
            <Box key={`${index}-${note.question}`} sx={{ display: 'grid', gap: 0.5 }}>
              <Typography variant="body2" color="text.secondary">{note.question}</Typography>
              {noteEdit?.index === index ? (
                <>
                  <TextField size="small" multiline minRows={2} label={tr('Your answer')} value={noteEdit.text} autoFocus
                    slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setNoteEdit({ index, text: event.target.value })} />
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button disabled={!noteEdit.text.trim()} onClick={() => {
                      onChange((draft) => editClarification(draft, index, noteEdit.text.trim()));
                      setNoteEdit(null);
                    }}>{tr('Save')}</Button>
                    <Button variant="text" onClick={() => setNoteEdit(null)}>{tr('Cancel')}</Button>
                  </Box>
                </>
              ) : (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <Typography variant="body2" sx={{ flex: '1 1 auto', overflowWrap: 'anywhere' }}>{note.answer}</Typography>
                  <Button variant="text" aria-label={tr('Edit note: {question}', { question: note.question })}
                    onClick={() => setNoteEdit({ index, text: note.answer })}>{tr('Edit')}</Button>
                  <Button variant="text" aria-label={tr('Remove note: {question}', { question: note.question })}
                    onClick={() => onChange((draft) => removeClarification(draft, index))}>{tr('Remove')}</Button>
                </Box>
              )}
            </Box>
          ))}
        </Disclosure>
      )}

      {/* FR-56-13: one end line; moving on is never blocked. */}
      {!(arrivedClear && allClear && !touched) && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', pt: 1, borderTop: 1, borderColor: 'divider' }}
          data-testid="dream-end-line">
          {allClear ? (
            <>
              <Typography variant="body2" sx={{ flex: '1 1 auto' }}>{tr('Your dream is clear. Next: goals.')}</Typography>
              <Button onClick={onDone} aria-label={tr('Next: goals')}>{tr('Next')}</Button>
            </>
          ) : (
            <>
              <Typography variant="body2" sx={{ flex: '1 1 auto' }}>
                {unclear === 1 ? tr('1 part could be clearer.') : tr('{count} parts could be clearer.', { count: unclear })}
              </Typography>
              <Button variant="secondary" onClick={keepImproving}>{tr('Keep improving')}</Button>
              <Button variant="secondary" onClick={onPlanAnyway ?? onDone}>{tr('Plan anyway')}</Button>
            </>
          )}
        </Box>
      )}
    </Stack>
  );
}
