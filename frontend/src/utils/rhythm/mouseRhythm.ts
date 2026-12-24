import { summariseMouse, type MouseSummary } from './summary';

/** Moves closer together than this are one stroke. */
const STROKE_GAP_MS = 300;
/** Strokes shorter than this (in pixels) say nothing about smoothness. */
const SHORTEST_STROKE = 20;

/** The parts of a pointer event the collector reads. Positions are used for one step and then dropped. */
export type PointerEventLike = { pointerType?: string; clientX: number; clientY: number; timeStamp: number };

/**
 * V92 (FR-92-21): mouse speed, smoothness (how straight each stroke is), the
 * pause before a click and the length of a click. Only the last point is held,
 * to measure the next step, and the start of the current stroke; no position
 * and nothing about what was clicked is kept or sent.
 */
export class MouseCollector {
  private speeds: number[] = [];
  private straightness: number[] = [];
  private clickHolds: number[] = [];
  private prePauses: number[] = [];
  private moves = 0;
  private last: { x: number; y: number; at: number } | null = null;
  private strokeStart: { x: number; y: number } | null = null;
  private strokeLength = 0;
  private downAt: number | null = null;

  move(event: PointerEventLike) {
    if (event.pointerType !== undefined && event.pointerType !== 'mouse') return;
    const point = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    if (this.last) {
      const gap = point.at - this.last.at;
      if (gap > STROKE_GAP_MS) {
        this.endStroke();
      } else if (gap > 0) {
        const step = Math.hypot(point.x - this.last.x, point.y - this.last.y);
        this.speeds.push(step / gap);
        this.strokeLength += step;
        this.moves += 1;
      }
    }
    if (!this.strokeStart) this.strokeStart = { x: point.x, y: point.y };
    this.last = point;
  }

  down(event: PointerEventLike) {
    if (event.pointerType !== undefined && event.pointerType !== 'mouse') return;
    if (this.last) this.prePauses.push(Math.max(0, event.timeStamp - this.last.at));
    this.endStroke();
    this.downAt = event.timeStamp;
  }

  up(event: PointerEventLike) {
    if (this.downAt === null) return;
    const hold = event.timeStamp - this.downAt;
    if (hold >= 0 && hold < 5000) this.clickHolds.push(hold);
    this.downAt = null;
  }

  /** The summary of everything since the last call (or null if too little), then forgets it all. */
  take(): MouseSummary | null {
    this.endStroke();
    const summary = summariseMouse({
      speeds: this.speeds, straightness: this.straightness, clickHolds: this.clickHolds, prePauses: this.prePauses, moves: this.moves,
    });
    this.reset();
    return summary;
  }

  reset() {
    this.speeds = [];
    this.straightness = [];
    this.clickHolds = [];
    this.prePauses = [];
    this.moves = 0;
    this.last = null;
    this.strokeStart = null;
    this.strokeLength = 0;
    this.downAt = null;
  }

  private endStroke() {
    if (this.strokeStart && this.last && this.strokeLength >= SHORTEST_STROKE) {
      const straight = Math.hypot(this.last.x - this.strokeStart.x, this.last.y - this.strokeStart.y);
      this.straightness.push(Math.min(1, straight / this.strokeLength));
    }
    this.strokeStart = null;
    this.strokeLength = 0;
  }
}
