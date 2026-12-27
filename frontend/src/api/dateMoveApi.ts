import { apiClient } from './apiClient';

/** V112 (FR-112-08): move the dates of a branch, or set several, all or nothing, with a preview and Undo. */
export type MoveKind = 'DREAM' | 'GOAL' | 'STEP' | 'TASK';
export type MoveRef = { kind: MoveKind; id: number };

export type DateMoveRequest = MoveRef & {
  withChildren: boolean;
  /** Give either a number of days or the day to move to. */
  days?: number;
  toDate?: string;
  /** With `toDate`: the item's own end date lands there, not the first open date of what moves. */
  anchorItem: boolean;
  onlyLate: boolean;
  include: MoveRef[];
  extend: MoveRef[];
};

export type MovedItem = MoveRef & {
  title: string;
  fromStart: string | null;
  toStart: string | null;
  fromEnd: string | null;
  toEnd: string | null;
};

export type ConflictSide = MoveRef & { title: string; endDate: string };

/** A child that would end after its parent; `blocking` when nothing can be saved until a way is chosen. */
export type MoveConflict = {
  blocking: boolean;
  parent: ConflictSide;
  child: ConflictSide;
  fixedSchedule: boolean;
  canExtend: boolean;
  canInclude: boolean;
};

export type LeftOut = MoveRef & { title: string; reason: 'FINISHED' | 'NO_DATE' | 'NOT_LATE' };

export type DateMoveResult = {
  saved: boolean;
  days: number;
  lastDay: string | null;
  items: MovedItem[];
  leftOut: LeftOut[];
  conflicts: MoveConflict[];
  commitmentStartDate: string | null;
  undoToken: string | null;
};

export type DateUndoResult = {
  restored: number;
  /** Changed after the move, so left as they are. */
  kept: (MoveRef & { title: string; startDate: string | null; endDate: string | null })[];
};

export type NewDate = MoveRef & { startDate?: string | null; endDate: string };

const post = <T,>(token: string, path: string, body: unknown) =>
  apiClient<T>(`/v1/date-moves${path}`, { method: 'POST', token, body: JSON.stringify(body) });

/** The server names the record to move `itemId`. */
const moveBody = ({ id, ...rest }: DateMoveRequest) => ({ ...rest, itemId: id });

export const previewDateMove = (token: string, request: DateMoveRequest) => post<DateMoveResult>(token, '/preview', moveBody(request));
export const moveDates = (token: string, request: DateMoveRequest) => post<DateMoveResult>(token, '', moveBody(request));
export const setDates = (token: string, items: NewDate[]) => post<DateMoveResult>(token, '/dates', { items });
export const undoDateMove = (token: string, undoToken: string) => post<DateUndoResult>(token, '/undo', { undoToken });
