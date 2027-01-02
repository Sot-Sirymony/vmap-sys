export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type WorkStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'WAITING' | 'BLOCKED' | 'COMPLETED' | 'PAUSED';
// FR-34.1: how a task affects the user's energy. Optional; absent reads as NEUTRAL.
export type EnergyDemand = 'CHARGE' | 'NEUTRAL' | 'DRAIN';

// FR-35: a synergy link from one goal's side. crossVisionArea marks a link
// whose goals sit in different Vision Areas — a cross-pollination candidate.
export type GoalSynergyLink = {
  id: number;
  goalId: number;
  relatedGoalId: number;
  relatedGoalCode: string;
  relatedGoalTitle: string;
  relatedGoalVisionAreaName: string;
  crossVisionArea: boolean;
  note?: string;
  createdAt: string;
};

export type GoalSynergyLinkRequest = {
  relatedGoalId: number;
  note?: string;
};

// FR-36: a captured lesson, aggregated read-only from a Review or an Obstacle.
export type InsightSource = 'REVIEW' | 'OBSTACLE';
export type InsightKind = 'LESSON_LEARNED' | 'ROOT_CAUSE' | 'CREATIVE_ALTERNATIVES';
export type Insight = {
  source: InsightSource;
  kind: InsightKind;
  sourceId: number;
  sourceTitle: string;
  content: string;
  date?: string;
};
export type LifecycleStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type DreamStatus = 'IDEA' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type DreamType = 'SHORT_TERM' | 'LONG_TERM' | 'LIFETIME';
export type PartnerStatus = 'TO_CONTACT' | 'CONTACTED' | 'IN_TALKS' | 'AGREED' | 'ACTIVE' | 'WAITING' | 'DECLINED' | 'COMPLETED';
/** V66 (D-66-5): the five stages shown over the statuses. */
export type PartnerStage = 'IDENTIFIED' | 'CONTACTED' | 'IN_TALKS' | 'AGREED' | 'DECLINED';
export type PartnerSupportType = 'MENTOR' | 'EXPERT' | 'ADVISOR' | 'COLLEAGUE' | 'FINANCIAL' | 'TECHNICAL' | 'EMOTIONAL' | 'OTHER';
// FR-15.2: the exchange basis a partner responds to.
export type OfferType = 'MONEY' | 'SHARED_VISION' | 'RECOGNITION' | 'EXPERIENCE' | 'OTHER';
// FR-49: a two-axis (pace x focus) work-style archetype.
export type WorkStyleArchetype = 'DRIVER' | 'CONNECTOR' | 'STEADIER' | 'PLANNER';
// FR-50.4: what drives the partner, distinct from OfferType (what the user offers them).
export type PartnerMotivator = 'FINANCIAL_GAIN' | 'AVOIDING_LOSS' | 'SHARED_VISION' | 'RECOGNITION' | 'OTHER';
export type CommunicationStatus = 'DRAFT' | 'SENT' | 'FOLLOWED_UP' | 'REPLIED' | 'CLOSED';
export type ReviewType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';
export type ObstacleType = 'KNOWLEDGE' | 'SKILL' | 'TIME' | 'MONEY' | 'MOTIVATION' | 'PARTNER' | 'SYSTEM' | 'DECISION' | 'OTHER';
// FR-61.1: whether the other person actually agreed to the expectation held.
export type ExpectationAgreement = 'YES' | 'NO' | 'UNSURE';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ObstacleStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ACCEPTED';
// V17 BL-FR-01: where an obstacle sits. A plan blocker belongs on a task or step.
export type ObstaclePlacement = 'TASK' | 'STEP' | 'NONE';
// FR-51: how a dream's or goal's target date relates to its children's dates.
// BOTTOM_UP (default) requires the parent date to be no earlier than the
// latest child date; TOP_DOWN_FIXED opts out for a real external deadline.
export type ScheduleMode = 'BOTTOM_UP' | 'TOP_DOWN_FIXED';

export type VisionArea = {
  /** V102.1: its own setting. */
  hidden?: boolean;
  /** V102.1: the highest hidden record, itself included; absent or null when it is in view. */
  hiddenBy?: HiddenBy | null;
  id: number;
  code: string;
  name: string;
  description?: string;
  visionStatement?: string;
  priority: Priority;
  // Same pattern as Dream.letterRank (FR-57): optional single uppercase
  // letter, a label not a strict order — ties allowed.
  letterRank?: string | null;
  status: LifecycleStatus;
  // Display order among this user's vision areas, for drag-and-drop reorder.
  // Server-managed only — never sent in a request.
  sortOrder?: number | null;
  archived: boolean;
};

export type VisionAreaRequest = {
  name: string;
  description?: string;
  visionStatement?: string;
  priority: Priority;
  letterRank?: string | null;
  status: LifecycleStatus;
};

export type Dream = {
  /** V102.1: its own setting. */
  hidden?: boolean;
  /** V102.1: the highest hidden record, itself included; absent or null when it is in view. */
  hiddenBy?: HiddenBy | null;
  /** V66 (D-66-3): the current dream. */
  current?: boolean;
  id: number;
  code: string;
  visionAreaId: number;
  title: string;
  description?: string;
  whyImportant?: string;
  successDefinition?: string;
  dreamType: DreamType;
  priority: Priority;
  // FR-57 / BR-46: optional intra-area label, a single uppercase letter.
  // A rank label, not a strict order — ties within a Vision Area are fine.
  letterRank?: string | null;
  // V38.6: the typed progress; counts only while the dream has no active goals.
  progressPercent?: number;
  /** V38.13: true while the typed progress is used instead of the children's average. */
  progressCustom?: boolean;
  /** V72.1 (FR-72.1-34): optional start date, beside the target date. */
  startDate?: string | null;
  targetDate?: string;
  status: DreamStatus;
  moonshot: boolean;
  moonshotVision?: string;
  // FR-56 / BR-45: optional link to an image representing the fulfilled
  // dream. A URL only — no file upload/storage involved.
  imageUrl?: string | null;
  scheduleMode: ScheduleMode;
  // FR-51: computed — true only when scheduleMode is TOP_DOWN_FIXED and a
  // goal's target date now runs past this dream's fixed target date.
  scheduleOverrun: boolean;
  scheduleOverrunDetail?: string;
  // FR-55.2: Gate A of BR-44 — an eight-item decision-prudence checklist,
  // relevant only for a High/Critical-priority Moonshot dream. "Answered"
  // means non-null regardless of value; never scored (FR-55.4).
  decisionSkippedResearch?: boolean | null;
  decisionAssumedNoChange?: boolean | null;
  decisionTrustedUnverifiedClaim?: boolean | null;
  decisionJudgedByAppearance?: boolean | null;
  decisionUnderTimePressure?: boolean | null;
  decisionNoOutsideInput?: boolean | null;
  decisionChasedEasyReward?: boolean | null;
  decisionDismissedDisagreeingAdvice?: boolean | null;
  // FR-55.4: non-null once BR-44's gate has cleared; never re-fires after.
  decisionGateClearedAt?: string | null;
  // FR-69: the signed commitment that launches this dream. Server-managed,
  // set only through the commitment endpoint.
  commitmentSignedName?: string | null;
  commitmentStartDate?: string | null;
  /** When the dream was created (ISO instant). The timeline's last-resort start date. */
  createdAt?: string;
  updatedAt?: string;
  commitmentFirstAction?: string | null;
  committedAt?: string | null;
  // Display order among this vision area's dreams, for drag-and-drop
  // reorder. Server-managed only — never sent in a request.
  sortOrder?: number | null;
  archived: boolean;
  /** V29 AR-FR-06: why it was archived, or null. */
  archiveReason?: string | null;
};

export type DreamRequest = {
  visionAreaId: number;
  title: string;
  description?: string;
  whyImportant?: string;
  successDefinition?: string;
  dreamType: DreamType;
  priority: Priority;
  letterRank?: string | null;
  /** V72.1 (FR-72.1-34): the start date; send what is saved, or null for none. Required so no save wipes it. */
  startDate: string | null;
  targetDate?: string;
  status: DreamStatus;
  moonshot: boolean;
  moonshotVision?: string;
  imageUrl?: string | null;
  scheduleMode: ScheduleMode;
  decisionSkippedResearch?: boolean | null;
  decisionAssumedNoChange?: boolean | null;
  decisionTrustedUnverifiedClaim?: boolean | null;
  decisionJudgedByAppearance?: boolean | null;
  decisionUnderTimePressure?: boolean | null;
  decisionNoOutsideInput?: boolean | null;
  decisionChasedEasyReward?: boolean | null;
  decisionDismissedDisagreeingAdvice?: boolean | null;
};

export type Goal = {
  /** V102.1: its own setting. */
  hidden?: boolean;
  /** V102.1: the highest hidden record, itself included; absent or null when it is in view. */
  hiddenBy?: HiddenBy | null;
  /** V66 (D-66-7): the goal's own life area. */
  visionAreaId?: number | null;
  id: number;
  code: string;
  dreamId: number;
  title: string;
  description?: string;
  successCriteria?: string;
  priority: Priority;
  // Same pattern as Dream.letterRank (FR-57): optional single uppercase
  // letter, a label not a strict order — ties allowed.
  letterRank?: string | null;
  /** V72.1 (FR-72.1-34): optional start date, beside the target date. */
  startDate?: string | null;
  targetDate?: string;
  status: WorkStatus;
  progressPercent: number;
  /** V38.13: true while the typed progress is used instead of the children's average. */
  progressCustom?: boolean;
  moonshot: boolean;
  moonshotVision?: string;
  scheduleMode: ScheduleMode;
  // FR-51: computed — true only when scheduleMode is TOP_DOWN_FIXED and a
  // step's target date now runs past this goal's fixed target date.
  scheduleOverrun: boolean;
  scheduleOverrunDetail?: string;
  // Display order among this dream's goals, for the Vision Map tree's
  // drag-and-drop reorder. Server-managed only — never sent in a request.
  sortOrder?: number | null;
  archived: boolean;
  /** V29 AR-FR-06: why it was archived, or null. */
  archiveReason?: string | null;
  /** BRD 41: when the record was created and last changed (ISO instants), for the record detail footer. */
  createdAt?: string;
  updatedAt?: string;
};

export type GoalRequest = {
  /** V66 (D-66-7): left out keeps; 0 clears. */
  visionAreaId?: number | null;
  dreamId: number;
  title: string;
  description?: string;
  successCriteria?: string;
  priority: Priority;
  letterRank?: string | null;
  /** V72.1 (FR-72.1-34): the start date; send what is saved, or null for none. Required so no save wipes it. */
  startDate: string | null;
  targetDate?: string;
  status: WorkStatus;
  moonshot: boolean;
  moonshotVision?: string;
  scheduleMode: ScheduleMode;
};

export type VisionStep = {
  /** V102.1: its own setting. */
  hidden?: boolean;
  /** V102.1: the highest hidden record, itself included; absent or null when it is in view. */
  hiddenBy?: HiddenBy | null;
  /** V66 (GS-FR-06): backup path, switch sign, path in use (MAIN or BACKUP) and planned week (a Monday). */
  backupPath?: string | null;
  switchTrigger?: string | null;
  activePath?: 'MAIN' | 'BACKUP';
  plannedWeek?: string | null;
  id: number;
  code: string;
  goalId: number;
  title: string;
  description?: string;
  owner: string;
  sequenceNumber: number;
  complex: boolean;
  priority: Priority;
  /** V72.1 (FR-72.1-34): optional start date, beside the target date. */
  startDate?: string | null;
  targetDate?: string;
  status: WorkStatus;
  progressPercent: number;
  /** V38.13: true while the typed progress is used instead of the children's average. */
  progressCustom?: boolean;
  archived: boolean;
  // v0.1 FR-05: the resources and people this step needs.
  resources?: string | null;
  // AI-FR-11: times it was given a new date while overdue.
  overdueReschedules?: number;
  // V11 Phase 4 (PB-FR-12).
  estimatedHours?: number | null;
  startsAfterStepId?: number | null;
  // V17 BL-FR-18, BL-FR-21: the kind of gap, and what this "find help" step covers.
  gapKind?: ObstacleType | null;
  coversStepId?: number | null;
  coversStepCode?: string | null;
  coversObstacleId?: number | null;
  createdPartnerId?: number | null;
  /** V29 AR-FR-06: why it was archived, or null. */
  archiveReason?: string | null;
  /** BRD 41: when the record was created and last changed (ISO instants), for the record detail footer. */
  createdAt?: string;
  updatedAt?: string;
};

export type VisionStepRequest = {
  goalId: number;
  title: string;
  description?: string;
  owner: string;
  sequenceNumber: number;
  complex: boolean;
  priority: Priority;
  /** V72.1 (FR-72.1-34): the start date; send what is saved, or null for none. Required so no save wipes it. */
  startDate: string | null;
  targetDate?: string;
  status: WorkStatus;
  // Left out keeps what is saved; an empty string clears it.
  resources?: string | null;
  // V11 Phase 4: left out keeps what is saved; startsAfterStepId 0 clears it.
  estimatedHours?: number | null;
  startsAfterStepId?: number | null;
  // V17 BL-FR-18: left out keeps what is saved; an empty string clears it.
  gapKind?: ObstacleType | '';
};

/** V17 BL-FR-19, BL-FR-20: a "find help" step from a step's gap or an obstacle. */
export type GapStepRequest = {
  goalId?: number;
  title: string;
  description?: string;
  owner: string;
  priority: Priority;
  targetDate: string;
  gapKind?: ObstacleType | '';
  createPartner: boolean;
  partnerName?: string;
  partnerSupportType?: PartnerSupportType;
};

export type GapStepResult = {
  step: VisionStep;
  partner: Partner | null;
  obstacle: Obstacle | null;
};

/** V130 (FR-130-10): a task as pickers and placement lines need it. */
export type TaskLink = Pick<TaskItem, 'id' | 'code' | 'title' | 'stepId' | 'status' | 'archived'>;

export type TaskItem = {
  /** V102.1: its own setting. */
  hidden?: boolean;
  /** V102.1: the highest hidden record, itself included; absent or null when it is in view. */
  hiddenBy?: HiddenBy | null;
  id: number;
  code: string;
  stepId: number;
  title: string;
  description?: string;
  owner: string;
  priority: Priority;
  // Same pattern as Dream.letterRank (FR-57): optional single uppercase
  // letter, a label not a strict order — ties allowed.
  letterRank?: string | null;
  startDate?: string;
  dueDate: string;
  /** When the task was marked Completed (ISO instant), if it is. */
  completedAt?: string | null;
  status: WorkStatus;
  progressPercent: number;
  estimatedHours?: number;
  actualHours?: number;
  blockerReason?: string;
  nextAction?: string;
  energyDemand?: EnergyDemand;
  // Display order among this step's tasks, for the Vision Map tree's
  // drag-and-drop reorder. Server-managed only — never sent in a request.
  sortOrder?: number | null;
  // The participant's overall order on the Tasks page, across all steps
  // ("this first, that second"). Null until the first drag; sorts last.
  listOrder?: number | null;
  archived: boolean;
  // V17 BL-FR-28: times this task has entered Blocked.
  blockedCount?: number;
  // V27 D-27-7: the first move to In progress, and the days from then to completion.
  startedAt?: string | null;
  cycleTimeDays?: number | null;
  // V27 SR-FR-09: the repeat rule this task was made from.
  repeatRuleId?: number | null;
  /** V29 AR-FR-06: why it was archived, or null. */
  archiveReason?: string | null;
  /** BRD 41: when the record was created and last changed (ISO instants), for the record detail footer. */
  createdAt?: string;
  updatedAt?: string;
  /** V68 GM-FR-03: the week the task is planned for (a Monday), or null. */
  plannedWeek?: string | null;
};

export type TaskItemRequest = {
  stepId: number;
  title: string;
  description?: string;
  owner: string;
  priority: Priority;
  letterRank?: string | null;
  startDate?: string;
  dueDate: string;
  status: WorkStatus;
  progressPercent: number;
  estimatedHours?: number;
  actualHours?: number;
  blockerReason?: string;
  nextAction?: string;
  energyDemand?: EnergyDemand;
  // V17 BL-FR-27: "What changed?" when the task leaves Blocked.
  changeNote?: string;
  /** V68 GM-FR-03: undefined keeps the week, '' clears it, or any day of the week. */
  plannedWeek?: string;
};

/** V17 BL-FR-25: KEEP leaves the original as a checklist parent; REPLACE archives it. */
export type TaskSplitOutcome = 'KEEP' | 'REPLACE';

export type TaskSplitRow = { title: string; dueDate: string; owner?: string; priority?: Priority };

