/** V66 (BRD 66.0.0): the personal growth tools. Mirrors backend GrowthResponses / GrowthRequests. */
import type { ChainScoreKey } from './vision';

export type ProverbLine = { verse: number; text: string };

export type StepRef = {
  id: number;
  code: string;
  title: string;
  goalTitle: string;
  status: string;
  plannedWeek?: string | null;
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
};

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
};

export type VerseRequest = {
  reference: string;
  ownWords: string;
  visionAreaId?: number | null;
  whyMatters?: string | null;
  ofTheDay: boolean;
  verseDate?: string | null;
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
  currentDreamId?: number | null;
  currentDreamTitle?: string | null;
  read: boolean;
  captured: boolean;
  planned: boolean;
  reflected: boolean;
  complete: boolean;
  streak: number;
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
export type ChainFullCheck = { takes: ChainFullTake[]; nextRetakeOn?: string | null; canTake: boolean };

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
};
export type GoalGapRequest = { goalId: number; gapType: GapType; description: string; source?: string | null };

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
};
export type SetbackRequest = Omit<Setback, 'id' | 'goalTitle' | 'entryDate'> & { entryDate?: string | null };

export type CriticismEntry = {
  id: number;
  entryDate: string;
  source: string;
  whatSaid: string;
  usefulPart?: string | null;
  changePlanned?: string | null;
};
export type CriticismRequest = Omit<CriticismEntry, 'id' | 'entryDate'> & { entryDate?: string | null };

export type CharacterEntry = {
  id: number;
  entryDate: string;
  quality: string;
  situation: string;
  whatIDid?: string | null;
  result?: string | null;
};
export type CharacterRequest = Omit<CharacterEntry, 'id' | 'entryDate'> & { entryDate?: string | null };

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
};
export type RelationshipRequest = Omit<RelationshipEntry, 'id' | 'entryDate'> & { entryDate?: string | null };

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
};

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
  weeks: { weekStart: string; taskDiligencePercent?: number | null; stepsDonePercent?: number | null }[];
};

export type SetupItem = { key: string; done: boolean; link: string };
export type SetupChecklist = { items: SetupItem[]; done: number };

export type StepPathRequest = {
  backupPath?: string;
  switchTrigger?: string;
  activePath?: '' | 'MAIN' | 'BACKUP';
  plannedWeek?: string;
};
