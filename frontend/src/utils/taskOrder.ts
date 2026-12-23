/** V76 (FR-76-28, D-76-4): tasks of one step in their saved order, then by creation, as on the vision map. */
export function byStepOrder<T extends { sortOrder?: number | null; id: number }>(left: T, right: T) {
  return (left.sortOrder ?? Number.MAX_SAFE_INTEGER) - (right.sortOrder ?? Number.MAX_SAFE_INTEGER) || left.id - right.id;
}