export type TaskSplitRequest = { rows: TaskSplitRow[]; originalOutcome: TaskSplitOutcome };

export type TaskSplitResult = { created: TaskItem[]; original: TaskItem };

/** V109: one open obstacle a person is on, and how far the help is. */
export type OpenObstacle = { obstacleId: number; title: string; helpStatus: HelpStatus; askedOn?: string | null };

export type Partner = {
  /** V66 (GS-FR-21, D-66-5): what they bring, what I offer, and the stage shown over the status. */
  brings?: string | null;
  iOffer?: string | null;
  stage?: PartnerStage | null;
  /** V38.10: the task or step made to act on it; its status follows that action. */
  action?: HelperAction | null;
  /** V109 (FR-109-18): the open obstacles this person helps with; the list sends them. */
  openObstacles?: OpenObstacle[] | null;
  /** V44 (FR-22): the last time the user was in touch, from the contact log. */
  lastContactOn?: string | null;
  id: number;
  code: string;
  name: string;
  role?: string;
  organization?: string;
  email?: string;
  phone?: string;
  strength?: string;
  supportType: PartnerSupportType;
  offerType?: OfferType | null;
  relatedVisionAreaId?: number;
  relatedDreamId?: number;
  relatedGoalId?: number;
  relatedStepId?: number;
  relatedTaskId?: number;
  status: PartnerStatus;
  notes?: string;
  // FR-50.1: seven original integrity-and-reliability checks. Gate (BR-39)
  // fires only the first time a FINANCIAL/TECHNICAL partner moves to Active.
  flagDishonesty?: boolean | null;
  flagAnger?: boolean | null;
  flagPoorJudgment?: boolean | null;
  flagOutsizedReward?: boolean | null;
  flagFlatteryPressure?: boolean | null;
  flagGossip?: boolean | null;
  flagDisregardBoundaries?: boolean | null;
  riskOverrideNote?: string;
  primaryMotivator?: PartnerMotivator | null;
  // FR-50.2: non-null once the BR-39 gate has cleared; never re-fires after.
  vettedAt?: string | null;
  // FR-49.3: the user's own estimate, never a partner self-report.
  workStyleType?: WorkStyleArchetype | null;
  archived: boolean;
};

export type PartnerRequest = {
  /** V66 (GS-FR-21). */
  brings?: string | null;
  iOffer?: string | null;
  name: string;
  role?: string;
  organization?: string;
  email?: string;
  phone?: string;
  strength?: string;
  supportType: PartnerSupportType;
  offerType?: OfferType;
  relatedVisionAreaId?: number;
  relatedDreamId?: number;
  relatedGoalId?: number;
  relatedStepId?: number;
  relatedTaskId?: number;
  status: PartnerStatus;
  notes?: string;
  flagDishonesty?: boolean | null;
  flagAnger?: boolean | null;
  flagPoorJudgment?: boolean | null;
  flagOutsizedReward?: boolean | null;
  flagFlatteryPressure?: boolean | null;
  flagGossip?: boolean | null;
  flagDisregardBoundaries?: boolean | null;
  riskOverrideNote?: string;
  primaryMotivator?: PartnerMotivator | null;
  workStyleType?: WorkStyleArchetype | null;
};

// FR-49.2: dominant is null only when the user has never taken the
// assessment. secondary is null whenever both axes read decisively.
export type WorkStyleProfile = {
  dominant: WorkStyleArchetype | null;
  secondary: WorkStyleArchetype | null;
  paceFastScore: number | null;
  paceDeliberateScore: number | null;
  focusTaskScore: number | null;
  focusPeopleScore: number | null;
  // V15 (AH-FR-76): whether other AI helpers may use the dominant and secondary style. Off by default.
  aiUseWorkStyle?: boolean;
};

export type WorkStyleAssessmentRequest = {
  paceFastScore: number;
  paceDeliberateScore: number;
  focusTaskScore: number;
  focusPeopleScore: number;
};

// FR-15.1: the partner a step needs, written down before anyone is recruited.
export type IdealPartnerProfile = {
  id: number;
  stepId: number;
  requiredExperience?: string;
  characterTraits?: string;
  motivation?: string;
  offerInReturn?: string;
  archived: boolean;
};

export type IdealPartnerProfileRequest = Omit<IdealPartnerProfile, 'id' | 'archived'>;

export type CommunicationMessage = {
  /** V66 (D-66-15). */
  theirLoss?: string | null;
  myProof?: string | null;
  result?: string | null;
  /** V69 (DC-FR-06): if they say yes, what happens next. */
  nextStep?: string | null;
  /** V38.10: the task or step made to act on it; its status follows that action. */
  action?: HelperAction | null;
  id: number;
  partnerId?: number;
  relatedDreamId?: number;
  relatedGoalId?: number;
  relatedTaskId?: number;
  /** V38.12: the obstacle and helper a message from "Write a message" was written for. */
  relatedObstacleId?: number | null;
  relatedHelperId?: number | null;
  audience?: string;
  purpose?: string;
  subject?: string;
  hook?: string;
  problem?: string;
  request?: string;
  benefitToPartner?: string;
  wordPicture?: string;
  expectedOutcome?: string;
  // FR-52.1: four additive persuasion fields, all optional.
  objectionsAndAnswers?: string;
  socialProof?: string;
  valueComparison?: string;
  callToAction?: string;
  messageBody?: string;
  status: CommunicationStatus;
  followUpDate?: string;
  /** V106 (FR-106-16): "No follow-up" was chosen. */
  noFollowUp?: boolean;
  /** V48 (FR-48-03): the day it was first sent; null while a draft. */
  sentOn?: string | null;
  /** V48 (FR-48-13): the message this one follows up. */
  replyToMessageId?: number | null;
  archived: boolean;
};

export type CommunicationMessageRequest = Omit<CommunicationMessage, 'id' | 'archived' | 'sentOn' | 'replyToMessageId'>;

export type Review = {
  /** V66 (D-66-12): the reviewed week, its top verse and next week's focus. */
  weekStart?: string | null;
  topVerseId?: number | null;
  nextWeekFocus?: string | null;
  id: number;
  reviewType: ReviewType;
  reviewDate: string;
  // Same pattern as Dream.letterRank (FR-57): optional single uppercase
  // letter, a label not a strict order — ties allowed.
  letterRank?: string | null;
  relatedVisionAreaId?: number;
  relatedDreamId?: number;
  summary?: string;
  completedTasks?: string;
  delayedTasks?: string;
  blockedTasks?: string;
  lessonsLearned?: string;
  nextActions?: string;
  diligenceClearVision?: boolean | null;
  diligenceWorkedPlan?: boolean | null;
  diligenceUsedLeverage?: boolean | null;
  diligencePriorityFirst?: boolean | null;
  diligenceSmarterRoute?: boolean | null;
  // FR-53: widens the checklist above from five checks to ten.
  diligenceRightlyPlanned?: boolean | null;
  diligenceRightlyPerformed?: boolean | null;
  diligenceExpeditious?: boolean | null;
  diligenceEfficient?: boolean | null;
  diligenceQualityOutcome?: boolean | null;
  // FR-53: computed server-side — met-count / 10 * 100 once all ten are
  // answered, null while the checklist is skipped. Never sent in a request.
  diligenceScorePercent?: number | null;
  diligenceNote?: string;
  archived: boolean;
  /** V81 (FR-81-06): saved unfinished; it does not clear a due review. */
  draft?: boolean;
  /** V81 (FR-81-03): next period's top three, in order. */
  topItems?: ReviewTopItem[];
  /** V81 (FR-81-05): a monthly review's decision on each dream. */
  dreamDecisions?: ReviewDreamDecision[];
  /** V108 (FR-108-03): the tasks and steps made from its next actions, oldest first. */
  followUps?: ReviewFollowUp[];
};

/** V108 (FR-108-03): a task or step made from the line `line` of a review; `id` is the follow-up. */
export type ReviewFollowUp = {
  id: number;
  line?: string | null;
  kind: ReviewItemKind;
  recordId: number;
  code?: string | null;
  title: string;
  status?: WorkStatus | null;
  date?: string | null;
  done: boolean;
  archived: boolean;
};

/** V81 (FR-81-03): one of next period's top three. */
export type ReviewTopItem = {
  kind: ReviewItemKind;
  id: number;
  code?: string | null;
  title: string;
  status?: WorkStatus | null;
  done: boolean;
  archived: boolean;
};

export type ReviewItemKind = 'TASK' | 'STEP';
export type DreamDecision = 'KEEP' | 'REVISE' | 'PAUSE';

export type ReviewDreamDecision = {
  dreamId: number;
  dreamCode?: string | null;
  dreamTitle: string;
  decision: DreamDecision;
  note?: string | null;
  /** V108 (FR-108-13): the state of the dream now. */
  dreamStatus?: DreamStatus | null;
  dreamArchived?: boolean;
};

export type ReviewRequest = Omit<Review, 'id' | 'archived' | 'diligenceScorePercent' | 'reviewDate' | 'topItems' | 'dreamDecisions' | 'followUps'> & {
  // FR-59.3: transient — spawns a GratitudeEntry when non-blank, never
  // stored on the Review itself, so it's never part of the `Review` type.
  gratitudeNote?: string;
  /** V81 (FR-81-01): left out, the server uses now (create) or keeps the saved date (update). */
  reviewDate?: string;
  /** V81 (FR-81-03): left out keeps them; an empty list clears them. */
  topItems?: { kind: ReviewItemKind; id: number }[];
  /** V81 (FR-81-05): left out keeps them; an empty list clears them. */
  dreamDecisions?: { dreamId: number; decision: DreamDecision; note?: string }[];
};

/** V81 (FR-81-02): what the plan says about a weekly or monthly review's period. */
export type ReviewPeriodItem = {
  kind: ReviewItemKind;
  id: number;
  code?: string | null;
  title: string;
  status?: WorkStatus | null;
  dueDate?: string | null;
  reason?: string | null;
  obstacleId?: number | null;
  /** The text saved in the review when the item is ticked, e.g. "T-004 Search PubMed". */
  line: string;
  /** V80: the obstacle's one next step, and the helper it is about. */
  nextStep?: ObstacleNextStep | null;
  nextStepHelperName?: string | null;
};

export type ReviewWaitingRequest = {
  id: number;
  subject?: string | null;
  partnerId?: number | null;
  partnerName?: string | null;
  status: string;
  followUpDate?: string | null;
  followUpDue: boolean;
};

export type ReviewPeriod = {
  reviewType: ReviewType;
  start: string;
  end: string;
  completed: ReviewPeriodItem[];
  stuck: ReviewPeriodItem[];
  overdue: ReviewPeriodItem[];
  waitingRequests: ReviewWaitingRequest[];
  /** V81 (FR-81-19): monthly only; what the plan shows is needed and has no source yet. */
  missing?: ReviewMissingItem[];
  /** V108 (FR-108-09): weekly only; last week's finished review. */
  previous?: Review | null;
};

/** V81 (FR-81-19): an important gap with no way to cover it, or an open obstacle with no helper. */
export type ReviewMissingItem = {
  kind: 'GAP' | 'OBSTACLE';
  id: number;
  title: string;
  dreamId?: number | null;
  dreamTitle?: string | null;
};

export type Obstacle = {
  id: number;
  relatedDreamId?: number;
  relatedGoalId?: number;
  relatedStepId?: number;
  relatedTaskId?: number;
  title: string;
  description?: string;
  obstacleType: ObstacleType;
  severity: Severity;
  // Same pattern as Dream.letterRank (FR-57): optional single uppercase
  // letter, a label not a strict order — ties allowed.
  letterRank?: string | null;
  solution?: string;
  rootCause?: string;
  creativeAlternatives?: string;
  // FR-54.1: a guided worksheet, offered only for PARTNER-type obstacles.
  // Diagnostic only (FR-54.4) — none of these gate a status transition.
  conflictIncident?: string;
  conflictCost?: string;
  conflictOtherPerspective?: string;
  conflictLesson?: string;
  // FR-54.2 / BR-43: never sent to Excel export.
  conflictPrivateNote?: string;
  conflictNextAction?: string;
  // FR-61.1: diagnostic only — see BR-50.
  conflictExpectation?: string;
  conflictExpectationAgreed?: ExpectationAgreement | null;
  // FR-61.2: non-null once released; never re-fires afterward. Set only via
  // the dedicated release-expectation action, never sent in a request.
  expectationReleasedAt?: string | null;
  // FR-62.1: completeness (not content) gates Resolved for PARTNER-type
  // obstacles — see BR-51.
  conflictNoCharacterAttacks?: boolean | null;
  conflictStayedOnIncident?: boolean | null;
  conflictNoThreatsOrSarcasm?: boolean | null;
  conflictDefinedWinWin?: boolean | null;
  // FR-60.1: diagnostic only — see BR-49.
  criticismOverstated?: string;
  criticismDelivery?: string;
  criticismSubstance?: string;
  // V38 (D-38-3): the helpers on this obstacle. Leaving it out of a request
  // keeps the links as they are; an empty list removes them all.
  helpers?: ObstacleHelperLink[];
  /** V42 (D-42-5): the obstacle's current follow-up action, set by the server. */
  action?: HelperAction | null;
  status: ObstacleStatus;
  // V17, set by the server: where it sits (BL-FR-01), whether a partner
  // conflict may stay unplaced (BL-FR-04), and whether its step or task was
  // archived (BL-FR-09). The dream and goal ids are derived from the step.
  placement?: ObstaclePlacement;
  placementExempt?: boolean;
  anchorArchived?: boolean;
  archived: boolean;
  /** V80 (FR-80-03): the one next step, set by the server; null once closed. */
  nextStep?: ObstacleNextStep | null;
  /** V80: the helper the next step is about. */
  nextStepHelperId?: number | null;
};

/** V80 (FR-80-03): what to do next with an open obstacle. */
export type ObstacleNextStep = 'FIND_HELP' | 'ASK' | 'WAITING' | 'FOLLOW_UP' | 'WRITE_ANSWER' | 'CLOSE';

export type ObstacleRequest = Omit<Obstacle, 'id' | 'archived' | 'expectationReleasedAt' | 'placement' | 'placementExempt' | 'anchorArchived' | 'helpers'
  | 'nextStep' | 'nextStepHelperId' | 'obstacleType' | 'severity' | 'status'> & {
  helpers?: ObstacleHelperLinkRequest[];
  /** V80 (FR-80-01): optional; a new obstacle guesses its type and is Medium and Open. */
  obstacleType?: ObstacleType;
  severity?: Severity;
  status?: ObstacleStatus;
};

/** V80 (FR-80-15 to FR-80-17): ask one person for help with an obstacle. */
export type AskForHelpRequest = {
  helperId?: number;
  personName?: string;
  subject?: string;
  messageBody: string;
  followUpDate?: string;
  noFollowUp?: boolean;
  markSent: boolean;
};

export type AskForHelpResult = { obstacle: Obstacle; message: CommunicationMessage };

// V38 (BRD 38): obstacle helpers.
export type HelperKind = 'PERSON' | 'ORGANIZATION' | 'BOOK' | 'COURSE' | 'TOOL' | 'PROCESS' | 'RULE' | 'ACCESS' | 'FUNDING' | 'OTHER';
export type HelpStatus = 'TO_ASK' | 'ASKED' | 'HELPING' | 'DONE' | 'CANNOT_HELP';

/** D-38-3: one helper as the obstacle shows it; archived marks an archived helper (BR-38-4). */
export type ObstacleHelperLink = {
  helperId: number;
  code: string;
  name: string;
  kind: HelperKind;
  category: ObstacleType;
  partnerId?: number | null;
  helpStatus: HelpStatus;
  note?: string | null;
  archived: boolean;
  /** V38.9: the task or step made to act on this help. */
  action?: HelperAction | null;
  /** V109: the day this help was asked for. */
  askedOn?: string | null;
};

/** V38.9: a task or step that acts on one helper of an obstacle; the help status follows its status. */
export type HelperAction = {
  kind: 'TASK' | 'STEP';
  id: number;
  title: string;
  status: WorkStatus;
  progressPercent: number;
  archived: boolean;
  stepId: number;
  goalId: number;
  dreamId: number;
};

export type HelperActionRequest = { kind: 'TASK' | 'STEP'; title: string; owner: string; priority: Priority; date: string };

/** V38.10: a task (on stepId) or step (in goalId) that acts on a partner or a message. */
export type PlanActionRequest = HelperActionRequest & { stepId?: number | null; goalId?: number | null };

export type ObstacleHelperLinkRequest = { helperId: number; helpStatus: HelpStatus; note?: string | null };

