/** V121: every kind of record the drawer can show. */
export type DrawerKind = 'goal' | 'step' | 'task' | 'obstacle' | 'helper' | 'partner' | 'message';

export const DRAWER_KINDS: DrawerKind[] = ['goal', 'step', 'task', 'obstacle', 'helper', 'partner', 'message'];

export type InPlaceTarget = { type: 'record'; kind: DrawerKind; id: number };

const PAGE_KINDS: Record<string, DrawerKind> = {
  goals: 'goal', steps: 'step', tasks: 'task', obstacles: 'obstacle', helpers: 'helper', partners: 'partner', communication: 'message',
};

const asId = (value: string | null | undefined) => (value && /^\d+$/.test(value) ? Number(value) : null);

/**
 * BR-121-2: reads an address of the app as "the thing it names", so that it can be shown where the person is.
 * Answers null for an address that names no single record, which is then followed as usual.
 */
export function inPlaceTarget(to: string): InPlaceTarget | null {
  const url = new URL(to, 'http://app');
  const [page, second, ...rest] = url.pathname.split('/').filter(Boolean);
  if (rest.length > 0) return null;
  // The Vision Map's "open this row for editing" address, /dreams/3?edit=task-7.
  if (page === 'dreams') {
    const edit = /^(goal|step|task)-(\d+)$/.exec(url.searchParams.get('edit') ?? '');
    return edit ? { type: 'record', kind: edit[1] as DrawerKind, id: Number(edit[2]) } : null;
  }
  const kind = PAGE_KINDS[page];
  if (!kind) return null;
  const keys = [...url.searchParams.keys()];
  if (second !== undefined) {
    const id = asId(second);
    return id !== null && keys.length === 0 ? { type: 'record', kind, id } : null;
  }
  const open = asId(url.searchParams.get('open'));
  return open !== null && keys.length === 1 ? { type: 'record', kind, id: open } : null;
}
