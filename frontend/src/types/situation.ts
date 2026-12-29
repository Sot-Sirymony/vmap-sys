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
