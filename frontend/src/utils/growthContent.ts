import { tr } from '../i18n/translate';
import type { ChainScoreKey } from '../types/vision';
import type { LaunchStageKey, ProfileBand } from '../types/growth';
import type { PartnerStage, PartnerStatus } from '../types/vision';

/**
 * V66 (GS-FR-18): the profile assessment's ten statements, each scored 1 (not
 * like me) to 5 (very like me). Original wording, pending content review
 * (Q-66-1, R-66-3).
 */
export const PROFILE_STATEMENTS: readonly string[] = [
  'I can say in one sentence what I want my life to look like in five years.',
  'I write my goals down and look at them every week.',
  'I finish what I start, even when the first excitement has gone.',
  'I ask people who have done it before for advice.',
  'I plan tomorrow before tomorrow begins.',
  'A setback makes me change the plan, not drop the dream.',
  'I spend most of my time on what matters most, not on what is loudest.',
  'I learn something new for my goals every month.',
  'I keep the promises I make to myself.',
  'I can name the people who will help me reach my dream.',
];

/** BR-10: the three profiles. */
export const BAND_LABELS: Record<ProfileBand, string> = {
  ACHIEVER: 'Achiever',
  PURSUER: 'Pursuer',
  DRIFTER: 'Drifter',
};

export const BAND_HINTS: Record<ProfileBand, string> = {
  ACHIEVER: 'You already act on a clear plan. Keep your daily rhythm and stretch one goal.',
  PURSUER: 'You are moving. A clearer plan and one helper will speed you up.',
  DRIFTER: 'Start small: one clear dream, one goal, one step this week.',
};

/**
 * V66 (D-66-4, GS-FR-24): the full chain check, three statements per chain in
 * the method's order (utils/chains.ts), scored 1 (not true of me) to 10 (very
 * true of me). A high score means the chain holds you back more. Original
 * wording, pending content review (Q-66-1).
 */
export const FULL_CHECK_STATEMENTS: readonly { chain: ChainScoreKey; text: string }[] = [
  { chain: 'settlingScore', text: 'I accept "good enough" when I know I could do better.' },
  { chain: 'settlingScore', text: 'I talk myself out of bigger plans because the current ones feel safe.' },
  { chain: 'settlingScore', text: 'I expect about the same results next year as this year.' },
  { chain: 'fearScore', text: 'I put off trying something because it might not work.' },
  { chain: 'fearScore', text: 'I prepare for a long time so that I do not have to start.' },
  { chain: 'fearScore', text: 'A past failure still decides what I am willing to try.' },
  { chain: 'criticismScore', text: 'What others might say stops me from acting.' },
  { chain: 'criticismScore', text: 'I keep my plans quiet so nobody can judge them.' },
  { chain: 'criticismScore', text: 'A critical comment stays with me for days.' },
  { chain: 'prioritiesScore', text: 'Urgent small things fill my day before the important work.' },
  { chain: 'prioritiesScore', text: 'I say yes to requests that pull me away from my dream.' },
  { chain: 'prioritiesScore', text: 'At the end of a week I cannot name what moved my dream forward.' },
  { chain: 'persistenceScore', text: 'When progress is slow, I lose interest.' },
  { chain: 'persistenceScore', text: 'I start new plans more often than I finish old ones.' },
  { chain: 'persistenceScore', text: 'One bad week makes me want to quit.' },
  { chain: 'visionScore', text: 'I find it hard to describe exactly what I want.' },
  { chain: 'visionScore', text: 'My dream changes depending on my mood.' },
  { chain: 'visionScore', text: 'I do not know when I want to reach my dream.' },
];

/** BR-09. */
export const LAUNCH_STAGE_LABELS: Record<LaunchStageKey, string> = {
  LAUNCH_PAD: 'Launch pad',
  LIFT_OFF: 'Lift-off',
  CLIMB: 'Climb',
  NEAR_ORBIT: 'Near orbit',
  ORBIT: 'Orbit',
};

/** D-66-5: the five stages shown over the stored statuses. */
export const PARTNER_STAGE_LABELS: Record<PartnerStage, string> = {
  IDENTIFIED: 'Identified',
  CONTACTED: 'Contacted',
  IN_TALKS: 'In talks',
  AGREED: 'Agreed',
  DECLINED: 'Declined',
};

export function partnerStage(status: PartnerStatus): PartnerStage {
  switch (status) {
    case 'TO_CONTACT':
      return 'IDENTIFIED';
    case 'CONTACTED':
      return 'CONTACTED';
    case 'IN_TALKS':
    case 'WAITING':
      return 'IN_TALKS';
    case 'DECLINED':
      return 'DECLINED';
    default:
      return 'AGREED';
  }
}

/** V109 (FR-109-25): the status each stage is stored as, when a stage is chosen. */
export const STAGE_STATUS: Record<PartnerStage, PartnerStatus> = {
  IDENTIFIED: 'TO_CONTACT', CONTACTED: 'CONTACTED', IN_TALKS: 'IN_TALKS', AGREED: 'AGREED', DECLINED: 'DECLINED',
};

/** V109 (FR-109-26): the finer statuses, offered under their stage. Nobody must choose one. */
const FINER_LABELS: Partial<Record<PartnerStatus, string>> = {
  WAITING: 'Waiting for them', ACTIVE: 'Active now', COMPLETED: 'Completed',
};

/** The choices of a stage in the order shown: each stage, then its finer statuses. */
const STAGE_CHOICES: PartnerStatus[] = ['TO_CONTACT', 'CONTACTED', 'IN_TALKS', 'WAITING', 'AGREED', 'ACTIVE', 'COMPLETED', 'DECLINED'];

/** V109: a status as the person reads it: its stage, with the finer status beside it. */
export function stageWords(status: PartnerStatus): string {
  const stage = tr(PARTNER_STAGE_LABELS[partnerStage(status)]);
  const finer = FINER_LABELS[status];
  return finer ? `${stage} · ${tr(finer)}` : stage;
}

/** One choice per stored status, so that choosing what is shown changes nothing (FR-109-27). */
export function stageChoices(): Record<PartnerStatus, string> {
  return Object.fromEntries(STAGE_CHOICES.map((status) => [status, stageWords(status)])) as Record<PartnerStatus, string>;
}

/** The Monday of the week a date (YYYY-MM-DD) falls in. */
export function mondayOf(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}
