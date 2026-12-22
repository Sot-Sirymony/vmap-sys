// V27 (BRD 27): the Streamline review — question, delete, simplify, speed up, automate.

/** V46 (FR-46-04): CANCELLED is a review closed before anything changed; it leaves the lists. */
export type StreamlineStatus = 'OPEN' | 'COMPLETED' | 'ABANDONED' | 'CANCELLED';
export type StageState = 'PENDING' | 'DONE' | 'NOT_NEEDED';
export type RequirementSource = 'SELF' | 'PARTNER' | 'MENTOR' | 'COACH' | 'ORGANISATION' | 'NOT_SURE';
export type StreamlineVerdict = 'NEEDED' | 'NOT_SURE' | 'NOT_NEEDED';
export type StreamlineDecision = 'KEEP' | 'DELETE' | 'MERGE';
export type AutomationChoice = 'REPEAT' | 'REMIND' | 'DELEGATE' | 'MANUAL';
export type SpeedLever = 'REMOVE_WAIT' | 'UNBLOCK_FIRST' | 'PARALLEL' | 'BATCH' | 'SHORTEN_LOOP' | 'CLOSER_DATE';
export type RepeatCadence = 'DAILY' | 'WEEKLY' | 'MONTHLY';
/** V45 (FR-45-01): where a review was started from; null for reviews before V45. */
export type StreamlineOrigin = 'PLAN' | 'RULE' | 'AI_PICK' | 'NUDGE' | 'MONTHLY_REVIEW' | 'OTHER';

export type StreamlineStage = {
  number: number;
  state: StageState;
  reason: string | null;
  unlocked: boolean;
  /** V46 (FR-46-05): items handled and in play, from the server's own completion rule. */
  handled?: number;
  total?: number;
  /** V46: stages 1 and 2 need every item handled; 3 to 5 only show how far the user got. */
  required?: boolean;
  /** V46 (FR-46-06): the ids of the items still left, in page order. */
  left?: number[];
};

export type StreamlineItem = {
  id: number;
  kind: 'STEP' | 'TASK';
  stepId: number | null;
  taskId: number | null;
  parentStepId: number | null;
  code: string;
  title: string;
  status: string;
  archived: boolean;
  estimatedHours: number | null;
  requirementOwner: string | null;
  requirementSource: RequirementSource | null;
  partnerId: number | null;
  whyNeeded: string | null;
  verdict: StreamlineVerdict | null;
  decision: StreamlineDecision | null;
  mergeIntoItemId: number | null;
  keepReason: string | null;
  simplified: boolean;
  simplifyNote: string | null;
  speedLevers: SpeedLever[];
  automation: AutomationChoice | null;
  delegatePartnerId: number | null;
  archivedWithParent: boolean;
  archivedAt: string | null;
  restoredAt: string | null;
  cycleTimeDays: number | null;
  waitingDays: number | null;
  blockedDays: number | null;
  repeatCandidate: boolean;
  repeatRuleId: number | null;
  /** V32 D-32-9: how often a "Remind me" item reminds; day is the weekday (1 = Monday) or the day of the month. */
  remindCadence?: RepeatCadence | null;
  remindDay?: number | null;
  /** V45 (BR-45-03): the owner is a role or an organisation, not a named person. */
  ownerUnnamed?: boolean;
  /** V82 (FR-82-20): the answer was started from a Boil it down belief. */
  fromGround?: boolean;
};

export type StreamlineSummary = {
  deleted: number;
  kept: number;
  merged: number;
  addedBack: number;
  stepsBefore: number;
  stepsAfter: number;
  tasksBefore: number;
  tasksAfter: number;
  hoursBefore: number;
  hoursAfter: number;
  cycleBefore: number | null;
  cycleTarget: number | null;
  cycleNow: number | null;
  repeating: number;
  reminders: number;
  delegated: number;
  /** V45 (FR-45-09): cut items but fewer than 1 in 10 came back. A hint, not a rule. */
  addBackHint: boolean;
};

