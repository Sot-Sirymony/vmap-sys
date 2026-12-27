import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getRestoreImpact, restoreRecords, undoRestore, type RestoreRequest } from '../api/archiveApi';
import { Button } from '../components/common/Button';
import { FormError } from '../components/common/FormError';
import { Modal } from '../components/common/Modal';
import { useDialogAction } from '../hooks/useDialogAction';
import { tr } from '../i18n/translate';
import type { PlanKind } from '../utils/archiveTexts';
import { askServer } from '../utils/formErrors';
import { addCounts, totalOf, type Counts } from '../utils/plural';
import { ONLY_THIS, olderQuestion, restoredMessage } from '../utils/restoreTexts';
import { useToast } from './ToastContext';

export type RestoreItem = { kind: PlanKind; id: number };

type Reload = () => unknown;

type RestoreOptions = {
  token: string;
  items: RestoreItem[];
  /** The record's title, for the question about older records. */
  title?: string;
  /** For ticked rows of the tree: the ticked rows that stand under no other ticked row, to count what lies below once. */
  topItems?: RestoreItem[];
  /** Loads the page again after the restore, and after its Undo. */
  onChanged: Reload;
};

type ArchiveContextValue = {
  /** Shows the message with Undo, which brings back all of it (FR-102-06, FR-102-29). */
  announceArchived: (options: { token: string; items: RestoreItem[]; message: string; onChanged: Reload }) => void;
  /**
   * Restores with what was archived together. Asks first when older records lie
   * below (D-102-3), and is then done once the question is open. Rejects when it
   * was refused before anything was asked.
   */
  restore: (options: RestoreOptions) => Promise<void>;
  /** Restores exactly this request, without a question. */
  restoreNow: (token: string, request: RestoreRequest, onChanged: Reload) => Promise<void>;
};

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

type Question = RestoreOptions & { below: Counts };

/**
 * V102 (FR-102-28): the one way to undo an archive and to restore, for every
 * page. It holds the question about older records, so no page has to.
 */
export function ArchiveProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { showToast } = useToast();
  const [question, setQuestion] = useState<Question | null>(null);
  const action = useDialogAction({ keepsText: false });
  const { reset } = action;

  /** For what starts from a message: a refusal is a message too. */
  const orSay = useCallback((work: () => Promise<unknown>) => {
    work().catch((error: unknown) => showToast(error instanceof Error ? error.message : tr('Something went wrong. Please try again.'), { kind: 'error' }));
  }, [showToast]);

  const restoreNow = useCallback(async (token: string, request: RestoreRequest, onChanged: Reload) => {
    const result = await askServer(() => restoreRecords(token, request), tr('Unable to restore.'), { onGone: () => void onChanged() });
    const undo = {
      label: tr('Undo'),
      onClick: () => orSay(async () => {
        await askServer(() => undoRestore(token, result.records), tr('Unable to archive.'));
        showToast(tr('Archived again.'));
        await onChanged();
      }),
    };
    const all = { label: tr('Restore all'), onClick: () => orSay(() => restoreNow(token, { groups: result.openGroups }, onChanged)) };
    showToast(restoredMessage(result), result.records.length === 0 ? { kind: 'info' }
      : { action: undo, secondAction: totalOf(result.stillArchived) > 0 ? all : undefined });
    await onChanged();
  }, [orSay, showToast]);

  const restore = useCallback(async (options: RestoreOptions) => {
    const { token, items, topItems = items, onChanged } = options;
    const asked = topItems.filter((item) => item.kind !== 'TASK');
    const impacts = await askServer(() => Promise.all(asked.map((item) => getRestoreImpact(token, item.kind, item.id))), tr('Unable to restore.'),
      { onGone: () => void onChanged() });
    const below = addCounts(impacts.filter((impact) => impact.ask).map((impact) => impact.staysBelow));
    // Ticked rows under another ticked row are asked for already.
    if (totalOf(below) > items.length - topItems.length) {
      reset();
      setQuestion({ ...options, below });
      return;
    }
    await restoreNow(token, { items }, onChanged);
  }, [reset, restoreNow]);

  const announceArchived = useCallback<ArchiveContextValue['announceArchived']>(({ token, items, message, onChanged }) => {
    showToast(message, { action: { label: tr('Undo'), onClick: () => orSay(() => restoreNow(token, { items }, onChanged)) } });
  }, [orSay, restoreNow, showToast]);

  async function answer({ token, items, onChanged }: Question, includeBelow: boolean) {
    if (await action.run(() => restoreNow(token, { items, includeBelow }, onChanged), tr('Unable to restore.'))) {
      setQuestion(null);
    }
  }

  const value = useMemo(() => ({ announceArchived, restore, restoreNow }), [announceArchived, restore, restoreNow]);
  const kind = question?.items.length === 1 ? question.items[0].kind : null;
  return (
    <ArchiveContext.Provider value={value}>
      {children}
      {question && (
        <Modal
          title={question.title ? tr('Restore "{title}"', { title: question.title }) : tr('Restore selected')}
          locked={action.locked}
          onClose={() => { action.close(); setQuestion(null); }}
          footer={(
            <>
              <Button type="button" variant="secondary" disabled={action.running} onClick={() => void answer(question, false)}>
                {tr(kind ? ONLY_THIS[kind] : 'Only the selected records')}
              </Button>
              <Button type="button" disabled={action.running} onClick={() => void answer(question, true)}>
                {action.running ? tr('Restoring...') : tr('Restore all')}
              </Button>
            </>
          )}
        >
          <p>{olderQuestion(kind, question.below)}</p>
          <FormError failure={action.failure} slow={action.slow} />
        </Modal>
      )}
    </ArchiveContext.Provider>
  );
}

export function useArchive() {
  const context = useContext(ArchiveContext);
  if (!context) {
    throw new Error('useArchive must be used inside ArchiveProvider');
  }
  return context;
}
