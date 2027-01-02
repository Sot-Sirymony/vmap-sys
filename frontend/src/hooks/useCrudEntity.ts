import { useFormLayer } from '../components/common/Modal';
import { useRef, useState, startTransition, useEffect } from 'react';
import { keepList, keptList } from './useKeptList';
import { useArchive } from '../context/ArchiveContext';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import type { PlanKind } from '../utils/archiveTexts';
import { runForEach, type BulkResult } from '../utils/bulkResult';
import { askServer, toFailure } from '../utils/formErrors';
import { hiddenAfterSaving, isInView, type Hideable } from '../utils/visibility';
import { useDialogAction } from './useDialogAction';
import { useStoredState } from './useStoredState';

const noRequest = () => Promise.resolve();

/** What to say when the server gave no reason. */
const UNABLE_TO = {
  load: 'Unable to load {items}.',
  save: 'Unable to save {items}.',
  archive: 'Unable to archive {items}.',
  restore: 'Unable to restore {items}.',
  delete: 'Unable to delete {items}.',
} as const;

type UseCrudEntityConfig<T, TRequest> = {
  token: string | null;
  entityLabel: string;
  list: (token: string, includeArchived: boolean) => Promise<T[]>;
  /** V118 (FR-118-01): pass `saveNumber` on to the API, so that a second press makes no second record. */
  create: (token: string, request: TRequest, saveNumber?: string) => Promise<T>;
  update: (token: string, id: number, request: TRequest) => Promise<T>;
  archive: (token: string, id: number) => Promise<void>;
  restore?: (token: string, id: number) => Promise<void>;
  permanentlyDelete?: (token: string, id: number) => Promise<void>;
  saveMessage?: string;
  archiveMessage?: string;
  /**
   * V102 (FR-102-28): set for the plan's own records. Archiving then always
   * offers Undo, and Restore brings back what was archived together, says how
   * much, and asks about older records. `restore` is not used for them.
   */
  planKind?: PlanKind;
  /** FR-29.3: offer Undo on the archive toast of any other kind of record. */
  undoableArchive?: boolean;
  restoreMessage?: string;
  deleteMessage?: string;
  /**
   * V158 (FR-158-05, FR-158-06): for a large list that is always read whole. It shows what it showed last time while
   * it is read again, and its first draw may be interrupted by a tap or a letter. Not for a list the server filters
   * or pages: what was kept could be another page's answer.
   */
  large?: boolean;
};

/**
 * Owns the load/save/archive/restore/edit state machine shared by every CRUD
 * page: list state, loading and saving flags, the load, form and page errors, which record (if any) is
 * being edited, the create-vs-update branching on submit, and the
 * show-archived toggle (the list function receives it as `includeArchived`).
 *
 * Does not fetch on its own — call `reload()` from the page's own effect
 * (alongside any reference-data fetches the page needs for its dropdowns),
 * the same way the page already orchestrates its own loading today.
 * Field-specific state (individual useState per form field) stays in the
 * page, since that genuinely differs per entity.
 */
