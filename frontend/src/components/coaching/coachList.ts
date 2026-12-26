import { tr } from '../../i18n/translate';
import type { CoachParticipant } from '../../types/vision';

/** V104 (FR-104-06): the reasons the list can be filtered by. QUIET is the 7 quiet days; the rest come from the server. */
export const REASON_OPTIONS = () => [
  { value: 'QUIET', label: tr('No change for 7 days or more') },
  { value: 'OVERDUE', label: tr('Items overdue') },
  { value: 'SLIPPING', label: tr('Steps overdue again') },
  { value: 'FEWER_FINISHED', label: tr('Finishing less') },
  { value: 'ATTITUDE', label: tr('Low or falling attitude') },
];

export const reasonCount = (participant: CoachParticipant) => (participant.atRisk ? 1 : 0) + participant.riskReasons.length;

/** FR-104-02: quiet for 7 days or more, or at least one risk reason. */
export const needsCoach = (participant: CoachParticipant) => reasonCount(participant) > 0;

function neverStartedText(participant: CoachParticipant) {
  if (participant.daysInactive === 0) return tr('Not started yet, joined today');
  return participant.daysInactive === 1
    ? tr('Not started yet, joined 1 day ago')
    : tr('Not started yet, joined {count} days ago', { count: participant.daysInactive });
}

/** FR-104-05: what is counted. Attitude check-ins are named only when the journals are shared. */
function quietText(participant: CoachParticipant) {
  if (participant.neverStarted) return neverStartedText(participant);
  const values = { count: participant.daysInactive };
  return participant.journalsShared
    ? tr('No change to steps or tasks, and no attitude check-in, for {count} days', values)
    : tr('No change to steps or tasks for {count} days', values);
}

/** Every reason in words, the same in the list and at the top of the participant's page (FR-104-12). */
export function reasonTexts(participant: CoachParticipant): string[] {
  return [...(participant.atRisk ? [quietText(participant)] : []), ...participant.riskReasons.map((reason) => tr(reason))];
}

/** The line about the last activity of somebody who is not quiet; the quiet ones have it as a reason. */
export function activityText(participant: CoachParticipant): string {
  if (participant.atRisk) return '';
  if (participant.neverStarted) return neverStartedText(participant);
  if (participant.daysInactive === 0) return tr('Active today');
  return participant.daysInactive === 1 ? tr('Last active 1 day ago') : tr('Last active {count} day(s) ago', { count: participant.daysInactive });
}

export function lastWroteText(participant: CoachParticipant, now = Date.now()): string {
  if (!participant.lastCommentAt) return tr('No comment yet');
  const days = Math.max(0, Math.floor((now - Date.parse(participant.lastCommentAt)) / 86_400_000));
  if (days === 0) return tr('You wrote today');
  return days === 1 ? tr('You wrote 1 day ago') : tr('You wrote {count} days ago', { count: days });
}

export type CoachListFilter = { search: string; cohort: string; reason: string };

export function filterParticipants(participants: CoachParticipant[], { search, cohort, reason }: CoachListFilter) {
  const words = search.trim().toLocaleLowerCase();
  return participants.filter((participant) =>
    (!words || participant.fullName.toLocaleLowerCase().includes(words))
    && (!cohort || String(participant.cohortId) === cohort)
    && (!reason || (reason === 'QUIET' ? participant.atRisk : participant.riskCodes.includes(reason))));
}

/** FR-104-01, FR-104-02: who needs the coach, most reasons then most quiet days first, and everyone else. */
export function groupParticipants(participants: CoachParticipant[]) {
  const byName = (a: CoachParticipant, b: CoachParticipant) => a.fullName.localeCompare(b.fullName);
  return {
    needsYou: participants.filter(needsCoach)
      .sort((a, b) => reasonCount(b) - reasonCount(a) || b.daysInactive - a.daysInactive || byName(a, b)),
    everyoneElse: participants.filter((participant) => !needsCoach(participant))
      .sort((a, b) => b.daysInactive - a.daysInactive || byName(a, b)),
  };
}

/** FR-104-14: the list a participant was opened from, carried with the history step so Previous and Next can follow it. */
export type CoachRound = { ids: number[]; search?: string; words?: string };

export function roundFrom(state: unknown): CoachRound | null {
  const round = (state as { round?: { ids?: unknown; search?: unknown; words?: unknown } } | null)?.round;
  const ids = round?.ids;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'number')) return null;
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  return { ids: ids as number[], search: text(round?.search), words: text(round?.words) };
}
