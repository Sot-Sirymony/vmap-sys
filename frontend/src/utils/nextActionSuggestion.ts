import { tr } from '../i18n/translate';
import type { Obstacle, ObstacleType, Partner } from '../types/vision';
import { localDateIso, personNow } from './localDate';

/** A suggested next action: a first title and due date the user can edit or discard (FR-06). */
export type NextActionSuggestion = { title: string; dueDate: string };

const MAX_TITLE = 220;

function inDays(days: number, from = personNow()): string {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return localDateIso(date);
}

function clip(text: string): string {
  return text.length > MAX_TITLE ? text.slice(0, MAX_TITLE) : text;
}

/**
 * V44 (FR-10 to FR-13): rule-based templates by obstacle type, with a default
 * due date. FR-10 to FR-13 are the BRD's; the other five types follow the same
 * pattern. A Solution the user already wrote wins, since it is their own plan.
 */
const OBSTACLE_TEMPLATES: Record<ObstacleType, { title: (subject: string, goal: string) => string; days: number }> = {
  KNOWLEDGE: { title: (subject) => tr('Find out how to {subject}', { subject }), days: 3 },
  SKILL: { title: (subject) => tr('Book one session to learn {subject}', { subject }), days: 7 },
  TIME: { title: (_subject, goal) => tr('Block 30 minutes in your calendar for {goal}', { goal }), days: 2 },
  MONEY: { title: (subject) => tr('Price {subject} and add it to the budget', { subject }), days: 7 },
  MOTIVATION: { title: (_subject, goal) => tr('Ask someone to check in on {goal} this week', { goal }), days: 3 },
  PARTNER: { title: (subject) => tr('Talk it through: {subject}', { subject }), days: 3 },
  SYSTEM: { title: (subject) => tr('Fix the set-up: {subject}', { subject }), days: 3 },
  DECISION: { title: (subject) => tr('Decide: {subject}', { subject }), days: 2 },
  OTHER: { title: (subject) => tr('Remove: {subject}', { subject }), days: 3 },
};

/** FR-10 to FR-13: the suggestion for an obstacle; {@code goal} is the goal's title when known. */
export function suggestForObstacle(obstacle: Obstacle, goal?: string | null, today = personNow()): NextActionSuggestion {
  const template = OBSTACLE_TEMPLATES[obstacle.obstacleType] ?? OBSTACLE_TEMPLATES.OTHER;
  const own = obstacle.solution?.trim() || obstacle.conflictNextAction?.trim();
  const subject = obstacle.title.trim();
  return {
    title: clip(own || template.title(subject.charAt(0).toLowerCase() + subject.slice(1), goal?.trim() || subject)),
    dueDate: inDays(template.days, today),
  };
}

/**
 * FR-14, FR-15: the suggestion for a partner by stage. A partner still To
 * contact gets "Contact {name} about {goal}" in 2 days; Contacted or Waiting
 * gets "Follow up with {name}" in 3 days; anyone else "Work with {name}" in a week.
 */
export function suggestForPartner(partner: Partner, goal?: string | null, today = personNow()): NextActionSuggestion {
  if (partner.status === 'TO_CONTACT') {
    return {
      title: clip(goal ? tr('Contact {name} about {goal}', { name: partner.name, goal }) : tr('Contact {name}', { name: partner.name })),
      dueDate: inDays(2, today),
    };
  }
  if (partner.status === 'CONTACTED' || partner.status === 'IN_TALKS' || partner.status === 'WAITING') {
    return { title: clip(tr('Follow up with {name}', { name: partner.name })), dueDate: inDays(3, today) };
  }
  return { title: clip(tr('Work with {name}', { name: partner.name })), dueDate: inDays(7, today) };
}

/** FR-15, FR-16: a follow-up date still ahead, else three days from today. */
export function followUpDueDate(date?: string | null, today = personNow()): string {
  const todayIso = inDays(0, today);
  return date && date > todayIso ? date : inDays(3, today);
}
