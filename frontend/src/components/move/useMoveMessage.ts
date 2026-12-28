import { undoPlanMove, type MoveKind, type PlanMoveResult } from '../../api/planMoveApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { moveMessage } from './moveMessage';

type Options = {
  token: string;
  /** Reads the plan again. */
  onChanged: () => Promise<void> | void;
  /** Brings the item into view. */
  onShow: (kind: MoveKind, id: number, parentId: number) => void;
};

/** FR-115-05 to FR-115-07: what a move says, with Undo and Show. Undo stays there after Show. */
export function useMoveMessage({ token, onChanged, onShow }: Options) {
  const { showToast } = useToast();

  async function undo(entry: string) {
    try {
      const back = await undoPlanMove(token, entry);
      await onChanged();
      showToast(tr('It is back under "{title}".', { title: back.parentTitle }), { kind: 'info', key: 'plan-move' });
    } catch (error) {
      showToast(error instanceof Error ? error.message : tr('Unable to undo this.'), { kind: 'warning', key: 'plan-move' });
    }
  }

  return function sayMoved(moved: PlanMoveResult) {
    const kind = moved.kind.toLowerCase() as MoveKind;
    const { undo: entry } = moved;
    showToast(moveMessage(moved), {
      key: 'plan-move',
      untilPageChange: true,
      action: entry ? { label: tr('Undo'), onClick: () => void undo(entry) } : undefined,
      secondAction: { label: tr('Show'), onClick: () => onShow(kind, moved.id, moved.parentId), keep: true },
    });
  };
}
