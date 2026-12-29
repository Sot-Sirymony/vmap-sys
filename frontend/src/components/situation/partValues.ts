import type { CurrentSituation, SituationFact, SituationFileKind, SituationPart, SituationPartRequest, SituationTexts } from '../../types/situation';
import { PARTS, blankEntry } from './situationParts';

const TEXTS: Record<SituationPart, (keyof SituationTexts)[]> = {
  WORK: ['roleTitle', 'organisation', 'roleSince', 'duties'],
  BACKGROUND: ['background'],
  SKILLS: [],
  RESOURCES: ['hoursPerWeek', 'tools', 'limits'],
};

/** One part as it is saved, in the form its save takes. */
export function valuesOf(part: SituationPart, situation: CurrentSituation): SituationPartRequest {
  return {
    ...Object.fromEntries(TEXTS[part].map((key) => [key, situation[key]])),
    entries: situation.entries.filter((entry) => PARTS[part].kinds.includes(entry.kind)),
    noAi: situation.noAiParts.includes(part),
    keepPrivate: situation.privateParts.includes(part),
  };
}

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

/** The newly saved values, with everything that was typed since `start` still in place. */
export function keepTyped(start: SituationPartRequest, typed: SituationPartRequest, now: SituationPartRequest): SituationPartRequest {
  const merged = { ...now };
  for (const key of Object.keys(now) as (keyof SituationPartRequest)[]) {
    if (key !== 'entries' && !same(typed[key], start[key])) Object.assign(merged, { [key]: typed[key] });
  }
  if (!same(typed.entries, start.entries)) {
    const known = new Set(start.entries.map((entry) => entry.id));
    merged.entries = [...typed.entries, ...now.entries.filter((entry) => !known.has(entry.id))];
  }
  return merged;
}

/** Which part a fact belongs to. */
export function partOf(fact: SituationFact): SituationPart {
  if (fact.kind === 'CURRENT_ROLE') return 'WORK';
  if (fact.kind === 'BACKGROUND') return 'BACKGROUND';
  const kind = fact.kind;
  return (Object.keys(PARTS) as SituationPart[]).find((part) => PARTS[part].kinds.includes(kind)) ?? 'SKILLS';
}

/** What stands on the page now where the fact would go; empty for a new row. */
export function presentValue(fact: SituationFact, situation: CurrentSituation): string {
  if (fact.kind === 'CURRENT_ROLE') return [situation.roleTitle, situation.organisation].filter(Boolean).join(', ');
  return fact.kind === 'BACKGROUND' ? situation.background ?? '' : '';
}

/** FR-134-14: the part with the fact in it. A present text is never lost: a background is added below it. */
export function withFact(fact: SituationFact, from: SituationFileKind, situation: CurrentSituation): SituationPartRequest {
  const values = valuesOf(partOf(fact), situation);
  if (fact.kind === 'CURRENT_ROLE') {
    return {
      ...values, roleTitle: fact.title, organisation: fact.organisation ?? values.organisation,
      roleSince: fact.startDate ?? values.roleSince, duties: fact.details ?? values.duties,
    };
  }
  if (fact.kind === 'BACKGROUND') {
    return { ...values, background: [values.background, fact.title].filter(Boolean).join('\n').slice(0, 3000) };
  }
  return {
    ...values,
    entries: [...values.entries, {
      ...blankEntry(fact.kind), title: fact.title, details: [fact.organisation, fact.details].filter(Boolean).join('. ') || null,
      startDate: fact.startDate, endDate: fact.endDate, evidence: fact.evidence, source: from,
    }],
  };
}