export type StreamlineReview = {
  id: number;
  code: string;
  anchorType: 'GOAL' | 'STEP';
  goalId: number | null;
  stepId: number | null;
  anchorCode: string;
  anchorTitle: string;
  status: StreamlineStatus;
  currentStage: number;
  stages: StreamlineStage[];
  baselineCycleDays: number | null;
  targetCycleDays: number | null;
  currentCycleDays: number | null;
  waitingDays: number;
  blockedDays: number;
  startedAt: string;
  completedAt: string | null;
  items: StreamlineItem[];
  summary: StreamlineSummary;
  origin?: StreamlineOrigin | null;
  /** V46 (FR-46-04): open and nothing answered, decided or changed yet. */
  cancellable?: boolean;
  /** V46 (FR-46-11, FR-46-19): the owner has finished a review before. */
  hasCompletedReview?: boolean;
  /** V82 (FR-82-01): the Boil it down stage; null for a review started before V82. */
  ground?: StreamlineGround | null;
};

/** V82: how a belief is known (D-82-3). */
export type BeliefBasis = 'CHECKED' | 'INHERITED' | 'NOT_SURE';
/** V82: where a limit comes from. */
export type LimitSource = 'PHYSICS' | 'LAW_OR_SAFETY' | 'PERSON' | 'SUPPLIER_OR_MARKET' | 'HABIT' | 'NOT_SURE';
export type CostUnit = 'MONEY' | 'HOURS';
/** V82 (FR-82-10): the size of a problem; more than one may apply. */
export type StreamlineSize = 'BIG' | 'NEW' | 'STUCK' | 'SMALL';

export type StreamlineBelief = {
  id: number;
  text: string;
  basis: BeliefBasis | null;
  limit: boolean;
  limitSource: LimitSource | null;
  ownerName: string | null;
  ownerUnnamed: boolean;
  itemId: number | null;
  itemCode: string | null;
};

export type StreamlinePart = { id: number; name: string; cost: number | null };

export type StreamlineOption = {
  id: number;
  text: string;
  nobodyUses: boolean;
  testTaskId: number | null;
  testStepId: number | null;
  testCode: string | null;
  testStatus: string | null;
  testDueDate: string | null;
};

/** V82 (FR-82-01 to FR-82-07): Boil it down, before stage 1. */
export type StreamlineGround = {
  state: StageState;
  reason: string | null;
  realGoal: string | null;
  usualCost: number | null;
  costUnit: CostUnit | null;
  beliefs: StreamlineBelief[];
  parts: StreamlinePart[];
  options: StreamlineOption[];
  partsTotal: number | null;
  gap: number | null;
  sharePercent: number | null;
  /** What Done still needs, in words. */
  missing: string[];
};

export type StreamlineBeliefInput = {
  text: string;
  basis: BeliefBasis | null;
  limit: boolean;
  limitSource?: LimitSource | null;
  ownerName?: string | null;
  ownerUnnamed?: boolean;
  itemId?: number | null;
};

/** V46 (FR-46-02, FR-46-03): what a review would cover, before it starts. */
export type StreamlinePreview = {
  anchorType: 'GOAL' | 'STEP';
  anchorId: number;
  anchorCode: string;
  anchorTitle: string;
  steps: number;
  tasks: number;
  estimatedHours: number;
  minutes: number;
  openReviewId: number | null;
  startable: boolean;
  reason: string | null;
  /** V82 (FR-82-10): the size, and a reason for each size but Small. */
  size?: StreamlineSize[];
  sizeReasons?: string[];
};

