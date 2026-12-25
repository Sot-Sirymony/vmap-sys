import type { SearchKind, SearchResult } from '../api/searchApi';

type KindInfo = {
  /** The group's name, the same as in the menu. */
  label: string;
  /** The list that shows this kind; "Show all" opens it with the same text (FR-98-20). */
  list: string;
  /** Where one record opens (FR-98-22). */
  open: (id: number) => string;
};

/** V98 (FR-98-19): the kinds of record in the Search window, in the order they show. */
export const SEARCH_KINDS: Record<SearchKind, KindInfo> = {
  VISION_AREA: { label: 'Vision Areas', list: '/vision-areas', open: (id) => `/dreams?visionAreaId=${id}` },
  DREAM: { label: 'Dreams', list: '/dreams', open: (id) => `/dreams/${id}` },
  GOAL: { label: 'Goals', list: '/goals', open: (id) => `/goals?open=${id}&openKind=goal` },
  STEP: { label: 'Steps', list: '/steps', open: (id) => `/steps?open=${id}&openKind=step` },
  TASK: { label: 'Tasks', list: '/tasks', open: (id) => `/tasks?open=${id}&openKind=task` },
  OBSTACLE: { label: 'Obstacles', list: '/obstacles', open: (id) => `/obstacles?open=${id}&openKind=obstacle` },
  PARTNER: { label: 'People', list: '/partners', open: (id) => `/partners?open=${id}&openKind=partner` },
  RESOURCE: { label: 'Resources', list: '/helpers', open: (id) => `/helpers?open=${id}&openKind=helper` },
  MESSAGE: { label: 'Requests', list: '/communication', open: (id) => `/communication?open=${id}&openKind=message` },
};

export function showAllPath(kind: SearchKind, text: string) {
  return `${SEARCH_KINDS[kind].list}?${new URLSearchParams({ q: text.trim() })}`;
}

/** The records of each kind that has any, in the fixed order. */
export function groupByKind(results: SearchResult[]) {
  return (Object.keys(SEARCH_KINDS) as SearchKind[])
    .map((kind) => ({ kind, results: results.filter((result) => result.kind === kind) }))
    .filter((group) => group.results.length > 0);
}
