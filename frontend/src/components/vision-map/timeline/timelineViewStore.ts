import type { TimelineMarkerType } from '../../../utils/timeline';
import type { QuickFilter } from '../tree/treeModel';
import { DEFAULT_ZOOM, readZoom, type TimelineZoom } from './timelineScale';

/** FR-49-13: what a dream's Timeline remembers in this browser. The quick filters are those of its Map (FR-124-30). */
export type StoredTimelineView = { zoom?: string; table?: boolean; expanded?: string[] | null; hidden?: TimelineMarkerType[] };

export const timelineViewKey = (dreamId: number) => `vision-map:timeline-view:${dreamId}`;
/** Per dream (FR-47-19): the quick filters and Select of the Map. */
export const mapViewKey = (dreamId: number) => `vms-map-view-${dreamId}`;

function read(key: string): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
  } catch {
    return {};
  }
}

function write(key: string, values: Record<string, unknown>) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...read(key), ...values }));
  } catch {
    // Storage full or unavailable: the other dream opens with its own view.
  }
}

export type CarriedView = { zoom: TimelineZoom; quick: QuickFilter[] };

/** The zoom and the quick filters a dream was left on. */
export function storedView(dreamId: number): CarriedView {
  return {
    zoom: readZoom(read(timelineViewKey(dreamId)).zoom as string | undefined) ?? DEFAULT_ZOOM,
    quick: (read(mapViewKey(dreamId)).quick as QuickFilter[] | undefined) ?? [],
  };
}

/** FR-124-03: choosing another dream in the title keeps the zoom and the quick filters. */
export function carryView(dreamId: number, view: CarriedView) {
  write(timelineViewKey(dreamId), { zoom: view.zoom });
  write(mapViewKey(dreamId), { quick: view.quick });
}
