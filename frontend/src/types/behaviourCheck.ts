/** V92 (BRD V92.0.0): the behaviour check (AN-F05). */

export type BehaviourAction = 'RECORD' | 'ASK';

export type BehaviourWhoCanUse = 'NOBODY' | 'ADMINS' | 'EVERYONE_WHO_AGREES';

/** A count of people; null means 1 to 9, shown as "fewer than 10" (FR-92-39). */
export type MaskedCount = number | null;

export type BehaviourWeek = {
  weekStart: string;
  warnings: MaskedCount;
  verifyAsked: MaskedCount;
  verified: MaskedCount;
  failed: MaskedCount;
};

/** FR-92-01 to FR-92-06, FR-92-39: the switches on the Security access page and counts only. */
export type BehaviourAccess = {
  behaviourCheck: boolean;
  forUsers: boolean;
  action: BehaviourAction;
  whoCanUse: BehaviourWhoCanUse;
  canChange: boolean;
  /** True until the phase 4 result is recorded in the BRD (D-92-6). */
  waitingForTest: boolean;
  /** "Verify it's you" codes can be sent; without them a warning is only recorded (FR-92-37). */
  verifyAvailable: boolean;
  counts: { agreed: MaskedCount; learning: MaskedCount; ready: MaskedCount; warnedLast7Days: MaskedCount };
  weeks: BehaviourWeek[];
};

export type BehaviourAccessInput = {
  behaviourCheck?: boolean;
  forUsers?: boolean;
  action?: BehaviourAction;
  reason: string;
};

export type BehaviourState = 'OFF' | 'LEARNING' | 'READY' | 'PAUSED' | 'TURNED_OFF_BY_ADMIN';

/** FR-92-14 to FR-92-16: a person's own behaviour check. Never a score. */
export type BehaviourStatus = {
  visible: boolean;
  available: boolean;
  state: BehaviourState;
  learningPercent: number;
  pausedUntil: string | null;
  collect: boolean;
  sessionLearns: boolean;
  verifyRequired: boolean;
  textVersion: string;
};

/** FR-92-11, FR-92-12, FR-92-34: what the page does after sending a block. Never a score. */
export type BehaviourNext = 'GO_ON' | 'STOP' | 'VERIFY';