/** D-38-8: a helper with its open obstacle count and help status counts; obstacles only when one is read. */
export type Helper = {
  id: number;
  code: string;
  /** V38.2: the user's own optional code, such as U01. */
  referenceCode?: string | null;
  category: ObstacleType;
  kind: HelperKind;
  name: string;
  details?: string | null;
  linkUrl?: string | null;
  partnerId?: number | null;
  partnerName?: string | null;
  /** V48 (FR-48-08): read from the partner the helper stands for. */
  partnerEmail?: string | null;
  partnerStatus?: PartnerStatus | null;
  partnerArchived: boolean;
  archived: boolean;
  openObstacles: number;
  toAsk: number;
  asked: number;
  helping: number;
  done: number;
  /** V106: obstacles this person cannot help with. */
  cannotHelp?: number;
  obstacles?: HelperLinkedObstacle[] | null;
  /** V80 (FR-80-02): this save linked it to a partner the user already had, by name. */
  partnerMatched?: boolean;
  /** V80 (FR-80-14): the latest day this helper was asked and has not answered yet. */
  lastAskedOn?: string | null;
};

export type HelperLinkedObstacle = {
  obstacleId: number;
  title: string;
  obstacleType: ObstacleType;
  status: ObstacleStatus;
  helpStatus: HelpStatus;
  note?: string | null;
  action?: HelperAction | null;
};

export type HelperRequest = {
  category: ObstacleType;
  kind: HelperKind;
  name: string;
  details?: string;
  linkUrl?: string;
  partnerId?: number | null;
  alsoAddAsPartner?: boolean;
  referenceCode?: string;
};

/** D-38-10: Match my helpers. */
export type HelperMatch = { id: number; code: string; name: string; kind: HelperKind; category: ObstacleType; sameCategory: boolean; openObstacles: number;
  /** V133: the obstacle names this helper; matchedOn holds the shared codes or words. */
  named: boolean; matchedOn: string[] };
export type HelperFitCount = { obstacleId: number; fits: number };
export type HelperMatches = { obstacleType: ObstacleType; helpers: HelperMatch[]; partners: ObstaclePartnerMatch[] };

export type DreamCommitmentRequest = {
  signedName: string;
  startDate: string;
  firstAction: string;
};

// FR-71: higher means the barrier holds the user back less.
// V17 (BL-FR-30, BL-FR-31): priorities and persistence are set from V17 on;
// knowledge and resources only on takes from before it (retired chains).
export type ChainAssessment = {
  id: number;
  takenOn: string;
  settlingScore: number;
  fearScore: number;
  criticismScore: number;
  visionScore: number;
  prioritiesScore?: number | null;
  persistenceScore?: number | null;
  knowledgeScore?: number | null;
  resourcesScore?: number | null;
  averageScore: number;
};

/** V17 BL-FR-30: the six chains the check asks today. */
export type ChainScoreKey = 'settlingScore' | 'fearScore' | 'criticismScore' | 'prioritiesScore' | 'persistenceScore' | 'visionScore';

/** V17 BL-FR-31: chains measured before V17, now handled as step gaps. */
export type RetiredChainKey = 'knowledgeScore' | 'resourcesScore';

export type ChainAssessmentRequest = { takenOn: string } & Record<ChainScoreKey, number>;

export type ChainAssessmentSummary = {
  assessments: ChainAssessment[];
  improvementPercent?: number | null;
  retakeSuggested: boolean;
  // V15 (AH-FR-28): the latest take is 4 weeks old or more and a module was completed since.
  retakeAfterModule?: boolean;
};

// FR-72: the fifteen modules.
export type ModuleStage = 'BREAK_CHAINS' | 'BOOST' | 'LAUNCH';
export type ModuleStatus = 'LOCKED' | 'AVAILABLE' | 'COMPLETED';
export type ModuleField = { key: string; label: string; type: string };
export type ModuleRow = Record<string, string>;

export type LearningModuleSummary = {
  /** V66 (D-66-8): the action step, and when it was ticked. */
  actionStep?: string | null;
  actionDoneAt?: string | null;
  number: number;
  position: number;
  stage: ModuleStage;
  title: string;
  summary: string;
  status: ModuleStatus;
  completedAt?: string | null;
  /** V107 (FR-107-33): open, and the plan already proves it: one press finishes it. */
  planShowsIt?: boolean;
};

export type LearningModuleDetail = LearningModuleSummary & {
  guidance: string;
  exerciseInstructions: string;
  linkPath?: string | null;
  /** V68 GM-FR-01: what the user did for the action step. */
  actionNote?: string | null;
  fields: ModuleField[];
  rows: ModuleRow[];
  requirementMessage?: string | null;
  // V9 (v0.1 FR-11): the coach's rating of the saved exercise.
  coachRating?: number | null;
  coachFeedback?: string | null;
  coachName?: string | null;
  coachRatedAt?: string | null;
};

// FR-78: an admin's view of one module in one language.
export type ModuleContent = {
  number: number;
  position: number;
  language: string;
  translated: boolean;
  title: string;
  summary: string;
  guidance: string;
  exerciseInstructions: string;
  fields: ModuleField[];
  /** V119 (NFR-119-02): the text a save starts from; 0 while the language has no text of its own. */
  version?: number;
  /** V119 (FR-119-10): the text from before the last save. */
  previous?: ModuleContentBefore | null;
};

export type ModuleContentBefore = {
  title: string;
  summary: string;
  guidance: string;
  exerciseInstructions: string;
  fields: ModuleField[];
  replacedAt?: string | null;
  replacedBy?: string | null;
};

export type ModuleContentRequest = {
  /** The version the text was changed from; the server refuses a save when someone else was faster. */
  version?: number;
  title: string;
  summary: string;
  guidance: string;
  exerciseInstructions: string;
  fieldLabels?: Record<string, string>;
};

// FR-73: one dream's progress through the guided plan.
// V54 (FR-54-10): rows also carry their group, state, numbers and missing items; the page writes the sentences.
// The old label and detail stay one release (NFR-54-05).
export type PlanRowState = 'DONE' | 'TODO' | 'NOTHING_NEEDED';
export type PlanItemRef = { id: number; code?: string | null; title: string; goalId?: number | null; date?: string | null };
export type PlanStatusStage = {
  key: string;
  label: string;
  done: boolean;
  detail: string;
  group?: 'CORE' | 'EXTRA';
  state?: PlanRowState;
  numbers?: Record<string, number>;
  missing?: PlanItemRef[];
  nothingNeededNote?: string | null;
  nothingNeededOn?: string | null;
};
export type PlanStatus = {
  dreamId: number;
  stages: PlanStatusStage[];
  planReady: boolean;
  coreDone?: number;
  coreTotal?: number;
  extrasDone?: number;
  extrasTotal?: number;
  /** FR-54-15: completed goals of this dream, offered as milestones. */
  reachedGoals?: PlanItemRef[];
};
/** V54 (FR-54-02): one dream in the Plan checklist's switcher. */
export type PlanSummary = { dreamId: number; title: string; coreDone: number; coreTotal: number; planReady: boolean; updatedAt?: string | null };

// FR-74: a result reached on the way to a dream.
export type Milestone = {
  id: number;
  dreamId: number;
  title: string;
  achievedOn: string;
  note?: string | null;
};

export type MilestoneRequest = {
  dreamId: number;
  title: string;
  achievedOn: string;
  note?: string;
};

// FR-75: one objective, measured for this user.
export type ProgressMetric = { id: string; label: string; value: string; target: string; met: boolean };
export type ProgressMetrics = { metrics: ProgressMetric[] };

// FR-77: emailConfigured is false when the server cannot send mail at all.
/** V9: a cohort as an admin manages it. */
export type Cohort = {
  id: number;
  name: string;
  joinCode: string;
  coachId?: number | null;
  coachName?: string | null;
  coachEmail?: string | null;
  startDate?: string | null;
  archived: boolean;
  memberCount: number;
  // V9 (AI-FR-24): AI for this cohort's members.
  aiEnabled: boolean;
  // V15 (AH-FR-57): pages where the page assistant and helpers are off for this cohort.
  aiPagesOff?: SwitchablePage[];
  // V23 (UM-FR-34): the coach's account is blocked.
  coachBlocked?: boolean;
};

export type CohortMember = {
  userId: number;
  fullName: string;
  email: string;
};

/** The participant's own cohort; cohortId is null when they have not joined one. */
export type MyCohort = {
  cohortId?: number | null;
  cohortName?: string | null;
  coachName?: string | null;
  startDate?: string | null;
  shareJournalsWithCoach: boolean;
};

export type CoachCommentTarget = 'GENERAL' | 'DREAM' | 'GOAL' | 'STEP';

export type CoachComment = {
  id: number;
  coachName?: string | null;
  targetType: CoachCommentTarget;
  targetId?: number | null;
  targetTitle?: string | null;
  body: string;
  createdAt: string;
  readAt?: string | null;
};

export type CoachParticipant = {
  userId: number;
  fullName: string;
  email: string;
  cohortId: number;
  cohortName: string;
  lastActiveAt: string;
  daysInactive: number;
  atRisk: boolean;
  metrics: ProgressMetrics;
  // AI-FR-19: why they may need attention, each with its reason.
  riskReasons: string[];
  // AI-NFR-03: AI summaries and drafts about them need their own AI consent.
  aiConsent: boolean;
  // V104 (FR-104-03 to FR-104-06): what the coach's list orders, filters and words by.
  riskCodes: string[];
  lastCommentAt: string | null;
  neverStarted: boolean;
  joinedAt: string;
  journalsShared: boolean;
};

/** Journal lists are null unless the participant shares them (D-8). */
export type CoachParticipantDetail = {
  summary: CoachParticipant;
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  journalsShared: boolean;
  fearEntries?: FearEntry[] | null;
  attitudeCheckIns?: AttitudeCheckIn[] | null;
  comments: CoachComment[];
  pitch?: PitchReview | null;
  // V31 v2 (DC-FR-67): dreams whose plan was built with the Dream Coach, and when.
  guidePlans?: { dreamId: number; finishedAt: string }[];
  // V34 (D-34-11): null unless the participant shares journals.
  innerBlockers?: InnerBlocker[] | null;
  // V38 (D-38-9): the participant's active helpers with counts, read-only.
  helpers?: Helper[] | null;
  // V111 (FR-111-08): which day it is for the participant.
  today?: string;
  // V134 (FR-134-34): there is a situation to open.
  situationShared?: boolean;
};

// V9 (v0.1 FR-11): a participant's saved pitch (module 11) and the coach's rating.
export type PitchReview = {
  rows: ModuleRow[];
  coachRating?: number | null;
  coachFeedback?: string | null;
  coachName?: string | null;
  coachRatedAt?: string | null;
};

// V9 (v0.1 FR-10): a read-only link to one dream's plan. token is only set
// in the answer that creates it; the server keeps only its hash.
export type PlanShare = {
  id: number;
  dreamId: number;
  dreamTitle: string;
  partnerId?: number | null;
  partnerName?: string | null;
  message?: string | null;
  createdAt: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  open: boolean;
  lastViewedAt?: string | null;
  viewCount: number;
  token?: string | null;
};

/** V108 (FR-108-16): one thing the person shares. */
export type SharedItem = {
  kind: 'PLAN' | 'REPORT' | 'COACH' | 'SITUATION';
  id: number;
  /** The dream or the report; the person for My situation. */
  recordId: number;
  title: string;
  sharedFor?: string | null;
  createdAt: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  open: boolean;
  /** Open, but opens nothing while its dream or report is archived or hidden. */
  paused: boolean;
  viewCount?: number | null;
  lastViewedAt?: string | null;
};

// V9 (v0.1 FR-10): what a partner sees through a share link.
export type SharedPlan = {
  ownerFirstName: string;
  partnerName?: string | null;
  message?: string | null;
  dreamTitle: string;
  dreamDescription?: string | null;
  successDefinition?: string | null;
  targetDate?: string | null;
  progressPercent: number;
  expiresAt?: string | null;
  /** V108: when the server read the plan. */
  asOf?: string | null;
  goals: {
    title: string;
    status: WorkStatus;
    targetDate?: string | null;
    progressPercent: number;
    steps: { title: string; status: WorkStatus; targetDate?: string | null }[];
  }[];
};

/** FR-20: one interface string an admin changed. sourceText is the English the app uses as its key. */
export type UiTextOverride = {
  id: number;
  language: 'en' | 'km';
  sourceText: string;
  text: string;
  updatedAt: string;
};

export type ReminderSettings = {
  enabled: boolean;
  timeZone?: string | null;
  emailConfigured: boolean;
  sendHour: number;
  /** The chosen address, or null to use the login email. */
  reminderEmail?: string | null;
  /** Where reminders actually go. */
  sendsTo: string;
  /** V19 (RM-FR-49): the report reminder. */
  reportReminder?: ReportReminderCadence;
  /** 1 = Monday to 7 = Sunday, for a weekly report reminder. */
  reportReminderDay?: number | null;
  /** V32 D-32-11: the weekly Streamline nudge. */
  streamlineNudges?: boolean;
  /** V66 GS-FR-34: morning, evening and weekly review reminders, each off by default. */
  morning?: boolean;
  evening?: boolean;
  weeklyReview?: boolean;
  /** V68 GM-FR-12: the Monday "Plan your week" email. */
  planWeek?: boolean;
  eveningHour?: number;
  /** V67 GW-FR-13: the user's morning hour and the server defaults. */
  morningHour?: number;
  defaultMorningHour?: number;
  defaultEveningHour?: number;
  /** V87 (FR-87-20, FR-87-21): where reminders go, and whether a notification may show a title. */
  place?: 'EMAIL' | 'DEVICE' | 'BOTH';
  showTitles?: boolean;
  /** V87 (FR-87-24): only in the answer to Send a test. */
  test?: { email?: ReminderTestState | null; device?: ReminderTestState | null } | null;
  /** V118 (FR-118-18, FR-118-19): what became of the last reminder. */
  last?: LastReminder | null;
  /** V118 (FR-118-28): the day the reminders start again. */
  pausedUntil?: string | null;
};

export type ReminderReason = 'NOTHING_TO_SAY' | 'NO_MAIL_SERVER' | 'MAIL_NOT_TAKEN' | 'NO_DEVICE' | 'DEVICE_STOPPED' | 'DEVICE_NOT_REACHED';

export type LastReminder = {
  result: 'SENT' | 'FAILED' | 'NOTHING_TO_SAY' | 'RESTING';
  at?: string | null;
  places: ('EMAIL' | 'PUSH')[];
  reasons: ReminderReason[];
  startsAgainOn?: string | null;
};

export type ReminderTestState = 'SENT' | 'FAILED' | 'ON_ITS_WAY' | 'NOT_SET_UP' | 'NO_DEVICE';

export type ReportReminderCadence = 'NONE' | 'WEEKLY' | 'MONTHLY';

/** V19 (RM-FR-49): the in-app report reminder. */
export type ReportReminderStatus = {
  due: boolean;
  cadence: ReportReminderCadence;
  dueOn?: string | null;
  latestFinalId?: number | null;
  latestFinalName?: string | null;
};

// FR-65: the fear log.
export type FearLikelihood = 'LOW' | 'MEDIUM' | 'HIGH';

