import type { Relevance, SituationLevel, StrengthKind } from './vision';

/** V134 (FR-134-01 to 07): My situation, what a person has today. */
export type SituationPart = 'WORK' | 'BACKGROUND' | 'SKILLS' | 'RESOURCES';
export type SituationEntryKind = 'EARLIER_ROLE' | 'EDUCATION' | 'CERTIFICATE' | 'LANGUAGE' | 'SKILL' | 'PERSON';
export type SituationSource = 'TYPED' | 'RESUME' | 'COVER_LETTER';
export type SituationFieldType = 'TEXT' | 'NUMBER' | 'MONEY' | 'DATE' | 'YES_NO';
export type SituationEffect = 'HELPS' | 'LIMITS' | 'INFO';
export type Currency = 'USD' | 'KHR';

export type SituationEntry = {
  id: number | null;
  kind: SituationEntryKind;
  title: string;
  details: string | null;
  startDate: string | null;
  endDate: string | null;
  evidence: string | null;
  source: SituationSource;
  partnerId: number | null;
  helperId: number | null;
};

export type SituationField = {
  id: number | null;
  name: string;
  type: SituationFieldType;
  value: string;
  currency: Currency | null;
  effect: SituationEffect;
  noAi: boolean;
  keepPrivate: boolean;
};

/** The fields of the parts that are not rows. */
export type SituationTexts = {
  roleTitle: string | null;
  organisation: string | null;
  roleSince: string | null;
  duties: string | null;
  background: string | null;
  tools: string | null;
  limits: string | null;
  hoursPerWeek: number | null;
};

export type CurrentSituation = SituationTexts & {
  started: boolean;
  entries: SituationEntry[];
  fields: SituationField[];
  noAiParts: SituationPart[];
  privateParts: SituationPart[];
  checkedAt: string | null;
  checkDue: boolean;
};

export type SituationPartRequest = Partial<SituationTexts> & { entries: SituationEntry[]; noAi: boolean; keepPrivate: boolean };

/** V134 (FR-134-09 to 15): the kept documents, and what AI finds in their text. */
export type SituationFileKind = 'RESUME' | 'COVER_LETTER';

export type SituationFile = {
  id: number;
  kind: SituationFileKind;
  fileName: string;
  type: 'DOCX' | 'PDF';
  sizeBytes: number;
  latest: boolean;
  uploadedAt: string;
};

/** The text that would be sent, without emails, phone numbers and web addresses. */
export type SituationText = { text: string; shortened: boolean };

export type SituationFact = {
  kind: SituationEntryKind | 'CURRENT_ROLE' | 'BACKGROUND';
  title: string;
  organisation: string | null;
  details: string | null;
  startDate: string | null;
  endDate: string | null;
  evidence: string;
};

/** V134 (FR-134-17): one thing a dream asks for. Without evidence nothing was found in what the person wrote. */
export type ComparisonLine = { asks: string; level: SituationLevel; evidence: string | null; reason: string | null;
  /** FR-134-33: the gap on the list that this shows as closed. */
  gapId?: number | null };

/** V134 (FR-134-34, FR-134-35): what a coach reads; it has no place for a file, an amount or a private part. */
export type CoachSituationItem = {
  id: number;
  kind: StrengthKind;
  description: string;
  evidence: string | null;
  relevance: Relevance;
  level: SituationLevel | null;
  topGap: boolean;
  covered: boolean;
  nextAction: string | null;
  nextActionDue: string | null;
};

export type CoachSituation = SituationTexts & {
  entries: Pick<SituationEntry, 'id' | 'kind' | 'title' | 'details' | 'startDate' | 'endDate'>[];
  fields: Pick<SituationField, 'id' | 'name' | 'type' | 'value'>[];
  dreams: { dreamId: number; title: string; items: CoachSituationItem[] }[];
  checkedAt: string | null;
};

export type SituationShare = { available: boolean; coachName: string | null; shared: boolean; sharedOn: string | null; preview: CoachSituation };
