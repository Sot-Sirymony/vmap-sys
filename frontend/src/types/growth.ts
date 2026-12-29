/** V66 (BRD 66.0.0): the personal growth tools. Mirrors backend GrowthResponses / GrowthRequests. */
import type { ChainScoreKey, WorkStatus } from './vision';

export type ProverbLine = {
  verse: number;
  text: string;
  /** V137: the Khmer words, and the verses they cover when the Khmer version joins several. */
  textKm?: string;
  kmFrom?: number;
  kmTo?: number;
};

/** V137: the Khmer version on the server; absent until its text is loaded. */
export type KhmerProverbs = { version: string; notice: string; verseOfDay?: ProverbLine | null };

export type StepRef = {
  id: number;
  code: string;
  title: string;
  goalTitle: string;
  status: string;
  plannedWeek?: string | null;
};

/** V69 (DC-FR-05, D-69-9): today's Next dream step; step is null without a current dream or an open step. */
export type NextDreamStep = {
  date: string;
  dreamId?: number | null;
  dreamTitle?: string | null;
  step?: StepRef | null;
  goalTitle?: string | null;
  plannedThisWeek: boolean;
  chosen: boolean;
  openSteps: StepRef[];
  hasSteps: boolean;
};

export type DailyEntryView = {
  readDone: boolean;
  actionText?: string | null;
  topStep?: StepRef | null;
  stepDone: boolean;
  minutes?: number | null;
  applied?: Applied | null;
  lesson?: string | null;
  routineSeconds: number;
  /** V67 GW-FR-09. */
  whatHappened?: string | null;
};

/** V67 GW-FR-01: a chapter a short month skips, offered on its last day. */
export type ExtraChapter = { chapter: number; lines: ProverbLine[] };

export type Applied = 'YES' | 'PARTLY' | 'NO';

export type Verse = {
  id: number;
  reference: string;
  ownWords: string;
  visionAreaId?: number | null;
  visionAreaName?: string | null;
  whyMatters?: string | null;
  ofTheDay: boolean;
  verseDate: string;
  createdAt?: string;
  /** V67 D-67-2: where it is in Proverbs and its WEB text; null for a typed reference. */
  chapter?: number | null;
  verseNumber?: number | null;
  verseText?: string | null;
  /** V136: the fingerprint of the English now, and the kept Khmer translation. */
  source?: string;
  translation?: VerseTranslation | null;
  /** V107 (FR-107-02). */
  archived?: boolean;
};

/** V136 (FR-136-10): a kept Khmer translation. */
export type VerseTranslation = {
  verseText?: string | null;
  ownWords?: string | null;
  whyMatters?: string | null;
  edited: boolean;
  outOfDate: boolean;
  source: string;
};

export type VersePart = 'verseText' | 'ownWords' | 'whyMatters';
export type VerseAssistAction = 'TRANSLATE' | 'SIMPLER' | 'FORMAL' | 'ANOTHER' | 'EXPLAIN';

/** V136: a draft, an explanation or the crisis message. Nothing of it is saved. */
export type VerseAssist = {
  verseText?: string | null;
  ownWords?: string | null;
  whyMatters?: string | null;
  explanation?: string | null;
  crisisReply?: string | null;
  alreadyKhmer: VersePart[];
  source: string;
};

export type VerseRequest = {
  reference: string;
  ownWords: string;
  visionAreaId?: number | null;
  whyMatters?: string | null;
  ofTheDay: boolean;
  verseDate?: string | null;
  /** V67 GW-FR-02: both set to link the verse to its text, both null for a typed reference. */
  chapter?: number | null;
  verseNumber?: number | null;
};

export type DailyLog = {
  date: string;
  today: string;
  timeZone: string;
  timeZoneSaved: boolean;
  chapter: number;
  chapterText: ProverbLine[];
  entry?: DailyEntryView | null;
  verseOfDay?: Verse | null;
  suggestedStep?: StepRef | null;
  /** V69 (D-69-9): false when the suggestion is not planned for this week. */
  suggestedPlanned?: boolean;
  currentDreamId?: number | null;
  currentDreamTitle?: string | null;
  read: boolean;
  captured: boolean;
  planned: boolean;
  reflected: boolean;
  complete: boolean;
  streak: number;
  /** V67 GW-FR-01. */
  extraReading?: ExtraChapter[];
  /** V137 (FR-137-01). */
  khmer?: KhmerProverbs;
};