export function useCrudEntity<T extends { id: number }, TRequest>(config: UseCrudEntityConfig<T, TRequest>) {
  const {
    token, entityLabel, list, create, update, archive, restore, permanentlyDelete,
    saveMessage = 'Saved.', archiveMessage = 'Archived.', restoreMessage = 'Restored.',
    deleteMessage = 'Permanently deleted.', undoableArchive = false, planKind, large = false,
  } = config;
  const { showToast } = useToast();
  // V121: the window this form is in, if it is in one.
  const formLayer = useFormLayer();
  const archives = useArchive();
  // FR-23.3: the show-archived choice is remembered per entity per browser.
  const [showArchived, setShowArchived] = useStoredState(`vms-show-archived-${entityLabel}`, false);
  // V158 (FR-158-06): what this list showed last time stands while it is read again.
  const keptAs = `records:${entityLabel}:${showArchived}`;
  const [items, setItems] = useState<T[]>(() => (large ? keptList<T[]>(token, keptAs) ?? [] : []));
  // V120 (FR-120-02): a read is under way, and whether one has ever answered.
  const [reading, setReading] = useState(true);
  const [loaded, setLoaded] = useState(() => large && keptList(token, keptAs) !== undefined);
  useEffect(() => {
    if (large && loaded) keepList(token, keptAs, items);
  }, [large, token, keptAs, items, loaded]);
  const answeredHere = useRef(false);
  // Only the answer to the latest read is used: a slower, older one is dropped.
  const latestRead = useRef(0);
  // V100 (FR-100-24): records changed since the list was loaded, as they were then.
  const [asItWas, setAsItWas] = useState<ReadonlyMap<number, T>>(new Map());
  // V94 (FR-94-06): three separate errors. The list did not load (shown on the
  // page, with Retry), the form was refused (`form.failure`, shown in the form),
  // and an action made on the page itself was refused (shown on the page).
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const form = useDialogAction();
  const [editingId, setEditingId] = useState<number | null>(null);
  // V102.1 (FR-102.1-15): off at first, remembered like "Show archived".
  const [showHidden, setShowHidden] = useStoredState(`vms-show-hidden-${entityLabel}`, false);

  function unableTo(action: keyof typeof UNABLE_TO) {
    return tr(UNABLE_TO[action], { items: tr(entityLabel) });
  }

  async function reload(includeArchived = showArchived) {
    if (!token) {
      return;
    }
    const read = ++latestRead.current;
    setReading(true);
    try {
      const next = await list(token, includeArchived);
      if (read !== latestRead.current) {
        return;
      }
      const show = () => {
        setItems(next);
        setLoaded(true);
        setAsItWas(new Map());
        setLoadError('');
        setActionError('');
        setReading(false);
      };
      // V158 (FR-158-05): the first answer draws a whole list, so a tap or a letter may come between.
      if (!large || answeredHere.current) show();
      else startTransition(show);
      answeredHere.current = true;
    } catch (error) {
      if (read === latestRead.current) {
        setLoadError(toFailure(error, unableTo('load'), { keepsText: false }).message);
        setReading(false);
      }
    }
  }

  /**
   * V100 (FR-100-24): shows a changed record without loading the list again.
   * Its row stays where it is when the page filters and sorts by `asLoaded`.
   */
  function replace(next: T) {
    const before = items.find((item) => item.id === next.id);
    if (!before) return;
    setAsItWas((current) => (current.has(next.id) ? current : new Map(current).set(next.id, before)));
    setItems((current) => current.map((item) => (item.id === next.id ? next : item)));
  }

  const asLoaded = (item: T) => asItWas.get(item.id) ?? item;

  // Undo is pressed later than the archive: it loads the list as it is shown then.
  const latestReload = useRef(reload);
  latestReload.current = reload;

  function toggleShowArchived() {
    const next = !showArchived;
    setShowArchived(next);
    void reload(next);
  }

  /** Whether it was saved. A refusal is in `form.failure`, and the form stays open. */
  async function save(request: TRequest) {
    const adding = editingId === null;
    if (!token) {
      return false;
    }
    return form.run(async () => {
      const creating = editingId === null;
      const before = items.find((item) => item.id === editingId) as Hideable | undefined;
      const saved = await askServer(() => (editingId === null ? create(token, request, form.saveNumber.of()) : update(token, editingId, request)), unableTo('save'),
        { keepsText: true, onGone: () => void reload() }) as Hideable | undefined;
      // Only this record's form: another may have been opened after a long wait.
      setEditingId((current) => (current === editingId ? null : current));
      if (adding && saved) formLayer?.created((saved as { id: number }).id);
      // FR-94-05: saved is saved. A list that cannot load again is the page's own error.
      await reload();
      // FR-102.1-11 and -12: something new, or moved, under a hidden parent is out of view, and the message says so.
      const newlyHidden = saved?.hiddenBy && (creating || !before?.hiddenBy);
      showToast(newlyHidden && saved?.hiddenBy ? hiddenAfterSaving(saved.hiddenBy) : tr(saveMessage));
    }, unableTo('save'));
  }

  /** Restore has no window (FR-94-26), so its failure is shown on the page. */
  async function restoreAll(ids: number[]): Promise<boolean> {
    if (!token || (!restore && !planKind)) {
      return false;
    }
    if (planKind) {
      try {
        const named = ids.length === 1 ? items.find((item) => item.id === ids[0]) as { title?: string; name?: string } | undefined : undefined;
        await archives.restore({
          token, items: ids.map((id) => ({ kind: planKind, id })), title: named?.title ?? named?.name, onChanged: () => latestReload.current(),
        });
        return true;
      } catch (error) {
        setActionError(toFailure(error, unableTo('restore'), { keepsText: false }).message);
        return false;
      }
    }
    try {
      for (const id of ids) {
        await restore?.(token, id);
      }
      await reload();
      showToast(tr(restoreMessage));
      return true;
    } catch (error) {
      setActionError(toFailure(error, unableTo('restore'), { keepsText: false }).message);
      return false;
    }
  }

  function confirmArchived(message: string, ids: number[]) {
    if (planKind && token) {
      archives.announceArchived({ token, items: ids.map((id) => ({ kind: planKind, id })), message, onChanged: () => latestReload.current() });
      return;
    }
    showToast(message, undoableArchive ? { action: { label: tr('Undo'), onClick: () => void restoreAll(ids) } } : undefined);
  }

  /** V94: rejects with the reason, for the confirm dialog that started it. */
  async function runOne(id: number, request: (token: string, id: number) => Promise<void>, action: 'archive' | 'delete', done: () => void) {
    if (!token) {
      return;
    }
    await askServer(() => request(token, id), unableTo(action), { onGone: () => void reload() });
    await reload();
    done();
  }

  /** V94 (FR-94-29): the records that worked are kept, and the ones that failed are reported with their reason. */
  async function runMany(ids: number[], request: (token: string, id: number) => Promise<void>, action: 'archive' | 'restore' | 'delete', done: (ids: number[]) => void): Promise<BulkResult> {
    if (!token || ids.length === 0) {
      return { done: [], failed: [] };
    }
    const result = await runForEach(ids, (id) => request(token, id), unableTo(action));
    await reload();
    if (result.done.length > 0) {
      done(result.done);
    }
    return result;
  }

  function countItems(verb: string, count: number) {
    return tr(count === 1 ? `${verb} 1 item.` : `${verb} {count} items.`, { count });
  }

  async function restoreMany(ids: number[]): Promise<BulkResult> {
    if (planKind) {
      return { done: await restoreAll(ids) ? ids : [], failed: [] };
    }
    return runMany(restore ? ids : [], restore ?? noRequest, 'restore', (done) => showToast(countItems('Restored', done.length)));
  }

  async function destroyMany(ids: number[]) {
    return runMany(permanentlyDelete ? ids : [], permanentlyDelete ?? noRequest, 'delete',
      (done) => showToast(countItems('Permanently deleted', done.length)));
  }

  function startEdit(id: number) {
    form.reset();
    setEditingId(id);
  }

  function cancelEdit() {
    form.close();
    setEditingId(null);
  }

  return {
    items,
    /** V120: true only while there is nothing to show yet. Show a skeleton for this, never over content. */
    loading: reading && !loaded,
    /** V120: what is shown is being read again. It stays on screen. */
    refreshing: reading && loaded,
    /** V94: the state of the create and edit form; give it to CrudModalForm. */
    form,
    loadError,
    /** An action made on the page itself, such as a move or a quick add, that was refused. */
    actionError,
    setError: setActionError,
    editingId,
    showArchived,
    toggleShowArchived,
    /** V102.1: whether a list shows this record. */
    isShown: (item: T) => showHidden || isInView(item as Hideable),
    /** For ListToolbar and HiddenNote. */
    hiddenFilter: {
      shown: showHidden,
      toggle: () => setShowHidden(!showHidden),
      count: items.filter((item) => !isInView(item as Hideable)).length,
    },
    reload,
    replace,
    asLoaded,
    save,
    archive: (id: number) => runOne(id, archive, 'archive', () => confirmArchived(tr(archiveMessage), [id])),
    archiveMany: (ids: number[]) => runMany(ids, archive, 'archive',
      (done) => confirmArchived(countItems('Archived', done.length), done)),
    /** V102: for an archive the page itself sent, such as a step with its partner. */
    announceArchived: (id: number) => confirmArchived(tr(archiveMessage), [id]),
    restore: (id: number) => restoreAll([id]),
    restoreMany,
    permanentlyDelete: async (id: number) => {
      if (permanentlyDelete) {
        await runOne(id, permanentlyDelete, 'delete', () => showToast(tr(deleteMessage)));
      }
    },
    permanentlyDeleteMany: destroyMany,
    startEdit,
    cancelEdit,
  };
}
