import { useCallback, useEffect, useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import IconButton from '@mui/material/IconButton';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { getChecklist, saveChecklist } from '../../api/checklistApi';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { ICON_SIZE } from '../../design/sizes';
import { useKeptText } from './useKeptText';

type Item = { title: string; done: boolean };

/**
 * V44 (FR-03, UX "Task form") — a task's checklist inside the record detail:
 * tick, reorder, add and remove, up to 10 items. Every change saves the whole
 * list. A checklist does not change the task's progress (Q-44-2); the count
 * shows how far it is.
 */
export function TaskChecklist({ token, taskId, readOnly = false }: { token: string; taskId: number; readOnly?: boolean }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const kept = useKeptText('checklist');
  const [draft, setDraft] = useState(kept.found ?? '');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const checklist = await getChecklist(token, taskId);
      setItems(checklist.items.map((item) => ({ title: item.title, done: item.done })));
    } catch {
      setItems([]);
    }
  }, [token, taskId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(next: Item[]) {
    const before = items;
    setItems(next);
    setError('');
    try {
      const saved = await saveChecklist(token, taskId, next);
      setItems(saved.items.map((item) => ({ title: item.title, done: item.done })));
    } catch (caught) {
      setItems(before);
      setError(caught instanceof Error ? caught.message : tr('Could not save. Please try again.'));
    }
  }

  if (items === null) {
    return null;
  }

  const done = items.filter((item) => item.done).length;
  const move = (index: number, step: -1 | 1) => {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    void save(next);
  };

  return (
    <section className="record-section">
      <h2>
        {tr('Checklist')}
        {items.length > 0 && <span className="checklist-count"> · {tr('{done} of {total} done', { done, total: items.length })}</span>}
      </h2>
      {items.length === 0 && readOnly && <p className="record-empty">{tr('No checklist.')}</p>}
      <ol className="task-checklist" data-keep-list="checklist">
        {items.map((item, index) => (
          <li key={`${index}-${item.title}`} data-keep-row={`${index}-${item.title}`} className={item.done ? 'task-checklist-item task-checklist-item--done' : 'task-checklist-item'}>
            <Checkbox
              size="small"
              checked={item.done}
              disabled={readOnly}
              onChange={() => void save(items.map((entry, at) => (at === index ? { ...entry, done: !entry.done } : entry)))}
              slotProps={{ input: { 'aria-label': tr('Done: {title}', { title: item.title }) } }}
            />
            <span className="task-checklist-title">{item.title}</span>
            {!readOnly && (
              <span className="task-checklist-actions">
                <IconButton size="small" aria-label={tr('Move up: {title}', { title: item.title })} disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp size={ICON_SIZE.inline} />
                </IconButton>
                <IconButton size="small" aria-label={tr('Move down: {title}', { title: item.title })} disabled={index === items.length - 1} onClick={() => move(index, 1)}>
                  <ArrowDown size={ICON_SIZE.inline} />
                </IconButton>
                <IconButton size="small" aria-label={tr('Remove: {title}', { title: item.title })} onClick={() => void save(items.filter((_entry, at) => at !== index))}>
                  <X size={ICON_SIZE.inline} />
                </IconButton>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!readOnly && items.length < 10 && (
        <form
          className="checklist-editor-row"
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.trim()) return;
            void save([...items, { title: draft.trim(), done: false }]);
            setDraft('');
            kept.forget();
          }}
        >
          <Input aria-label={tr('New checklist item')} placeholder={tr('Add an item')} value={draft} maxLength={220}
            onChange={(event) => { setDraft(event.target.value); kept.keep(event.target.value); }} />
          <Button type="submit" variant="secondary" disabled={!draft.trim()}>{tr('Add')}</Button>
        </form>
      )}
      {error && <p className="inline-edit-error" role="alert">{error}</p>}
    </section>
  );
}