export type DailyEntryRequest = {
  readDone?: boolean;
  actionText?: string;
  topStepId?: number;
  stepDone?: boolean;
  minutes?: number;
  applied?: Applied;
  lesson?: string;
  addRoutineSeconds?: number;
  whatHappened?: string;
};

export type TopItem = {
  kind: 'STEP' | 'TASK';
  id: number;
  code: string;
  title: string;
  status: string;
  position: number;
  rightThing?: boolean | null;
  quality?: number | null;
  finished?: boolean | null;
};

export type TopThree = {
  date: string;
  items: TopItem[];
  weekStart: string;
  taskDiligencePercent?: number | null;
  rightThingCount: number;
  rightThingFinished: number;
};

export type FocusScoreRequest = {
  kind: 'STEP' | 'TASK';
  itemId: number;
  rightThing?: boolean | null;
  quality?: number | null;
  finished?: boolean | null;
};

export type ProfileBand = 'ACHIEVER' | 'PURSUER' | 'DRIFTER';
export type ProfileTake = { id: number; takenOn: string; answers: number[]; total: number; band: ProfileBand };
export type ProfileAssessment = { takes: ProfileTake[]; nextRetakeOn?: string | null; canTake: boolean };

export type ChainScore = { chainKey: ChainScoreKey; number: number; score: number };
export type ChainFullTake = { id: number; takenOn: string; answers: number[]; scores: ChainScore[]; focusChain: ChainScoreKey };
export type ChainFullCheck = {
  takes: ChainFullTake[];
  nextRetakeOn?: string | null;
  canTake: boolean;
  /** V69 (D-69-2): the Admin's help lines, shown at a hard result. */
  helpLines?: string | null;
};

export type ChainPlanStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';
export type ChainPlan = {
  id?: number | null;
  chainKey: ChainScoreKey;
  number: number;
  focus: boolean;
  score?: number | null;
  limitingBelief?: string | null;
  counterStatement?: string | null;
  weekAction?: string | null;
  status: ChainPlanStatus;
  innerBlockers: { id: number; blocker: string; status: string }[];
  /** V69 (DC-FR-04): this week's action row, last week's text while this week has none, and the weeks before. */
  weekStart?: string;
  weekActionId?: number | null;
  /** V69 (DC-FR-01): every full check score of this barrier, oldest first. */
  scoreHistory?: number[];
  weekActionDone?: boolean;
  lastWeekAction?: string | null;
  earlierWeeks?: { id: number; weekStart: string; actionText: string; done: boolean }[];
};
export type ChainPlanRequest = {
  limitingBelief?: string | null;
  counterStatement?: string | null;
  weekAction?: string | null;
  status: ChainPlanStatus;
};

export type GapType = 'SKILL' | 'RESOURCE';
export type GoalGap = {
  id: number;
  goalId: number;
  gapType: GapType;
  description: string;
  source?: string | null;
  sourceNeeded: boolean;
  createdAt?: string;
  /** V68 GM-FR-09: one source (partner, helper or text), the resource type, and when it was closed. */
  partnerId?: number | null;
  partnerName?: string | null;
  helperId?: number | null;
  helperName?: string | null;
  resourceType?: ResourceType | null;
  closedAt?: string | null;
};
export type ResourceType = 'MONEY' | 'TIME' | 'EQUIPMENT' | 'CONTACTS' | 'OTHER';
export type GoalGapRequest = {
  goalId: number;
  gapType: GapType;
  description: string;
  source?: string | null;
  partnerId?: number | null;
  helperId?: number | null;
  resourceType?: ResourceType | '' | null;
};

/** V68 GM-FR-07, GM-FR-08. */
export type PartnerStageKey = 'IDENTIFIED' | 'CONTACTED' | 'IN_TALKS' | 'AGREED' | 'DECLINED';
export type StageChange = { partnerId: number; partnerName: string; fromStage: PartnerStageKey; toStage: PartnerStageKey; changedAt: string };
export type StageHistory = { changes: StageChange[]; since?: string | null };

