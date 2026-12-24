import { summariseTyping, type BehaviourScriptName, type TypingSummary, type TypingTimings } from './summary';

/** FR-92-22: a block is this many key presses. */
export const BLOCK_SIZE = 100;
/** A gap longer than this is a pause (thinking), not a flight between keys. */
export const PAUSE_MS = 2000;
/** Keys that change other keys; never measured. */
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'Fn', 'Tab', 'Escape']);
const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/;
/** FR-92-23: fields that are never measured. */
const SECRET_TYPES = new Set(['password', 'email', 'tel', 'number']);
const SECRET_AUTOCOMPLETE = /one-time-code|password|email|username|cc-/;

/** The parts of a keyboard event the collector reads, for tests and the hook. */
export type KeyEventLike = {
  key: string;
  repeat?: boolean;
  isComposing?: boolean;
  keyCode?: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  timeStamp: number;
  target?: EventTarget | null;
};

/**
 * FR-92-23: never in password, code and email fields, nor in anything marked
 * data-rhythm-off (Sign In, "Verify it's you", keys and other secrets).
 */
export function isSecretField(target: EventTarget | null | undefined): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('[data-rhythm-off]')) return true;
  if (target instanceof HTMLInputElement) {
    if (SECRET_TYPES.has(target.type)) return true;
    if (SECRET_AUTOCOMPLETE.test(target.autocomplete ?? '')) return true;
    if (target.inputMode === 'numeric') return true;
  }
  return false;
}

/** FR-92-23: no on-screen keyboards, dictation, input methods, shortcuts or held-down repeats. */
export function isMeasurable(event: KeyEventLike): boolean {
  if (event.repeat || event.isComposing || event.keyCode === 229) return false;
  if (!event.key || event.key === 'Unidentified' || event.key === 'Process' || event.key === 'Dead') return false;
  if (event.ctrlKey || event.metaKey) return false;
  if (MODIFIERS.has(event.key)) return false;
  return !isSecretField(event.target);
}

/**
 * V92 (FR-92-20, FR-92-22, FR-92-24): measures how long keys are held, the time
 * between them, pauses and how often Backspace is used. It keeps no letter,
 * key name or order: a hold is only timed while one key is down, so no key is
 * ever remembered. Every 100 key presses it hands over a summary and forgets
 * the single timings.
 */
export class TypingCollector {
  private holds: number[] = [];
  private flights: number[] = [];
  private keys = 0;
  private pauses = 0;
  private backspaces = 0;
  private khmer = 0;
  private lastDown: number | null = null;
  private downCount = 0;
  private soleDownAt: number | null = null;

  constructor(private readonly onBlock: (summary: TypingSummary, script: BehaviourScriptName) => void,
    private readonly blockSize = BLOCK_SIZE) {}

  keyDown(event: KeyEventLike) {
    if (!isMeasurable(event)) return;
    const at = event.timeStamp;
    if (this.lastDown !== null) {
      const gap = at - this.lastDown;
      if (gap > PAUSE_MS) this.pauses += 1;
      else if (gap >= 0) this.flights.push(gap);
    }
    this.lastDown = at;
    this.soleDownAt = this.downCount === 0 ? at : null;
    this.downCount += 1;
    if (event.key === 'Backspace') this.backspaces += 1;
    if (event.key.length <= 2 && KHMER.test(event.key)) this.khmer += 1;
    this.keys += 1;
    if (this.keys >= this.blockSize) this.finishBlock();
  }

  keyUp(event: KeyEventLike) {
    if (this.downCount === 0) return;
    this.downCount -= 1;
    if (this.downCount === 0 && this.soleDownAt !== null) {
      const hold = event.timeStamp - this.soleDownAt;
      if (hold >= 0 && hold < PAUSE_MS) this.holds.push(hold);
      this.soleDownAt = null;
    }
  }

  /** Forgets everything held in memory. */
  reset() {
    this.holds = [];
    this.flights = [];
    this.keys = 0;
    this.pauses = 0;
    this.backspaces = 0;
    this.khmer = 0;
    this.lastDown = null;
    this.downCount = 0;
    this.soleDownAt = null;
  }

  /** How many key presses are held now, for tests. */
  get pending() {
    return this.keys;
  }

  private finishBlock() {
    const timings: TypingTimings = {
      holds: this.holds, flights: this.flights, keys: this.keys, pauses: this.pauses, backspaces: this.backspaces,
    };
    const script: BehaviourScriptName = this.khmer * 2 > this.keys ? 'KHMER' : 'OTHER';
    this.reset();
    this.onBlock(summariseTyping(timings), script);
  }
}
