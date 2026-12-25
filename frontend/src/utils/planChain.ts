/** V99 (FR-99-20 to FR-99-22): what a record belongs to, and the way to make that first and come back. */
export type ChainKind = 'area' | 'dream' | 'goal' | 'step' | 'task';

const PATH: Record<ChainKind, string> = {
  area: '/vision-areas?create=area',
  // The plain form: only a person who asked for it comes back here. A missing dream starts in the guide.
  dream: '/dreams?create=dream&form=1',
  goal: '/goals?create=goal',
  step: '/steps?create=step',
  task: '/tasks?create=task',
};

/** From the top down. */
const CHAIN: ChainKind[] = ['dream', 'goal', 'step', 'task'];

const withThen = (path: string, then: readonly ChainKind[]) =>
  (then.length > 0 ? `${path}${path.includes('?') ? '&' : '?'}then=${then.join(',')}` : path);

/** The guide that makes the first dream (D-99-4). */
export const guidePath = (then: readonly ChainKind[] = [], areaId = '') => withThen(areaId ? `/plan/new?areaId=${areaId}` : '/plan/new', then);

/** The page and form of one kind of record. */
export const formPath = (kind: ChainKind, then: readonly ChainKind[] = []) => withThen(PATH[kind], then);

/** The way to the first thing that is missing; `then` lists the forms to open after it, the nearest first. */
export function pathToMissing(missing: ChainKind, wanted: ChainKind, then: readonly ChainKind[] = []): string {
  if (missing === 'dream') return guidePath([wanted, ...then]);
  const between = missing === 'area' ? [] : CHAIN.slice(CHAIN.indexOf(missing) + 1, CHAIN.indexOf(wanted));
  return formPath(missing, [...between, wanted, ...then]);
}

/** The forms named in the address, ignoring anything else. */
export function thenFrom(params: URLSearchParams): ChainKind[] {
  return (params.get('then') ?? '').split(',').filter((kind): kind is ChainKind => kind in PATH).slice(0, 4);
}

/** The highest thing that is not there yet, given what exists above the wanted record. */
export function firstMissing(counts: Partial<Record<ChainKind, number>>): ChainKind | null {
  return (['area', ...CHAIN] as ChainKind[]).find((kind) => counts[kind] === 0) ?? null;
}