export type Setback = {
  id: number;
  goalId?: number | null;
  goalTitle?: string | null;
  entryDate: string;
  whatHappened: string;
  result?: string | null;
  causes?: string | null;
  lesson?: string | null;
  nextTry?: string | null;
  status: 'OPEN' | 'COMPLETE';
  archived?: boolean;
};
export type SetbackRequest = Omit<Setback, 'id' | 'goalTitle' | 'entryDate' | 'archived'> & { entryDate?: string | null };

export type CriticismEntry = {
  id: number;
  entryDate: string;
  source: string;
  whatSaid: string;
  usefulPart?: string | null;
  changePlanned?: string | null;
  /** The day the planned change was made; empty while it is not. */
  changeMadeOn?: string | null;
  archived?: boolean;
};
export type CriticismRequest = Omit<CriticismEntry, 'id' | 'entryDate' | 'changeMadeOn' | 'archived'> & { entryDate?: string | null };

export type CharacterEntry = {
  id: number;
  entryDate: string;
  quality: string;
  situation: string;
  whatIDid?: string | null;
  result?: string | null;
  archived?: boolean;
};
export type CharacterRequest = Omit<CharacterEntry, 'id' | 'entryDate' | 'archived'> & { entryDate?: string | null };

export type RelationshipEntry = {
  id: number;
  entryDate: string;
  person: string;
  whatHappened: string;
  listenedFirst: boolean;
  answeredGently: boolean;
  admittedPart: boolean;
  didGood: boolean;
  status: 'OPEN' | 'RESOLVED';
  /** V67 GW-FR-08. */
  outcome?: string | null;
  archived?: boolean;
};
export type RelationshipRequest = Omit<RelationshipEntry, 'id' | 'entryDate' | 'archived'> & { entryDate?: string | null };

export type PassionCheckView = { id: number; weekStart: string; dreamId?: number | null; energy: number; whyMatters?: string | null };
export type PassionCheck = {
  weekStart: string;
  thisWeek?: PassionCheckView | null;
  history: PassionCheckView[];
  revisitPrompt: boolean;
  currentDreamId?: number | null;
  currentDreamTitle?: string | null;
  currentDreamWhy?: string | null;
};

export type NamedItem = { id: number; title: string };
export type Engines = {
  productivity: boolean;
  partnering: boolean;
  persuasion: boolean;
  persistence: boolean;
  time: boolean;
  used: number;
  /** V69 (D-69-8): how many engines are counted. */
  total: number;
};

/** V69 (DC-FR-07): one barrier's first and latest full check scores. */
export type ChainLine = { chainKey: ChainScoreKey; number: number; first: number; latest: number; focus: boolean };

export type WeeklySummary = {
  weekStart: string;
  weekEnd: string;
  sundayOpen: boolean;
  daysComplete: number;
  versesSaved: number;
  taskDiligencePercent?: number | null;
  stepsPlanned: number;
  stepsDone: number;
  stepsDonePercent?: number | null;
  minutesOnDream: number;
  sessionsDone: number;
  partnerUpdates: number;
  requests: number;
  attempts: number;
  criticismEntries: number;
  characterEntries: number;
  openConflicts: number;
  openSetbacks: number;
  engines: Engines;
  passionEnergy?: number | null;
  stepsWithoutBackup: NamedItem[];
  gapsWithoutSource: NamedItem[];
  verses: Verse[];
  /** V67 GW-FR-10: the streak on Sunday, or today for the current week. */
  streak?: number;
  currentWeek?: boolean;
  openConflictList?: OpenConflict[];
  /** V68 GM-FR-05, GM-FR-08. */
  tasksPlanned?: number;
  tasksDone?: number;
  tasksDonePercent?: number | null;
  stageChanges?: StageChange[];
  /** V69 (DC-FR-07, DC-FR-08). */
  chains?: ChainLine[];
  chainActionsDone?: number;
  chainActionsCount?: number;
  criticismChangesMade?: number;
};

export type OpenConflict = { id: number; person: string; entryDate: string; daysOpen: number };

/** V67 GW-FR-11, GW-FR-16. */
export type VisionCheck = {
  dreamId?: number | null;
  dreamTitle?: string | null;
  description?: string | null;
  successDefinition?: string | null;
  targetDate?: string | null;
  stillFits?: boolean | null;
  checkedOn?: string | null;
  nextMonthFocus?: string | null;
  open: boolean;
  opensOn: string;
};