export type StreamlineListItem = {
  id: number;
  code: string;
  anchorType: 'GOAL' | 'STEP';
  goalId: number | null;
  stepId: number | null;
  anchorTitle: string;
  status: StreamlineStatus;
  currentStage: number;
  startedAt: string;
  completedAt: string | null;
  deleted: number;
  addedBack: number;
  stepsBefore: number;
  stepsAfter: number;
  tasksBefore: number;
  tasksAfter: number;
  origin?: StreamlineOrigin | null;
  /** V46 (FR-46-01): for an open review, items still left in its current stage. */
  stageLeft?: number;
};

export type StreamlineCandidate = {
  anchorType: 'GOAL' | 'STEP';
  anchorId: number;
  code: string;
  title: string;
  reason: 'MANY_STEPS' | 'OVERDUE' | 'MANY_TASKS' | 'REPEATED_WORK' | 'CYCLE_TIME_DOUBLED';
  detail: string;
  /** V82 (FR-82-12): the size words of the card. */
  size?: StreamlineSize[];
};

export type StreamlineItemUpdate = Partial<{
  requirementOwner: string;
  requirementSource: RequirementSource;
  partnerId: number;
  whyNeeded: string;
  verdict: StreamlineVerdict;
  keep: boolean;
  keepReason: string;
  speedLevers: SpeedLever[];
  automation: AutomationChoice;
  delegatePartnerId: number;
  remindCadence: RepeatCadence;
  remindDay: number;
  ownerUnnamed: boolean;
}>;

export type StreamlineSimplify = Partial<{
  title: string;
  description: string;
  owner: string;
  estimatedHours: number;
  markSimple: boolean;
  note: string;
}>;

export type StreamlineSuggestion = {
  /** V82: null for a Boil it down card (BELIEF, PART) that is not about one item. */
  itemId: number;
  code: string;
  title: string;
  /** V82 (FR-82-28, FR-82-29): BELIEF and PART are Boil it down's cards ("stage 0"). */
  action: 'QUESTION' | 'VERDICT' | 'ANSWER' | 'DELETE' | 'MERGE' | 'KEEP' | 'SIMPLIFY' | 'LEVER' | 'REPEAT' | 'DELEGATE' | 'REMIND' | 'BELIEF' | 'PART';
  detail: string;
  reason: string;
  targetItemId: number | null;
  verdict: StreamlineVerdict | null;
  lever: SpeedLever | null;
  cadence: RepeatCadence | null;
  /** V30 D-30-7: a stage 1 draft (action ANSWER). The owner is a role, never a person's name. */
  requirementSource?: RequirementSource | null;
  requirementOwner?: string | null;
  whyNeeded?: string | null;
  /** V30 D-30-8: a SIMPLIFY suggestion's new title and smaller scope. */
  newTitle?: string | null;
  newDescription?: string | null;
};

/** V30 D-30-4: a goal or step the AI suggests streamlining. */
export type StreamlinePick = { anchorType: 'GOAL' | 'STEP'; anchorId: number; code: string; title: string; reason: string; size?: StreamlineSize[] };
export type StreamlinePicks = { requestId: number | null; candidates: StreamlinePick[] };

/** V30 D-30-9: advice on a completed review. */
export type StreamlineAdvice = { requestId: number | null; points: { text: string; itemCode: string | null }[] };

/** V32 D-32-1: savedAt is set when the cards were saved earlier, and null for a fresh answer. */
export type StreamlineSuggestions = {
  requestId: number | null;
  stage: number;
  suggestions: StreamlineSuggestion[];
  savedAt?: string | null;
  /** V32 D-32-7: drafted by Draft all stages before the earlier stages were finished. */
  draftedBeforeChanges?: boolean;
};

/** V32 D-32-7: the stages drafted in one request. */
export type StreamlineDraftAll = { requestId: number | null; stages: StreamlineSuggestions[] };

/** V32 (D-32-7, D-32-8): saved drafts for the current and later stages; preview stages cannot be applied yet. */
export type StreamlineDrafts = {
  stages: { stage: number; preview: boolean; suggestions: StreamlineSuggestions }[];
  canDraftAll: boolean;
  unavailableReason: string | null;
};