export type FearEntry = {
  id: number;
  fear: string;
  worstCase: string;
  likelihood: FearLikelihood;
  firstTest: string;
  relatedDreamId?: number | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FearEntryRequest = Pick<FearEntry, 'fear' | 'worstCase' | 'likelihood' | 'firstTest'> & {
  relatedDreamId?: number;
};

// FR-65: one attitude score per day.
export type AttitudeCheckIn = {
  id: number;
  checkInDate: string;
  /** V52 (FR-52-14): empty when only a note was saved. */
  score?: number | null;
  note?: string | null;
};

export type AttitudeCheckInRequest = {
  score?: number;
  note?: string;
};

// FR-68: a discipline with its streak, as of the date it was asked for.
// V34 (BRD 34): the participant's own inner blockers.
export type InnerBlockerStatus = 'ACTIVE' | 'RESOLVED';
export type InnerBlockerAnswer = 'YES' | 'PARTLY' | 'NO' | 'NOT_DONE';

export type InnerBlocker = {
  id: number;
  blocker: string;
  showsUp?: string | null;
  practice: string;
  chainKey?: ChainScoreKey | null;
  dreamId?: number | null;
  dreamTitle?: string | null;
  habitId?: number | null;
  habitName?: string | null;
  habitArchived: boolean;
  /** Only when the request gave the local day. */
  habitStreak?: number | null;
  status: InnerBlockerStatus;
  resolvedAt?: string | null;
  archived: boolean;
  /** The latest four weekly answers, newest first. */
  lastAnswers: InnerBlockerAnswer[];
  /** Two No answers in a row (D-34-10). */
  practiceNotHelping: boolean;
  createdAt: string;
  updatedAt: string;
};

export type InnerBlockerRequest = {
  blocker: string;
  showsUp: string;
  practice: string;
  chainKey: ChainScoreKey | '';
  dreamId: number | null;
};

export type InnerBlockerCheckin = { innerBlockerId: number; reviewId: number; answer: InnerBlockerAnswer };

export type Habit = {
  id: number;
  name: string;
  checkedOnDate: boolean;
  currentStreak: number;
  archived: boolean;
  /** V52 (FR-52-15): the seven days ending on the date, oldest first. */
  lastSevenDays?: boolean[];
};

// FR-67: everything the Today page shows.
export type DailyPlanItem = {
  kind: 'STEP' | 'TASK';
  id: number;
  code: string;
  title: string;
  owner: string;
  priority: Priority;
  dueDate: string;
  status: WorkStatus;
  overdue: boolean;
  dreamId: number;
  dreamTitle: string;
  /** V52 (FR-52-06): what Undo puts back after a tick. */
  progressPercent?: number;
  /** V55: the row's extra facts; null on a done item. */
  details?: DailyPlanItemDetails | null;
  /** V111 (FR-111-09): the Monday it was planned for, and whether that is this week. */
  plannedWeek?: string | null;
  plannedThisWeek?: boolean;
  /** V112 (FR-112-17): the goal, so Catch up can group late items. */
  goalId?: number;
  goalTitle?: string;
};

/** V55: hours and the dream's why for every row; started date, blocker and follow-up where they apply. */
export type DailyPlanItemDetails = {
  estimatedHours?: number | null;
  startedOn?: string | null;
  blockerReason?: string | null;
  nextAction?: string | null;
  helpers: number;
  helpersAsked: number;
  obstacleId?: number | null;
  followUpDate?: string | null;
  followUpMessageId?: number | null;
  dreamWhy?: string | null;
  stepId?: number | null;
};

/** V55: a step or task by reference. */
export type DailyPlanItemRef = { kind: 'STEP' | 'TASK'; id: number; title: string };

/** V55 (FR-55-03): the groups beyond Late, Due today and Done today. */
export type DailyPlanGroups = {
  focus: DailyPlanItem[];
  focusDone: number;
  focusTotal: number;
  stuck: DailyPlanItem[];
  waiting: DailyPlanItem[];
  inProgress: DailyPlanItem[];
  comingUp: DailyPlanItem[];
};

/** V55 (FR-55-08): the day's load; dailyHours is null with no hours a week set. */
export type DailyPlanLoad = { plannedHours: number; unestimated: number; dailyHours?: number | null };

/** V55 (FR-55-11): one day of the week strip. */
export type DailyPlanWeekDay = { date: string; done: number; closed: boolean; items: DailyPlanItemRef[]; due?: number };

/** V111 (FR-111-14 to FR-111-17): the open work due on one day. */
export type DayHours = { date: string; due: number; plannedHours: number; unestimated: number; workDay: boolean };

/** V55 (FR-55-12): the Today blocks that can be hidden. */
// V71 (FR-71-03): DAILY_LOG is the Daily Log card.
export type TodayBlock = 'CHECK_IN' | 'HABITS' | 'ALSO_TODAY' | 'WEEK' | 'WHY' | 'DAILY_LOG';

/** V55 (FR-55-12, FR-55-13): Customise Today, stored on the server. */
export type TodayPreferences = { hiddenBlocks: TodayBlock[]; startOnToday: boolean };

export type DailyPlan = {
  date: string;
  /** V111: the open work due on the date itself, and on each of the seven days after it. */
  dayHours?: DayHours | null;
  comingDays?: DayHours[];
  items: DailyPlanItem[];
  attitude?: AttitudeCheckIn | null;
  habits: Habit[];
  weeklyReviewDue: boolean;
  lastWeeklyReviewDate?: string | null;
  undatedStepCount: number;
  /** V112 (FR-112-30): dreams that are paused; their work is not listed here. */
  pausedDreamCount?: number;
  /** V32 D-32-9: Streamline "Remind me" items due today. */
  streamlineReminders?: { kind: 'STEP' | 'TASK'; id: number; code: string; title: string; cadence: 'DAILY' | 'WEEKLY' | 'MONTHLY' }[];
  /** V52 (FR-52-04): due before the date, oldest first. */
  late?: DailyPlanItem[];
  /** V52 (FR-52-04): due on the date, most important first. */
  dueToday?: DailyPlanItem[];
  /** V52 (FR-52-04): completed on the date. */
  doneToday?: DailyPlanItem[];
  /** V130 (BR-130-2): done items not in doneToday; "Show all" asks for them. */
  doneTodayMore?: number;
  /** V52 (FR-52-16): the first open item due after the date. */
  nextDue?: DailyPlanItem | null;
  /** V52 (FR-52-18): the date's Daily review, while the day is closed. */
  dailyReviewId?: number | null;
  /** V55 (FR-55-03): Focus, Stuck, Waiting, In progress, Coming up; each item once. */
  groups?: DailyPlanGroups | null;
  load?: DailyPlanLoad | null;
  week?: DailyPlanWeekDay[];
  /** V55 (FR-55-06): whether a Focus was saved for the date. */
  focusPlanned?: boolean;
  /** V55 (BR-55-13): yesterday's unfinished Focus items. */
  yesterdayFocus?: DailyPlanItemRef[];
  /** V71 (FR-71-09): whole days since the last plan activity. */
  daysSinceActivity?: number | null;
  /** V81 (FR-81-22): this week's top three, chosen in last week's finished weekly review. */
  weekTopItems?: ReviewTopItem[];
  /** V108 (FR-108-07): the focus written in the same review. */
  weekFocus?: string | null;
};

// FR-59.1: what kind of thing a gratitude entry is about.
export type GratitudeCategory = 'GIFT' | 'HEALTH' | 'PERSON' | 'OTHER';

export type GratitudeEntry = {
  id: number;
  category: GratitudeCategory;
  description: string;
  relatedDreamId?: number;
  relatedGoalId?: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GratitudeEntryRequest = Omit<GratitudeEntry, 'id' | 'archived' | 'createdAt' | 'updatedAt'>;

// FR-38: in-app issue & improvement reporting.
export type ReportType = 'BUG' | 'IMPROVEMENT' | 'QUESTION' | 'OTHER';
export type IssueReportStatus =
  | 'OPEN'
  | 'IN_REVIEW'
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'WONT_FIX';

export type IssueReport = {
  id: number;
  code: string;
  reporterId: number;
  reporterName: string;
  reporterEmail: string;
  reportType: ReportType;
  title: string;
  description?: string;
  severity?: Severity;
  contextRoute?: string;
  appVersion?: string;
  status: IssueReportStatus;
  resolutionNote?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

// What the reporter submits; contextRoute/appVersion are auto-captured (FR-38.2).
export type IssueReportRequest = {
  reportType: ReportType;
  title: string;
  description?: string;
  severity?: Severity;
  contextRoute?: string;
  appVersion?: string;
};

// FR-38.4: an admin moving a report along its lifecycle, with a resolution note.
export type IssueReportStatusUpdateRequest = {
  status: IssueReportStatus;
  resolutionNote?: string;
};

export type ProgressLog = {
  id: number;
  relatedTaskId: number;
  progressPercentBefore: number;
  progressPercentAfter: number;
  note?: string;
  loggedAt: string;
  archived: boolean;
};

export type ExcelImportSummary = {
  createdRecords: number;
  skippedRecords: number;
  rowsBySheet: Record<string, number>;
  validationErrors: string[];
  // V17 BL-FR-41: rows imported but needing attention (e.g. obstacles not on a step yet).
  warnings?: string[];
  // Path of the automatic snapshot saved before the import ran (BRD C-7);
  // null when the import aborted before starting.
  backupFile?: string | null;
  // V108 (FR-108-31): rows left out because the plan has them.
  alreadyThere: number;
  // V108 (FR-108-34): the reasons and remarks to translate, with sheet and row.
  problems: ImportRemark[];
  remarks: ImportRemark[];
  /** V108 (FR-108-33): undoes this import for 7 days; null when it added nothing. */
  importId?: number | null;
};

/** V108 (FR-108-34): one thing to say about a workbook: an English sentence to translate, and what goes into it. */
export type ImportRemark = { sheet?: string | null; row?: number | null; message: string; values: Record<string, string> };

/** V108 (FR-110-07): what an import would do, for one of the two choices about rows the plan has already. */
export type ImportOutcome = {
  toAdd: number;
  skipped: number;
  alreadyThere: number;
  toAddBySheet: Record<string, number>;
  alreadyThereBySheet: Record<string, number>;
  problems: ImportRemark[];
  remarks: ImportRemark[];
};

export type ExcelImportCheck = { leaveOut: ImportOutcome; addAgain: ImportOutcome };

/** V108 (FR-108-31): what to do with rows the plan has already. */
export type ExistingRows = 'LEAVE_OUT' | 'ADD';

/** V108 (FR-108-33): an import of the last 7 days that can be undone. */
export type UndoableImport = { id: number; fileName: string; importedAt: string; undoUntil: string; records: number; addedSince: number };

/** V33 (D-33-9): one page of a list, as every paged endpoint answers it (`PagedResponse` on the server). */
export type Page<T> = {
  content: T[];
  /** The page number, from 0. */
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  sort: { property: string; direction: 'ASC' | 'DESC' }[];
};

export type ArchiveImpact = {
  dreams: number;
  goals: number;
  steps: number;
  tasks: number;
};

export type DashboardTrendPoint = {
  weekEnd: string;
  progress: number;
};

export type DashboardAreaProgress = {
  name: string;
  progress: number;
};

export type DashboardSummary = {
  totalVisionAreas: number;
  activeDreams: number;
  activeGoals: number;
  activeTasks: number;
  completedTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  averageProgress: number;
  tasksDueThisWeek: number;
  tasksDueInPeriod: number;
  completedTasksInPeriod: number;
  goalsByStatus: Record<string, number>;
  dreamsByVisionArea: Record<string, number>;
  tasksByStatus: Record<string, number>;
  tasksByPriority: Record<string, number>;
  activeObstaclesByType: Record<string, number>;
  partnersByStatus: Record<string, number>;
  reviewCadence: Record<string, number>;
  progressTrend: DashboardTrendPoint[];
  visionAreaProgress: DashboardAreaProgress[];
  priorityTasks: TaskItem[];
  /** V25 DA-FR-02: overdue → due today → priority → due date, open tasks only (max 5). */
  nextUpTasks?: TaskItem[];
  weeksWithDiligence: number;
  moonshotGoals: number;
  moonshotDreams: number;
  attention: DashboardAttention;
  energyBudget: DashboardEnergyBudget;
  gratitude: DashboardGratitude;
  // V27 SR-FR-13: the Streamline card.
  streamline?: import('./streamline').StreamlineDashboard | null;
  /** V102: late, blocked and off track by the rules of the Management report. */
  signals?: DashboardSignals;
};

/** V102: one task, step or obstacle, where it stands and what holds it up. */
export type SignalItem = { id: number; title: string; where: string | null; reason: string | null };

export type DashboardSignals = {
  /** Blocked tasks and blocked steps together. */
  blocked: number;
  blockedTasks: SignalItem[];
  blockedSteps: SignalItem[];
  goalsOffTrack: number;
  goalsAtRisk: number;
  /** Every open critical obstacle, also one that is not on a step yet. */
  criticalObstacles: SignalItem[];
  /** V102.1: critical obstacles on hidden records; counted, never named. */
  hiddenCriticalObstacles?: number;
};

/** FR-59.2: a rolling 7-day count plus the 2-3 most recent entries. */
export type DashboardGratitude = {
  countThisWeek: number;
  recent: GratitudeEntry[];
};

/** FR-34.2: this week's tasks by energy demand, CHARGE and DRAIN netted into `net`. */
export type DashboardEnergyBudget = {
  charge: number;
  neutral: number;
  drain: number;
  net: number;
};

/** Places the map has stopped being a map — see DashboardSummaryResponse.Attention. */
export type DashboardAttention = {
  blockedTasksWithoutPartner: TaskItem[];
  complexStepsWithoutTasks: VisionStep[];
  dreamsWithoutGoals: Dream[];
  goalsWithoutSteps: Goal[];
  inactiveMoonshotGoals: Goal[];
  inactiveMoonshotDreams: Dream[];
  // FR-37.1: areas with an active goal but no recent progress while others moved.
  starvedVisionAreas: VisionArea[];
  /** V102.1: blocked tasks and critical obstacles on hidden records. */
  hiddenNeedingAttention?: number;
  // V17 BL-FR-07: active obstacles that are not on a step yet.
  unplacedObstacleCount?: number;
  /** V44 (FR-33): open obstacles and pending partners with no open next action. */
  obstaclesWithoutNextAction?: number;
  partnersWithoutNextAction?: number;
  /** V44 (UX Insights): up to five of each, for dashboard rows with actions. */
  obstaclesNeedingNextAction?: NextActionItem[];
  partnersNeedingNextAction?: NextActionItem[];
};

// V9 (AI-FR-24): admin AI settings. The API key itself is never sent to the browser.
export type AiKeySource = 'DATABASE' | 'ENVIRONMENT' | 'NONE';

export type AiSettings = {
  enabled: boolean;
  model: string;
  models: { id: string; label: string }[];
  monthlyBudgetUsd: number;
  keySource: AiKeySource;
  keyReadable: boolean;
  apiKeyLast4?: string | null;
  apiKeyUpdatedAt?: string | null;
  apiKeyUpdatedBy?: string | null;
  lastTestAt?: string | null;
  lastTestOk?: boolean | null;
  lastTestMessage?: string | null;
  dailyMessageLimit: number;
  helpLines: string;
  spendThisMonthUsd: number;
  requestsThisMonth: number;
  aiReminders: boolean;
  coachingGuidelines?: string | null;
  // V11 (PB-FR-39): null when plan building uses the main model.
  planModel?: string | null;
  // V15 (AH-FR-57): pages where the page assistant and helpers are off for everyone.
  pagesOff?: SwitchablePage[];
  // V31 v2 (DC-FR-66): extra owner roles the AI owner check accepts, one per line or comma-separated.
  ownerRoles?: string | null;
  // V32 (D-32-3): null when Streamline suggestions use the plan building or main model.
  streamlineModel?: string | null;
  // PB-NFR-03: AI requests one Build my plan session may use.
  planSessionLimit?: number;
  // V83 (FR-83-25): the assistant may use tools, from these groups.
  assistantToolsOn?: boolean;
  assistantToolGroups?: import('./assistant').AssistantToolGroup[];
  // V84 (FR-84-25): who gets the tools: everyone, or the cohorts listed.
  assistantToolsAudience?: 'EVERYONE' | 'COHORTS';
  assistantToolsCohorts?: number[];
};

// V9 Phase 3: the Dream Coach.
export type AiStatusReason = 'OK' | 'OFF' | 'BUDGET_REACHED' | 'NO_CONSENT' | 'DAILY_LIMIT';

export type AiStatus = {
  available: boolean;
  reason: AiStatusReason;
  consentGiven: boolean;
  consentAt?: string | null;
  dailyLimit: number;
  messagesLeftToday: number;
  // V15 (AH-FR-57): pages where an admin has turned the page assistant and helpers off for this person.
  pagesOff?: SwitchablePage[];
  // V83 (FR-83-21): the chat is the Assistant, with tools.
  assistantTools?: boolean;
};

export type AiMessage = {
  id: number;
  role: 'USER' | 'ASSISTANT';
  content: string;
  safetyFlag?: 'CRISIS' | null;
  rating?: number | null;
  createdAt: string;
  // AI-FR-05: the records a reply was based on, such as plan or fears.
  contextSources?: string[];
};

// AI-FR-01: what is on screen, so the Dream Coach picks the right context.
export type AiFocus = {
  page: string;
  dreamId?: number | null;
  moduleNumber?: number | null;
  // V11 Phase 7 (PB-FR-42): set when the message goes to the plan assistant for one section.
  surface?: AssistantSurface | null;
  section?: AssistantSection | null;
  itemRef?: string | null;
  // V15 Phase 1 (AH-FR-01 to AH-FR-11): set when the message goes to the page assistant for one area of a page.
  assistantPage?: AssistantPage | null;
  area?: string | null;
  itemId?: number | null;
  form?: Record<string, string> | null;
  // V84 (FR-84-20, FR-84-21): the one Assistant opened on a page, with the form on screen it may fill in.
  focusPage?: AssistantPage | 'PLAN' | null;
  focusItemId?: number | null;
  formFields?: string[] | null;
  // V84 (FR-84-13): the Monday of the week under review with the assistant.
  reviewWeek?: string | null;
  // Off: the person's "Work with my plan" switch sends this message to the coach without tools.
  useTools?: boolean;
};

// V15 (AH-FR-01): the pages that have the page assistant.
export type AssistantPage = 'MODULES' | 'MODULE' | 'ASSESSMENT' | 'OBSTACLES' | 'COMMUNICATION' | 'WORK_STYLE' | 'STREAMLINE';
/** V40: every key an admin can switch AI off for: the page assistant's pages and the Get help assistant. */
export type SwitchablePage = AssistantPage | 'GET_HELP' | 'VERSES';

export type PageAssistantRequest = {
  page: AssistantPage;
  area: string;
  itemId?: number | null;
  form?: Record<string, string>;
};

// AH-FR-10: one rule-based problem, found without AI.
export type PageIssue = { field: string | null; problem: string; fix: string | null };

export type PageCheck = { page: AssistantPage; area: string; canPropose: boolean; issues: PageIssue[] };

// AH-FR-06: one change card; Apply fills the form field, the page's Save stores it.
export type PageChange = { field: string; value: string; reason: string };

export type PageProposals = { requestId: number | null; note: string; changes: PageChange[]; sources: string[] };

// AH-FR-56: per-feature metrics and the Phase 1 baselines.
export type PageFeatureMetrics = {
  feature: string;
  requests: number;
  suggestedItems: number;
  appliedItems: number;
  editedItems: number;
  dismissedItems: number;
  appliedRate: number | null;
  ratings: number;
  thumbsUpRate: number | null;
  costUsd: number;
  averageCostUsd: number;
};

export type PageBaselines = {
  moduleCompletions: number;
  nextModuleWithinSevenDays: number;
  nextModuleRate: number | null;
  openObstacles: number;
  openObstaclesWithPlan: number;
  openObstaclesWithPlanRate: number | null;
  draftMessages: number;
  sentMessages: number;
  followUpsOverdue: number;
};

export type PageMetrics = { days: number; features: PageFeatureMetrics[]; baselines: PageBaselines };

// V15 Phase 2 (AH-FR-31 to AH-FR-41): the obstacle helpers.
export type ObstacleHelpMode = 'CLASSIFY' | 'ROOT_CAUSE' | 'SOLUTIONS' | 'NEXT_TASK' | 'PRIORITISE' | 'CONFLICT' | 'CRISIS';

export type WhyAnswer = { question: string; answer: string };

export type ObstacleHelpRequest = {
  mode: ObstacleHelpMode;
  obstacleId?: number | null;
  form?: Record<string, string>;
  answers?: WhyAnswer[];
  // V15 (AH-FR-40): CONFLICT sends the private reaction only when this is true.
  includePrivateNote?: boolean;
};

// AH-FR-35: one of the participant's own partners who fits; shown only to them.
export type ObstaclePartnerMatch = { id: number; name: string; role: string | null; supportType: PartnerSupportType | null; status: PartnerStatus | null };

export type PartnerMatches = { obstacleType: ObstacleType; suggestedSupportType: PartnerSupportType; partners: ObstaclePartnerMatch[] };

// AH-FR-39: a Blocked task with a blocker reason and no obstacle.
export type BlockedTask = {
  id: number;
  code: string | null;
  title: string;
  blockerReason: string;
  stepId: number | null;
  stepTitle: string | null;
  goalId: number | null;
  dreamId: number | null;
};

// AH-FR-41: one open obstacle in the rule order; reason is set when AI explained it.
export type RankedObstacle = { id: number; title: string; severity: Severity | null; blockedTasks: number; daysOpen: number; reason: string | null };

// AH-FR-37: the proposed next task. dueDate is null when it broke a limit; latestDate is the step's date.
export type TaskProposal = {
  title: string;
  description: string;
  owner: string;
  dueDate: string | null;
  priority: Priority;
  stepId: number | null;
  stepTitle: string | null;
  latestDate: string | null;
};

// V15 Phase 3 (AH-FR-43 to AH-FR-67): the Communication helpers.
export type CommunicationHelpMode = 'FILL' | 'CHECK' | 'TONE' | 'OBJECTIONS' | 'BODY' | 'FOLLOW_UP' | 'MEETING_PREP' | 'THANK_YOU' | 'PRIORITISE' | 'ADAPT' | 'REPLY';
export type MessageToneChange = 'SHORTER' | 'WARMER' | 'FORMAL' | 'KHMER' | 'ENGLISH';

export type CommunicationHelpRequest = {
  mode: CommunicationHelpMode;
  messageId?: number | null;
  form?: Record<string, string>;
  intent?: string;
  tone?: MessageToneChange;
  // V15 (AH-FR-51): a pasted reply, for this request only.
  reply?: string;
};

export type MessageIssue = { problem: string; fix: PageChange | null };

// AH-FR-49, AH-FR-65: a new message to the same partner, opened in the create form.
export type NewMessageDraft = {
  partnerId: number | null;
  subject: string;
  request: string;
  messageBody: string;
  relatedDreamId: number | null;
  relatedGoalId: number | null;
  relatedTaskId: number | null;
};

export type MeetingTask = { title: string; description: string; owner: string };

export type FollowUpDue = {
  id: number;
  subject: string | null;
  request: string | null;
  status: CommunicationStatus;
  followUpDate: string;
  partnerId: number | null;
  partnerName: string | null;
  daysOverdue: number;
};

export type RankedMessage = {
  id: number;
  subject: string | null;
  partnerName: string | null;
  taskDueDate: string | null;
  taskBlocked: boolean;
  daysWaiting: number;
  reason: string | null;
};

export type CommunicationHelpAnswer = {
  requestId: number | null;
  mode: CommunicationHelpMode;
  note: string;
  changes: PageChange[];
  issues: MessageIssue[];
  message: NewMessageDraft | null;
  task: MeetingTask | null;
  ranking: RankedMessage[];
  sources: string[];
  // V15 (AH-FR-51): what a pasted reply says.
  reading?: { kind: 'YES' | 'NO' | 'QUESTION' | 'LATER' | null; nextAction: string } | null;
};

export type ObstacleHelpAnswer = {
  requestId: number | null;
  mode: ObstacleHelpMode;
  note: string;
  changes: PageChange[];
  question: string | null;
  task: TaskProposal | null;
  ranking: RankedObstacle[];
  sources: string[];
};

// V11 Phase 7 (PB-FR-41 to PB-FR-50): the plan assistant on the Plan page (PLAN) and Build my plan (BUILDER).
export type AssistantSurface = 'PLAN' | 'BUILDER';

export type AssistantSection =
  | 'WHOLE' | 'STATEMENT' | 'GOALS' | 'STEPS' | 'DATES' | 'RESOURCES' | 'PEOPLE' | 'MILESTONES'
  | 'CLARIFY' | 'TASKS' | 'HELPERS' | 'REVIEW';

export type SectionIssue = {
  kind: string;
  itemType: string;
  itemRef: string;
  itemTitle?: string | null;
  problem: string;
  fix?: string | null;
};

export type SectionCheck = { surface: AssistantSurface; section: AssistantSection; issues: SectionIssue[]; canPropose: boolean };

export type AssistantChangeKind = 'EDIT' | 'ADD_STEP' | 'ADD_TASK' | 'ADD_RISK';
export type AssistantField = 'TITLE' | 'SUCCESS' | 'WHY' | 'DATE' | 'OWNER';

/** One proposed change card; the participant edits it, then applies or dismisses it. */
export type AssistantChange = {
  kind: AssistantChangeKind;
  itemType: string;
  itemRef?: string | null;
  itemTitle?: string | null;
  field?: AssistantField | null;
  value?: string | null;
  parentRef?: string | null;
  parentType?: string | null;
  parentTitle?: string | null;
  title?: string | null;
  owner?: string | null;
  date?: string | null;
  obstacleType?: string | null;
  severity?: string | null;
  solution?: string | null;
  reason?: string | null;
};

export type AssistantProposals = { changes: AssistantChange[]; note?: string | null; requestId?: number | null };

export type AssistantApplied = { itemType: string; id: number };

export type AiConversation = {
  id: number;
  title: string;
  updatedAt: string;
  messages?: AiMessage[] | null;
  // V11 (PB-FR-50): set for a plan assistant conversation.
  dreamId?: number | null;
  section?: AssistantSection | null;
  // V84 (FR-84-07): the assistant's part of each reply, by reply id, when one conversation is opened.
  assistant?: Record<string, import('./assistant').AssistantTurn> | null;
};

export type AiChatTurn = {
  conversationId: number;
  title: string;
  participantMessage: AiMessage;
  reply: AiMessage;
  /** V83: what the assistant looked up and the changes it waits to have approved; absent without tools. */
  assistant?: import('./assistant').AssistantTurn | null;
};

// AI-NFR-09: who may need a check-in, never what they wrote.
export type AiSafetyAlert = {
  id: number;
  participantId: number;
  participantName: string;
  cohortName?: string | null;
  createdAt: string;
  acknowledgedAt?: string | null;
};

// V9 Phase 5 (AI-FR-07 to AI-FR-11): suggestions only; nothing is saved until the participant adds it.
export type VisionAreaSuggestion = {
  name: string;
  description?: string | null;
  visionStatement?: string | null;
  priority: Priority;
  reason?: string | null;
};

// V11 (PB-FR-34): requestId is the AI answer to rate and report outcomes against.
export type VisionAreaSuggestions = { areas: VisionAreaSuggestion[]; requestId?: number | null };

export type DreamSuggestion = {
  title: string;
  description?: string | null;
  whyImportant?: string | null;
  successDefinition?: string | null;
  dreamType: DreamType;
  priority: Priority;
  targetDate?: string | null;
  moonshot: boolean;
  reason?: string | null;
};

export type DreamSuggestions = { dreams: DreamSuggestion[]; clarifyingQuestion?: string | null; requestId?: number | null };

export type GoalSuggestion = {
  title: string;
  description?: string | null;
  successCriteria?: string | null;
  targetDate?: string | null;
  priority: Priority;
  moonshot: boolean;
  reason?: string | null;
};

export type GoalSuggestions = { goals: GoalSuggestion[]; clarifyingQuestion?: string | null; requestId?: number | null };

export type StepSuggestion = {
  title: string;
  description?: string | null;
  // V31 R-07: null when Claude named a person; the participant picks the owner.
  owner?: string | null;
  targetDate?: string | null;
  resources?: string | null;
  people?: string | null;
  reason?: string | null;
  // V11 Phase 4 (PB-FR-12): startsAfter is the 1-based position of an earlier step in the same answer.
  priority?: Priority;
  complex?: boolean;
  estimatedHours?: number | null;
  startsAfter?: number | null;
};

// V11 Phase 4 (PB-FR-14): the task builder.
export type TaskSuggestion = {
  title: string;
  owner?: string | null;
  dueDate?: string | null;
  priority: Priority;
  estimatedHours?: number | null;
  reason?: string | null;
};

export type TaskSuggestions = { tasks: TaskSuggestion[]; clarifyingQuestion?: string | null; requestId?: number | null };

export type StepSuggestions = { steps: StepSuggestion[]; clarifyingQuestion?: string | null; requestId?: number | null };

export type PlanIssue = {
  kind: string;
  itemType: 'GOAL' | 'STEP';
  itemId: number;
  itemTitle: string;
  problem: string;
  fix?: string | null;
  fromAi: boolean;
};

export type PlanCheck = { issues: PlanIssue[]; aiChecked: boolean; requestId?: number | null };

/** Vision Map plan assistant: one thing holding the dream back. Rule fields always; rootCause, firstMove, helper only from AI. */
export type BlockerKind = 'BLOCKED' | 'WAITING' | 'GAP';

export type BlockerItem = {
  itemType: 'TASK' | 'STEP';
  itemId: number;
  code?: string | null;
  title: string;
  kind: BlockerKind;
  goalId: number;
  goalTitle: string;
  stepId: number;
  stepTitle: string;
  reason?: string | null;
  priority?: Priority | null;
  dueDate?: string | null;
  overdue: boolean;
  daysStuck?: number | null;
  timesBlocked: number;
  heldUpSteps: number;
  goalAtRisk: boolean;
  obstacleType?: ObstacleType | null;
  obstacleTypeGuessed: boolean;
  obstacleId?: number | null;
  hasHelper: boolean;
  score: number;
  rootCause?: string | null;
  firstMove?: string | null;
  helper?: string | null;
};

/** V28 D-28-10: open work that looks stuck but is not marked. A suggestion only. */
export type BlockerSignal = 'OVERDUE_NO_CHANGE' | 'STALLED' | 'SOMETHING_MISSING' | 'KEEPS_SLIPPING' | 'AI';

export type BlockerCandidate = {
  itemType: 'TASK' | 'STEP';
  itemId: number;
  code?: string | null;
  title: string;
  goalId: number;
  goalTitle: string;
  stepId: number;
  stepTitle: string;
  signal: BlockerSignal;
  daysOverdue?: number | null;
  daysSinceChange?: number | null;
  daysInProgress?: number | null;
  progressPercent?: number | null;
  reschedules: number;
  resources?: string | null;
  suggestedType?: ObstacleType | null;
  suggestedReason?: string | null;
  fromAi: boolean;
};

/** V28 BA-FR-11, BA-FR-12: Mark as blocked. */
export type MarkBlockedRequest = {
  itemType: 'TASK' | 'STEP';
  itemId: number;
  obstacleType: ObstacleType;
  reason: string;
  severity?: Severity;
};

export type MarkBlockedResult = { itemType: 'TASK' | 'STEP'; itemId: number; obstacleId: number; obstacleCreated: boolean };

export type BlockerAnalysis = {
  candidates: BlockerCandidate[];
  blockers: BlockerItem[];
  blockedCount: number;
  waitingCount: number;
  gapCount: number;
  heldUpSteps: number;
  pattern?: string | null;
  aiChecked: boolean;
  requestId?: number | null;
};

// V11 Phase 1 (PB-FR-31, PB-FR-32, PB-FR-36).
export type PlanAddResult = {
  goalIds: number[];
  stepIds: number[];
  taskIds?: number[];
  // V11 Phase 5: partners and obstacles created (Undo archives them) and existing partners given a link (Undo leaves them).
  partnerIds?: number[];
  obstacleIds?: number[];
  linkedPartnerIds?: number[];
  // V76 (NFR-76-03): Helpers the add created, archived by Undo.
  helperIds?: number[];
  // V76 (D-76-5): saved steps the add marked complex; Undo makes them simple again.
  complexStepIds?: number[];
};

// V11 Phase 6 (PB-FR-16, PB-FR-28, PB-FR-29): the draft check, its fixes and weekly capacity.
export type DraftFixAction = 'SET_OWNER_ME' | 'SET_DATE' | 'GO_TO_STEPS' | 'GO_TO_TASKS' | 'FIX_WITH_AI'
  // V31: one-click fixes and links for the BRD 31 rules.
  | 'SET_PRIORITY' | 'APPROVE' | 'GO_TO_CLARIFY' | 'GO_TO_GOALS' | 'GO_TO_HELPERS'
  // V31 v1 step 2: the inner blockers stage, and the second fix for a date conflict.
  | 'GO_TO_INNER' | 'MOVE_PARENT_DATE' | 'MOVE_DREAM_DATE'
  // V76 (FR-76-38): weeks with too much work.
  | 'GO_TO_WHEN';

/** V31: the BRD 31 rules. A MUST fail blocks Save my plan, a SHOULD fail needs "I understand", INFO is advice. */
export type PlanRule = 'R-01' | 'R-02' | 'R-03' | 'R-04' | 'R-05' | 'R-06' | 'R-07' | 'R-08';
export type RuleLevel = 'MUST' | 'SHOULD' | 'INFO';

export type DraftIssue = {
  kind: string;
  itemType?: 'GOAL' | 'STEP' | 'TASK' | 'DREAM' | 'RISK' | 'HELPER' | null;
  itemKey: string;
  parentKey?: string | null;
  itemTitle?: string | null;
  problem: string;
  fix?: string | null;
  fixAction?: DraftFixAction | null;
  fixValue?: string | null;
  fromAi: boolean;
  rule?: PlanRule | null;
  level?: RuleLevel | null;
  // V31 v1 step 2 (DC-FR-42): move the parent later instead, when it can move.
  altFixAction?: DraftFixAction | null;
  altFixValue?: string | null;
};

export type DraftCheck = { issues: DraftIssue[]; aiChecked: boolean; requestId?: number | null; preview?: AddPreview | null };

/** V76 (FR-76-43, FR-76-44): the names of what an add will create, and the saved items it changes. */
export type AddPreview = {
  creates: Record<'goals' | 'steps' | 'tasks' | 'obstacles' | 'helpers' | 'contacts' | 'links', string[]>;
  changes: { kind: 'STEP_COMPLEX' | 'REVIEWS'; itemKey?: string | null; title?: string | null }[];
};
/** V76 (FR-76-50): one Your call item the user keeps as it is. */
export type AcceptedItem = { rule: PlanRule; kind: string; itemKey: string | null };
/** V76 (FR-76-52): the last plan added to a dream, while it can be undone. */
export type LastPlanAdd = { addedAt: string; undoUntil: string; goals: number; steps: number; tasks: number; coachDream: boolean };

export type DraftFix = {
  itemKey: string;
  kind: string;
  title?: string | null;
  targetDate?: string | null;
  newStepTitle?: string | null;
  newStepOwner?: string | null;
  newStepTargetDate?: string | null;
  note?: string | null;
  requestId?: number | null;
};

export type WeekLoad = { weekStart: string; hours: number };

/** V76 (FR-76-34): workDays are the days the user works on their plans, Monday to Friday until they choose. */
export type PlanCapacity = { hoursPerWeek?: number | null; planned: WeekLoad[]; workDays?: Weekday[] };

// V76 Phase 3 (FR-76-32 to FR-76-38): proposed dates and the weekly load. Nothing here is saved.
export type FillDatesMode = 'FILL' | 'FIX' | 'SPREAD' | 'MORE_TIME';
export type DateChange = {
  itemType: 'GOAL' | 'STEP' | 'TASK';
  itemKey: string;
  goalKey: string;
  stepKey?: string | null;
  title?: string | null;
  from?: string | null;
  to: string;
};
export type DateNotFixed = { itemType: string; itemKey?: string | null; title?: string | null; reason: string };
export type DateProposal = { changes: DateChange[]; notFixed: DateNotFixed[]; dreamDate?: string | null };
export type LoadWeek = { weekStart: string; saved: number; draft: number; full: boolean };
export type PlanLoad = { hoursPerWeek?: number | null; weeks: LoadWeek[]; later: number; noHours: number; noDate: number };

// V11 Phase 5 (PB-FR-23 to PB-FR-26, PB-FR-40): helpers, risks and resources for the plan being built.
export type PartnerMatch = { partnerId: number; name: string; role?: string | null; supportType?: string | null; status: string };

export type HelperSuggestion = { role: string; supportType: string; forKey?: string | null; reason?: string | null; matches: PartnerMatch[] };

export type RiskSuggestion = {
  title: string;
  description?: string | null;
  obstacleType: string;
  severity: string;
  solution?: string | null;
  forKey?: string | null;
  helperType: string;
  helperLabel?: string | null;
  fromFears: boolean;
};

export type HelpersAndRisks = {
  helpers: HelperSuggestion[];
  risks: RiskSuggestion[];
  resources: ResourceIdea[];
  requestId?: number | null;
};

/** A helper in the draft: partnerId links one of the participant's partners; without it a new To Contact partner is added. */
export type DraftHelper = {
  key: string;
  role: string;
  supportType: string;
  name?: string | null;
  partnerId?: number | null;
  // Shown in the guide only.
  partnerName?: string | null;
  linkKey?: string | null;
  requestId?: number | null;
  edited?: boolean;
  // The partners that matched, kept in the browser for this session only (the server ignores it).
  matches?: PartnerMatch[];
};

export type DraftRisk = {
  key: string;
  title: string;
  description?: string | null;
  obstacleType: string;
  severity: string;
  solution?: string | null;
  linkKey?: string | null;
  helperKey?: string | null;
  fromFears?: boolean;
  requestId?: number | null;
  edited?: boolean;
};

// V11 Phase 2 (PB-FR-30): a Build my plan draft. An item with existingId stands for a goal or step already in the
// plan; it is never changed, only given new children. Everything else is new and is saved when the plan is added.
// V31 v1 step 2: INNER and DATES are new; HELPERS is now part of STEPS and is kept only for drafts saved before.
// V53 (FR-53-01): six stages, DREAM GOALS STEPS TASKS WHEN REVIEW; the old names are still read and mapped.
export type PlanStage = 'DREAM' | 'WHEN' | 'CLARIFY' | 'INNER' | 'GOALS' | 'STEPS' | 'TASKS' | 'HELPERS' | 'DATES' | 'SCHEDULE' | 'REVIEW';

export type DraftTask = {
  key: string;
  title: string;
  owner: string;
  dueDate?: string | null;
  priority: Priority;
  estimatedHours?: number | null;
  // V11 Phase 4 (PB-FR-14).
  requestId?: number | null;
  edited?: boolean;
  locked?: boolean;
  // V31 R-03, R-05: empty means Not started; a Blocked task needs a reason.
  status?: WorkStatus | null;
  blockerReason?: string | null;
  // V53 (FR-53-08): a suggested task approved as it is (R-07).
  approved?: boolean;
  // V76 (FR-76-26): why the AI suggested this task; shown read-only, never saved to the plan.
  reason?: string | null;
  // V76 (FR-76-25): Can't start yet: what is missing. The task is added as Blocked with this as its obstacle.
  gap?: DraftGap | null;
  // V76 (FR-76-21): the AI named a person, so the owner is still to be confirmed.
  confirmOwner?: boolean;
  // V76 (FR-76-24): the user said a task that looks like two is one.
  oneTask?: boolean;
};

export type DraftStep = {
  key: string;
  existingId?: number | null;
  title: string;
  description?: string | null;
  owner: string;
  targetDate?: string | null;
  priority: Priority;
  complex: boolean;
  resources?: string | null;
  requestId?: number | null;
  edited: boolean;
  locked?: boolean;
  tasks: DraftTask[];
  // V11 Phase 4 (PB-FR-12): effort, and the key of the earlier step in this goal it starts after.
  estimatedHours?: number | null;
  startsAfterKey?: string | null;
  // V31 R-06 (BL-FR-18): the kind of gap the resources text describes.
  gapKind?: ObstacleType | null;
  // V53 (FR-53-08): a suggested step approved as it is (R-07).
  approved?: boolean;
  // V76 (FR-76-02): why the AI suggested this step; shown read-only, never saved to the plan.
  reason?: string | null;
  // V76 (FR-76-05): the answer to "Does this step have everything it needs?".
  needsAnswer?: '' | 'YES' | 'MISSING' | null;
  // V76 (FR-76-06): what the step needs and does not have yet; each becomes an obstacle when the plan is added.
  gaps?: DraftGap[] | null;
  // V76 (FR-76-27): the answer to "When these tasks are done, is the step done?".
  coverAnswer?: '' | 'YES' | 'NOT_YET' | null;
  // V76 (FR-76-17, D-76-5): a step already in the plan that becomes complex on Add plan.
  makeComplex?: boolean;
  // V134 (FR-134-25): in the dream's currency; empty means not known.
  estimatedCost?: number | null;
};

/** V76 (FR-76-06): a gap on a draft step. One suggested by AI counts only once approved or edited. */
export type DraftGap = {
  key: string;
  kind?: ObstacleType | null;
  note: string;
  couldStop: boolean;
  helpers?: DraftGapHelper[] | null;
  // FR-76-09: helper ideas from the AI, kept until used or removed.
  ideas?: DraftGapHelper[] | null;
  // FR-76-14: the longer text and first way to handle it, from a risk or an AI suggestion.
  description?: string | null;
  solution?: string | null;
  fromFears?: boolean;
  requestId?: number | null;
  edited?: boolean;
  approved?: boolean;
};

/** V76 (FR-76-07, FR-76-08): a partner (partnerId), a Helper library entry (helperId), or a new one made on Add plan. */
export type DraftGapHelper = {
  key: string;
  partnerId?: number | null;
  helperId?: number | null;
  kind?: HelperKind | null;
  name?: string | null;
  role?: string | null;
  url?: string | null;
  why?: string | null;
  checkBeforeUse?: boolean;
};

export type DraftGoal = {
  key: string;
  existingId?: number | null;
  title: string;
  description?: string | null;
  successCriteria?: string | null;
  targetDate?: string | null;
  priority: Priority;
  moonshot: boolean;
  requestId?: number | null;
  edited: boolean;
  locked?: boolean;
  steps: DraftStep[];
  // V31 R-07: an AI-suggested goal counts only once approved.
  approved?: boolean;
  // V58 (FR-58-06): why the AI suggested this goal; shown read-only, never saved to the plan.
  reason?: string | null;
  // V76 (FR-76-04): the answer to "When these steps are done, will the goal be met?".
  coverAnswer?: '' | 'YES' | 'NOT_YET' | null;
};

// V11 Phase 3 (PB-FR-08, PB-FR-09): clarifying answers given in this session; sent with later suggestions.
export type PlanClarification = { question: string; answer: string };

export type PlanDraftContent = {
  goals: DraftGoal[];
  clarifications?: PlanClarification[];
  helpers?: DraftHelper[];
  risks?: DraftRisk[];
  // V31 v1: the Dream Coach saved this dream at stage 2, so Undo after Save my plan archives it too.
  coachCreated?: boolean;
  // V31 v1 step 2 (DC-FR-22): the participant's choice on the inner blockers stage.
  innerBlockers?: 'READY' | 'SKIPPED' | null;
  // V31 v1 step 3 (DC-FR-48): the review rhythm chosen on the Schedule stage, saved with the plan.
  reviewRhythm?: ReviewRhythmChoice | null;
  // V76 (FR-76-38): "It's fine as it is" for weeks with too much work.
  keepFullWeeks?: boolean;
  // V56 (FR-56-13, Q-56-2): the user chose Plan anyway on Your dream; its stage mark reads Done (planned anyway).
  dreamPlannedAnyway?: boolean;
  // V57 (FR-57-14): the day the user last chose Continue on the Inner blockers step (YYYY-MM-DD), for the fast path.
  innerLookedOn?: string | null;
  // V58 (FR-58-12): the participant's answer to "will the dream be true?", and what is still missing.
  goalsCover?: '' | 'YES' | 'NOT_YET' | null;
  coverageNote?: string | null;
};

// V31 v1 step 3 (DC-FR-48 to DC-FR-50): how often to review one dream, and the reviews it makes due.
export type Weekday = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
export type ReviewRhythmChoice = { daily: boolean; weeklyDay?: Weekday | null; monthlyDay?: number | null; quarterly: boolean };
export type ReviewRhythm = ReviewRhythmChoice & { dreamId: number };
export type DueReview = { dreamId: number; dreamTitle: string; reviewType: ReviewType; dueSince: string };

// V31 v1 step 1 (DC-FR-12 to DC-FR-17): AI help for the area and dream stages, before the dream exists.
export type VisionStatementDraft = { statement?: string | null; requestId?: number | null };

export type DreamIntakeAnswer = { question: string; answer: string; field?: ClarifyField | null };

export type DreamIntake = {
  question?: string | null;
  field?: ClarifyField | null;
  done: boolean;
  title?: string | null;
  description?: string | null;
  whyImportant?: string | null;
  successDefinition?: string | null;
  targetDate?: string | null;
  requestId?: number | null;
};

export type RefineAction = 'FEWER' | 'MORE' | 'SMALLER' | 'BOLDER' | 'EARLIER' | 'LATER' | 'ANOTHER';

/** V11 Phase 3: answers, suggest anyway, and refining the last set (PB-FR-19 to PB-FR-21). */
export type PlanAsk = {
  answers?: PlanClarification[];
  suggestAnyway?: boolean;
  refine?: RefineAction;
  note?: string;
  keep?: string[];
  replace?: string[];
};

export type ClarifyField = 'TITLE' | 'WHY_IMPORTANT' | 'SUCCESS_DEFINITION' | 'TARGET_DATE';

// V56 (FR-56-03, FR-56-17): how clear each part of a dream is, from the server's rule check (also used by R-02).
export type DreamPart = ClarifyField | 'PRIORITY';
export type ClarityState = 'CLEAR' | 'COULD_BE_CLEARER' | 'MISSING';
export type DreamClarityPart = { part: DreamPart; state: ClarityState; hint?: string | null };
export type DreamClarity = { dreamId: number; clearCount: number; partCount: number; parts: DreamClarityPart[] };
/** V56 (FR-56-11, Q-56-8): the dream in one sentence; none when it added a number the user never gave. */
export type DreamRestatement = { sentence?: string | null; rejected: boolean; requestId?: number | null };

export type ClarifyQuestion = { question?: string | null; field?: ClarifyField | null; done: boolean; requestId?: number | null };

export type PlanDraft = {
  dreamId: number;
  stage: PlanStage;
  content: PlanDraftContent;
  updatedAt: string;
  expiresAt: string;
  // V11 (PB-NFR-03): AI requests this session has used, and its limit.
  aiRequestsUsed?: number;
  aiRequestLimit?: number;
};

export type PlanFeatureMetrics = {
  feature: string;
  requests: number;
  suggestedItems: number;
  addedItems: number;
  editedItems: number;
  acceptanceRate?: number | null;
  editRate?: number | null;
  ratings: number;
  thumbsUpRate?: number | null;
  costUsd: number;
  averageCostUsd: number;
  // V11 Phase 8 (PB-FR-36): this feature's requests and cost per plan finished in the period.
  requestsPerFinishedPlan?: number | null;
  costPerFinishedPlan?: number | null;
};

export type PlanMetrics = {
  days: number;
  features: PlanFeatureMetrics[];
  // V11 (PB-FR-36): plans added from Build my plan in the period.
  finishedPlans?: number;
  requestsPerFinishedPlan?: number | null;
  costPerFinishedPlan?: number | null;
};

export type SlippingStep = {
  stepId: number;
  title: string;
  goalId: number;
  goalTitle: string;
  targetDate: string;
  overdueReschedules: number;
};

export type StepRescue = {
  stepId: number;
  smallerStep?: string | null;
  newDate?: string | null;
  helper?: string | null;
  reason?: string | null;
};

// V9 Phase 6 (AI-FR-12 to AI-FR-17): daily-use suggestions.
export type NextStepPick = {
  itemType: 'STEP' | 'TASK';
  itemId: number;
  title: string;
  dueDate?: string | null;
  reason?: string | null;
  minutes?: number | null;
};

export type NextStep = { picks: NextStepPick[]; note?: string | null };

export type WeeklyReviewDraft = {
  summary?: string | null;
  completedTasks?: string | null;
  delayedTasks?: string | null;
  blockedTasks?: string | null;
  lessonsLearned?: string | null;
  nextActions?: string | null;
};

export type PitchAudience = 'PARTNER' | 'BUYER' | 'SPONSOR';

export type PitchFeedback = {
  audience: PitchAudience;
  reaction?: string | null;
  clarity: number;
  benefit: number;
  ask: number;
  improvedPitch?: string | null;
  tip?: string | null;
};

export type OutreachDraft = { subject?: string | null; message?: string | null };

export type ResourceIdea = { kind: string; name: string; why?: string | null; checkBeforeUse: boolean; url?: string | null };

// V9 Phase 7: AI help in module exercises (drafts never save or unlock anything).
// V15 Phase 4 adds EXPLAIN (AH-FR-18), REFINE (AH-FR-17) and CHECK (AH-FR-20).
export type ModuleHelpMode = 'START' | 'DRAFT' | 'FEEDBACK' | 'EXPLAIN' | 'REFINE' | 'CHECK';
export type ModuleRefine = 'SHORTER' | 'SPECIFIC' | 'MY_WORDS' | 'ANOTHER';

/** AH-FR-20: one field left empty or too short; row counts from 0. */
export type ModuleCheck = { row: number; field: string; tip: string };

export type ModuleHelp = {
  mode: ModuleHelpMode;
  questions: string[];
  example?: string | null;
  rows: ModuleRow[];
  feedback?: string | null;
  improvements: string[];
  explanation?: string | null;
  whyItMatters?: string | null;
  checks?: ModuleCheck[];
};

/** V15 Phase 4 extras for module help: answers given in place (AH-FR-16) and how to refine (AH-FR-17). */
export type ModuleHelpExtras = {
  answers?: { question: string; answer: string }[];
  refine?: ModuleRefine;
  note?: string;
  keepRows?: number[];
};

// AH-FR-13, AH-FR-14: always an unlocked, not completed module, or nulls when every module is done.
export type ModuleNext = {
  moduleNumber: number | null;
  title: string | null;
  reason: string;
  rule: 'LOW_CHAIN' | 'PROGRAM_ORDER' | 'ALL_DONE' | 'AI';
  source: 'RULE' | 'AI';
  requestId: number | null;
};

// AH-FR-15: the journey so far.
export type ModuleJourney = {
  done: number;
  total: number;
  stages: { stage: ModuleStage; done: number; total: number }[];
  assessments: number;
  chains: { key: ChainScoreKey; label: string; first: number; latest: number }[];
  nextStage: ModuleStage | null;
};

export type AssessmentExplanation = {
  explanation?: string | null;
  focusModule?: number | null;
  focusTitle?: string | null;
  reason?: string | null;
  // V15 (AH-FR-25): one sentence for each barrier scored 1 or 2, and the trend across every take.
  lowChains?: { key: ChainScoreKey; label: string; score: number; note: string }[];
  trend?: string | null;
};

// V15 (AH-FR-26): one practice for a barrier scored 3 or less. The app action comes from the program.
export type ChainPractice = { chainKey: ChainScoreKey; label: string; score: number; practice: string; habit: string };
export type AssessmentPractice = { requestId: number | null; practices: ChainPractice[] };
// V15 (AH-FR-29).
export type WhatChanged = { requestId: number | null; summary: string; modulesBetween: string[] };

// V15 (AH-FR-73): partners by style and the complementary styles still missing.
export type WorkStyleBalance = {
  dominant: WorkStyleArchetype | null;
  complementary: WorkStyleArchetype[];
  counts: Record<WorkStyleArchetype, number>;
  noStyle: number;
  missing: WorkStyleArchetype[];
  partners: {
    id: number;
    name: string;
    role: string | null;
    supportType: PartnerSupportType | null;
    workStyleType: WorkStyleArchetype | null;
    primaryMotivator: PartnerMotivator | null;
  }[];
};

// V15 (AH-FR-70, AH-FR-71, AH-FR-73, AH-FR-75).
export type WorkStyleHelpMode = 'EXPLAIN' | 'TIPS' | 'PARTNER' | 'BALANCE';
export type StyleAction = 'UNDATED_STEPS' | 'STEPS' | 'TASKS' | 'PARTNERS' | 'TODAY' | 'PLAN';
export type StylePractice = { text: string; action: StyleAction | null; habit: string };
export type WorkStyleHelpAnswer = { requestId: number | null; mode: WorkStyleHelpMode; text: string | null; tips: string[]; practices: StylePractice[] };

// V9 Phase 8 (AI-FR-18 to AI-FR-21): the coach co-pilot.
export type AiParticipantSummary = {
  id: number;
  weekStart: string;
  generatedAt: string;
  progress?: string | null;
  mood?: string | null;
  risks?: string | null;
  suggestedAction?: string | null;
  riskSignals: string[];
  accurate?: boolean | null;
  ratingNote?: string | null;
};

export type AiCohortSummary = {
  id: number;
  weekStart: string;
  generatedAt: string;
  overview?: string | null;
  commonBlockers?: string | null;
  strugglingModules?: string | null;
  suggestedActions?: string | null;
  accurate?: boolean | null;
  ratingNote?: string | null;
};

// V9 Phase 9: admin AI.
export type ApprovedResource = {
  id: number;
  kind: string;
  name: string;
  url?: string | null;
  description?: string | null;
  active: boolean;
};

export type ModuleContentDraft = {
  title?: string | null;
  summary?: string | null;
  guidance?: string | null;
  exerciseInstructions?: string | null;
  examples?: string | null;
  quiz: { question: string; answer?: string | null }[];
};

// V8.1 FR-79 to FR-84: the Strengths and Gaps profile.
export type StrengthKind = 'STRENGTH' | 'WEAKNESS';
export type Relevance = 'HIGH' | 'MEDIUM' | 'LOW';
export type GapCoverMethod = 'PARTNER' | 'DELEGATE' | 'RESOURCE' | 'LEARN' | 'ACCEPT';
export type SelfAssessmentSource = 'MANUAL' | 'WORK_STYLE' | 'SIX_CHAIN' | 'CURRENT_SITUATION';
/** V134 (FR-134-17, FR-134-22). */
export type SituationLevel = 'HAVE' | 'PARTLY' | 'NOT_SHOWN';
export type TopGapNeed = 'ACTION' | 'DATE' | 'HELPER';
export type GapNextAction = { stepId: number; taskId?: number | null; title: string; dueOn?: string | null };

export type SelfAssessmentItem = {
  id: number;
  dreamId: number;
  kind: StrengthKind;
  description: string;
  /** V79 (FR-79-01): null until a real example is written. */
  evidence?: string | null;
  relevance: Relevance;
  source: SelfAssessmentSource;
  outsideBy?: string | null;
  outsideView?: string | null;
  outsideAgrees?: boolean | null;
  outsideMismatch: boolean;
  coverMethod?: GapCoverMethod | null;
  coverNote?: string | null;
  linkedPartnerId?: number | null;
  linkedStepId?: number | null;
  linkedModuleNumber?: number | null;
  /** V134 (FR-134-17, 21 to 23). */
  level?: SituationLevel | null;
  topGap?: boolean;
  needs?: TopGapNeed[];
  nextAction?: GapNextAction | null;
  linkedHelperId?: number | null;
  /** The partner or helper was there before, so removing the plan leaves it. */
  coverExisting?: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SelfAssessmentItemRequest = {
  dreamId: number;
  kind: StrengthKind;
  description: string;
  /** V79 (FR-79-01, FR-79-02): both optional; relevance is Matters a lot when left out. */
  evidence?: string;
  relevance?: Relevance;
  source?: SelfAssessmentSource;
  outsideBy?: string;
  outsideView?: string;
  outsideAgrees?: boolean | null;
  level?: SituationLevel;
};

export type GapCoverRequest = {
  method: GapCoverMethod;
  note?: string;
  partnerName?: string;
  partnerSupportType?: PartnerSupportType;
  goalId?: number;
  targetDate?: string;
  partnerId?: number;
  helperId?: number;
};

/** V134 (FR-134-22): a step or task that is there, or a new step. */
export type GapActionRequest = { stepId?: number; taskId?: number; goalId?: number; title?: string; targetDate?: string };

/** V134 (FR-134-23): one of the person's own partners or helpers, and the words that made it fit. */
export type GapHelperMatch = { partnerId?: number | null; helperId?: number | null; name: string; kind: HelperKind; matchedOn: string[] };

export type GapCoverRemoval = {
  linkedItemRemoved: boolean;
  note?: string | null;
};

export type StrengthsProfileChange = {
  type: 'ADDED' | 'REMOVED' | 'CHANGED';
  kind: StrengthKind;
  description: string;
  relevanceBefore?: Relevance | null;
  relevanceAfter?: Relevance | null;
  coverBefore?: GapCoverMethod | null;
  coverAfter?: GapCoverMethod | null;
};

export type StrengthsProfile = {
  dreamId: number;
  dreamTitle: string;
  whatIBring: SelfAssessmentItem[];
  whatILack: SelfAssessmentItem[];
  recordedOnly: SelfAssessmentItem[];
  complete: boolean;
  uncoveredGaps: number;
  /** V79 (FR-79-03): items that matter a lot with no real example yet. */
  missingExamples: number;
  learnInUse: number;
  learnLimit: number;
  lastSavedOn?: string | null;
  comparedWith?: string | null;
  retakeSuggested: boolean;
  changes: StrengthsProfileChange[];
  /** V134 (D-134-1): null until the person was asked. */
  aboutWork?: boolean | null;
};

/** Diagnostics: one request that failed in the browser. status 0 = server not reached. */
export type ClientErrorLogRequest = {
  page: string;
  method: string;
  path: string;
  status: number;
  message?: string;
  reference?: string;
  appVersion?: string;
};

export type ClientErrorLogEntry = {
  id: number;
  occurredAt: string;
  /** Set only in the admin view. */
  userId: number | null;
  page: string;
  method: string;
  path: string;
  status: number;
  message: string | null;
  reference: string | null;
  appVersion: string | null;
};

// V18 (BRD 18.0.0): the Management Report's Summary (MR-FR-07 to MR-FR-13).
// V19 RM-FR-02: DONE_OPEN_WORK is a Completed goal that still has open tasks.
export type ReportHealth = 'RED' | 'AMBER' | 'DONE_OPEN_WORK' | 'GREEN' | 'DONE';

export type ReportScope = { kind: 'ALL' | 'AREA' | 'DREAM'; areaId?: number | null; dreamId?: number | null; label?: string | null };

export type ReportAttentionKind = 'CRITICAL_BLOCKER' | 'BLOCKED_TASK' | 'OVERDUE_URGENT' | 'OVERDUE' | 'REOPEN_OR_FINISH' | 'GAP_NEEDS_HELP';

/** V19 RM-FR-06: the reporting period presets, or CUSTOM with from and to dates. */
export type ReportPeriodKind = 'THIS_WEEK' | 'LAST_WEEK' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_QUARTER' | 'LAST_QUARTER' | 'CUSTOM';

/** V19 RM-FR-01: one rule that set a goal's health; value, elapsed and title fill in its words. */
export type ReportHealthReason = {
  code: 'COMPLETED' | 'COMPLETED_OPEN_WORK' | 'GOAL_OVERDUE' | 'BLOCKED_TASKS' | 'CRITICAL_BLOCKER' | 'OVERDUE_WORK'
    | 'OPEN_BLOCKERS' | 'BEHIND_SCHEDULE' | 'ON_TRACK';
  value?: number | null;
  elapsed?: number | null;
  title?: string | null;
};

export type ManagementReport = {
  scope: ReportScope;
  asOf: string;
  // V19 RM-FR-06, RM-FR-09. statusAsOfToday: the period ended before today, so status figures are today's.
  // closedBeforeRecording: the period starts before closing dates were recorded, so older closures use their last update.
  period: { kind: ReportPeriodKind; from: string; to: string; statusAsOfToday: boolean; closedBeforeRecording: boolean };
  // V19 RM-FR-08: what happened in the period.
  periodFigures: {
    tasksCompleted: number;
    progressGained: number;
    blockersOpened: number;
    blockersClosed: number;
    tasksBecameOverdue: number;
  };
  headline: {
    overallProgress: number;
    goalsByHealth: Record<ReportHealth, number>;
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    blockedTasks: number;
    openBlockers: number;
    dueSoonTasks: number;
    /** V102: steps with an open critical blocker; missing in a report saved before V102. */
    blockedSteps?: number | null;
  };
  tasksByStatus: Record<WorkStatus, number>;
  openTasksByPriority: { priority: Priority; onTrack: number; overdue: number }[];
  blockersByKind: Partial<Record<ObstacleType, number>>;
  unplacedObstacles: number;
  // V38.5: open blockers on a step or task in scope with no active helper; 0 in a report saved before V38.5.
  blockersWithoutHelper?: number;
  goals: {
    goalId: number;
    goalCode: string;
    goalTitle: string;
    dreamId: number;
    dreamTitle: string;
    health: ReportHealth;
    progress: number;
    targetDate?: string | null;
    overdueTasks: number;
    blockedItems: number;
    nextAction?: string | null;
    reasons: ReportHealthReason[];
  }[];
  attention: {
    kind: ReportAttentionKind;
    itemType: 'OBSTACLE' | 'TASK' | 'STEP' | 'GOAL';
    itemId: number;
    title: string;
    context: string;
    stepId?: number | null;
    goalId: number;
  }[];
  // MR-FR-14: weekly average task progress for the last 12 weeks; empty without history.
  trend: { weekEnd: string; progress: number }[];
  // V19 RM-FR-10: the filters applied (empty lists and a null owner mean "any"), and the owners in scope.
  filters: ReportFiltersApplied;
  owners: string[];
  // V19 RM-FR-32 to RM-FR-37: the changes since an earlier final report, or null when not compared.
  comparison?: ReportComparison | null;
  // V50 FR-50-02: the opening sentences the files start with, in the reader's language.
  executiveSummary?: string[] | null;
};

/** V19 RM-FR-35: the kind of one What changed line, most important first. */
export type ReportChangeKind = 'GOAL_WORSE' | 'DUE_LATER' | 'NEW_BLOCKER' | 'BLOCKER_CLOSED' | 'GOAL_BETTER' | 'TASK_COMPLETED';

/**
 * V19 RM-FR-32 to RM-FR-37: what changed since the final report reportId, frozen on asOf. Items are matched by id.
 * headline holds each figure's change (now minus then).
 */
export type ReportComparison = {
  reportId: number;
  code: string;
  name: string;
  asOf: string;
  headline: {
    overallProgress: number;
    totalTasks: number;
    completedTasks: number;
    overdueTasks: number;
    blockedTasks: number;
    openBlockers: number;
    dueSoonTasks: number;
  };
  // isNew: not in the compared report. targetBefore only when the date changed; previousTitle only when renamed.
  goals: {
    goalId: number;
    isNew: boolean;
    healthBefore?: ReportHealth | null;
    progressChange?: number | null;
    targetBefore?: string | null;
    previousTitle?: string | null;
  }[];
  removed: { goalId: number; title: string; reason?: 'COMPLETED_ARCHIVED' | 'ARCHIVED' | 'MOVED' | null }[];
  // before and after: a health, an ISO date or a severity, by kind.
  changes: {
    kind: ReportChangeKind;
    itemType: 'GOAL' | 'STEP' | 'TASK' | 'OBSTACLE';
    itemId: number;
    title: string;
    context?: string | null;
    before?: string | null;
    after?: string | null;
    renamed: boolean;
  }[];
  totalChanges: number;
};

/** V19 RM-FR-39: the parts of a report file that can be left out. */
export type ReportSection = 'COMMENTARY' | 'SUMMARY' | 'GOAL_HEALTH' | 'DETAILS' | 'BLOCKERS' | 'CHANGES' | 'NEXT_ACTIONS' | 'SUPPORT';

export type ReportFiltersApplied = { priorities: Priority[]; owner?: string | null; healths: ReportHealth[]; includeCompleted: boolean };

/** V19 RM-FR-13: one Details row, the same as a row of the Excel Report sheet. */
export type ReportRow = {
  goalId: number;
  stepId?: number | null;
  taskId?: number | null;
  dream: string;
  goal: string;
  step: string;
  task: string;
  issues: string[];
  progress: number;
  priority?: Priority | null;
  due?: string | null;
  nextAction: string;
  completed: boolean;
  blocked: boolean;
  overdue: boolean;
  dueSoon: boolean;
};

/** V19 RM-FR-26: the participant's commentary on a saved report. */
export type SavedReportCommentary = {
  highlights?: string | null;
  risks?: string | null;
  decisionsNeeded?: string | null;
  nothingNeeded: boolean;
  nextFocus?: string | null;
  goalNotes: Record<string, string>;
};

/** V19 RM-FR-16 to RM-FR-31: a saved report. report is left out of the list. */
export type SavedReport = {
  id: number;
  code: string;
  name: string;
  status: 'DRAFT' | 'FINAL';
  archived: boolean;
  scopeKind: 'ALL' | 'AREA' | 'DREAM';
  areaId?: number | null;
  dreamId?: number | null;
  scopeLabel?: string | null;
  periodKind: ReportPeriodKind;
  periodFrom?: string | null;
  periodTo?: string | null;
  filters: ReportFiltersApplied;
  commentary: SavedReportCommentary;
  language: string;
  // RM-FR-32: the chosen comparison, or null for the latest final report on the scope.
  compareToReportId?: number | null;
  // RM-FR-39: the sections its files include.
  sections: ReportSection[];
  finalizedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  // RM-NFR-04: null for a draft; false when a final report's snapshot failed its check.
  verified?: boolean | null;
  report?: ManagementReport | null;
  // V51 FR-51-01: the series it belongs to (the id of the series' first report).
  seriesId?: number | null;
  // V51 FR-51-03: who can see it now; open links only, their views added up.
  sharing?: ReportSharing | null;
};

/** V51 FR-51-03: who can see a report. A stopped or expired link does not count. */
export type ReportSharing = { openLinks: number; views: number; coach: boolean };

/** V51 FR-51-01: one series of reports, with its newest report. */
export type ReportSeries = {
  seriesId: number;
  scopeKind: 'ALL' | 'AREA' | 'DREAM';
  scopeLabel?: string | null;
  cadence: 'MONTHLY' | 'WEEKLY' | 'QUARTERLY' | 'MIXED' | 'OTHER';
  reports: number;
  finals: number;
  latest: SavedReport;
};

/** V51 FR-51-04: one final report's frozen figures, in period order. */
export type ReportTrendPoint = {
  reportId: number;
  code: string;
  name: string;
  periodKind: ReportPeriodKind;
  periodFrom?: string | null;
  periodTo?: string | null;
  finalizedAt?: string | null;
  verified: boolean;
  overallProgress: number;
  onTrack: number;
  atRisk: number;
  offTrack: number;
  done: number;
  overdueTasks: number;
  blockedTasks: number;
};

export type ReportTrend = { seriesId: number; scopeKind: 'ALL' | 'AREA' | 'DREAM'; scopeLabel?: string | null; points: ReportTrendPoint[] };

/** V19 RM-FR-25: one download of a saved report. */
export type ReportExport = { id: number; format: 'xlsx' | 'pptx' | 'pdf' | 'html'; language: string; createdAt: string };

/** V19 RM-FR-46: a share link to a final report. token is only in the answer to creating it. */
export type ReportShare = {
  id: number;
  sections: ReportSection[];
  createdAt: string;
  expiresAt: string;
  revokedAt?: string | null;
  open: boolean;
  viewCount: number;
  lastViewedAt?: string | null;
  token?: string | null;
};

/**
 * V19 RM-FR-47: what a reviewer sees through a share link. report has no attention items or owners; its goals are
 * empty unless GOAL_HEALTH is shared and its comparison null unless CHANGES is. commentary and rows are null unless
 * shared.
 */
export type SharedReport = {
  name: string;
  code: string;
  sharedBy: string;
  language: string;
  finalizedAt?: string | null;
  /** When the share link ends; null for a report shared with a coach (RM-FR-50). */
  expiresAt?: string | null;
  sections: ReportSection[];
  report: ManagementReport;
  commentary?: SavedReportCommentary | null;
  rows?: ReportRow[] | null;
};

/** V19 RM-FR-50: whether a final report is shared with the participant's coach. */
export type CoachShareStatus = {
  /** False outside an active cohort with a coach. */
  available: boolean;
  coachName?: string | null;
  shared: boolean;
  sections: ReportSection[];
  sharedAt?: string | null;
};

/** V19 RM-FR-50: a report a participant shared with their coach, as the coach's list shows it. */
export type CoachSharedReportSummary = {
  reportId: number;
  code: string;
  name: string;
  scopeLabel?: string | null;
  periodKind: string;
  periodFrom?: string | null;
  periodTo?: string | null;
  finalizedAt?: string | null;
  sharedAt: string;
};

/** V19 RM-FR-28: suggested text for the sections still empty; null where there is none. */
export type CommentaryDraft = {
  highlights?: string | null;
  risks?: string | null;
  decisionsNeeded?: string | null;
  nextFocus?: string | null;
};

/** V20 (BRD 20.0.0): the actions that need a "Verify it's you" code. */
export type StepUpAction = 'CHANGE_PASSWORD' | 'EXPORT_DATA' | 'CHANGE_REMINDER_EMAIL' | 'CONFIRM_REMINDER_EMAIL' | 'DELETE_ACCOUNT'
  | 'TWO_FACTOR_SETTINGS' | 'ADMIN_TWO_FACTOR_RESET'
  | 'ADMIN_ROLE_CHANGE' | 'ADMIN_AI_KEY' | 'ADMIN_BIBLE_KEY' | 'ADMIN_COHORT_COACH'
  // V23: blocking or unblocking, editing a role, permanently deleting an account.
  | 'ADMIN_USER_BLOCK' | 'ADMIN_ROLE_EDIT' | 'ADMIN_USER_DELETE'
  // V24: turning sign-in methods on or off.
  | 'ADMIN_SECURITY_ACCESS'
  // V91: adding or removing a fingerprint or face device; an admin removing a person's devices.
  | 'BIOMETRIC_SETTINGS' | 'ADMIN_BIOMETRIC_REMOVE'
  // V92: going on after the behaviour check asked.
  | 'BEHAVIOUR_CHECK';

/**
 * V20: a code was sent. delivery is EMAIL, LOG (development: the code is in the
 * server log) or NONE (no mail server: no code, the action keeps its password
 * checks), when challengeId is null.
 */
export type StepUpChallenge = {
  challengeId?: number | null;
  sentTo: string;
  expiresAt?: string | null;
  resendAfter?: string | null;
  delivery: 'EMAIL' | 'LOG' | 'NONE';
};

/** V20: the code was right; windowUntil is set for the settings actions. */
export type StepUpVerified = {
  verified: boolean;
  challengeId: number;
  windowUntil?: string | null;
};

/** V20 SV-FR-34: whether codes are on, how they are delivered, and so whether actions ask for one. */
export type StepUpStatus = {
  enabled: boolean;
  delivery: 'EMAIL' | 'LOG' | 'NONE';
  active: boolean;
};

// V31 (DC-FR-65): how often Build my plan drafts pass the BRD 31 rules. Rates are 0 to 1, null when nothing was measured.
export type RuleAccuracy = { rule: PlanRule; firstRuns: number; firstPassRate?: number | null; saves: number; acceptedShould: number };

export type PlanAccuracyMetrics = {
  days: number;
  checkedSessions: number;
  firstCheckPassRate?: number | null;
  rules: RuleAccuracy[];
  savedPlans: number;
  savedValidRate?: number | null;
  aiItemsChecked: number;
  aiDateConflictRate?: number | null;
  aiOwners: number;
  inventedOwnerRate?: number | null;
};

/** V40 (BRD 40): the Get help assistant's modes. CHECK runs rules only, without AI. */
export type GetHelpMode = 'DESCRIBE' | 'MATCH' | 'REQUEST_MESSAGE' | 'REQUEST_TASK' | 'FOLLOW_UP' | 'CHECK';

export type GetHelpAssistRequest = {
  mode: GetHelpMode;
  flowKey: string;
  obstacleId?: number | null;
  description?: string;
  answers?: { question: string; answer: string }[];
  title?: string;
  obstacleType?: ObstacleType;
  severity?: Severity;
  stepId?: number | null;
  taskId?: number | null;
  helperId?: number | null;
  request?: string;
  subject?: string;
  body?: string;
  followUpDate?: string;
  sent?: boolean;
  flagged?: string[];
  handled?: { helperId: number; outcome: 'MESSAGE' | 'TASK' | 'SKIPPED' }[];
};

/** One accuracy rule's result (BRD 40 section 4); message is an English key translated with params. */
export type GetHelpRuleResult = {
  rule: string;
  level: 'MUST' | 'SHOULD';
  passed: boolean;
  message: string;
  params: Record<string, string>;
  field?: string | null;
};

export type GetHelpAnswer = {
  requestId: number | null;
  mode: GetHelpMode | 'CRISIS';
  questions: string[];
  describe: {
    title: string; obstacleType: ObstacleType | null; typeReason: string; severity: Severity | null; severityReason: string;
    stepId: number | null; taskId: number | null; placementReason: string;
  } | null;
  match: {
    ranked: { helperId: number | null; partnerId: number | null; fit: 'GOOD' | 'POSSIBLE' | 'POOR'; reason: string }[];
    ideas: { kind: HelperKind; description: string; reason: string }[];
  } | null;
  message: {
    subject: string; purpose: string; request: string; benefitToPartner: string; expectedOutcome: string; body: string; flagged: string[];
  } | null;
  task: {
    title: string; dueDate: string | null; estimatedHours: number | null; dateReason: string; stepId: number | null;
    latestDate: string | null; flagged: string[];
  } | null;
  followUp: { followUpDate: string | null; dateReason: string; followUpNote: string; flagged: string[] } | null;
  rules: GetHelpRuleResult[];
  note: string;
};

export type GetHelpOutcome = 'USED' | 'EDITED' | 'DISMISSED';

export type GetHelpAccuracyMetrics = {
  days: number;
  modes: { mode: GetHelpMode; calls: number; questions: number; shown: number; used: number; edited: number; dismissed: number;
    useRate: number | null }[];
  rules: { rule: string; answerFails: number; checks: number; checkFails: number }[];
};

/** BRD 41 (TR-FR-12c): a task's progress entries and status changes, newest first. */
export type TaskActivity = {
  progress: { id: number; before: number; after: number; note?: string | null; loggedAt: string }[];
  history: { fromStatus?: WorkStatus | null; toStatus: WorkStatus; changedAt: string }[];
};

/** V42 (D-42-1): what a follow-up action acts on. */
export type FollowUpSourceType = 'OBSTACLE' | 'OBSTACLE_HELPER' | 'PARTNER' | 'MESSAGE' | 'CONTACT_POINT' | 'REVIEW';

/** V42 (FU-FR-04, D-42-7): one follow-up action, with its source and the task or step that acts on it. */
export type FollowUp = {
  id: number;
  sourceType: FollowUpSourceType;
  sourceId: number;
  /** The obstacle, for a helper on an obstacle. */
  parentId?: number | null;
  sourceLabel: string;
  sourceArchived: boolean;
  kind: 'TASK' | 'STEP';
  recordId: number;
  recordCode?: string | null;
  title: string;
  status: WorkStatus;
  date?: string | null;
  recordArchived: boolean;
  /** Live and not Completed (D-42-3). */
  open: boolean;
  createdAt: string;
  /** V44: the partner the source belongs to (a partner, or an agreed point's contact). */
  partnerId?: number | null;
  /** V108 (FR-108-03): for a review, the line it was made from, and the time reviewed. */
  sourceText?: string | null;
  reviewType?: ReviewType | null;
  reviewStart?: string | null;
  reviewEnd?: string | null;
};

export type FollowUpRequest = PlanActionRequest & {
  sourceType: FollowUpSourceType;
  sourceId: number;
  parentId?: number | null;
  /** V44 (FR-03): "Task with steps": 2 to 10 checklist items. */
  checklist?: string[];
  /** V108 (FR-108-02): for a review, the line it is made from. */
  sourceText?: string;
};

/** V44 (FR-03): a task's checklist. */
export type Checklist = {
  taskId: number;
  items: { id: number; position: number; title: string; done: boolean }[];
  done: number;
  total: number;
};

export type ChecklistCount = { taskId: number; done: number; total: number };

/** V44 (FR-20): how a contact happened. */
export type ContactChannel = 'CALL' | 'MESSAGE' | 'MEETING' | 'EMAIL' | 'OTHER';

/** V44 (FR-23): one logged contact with a partner. */
export type ContactLog = {
  id: number;
  partnerId: number;
  channel: ContactChannel;
  occurredOn: string;
  summary?: string | null;
  points: { id: number; text: string; dueDate?: string | null; taskId?: number | null; taskTitle?: string | null; taskStatus?: WorkStatus | null }[];
  createdAt: string;
};

export type ContactLogRequest = {
  partnerId: number;
  channel: ContactChannel;
  occurredOn: string;
  summary?: string;
  points: { text: string; dueDate?: string | null; makeTask: boolean }[];
  stepId?: number | null;
  owner?: string;
  moveToContacted: boolean;
};

/** V44: an obstacle (detail = type, secondary = severity) or partner (detail = status, date = last contact) with no next action. */
export type NextActionItem = { id: number; title: string; detail: string; secondary?: string | null; date?: string | null };

/** V44 (FR-34): a participant's next actions, read-only for their coach. */
export type CoachNextActions = { followUps: FollowUp[]; obstaclesWithoutNextAction: number; partnersWithoutNextAction: number };

/** V44 (FR-30, NFR-07): the answer to "Is it resolved?". */
export type LoopAnswer = 'RESOLVED' | 'NOT_YET' | 'ADD_NEXT';

/** V48 (FR-48-02): the four records of the getting-unstuck journey, as the drawer and the story know them. */
export type SupportKind = 'obstacle' | 'helper' | 'partner' | 'message';

/** V48 (FR-48-02): the whole conversation around one obstacle, helper, partner or message. */
export type Story = {
  kind: SupportKind;
  id: number;
  obstacles: { id: number; title: string; obstacleType: ObstacleType; status: ObstacleStatus; closedOn?: string | null; rootCause?: string | null }[];
  helpers: { helperId: number; obstacleId?: number | null; name: string; kind: HelperKind; helpStatus?: HelpStatus | null; askedOn?: string | null; partnerId?: number | null }[];
  partners: { id: number; code: string; name: string; email?: string | null; status: PartnerStatus; lastContactOn?: string | null }[];
  messages: {
    id: number; subject?: string | null; status: CommunicationStatus; partnerId?: number | null; partnerName?: string | null;
    obstacleId?: number | null; helperId?: number | null; sentOn?: string | null; followUpDate?: string | null;
    replyToMessageId?: number | null; createdAt?: string | null;
  }[];
  contacts: { id: number; partnerId: number; partnerName: string; channel: ContactChannel; occurredOn: string; summary?: string | null }[];
  actions: {
    id: number; sourceType: FollowUpSourceType; sourceId: number; sourceLabel?: string | null; kind: string; recordId: number;
    title: string; status: WorkStatus; date?: string | null; open: boolean; createdAt?: string | null;
    /** V109: the obstacle an action on an obstacle, or on a helper of one, belongs to. */
    obstacleId?: number | null;
  }[];
};

/** V48 (FR-48-12): "I sent it", every change it made, and what Undo puts back. */
export type MessageSentResult = {
  message: CommunicationMessage;
  changes: { kind: 'MESSAGE' | 'HELPER' | 'PARTNER'; id: number; name?: string | null; from: string; to: string }[];
  undo: {
    followUpDate?: string | null; obstacleId?: number | null; helperId?: number | null; helpStatus?: HelpStatus | null;
    partnerId?: number | null; partnerStatus?: PartnerStatus | null;
  };
};

/** V48 (FR-48-13): what a row of Follow-ups due is about. */
export type FollowUpDueType = 'MESSAGE' | 'HELPER_LINK' | 'PARTNER';

/** V48 (FR-48-13): one row of Follow-ups due. */
export type FollowUpDueRow = {
  type: FollowUpDueType;
  recordId: number;
  who?: string | null;
  about?: string | null;
  since?: string | null;
  partnerId?: number | null;
  partnerEmail?: string | null;
  messageId?: number | null;
  obstacleId?: number | null;
  helperId?: number | null;
  /** V106: the obstacle's title, the day asked, and the day a follow-up is due (null: none wanted). */
  obstacleTitle?: string | null;
  askedOn?: string | null;
  dueOn?: string | null;
};

/** V106 (FR-106-02): what the other person answered. */
export type RequestAnswer = 'WILL_HELP' | 'NOT_NOW' | 'CANNOT_HELP';

/** V106: what an answer changed, and what Undo sends back as it is. */
export type AnswerResult = { changes: MessageSentResult['changes']; undo: Record<string, unknown> };

/** V68 GM-FR-04: one row of This week's plan. */
export type WeekPlanTask = {
  id: number;
  code: string;
  title: string;
  dueDate?: string | null;
  status: WorkStatus;
  reason: 'PLANNED' | 'DUE';
  stepId: number;
  stepTitle: string;
  goalId: number;
  goalTitle: string;
  dreamId: number;
  dreamTitle: string;
};
export type WeekPlan = {
  weekStart: string;
  weekEnd: string;
  thisWeek: string;
  tasksDone: { planned: number; done: number; percent?: number | null };
  tasks: WeekPlanTask[];
  steps: WeekPlanStep[];
  /** V111 (FR-111-21): the estimated hours of the week, and the person's hours a week. */
  hours?: { planned: number; unestimated: number; perWeek?: number | null } | null;
  /** V111 (FR-111-22): planned for the week before and still open; only for the present week. */
  lastWeekOpen?: { kind: 'STEP' | 'TASK'; id: number; title: string; dreamTitle?: string | null }[];
};

/** V111 (FR-111-20): a step planned for the week. */
export type WeekPlanStep = {
  id: number;
  code: string;
  title: string;
  goalTitle: string;
  status: WorkStatus;
  dueDate?: string | null;
  progressPercent?: number | null;
  taskCount: number;
  goalId: number;
  dreamId: number;
  dreamTitle: string;
};

/** V111 (FR-111-24): an unfinished plan of the plan builder, without its content. */
export type PlanDraftSummary = {
  dreamId: number;
  dreamTitle: string;
  currentDream: boolean;
  stage: string;
  newItems: number;
  updatedAt: string;
  /** V113 (FR-113-02): the day the draft goes. */
  expiresAt: string;
};

/** V102.1: the highest hidden record above, or the record itself. */
export type HiddenBy = {
  kind: PlanRecordKind;
  id: number;
  code: string;
  title: string;
};

export type PlanRecordKind = 'VISION_AREA' | 'DREAM' | 'GOAL' | 'STEP' | 'TASK';

export type VisibilityResult = {
  hidden: boolean;
  hiddenBy?: HiddenBy | null;
  dreams: number;
  goals: number;
  steps: number;
  tasks: number;
};
