import { StatusChip } from './StatusChip';

/**
 * The status of a record, the same in every interface style (V122, FR-122-05):
 * the soft-coloured chip with its icon and word. `bold` is kept for callers
 * that show the one status a view is about; the chip reads the same there.
 */
export function StatusBadge({ status }: Readonly<{ status: string; bold?: boolean }>) {
  return <StatusChip status={status} />;
}
