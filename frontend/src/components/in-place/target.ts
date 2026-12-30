/** V121: every kind of record the drawer can show. */
export type DrawerKind = 'area' | 'dream' | 'goal' | 'step' | 'task' | 'obstacle' | 'helper' | 'partner' | 'message';

export const DRAWER_KINDS: DrawerKind[] = ['area', 'dream', 'goal', 'step', 'task', 'obstacle', 'helper', 'partner', 'message'];

/** The windows that open over the page: a list page's own form, or a small one of its own. */
export type FormName = DrawerKind | 'contact';

export type InPlaceTarget =
  | { type: 'record'; kind: DrawerKind; id: number }
  | { type: 'form'; form: FormName; search: string };

const PAGE_KINDS: Record<string, DrawerKind> = {
  goals: 'goal', steps: 'step', tasks: 'task', obstacles: 'obstacle', helpers: 'helper', partners: 'partner', communication: 'message',
};

/** V142 (FR-142-10): of these only `?open=5` is the record; `/dreams/5` is the map. */
const OPEN_KINDS: Record<string, DrawerKind> = { ...PAGE_KINDS, dreams: 'dream', 'vision-areas': 'area' };

/** The parameters with which each list page opens one of its windows. */
const FORM_PAGES: Record<string, { form: FormName; create: string; open: string[] }> = {
  goals: { form: 'goal', create: 'goal', open: [] },
  steps: { form: 'step', create: 'step', open: [] },
  tasks: { form: 'task', create: 'task', open: [] },
  obstacles: { form: 'obstacle', create: 'obstacle', open: ['edit', 'act', 'getHelp'] },
  helpers: { form: 'helper', create: 'helper', open: ['edit'] },
  partners: { form: 'partner', create: 'partner', open: ['edit', 'act'] },
  communication: { form: 'message', create: 'message', open: ['edit'] },
  dreams: { form: 'dream', create: 'dream', open: [] },
  'vision-areas': { form: 'area', create: 'area', open: ['edit'] },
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
  const listed = FORM_PAGES[page];
  if (listed && second === undefined
    && (url.searchParams.get('create') === listed.create || listed.open.some((key) => url.searchParams.has(key)))) {
    return { type: 'form', form: listed.form, search: url.search };
  }
  if (page === 'dreams' && second !== undefined) {
    const id = asId(second);
    if (id !== null && url.searchParams.get('edit') === 'dream') return { type: 'form', form: 'dream', search: `?id=${id}` };
    // The Vision Map's "open this row for editing" address, /dreams/3?edit=task-7.
    const edit = /^(goal|step|task)-(\d+)$/.exec(url.searchParams.get('edit') ?? '');
    return edit ? { type: 'record', kind: edit[1] as DrawerKind, id: Number(edit[2]) } : null;
  }
  if (page === 'partners' && asId(second) !== null && url.searchParams.get('log') === '1') {
    return { type: 'form', form: 'contact', search: `?id=${second}` };
  }
  const kind = second === undefined ? OPEN_KINDS[page] : PAGE_KINDS[page];
  if (!kind) return null;
  const keys = [...url.searchParams.keys()];
  if (second !== undefined) {
    const id = asId(second);
    return id !== null && keys.length === 0 ? { type: 'record', kind, id } : null;
  }
  const open = asId(url.searchParams.get('open'));
  // V106 (FR-106-27): `?open=5&openKind=message` names the same record as `?open=5`.
  const named = keys.length === 1 || (keys.length === 2 && url.searchParams.get('openKind') === kind);
  return open !== null && named ? { type: 'record', kind, id: open } : null;
}
