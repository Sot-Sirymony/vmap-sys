import { useEffect, useRef, useState, type ClipboardEvent, type FocusEvent, type FormEvent, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { formatDate } from '../../../i18n/formatDate';
import { tr } from '../../../i18n/translate';
import { Button } from '../../common/Button';
import { Input } from '../../common/Input';
import { parseList } from './treeModel';
import { ICON_SIZE } from '../../../design/sizes';
import { useSaveNumber } from '../../../hooks/useSaveNumber';
import { failureText } from '../../../utils/formErrors';

export type AddKind = 'goal' | 'step' | 'task';

/** The date a child added without one takes, and whose date it is. */
export type DateFallback = { date: string; parent: 'step' | 'goal' | 'dream' };

const DUE_WITH: Record<DateFallback['parent'], string> = {
  step: 'No date chosen: due with the step on {date}.',
  goal: 'No date chosen: due with the goal on {date}.',
  dream: 'No date chosen: due with the dream on {date}.',
};

const NO_DATE = 'Its step, goal and dream have no date, so choose a due date.';

const TEXT: Record<AddKind, { link: string; title: string; owner: string; date: string; submit: string; many: string; failed: string }> = {
  goal: { link: 'Add goal', title: 'New goal title', owner: '', date: '', submit: 'Add', many: 'Add {count} goals?', failed: 'Unable to add goal.' },
  step: {
    link: 'Add step', title: 'New step title', owner: 'Step owner', date: 'Step target date (optional)', submit: 'Add',
    many: 'Add {count} steps?', failed: 'Unable to add step.',
  },
  task: {
    link: 'Add task', title: 'New task title', owner: 'Owner', date: 'Due date (optional)', submit: 'Add task',
    many: 'Add {count} tasks?', failed: 'Unable to add task.',
  },
};

const dateText = (date: string) => formatDate(new Date(`${date}T00:00:00`));

/**
 * FR-47-09: the place to add a child, at the end of its parent's children. It
 * stays a tree item so the group around it keeps to the ARIA tree pattern,
 * but the arrow keys never stop on it (NFR-47-03).
 */
export function AddSlot({ level, children }: { level: number; children: ReactNode }) {
  return <div role="treeitem" aria-level={level} aria-selected={false} className="map-add-slot">{children}</div>;
}

/** FR-47-09: one quiet "+ Add …" link in place of an always-open add row. */
export function AddLink({ kind, parentTitle, onOpen }: { kind: AddKind; parentTitle: string; onOpen: () => void }) {
  return (
    <button type="button" className="map-add-link" onClick={onOpen}
      aria-label={tr('{action} to {title}', { action: tr(TEXT[kind].link), title: parentTitle })}>
      <Plus size={ICON_SIZE.inline} aria-hidden="true" /> {tr(TEXT[kind].link)}
    </button>
  );
}

type AddRowProps = {
  kind: AddKind;
  /** FR-47-11: the last owner used in this dream, else the signed-in user. */
  defaultOwner: string;
  /** Where an undated child takes its date from; null when nothing above has one. */
  fallback: DateFallback | null;
  /** Creates one child; `offset` counts the children already added in this batch. */
  onCreate: (title: string, owner: string, date: string | undefined, offset: number, saveNumber: string) => Promise<void>;
  /** Reloads the plan once a batch is in. */
  onDone: () => Promise<void>;
  /** `escape` is true when the person pressed Esc; focus then goes back to the parent row. */
  onClose: (escape: boolean) => void;
  onOwnerUsed: (owner: string) => void;
};

/**
 * FR-47-09, FR-47-10: the add row, opened on demand with focus in its title.
 * Esc, or leaving it empty, closes it. Pasting several lines offers to add
 * them all at once, in order, with the row's owner and date. Each one still
 * meets the rules: a task needs its own due date or one from above (BR-5).
 */
export function PlanAddRow({ kind, defaultOwner, fallback, onCreate, onDone, onClose, onOwnerUsed }: AddRowProps) {
  const text = TEXT[kind];
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(defaultOwner);
  const [date, setDate] = useState('');
  const [pending, setPending] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saveNumber = useSaveNumber();
  const titleRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);
  const hasOwner = kind !== 'goal';

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const effectiveDate = date || fallback?.date || '';

  function check(): string {
    if (hasOwner && !owner.trim()) return kind === 'task' ? tr('Add an owner for the task.') : tr('Add an owner for the step.');
    if (kind === 'task' && !effectiveDate) return tr(NO_DATE);
    return '';
  }

  async function add(titles: string[]) {
    const problem = check();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    let done = 0;
    try {
      for (const item of titles) {
        // V118: one line of a pasted list keeps its number by its words, because the list gets shorter.
        await onCreate(item, owner.trim(), effectiveDate || undefined, done, saveNumber.of(titles.length > 1 || pending ? item : ''));
        done += 1;
      }
      saveNumber.renew();
      setTitle('');
      setDate('');
      setPending(null);
      if (hasOwner) onOwnerUsed(owner.trim());
    } catch (saveError) {
      const reason = failureText(saveError, tr(text.failed));
      setError(titles.length > 1 ? tr('Added {done} of {total}. {reason}', { done, total: titles.length, reason }) : reason);
      setPending(titles.length > 1 ? titles.slice(done) : null);
    } finally {
      setBusy(false);
      if (done > 0) await onDone();
      titleRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) {
      void add(pending);
      return;
    }
    if (!title.trim()) {
      if (kind === 'task') setError(tr('Write a title for the task.'));
      return;
    }
    void add([title.trim()]);
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const lines = parseList(event.clipboardData.getData('text'));
    if (lines.length > 1) {
      event.preventDefault();
      setPending(lines);
      setError('');
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && formRef.current?.contains(next)) return;
    if (!title.trim() && !pending && !busy) onClose(false);
  }

  let hint: string | null = null;
  if (title.trim() && !date && kind !== 'goal') {
    if (fallback) hint = tr(DUE_WITH[fallback.parent], { date: dateText(fallback.date) });
    else hint = kind === 'task' ? tr(NO_DATE) : tr('No date chosen: you can add one later.');
  }

  return (
    <div
      ref={formRef}
      className="map-add-row"
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          if (pending) setPending(null);
          else onClose(true);
        }
      }}
    >
      <form className={`map-add${hasOwner ? ' map-add--task map-add--open' : ''}`} onSubmit={handleSubmit}>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={tr(text.title)} aria-label={tr(text.title)}
          inputRef={titleRef} onPaste={handlePaste} disabled={Boolean(pending)} />
        {hasOwner && (
          <Input value={owner} onChange={(event) => setOwner(event.target.value)} placeholder={tr('Owner')} aria-label={tr(text.owner)} />
        )}
        {hasOwner && (
          <Input type="date" value={date} onChange={(event) => { setDate(event.target.value); setError(''); }} aria-label={tr(text.date)} />
        )}
        {!pending && (
          <Button type="submit" variant="secondary" disabled={busy || (kind !== 'task' && !title.trim())}>
            {busy ? tr('Adding...') : tr(text.submit)}
          </Button>
        )}
      </form>
      {pending && (
        <div className="map-add-many" role="group" aria-label={tr(text.many, { count: pending.length })}>
          <p className="map-meta">{tr(text.many, { count: pending.length })}</p>
          <ol className="map-add-many-list">
            {pending.slice(0, 5).map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
            {pending.length > 5 && <li>{tr('and {count} more', { count: pending.length - 5 })}</li>}
          </ol>
          <Button type="button" disabled={busy} onClick={() => void add(pending)}>
            {busy ? tr('Adding...') : tr('Add {count}', { count: pending.length })}
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => { setPending(null); titleRef.current?.focus(); }}>
            {tr('Cancel')}
          </Button>
        </div>
      )}
      {hint && !error && <p className="map-meta">{hint}</p>}
      {pending && !date && kind !== 'goal' && fallback && !error && (
        <p className="map-meta">{tr(DUE_WITH[fallback.parent], { date: dateText(fallback.date) })}</p>
      )}
      {error && <p className="map-meta map-add-error" role="alert">{error}</p>}
    </div>
  );
}
