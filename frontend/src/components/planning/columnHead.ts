import type { StatusBoardColumnHead } from '../common/StatusBoard';
import { familyOf, STATUS_ICONS } from '../common/StatusChip';

/**
 * V145 (FR-145-04, FR-145-07, D-145-4, D-145-5): a column of a planning board takes the icon and colour of its status
 * chip. `create` is left out on a page without quick create; a finished or archived column never has it.
 */
export function planColumnHead(status: string, create?: { label: string; open: () => void }): StatusBoardColumnHead {
  const family = familyOf(status);
  return {
    icon: STATUS_ICONS[family],
    family,
    ...(create && status !== 'COMPLETED' && status !== 'ARCHIVED' && { createLabel: create.label, onCreate: create.open }),
  };
}