/** V32 D-32-4: one action of a batch, in the shape of the single actions. */
export type StreamlineBatchAction =
  | { type: 'UPDATE'; itemId: number; update: StreamlineItemUpdate }
  | { type: 'DELETE'; itemId: number }
  | { type: 'MERGE'; itemId: number; targetItemId: number }
  | { type: 'SIMPLIFY'; itemId: number; simplify: StreamlineSimplify }
  | { type: 'REPEAT'; itemId: number; cadence: RepeatCadence };

/** V32 D-32-4: batchId is null when nothing was applied. */
export type StreamlineBatchResult = {
  batchId: number | null;
  applied: number;
  total: number;
  failedAtPosition: number | null;
  error: string | null;
  review: StreamlineReview;
};

/** V32 SF-FR-07: one batch in Recent changes. */
export type StreamlineBatchView = {
  id: number;
  stage: number;
  applied: number;
  total: number;
  failedAtPosition: number | null;
  createdAt: string;
  undoneAt: string | null;
  canUndo: boolean;
  changes: { code: string; action: StreamlineBatchAction['type'] }[];
};

/** V32 D-32-5, BR-32-6: skipped items were changed after the batch and left as they are. */
export type StreamlineUndoResult = { undone: number; skipped: { code: string; reason: string }[]; review: StreamlineReview };

export type StreamlineDashboard = {
  openReviews: number;
  cutThisQuarter: number;
  addedBackThisQuarter: number;
  medianCycleDays: number | null;
  cycleTrend: { weekEnd: string; medianDays: number | null; tasks: number }[];
  /** V32 D-32-11: this week's Streamline suggestion, or null. */
  nudge?: StreamlineCandidate | null;
};

export type StreamlineRepeatRule = {
  id: number;
  stepId: number;
  sourceTaskId: number | null;
  lastTaskId: number | null;
  title: string;
  cadence: RepeatCadence;
  nextDue: string;
  active: boolean;
};

/** V45 (FR-45-03): what the user's completed reviews achieved. Pending reviews are still within 90 days. */
export type StreamlineResults = {
  completed: number;
  withResult: number;
  pending: number;
  cut: number;
  broughtBack: number;
  netRemoved: number;
  hoursRemoved: number;
  faster: number;
  slower: number;
  same: number;
  noData: number;
  /** V82 (FR-82-23): new answers from Boil it down that were tested, and the tests finished. */
  optionsTried?: number;
  testsFinished?: number;
};

/** V45 (FR-45-05): one row of the report; counts are null when the group has fewer than 5 users. */
export type StreamlineReportRow = { key: string; users: number | null; count: number | null; completed: number | null; hidden: boolean };

/** V45 (FR-45-05): the product owner's Streamline report. Counts only. */
export type StreamlineReport = {
  days: number;
  users: number;
  started: number;
  completed: number;
  abandoned: number;
  origins: StreamlineReportRow[];
  stages: StreamlineReportRow[];
  resultsHidden: boolean;
  reviewsWithResult: number | null;
  netRemoved: number | null;
  hoursRemoved: number | null;
  faster: number | null;
  slower: number | null;
  noData: number | null;
  methodHidden: boolean;
  itemsQuestioned: number | null;
  itemsNamed: number | null;
  reviewsWithHint: number | null;
  /** V46 (FR-46-20): left out of started and abandoned. */
  cancelled?: number;
  /** V46 (FR-46-20): null when the completed reviews come from fewer than 5 users. */
  medianDaysToFinish?: number | null;
  refusedPerCompleted?: number | null;
  /** V82 (FR-82-26): Boil it down; the counts are null when fewer than 5 users used it. */
  groundHidden?: boolean;
  reviewsWithGround?: number | null;
  beliefsInherited?: number | null;
  testsCreated?: number | null;
  testsFinished?: number | null;
};
