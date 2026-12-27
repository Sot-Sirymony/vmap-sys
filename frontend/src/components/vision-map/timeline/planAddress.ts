import type { QuickFilter } from '../tree/treeModel';
import { DEFAULT_ZOOM, type TimelineZoom } from './timelineScale';

export type PlanView = {
  /** The dream to open and bring into view. */
  focus?: number;
  zoom: TimelineZoom;
  quick: QuickFilter[];
  find: string;
  visionAreaId: string;
  priority: string;
  status: string;
  archived: boolean;
  hidden: boolean;
};

/** How the quick filters stand in the address of the Timeline of all dreams (FR-49-04). */
export function quickParams(quick: QuickFilter[]): { quick: string; done: string } {
  return { quick: quick.filter((item) => item !== 'hideCompleted').join(','), done: quick.includes('hideCompleted') ? 'hide' : '' };
}

function query(values: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** FR-124-03: the Timeline of all dreams, with what was on for one dream. */
export function planAddress(view: PlanView): string {
  return `/vision-map/timeline${query({
    focus: view.focus ? String(view.focus) : '', zoom: view.zoom === DEFAULT_ZOOM ? '' : view.zoom, ...quickParams(view.quick), find: view.find,
    visionAreaId: view.visionAreaId, priority: view.priority, status: view.status, archived: view.archived ? 'true' : '', hidden: view.hidden ? 'true' : '',
  })}`;
}

/** FR-124-03: the Timeline of one dream, with the filters of all dreams. Its zoom and quick filters are kept per dream (`carryView`). */
export function dreamAddress(id: number, view: Pick<PlanView, 'priority' | 'status' | 'visionAreaId' | 'archived'>): string {
  return `/dreams/${id}${query({
    view: 'timeline', visionAreaId: view.visionAreaId, priority: view.priority, status: view.status, archived: view.archived ? '1' : '',
  })}`;
}