export type MonthlySummary = {
  month: string;
  versesByLifeArea: { visionAreaId?: number | null; name?: string | null; count: number }[];
  taskDiligencePercent?: number | null;
  stepsDone: number;
  completeDays: number;
  profileRetakeOn?: string | null;
  profileRetakeDue: boolean;
  chainRetakeOn?: string | null;
  chainRetakeDue: boolean;
  goalUpdates: { id: number; title: string; status: string; progressPercent?: number | null }[];
  visionCheck?: VisionCheck | null;
  /** V69 (DC-FR-09). */
  enginesThisMonth?: Engines;
};

export type LaunchStageKey = 'LAUNCH_PAD' | 'LIFT_OFF' | 'CLIMB' | 'NEAR_ORBIT' | 'ORBIT';
export type LaunchStage = { stage: LaunchStageKey; goalsDone: number; goalsTotal: number; percent: number };
export type Measure = { key: string; value?: number | null; target?: number | null };

export type GrowthDashboard = {
  currentDreamId?: number | null;
  currentDreamTitle?: string | null;
  launchStage: LaunchStage;
  thisWeek: WeeklySummary;
  streak: number;
  wisdom: Measure[];
  mentoring: Measure[];
  dreamConversion: Measure[];
  profileBand?: ProfileBand | null;
  focusChain?: ChainScoreKey | null;
  weeks: { weekStart: string; taskDiligencePercent?: number | null; stepsDonePercent?: number | null; completeDays?: number; tasksDonePercent?: number | null }[];
  /** V67 GW-FR-12. */
  longestStreak?: number;
};

/** V67 GW-FR-15. */
export type GrowthSettings = { hideWisdom: boolean };

/** V67 GW-FR-14: anonymous figures only. */
export type GrowthMetric = {
  key: string;
  value?: number | null;
  unit: 'PERCENT' | 'MINUTES' | 'COUNT' | 'POINTS';
  /** Null for a figure that is only watched (V68 profileImproves). */
  target?: number | null;
  atMost: boolean;
  met?: boolean | null;
  tooFew: boolean;
  base: number;
};
export type GrowthMetricsReport = {
  month: string;
  updatedAt: string;
  activeUsers: number;
  sections: { key: string; metrics: GrowthMetric[] }[];
  /** V68 BO-3: users who signed up before this date are left out of Partner agreed. */
  stageHistorySince?: string | null;
  /** V87 (FR-87-32): one row for each week and channel; null means too few users. */
  reminders?: ReminderWeek[];
};

export type ReminderWeek = {
  week: string;
  channel: 'EMAIL' | 'PUSH';
  sent?: number | null;
  used?: number | null;
  cameBack?: number | null;
  turnedOff?: number | null;
  /** V118 (BO-118-5): people who chose fewer kinds, or a pause. */
  less?: number | null;
  paused?: number | null;
};

export type SetupItem = { key: string; done: boolean; link: string };
export type SetupChecklist = { items: SetupItem[]; done: number };

export type StepPathRequest = {
  backupPath?: string;
  switchTrigger?: string;
  activePath?: '' | 'MAIN' | 'BACKUP';
  plannedWeek?: string;
};

/** V107 (FR-107-28): where the person is on the path; a part without content is null or 0. */
export type WhereIAm = {
  nextLesson?: { number: number; title: string } | null;
  weekAction?: { text: string; done: boolean } | null;
  setbacksWithoutNextTry: number;
  changesNotMade: number;
  readyAgain?: { check: 'FULL' | 'PROFILE'; since: string } | null;
};

/** V107 (FR-107-11, FR-107-14): the entries that can lead to a task, and that task as it is now. */
export type EntryTaskKind = 'SETBACK' | 'CRITICISM' | 'WEEK_ACTION' | 'FEAR';
export type EntryTask = { entryId: number; taskId: number; title: string; status: WorkStatus; dueDate?: string | null; archived: boolean };

/** V107 (FR-107-08): who can read the person's private entries at this moment. */
export type EntryPrivacy = {
  coachName?: string | null;
  coachReadsJournals: boolean;
  dreamCoachReadsJournals: boolean;
  assistantReadsPlan: boolean;
  assistantReadsReflections: boolean;
  assistantReadsCriticism: boolean;
  planApps: string[];
  reflectionApps: string[];
  criticismApps: string[];
};
