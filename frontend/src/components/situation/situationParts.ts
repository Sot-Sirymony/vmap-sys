import { tr } from '../../i18n/translate';
import type { Currency, SituationEffect, SituationEntry, SituationEntryKind, SituationField, SituationFieldType, SituationPart } from '../../types/situation';

type PartText = { title: string; hint: string; kinds: SituationEntryKind[] };

export const PARTS: Record<SituationPart, PartText> = {
  WORK: { title: tr('Work'), hint: tr('What you do now, and what you did before.'), kinds: ['EARLIER_ROLE'] },
  BACKGROUND: { title: tr('Background'), hint: tr('Where you come from, and what you have learned.'), kinds: ['EDUCATION', 'CERTIFICATE', 'LANGUAGE'] },
  SKILLS: { title: tr('Skills'), hint: tr('What you can do. An example makes a skill easier to trust.'), kinds: ['SKILL'] },
  RESOURCES: { title: tr('Resources'), hint: tr('The time, tools and people you can use, and what holds you back.'), kinds: ['PERSON'] },
};

type KindText = { list: string; name: string; details: string; add: string; dates: boolean };

export const KINDS: Record<SituationEntryKind, KindText> = {
  EARLIER_ROLE: { list: tr('Earlier roles'), name: tr('Role'), details: tr('Organisation and main work'), add: tr('Add an earlier role'), dates: true },
  EDUCATION: { list: tr('Education'), name: tr('Study'), details: tr('School and result'), add: tr('Add a study'), dates: true },
  CERTIFICATE: { list: tr('Certificates'), name: tr('Certificate'), details: tr('Given by'), add: tr('Add a certificate'), dates: true },
  LANGUAGE: { list: tr('Languages'), name: tr('Language'), details: tr('How well'), add: tr('Add a language'), dates: false },
  SKILL: { list: tr('Skills'), name: tr('Skill'), details: tr('One example (optional)'), add: tr('Add a skill'), dates: false },
  PERSON: { list: tr('People who could help'), name: tr('Name'), details: tr('What they could help with'), add: tr('Add a person'), dates: false },
};

export const FIELD_TYPES: Record<SituationFieldType, string> = {
  TEXT: tr('Text'), NUMBER: tr('Number'), MONEY: tr('Money'), DATE: tr('Date'), YES_NO: tr('Yes or no'),
};

export const EFFECTS: Record<SituationEffect, string> = {
  HELPS: tr('It helps'), LIMITS: tr('It limits'), INFO: tr('Just information'),
};

/** D-134-5: their codes are the same in both languages. */
export const CURRENCIES: Currency[] = ['USD', 'KHR'];

export const MAX_FIELDS = 10;

export const blankEntry = (kind: SituationEntryKind): SituationEntry => ({
  id: null, kind, title: '', details: null, startDate: null, endDate: null, evidence: null, source: 'TYPED', partnerId: null, helperId: null,
});

export const blankField = (): SituationField => ({
  id: null, name: '', type: 'TEXT', value: '', currency: null, effect: 'INFO', noAi: false, keepPrivate: false,
});

/** A row nobody typed in is left out of the save instead of being refused. */
export const hasText = (entry: SituationEntry) => Boolean(entry.title.trim() || entry.details?.trim());
