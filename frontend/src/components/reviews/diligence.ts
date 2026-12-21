import { tr } from '../../i18n/translate';

// FR-16.1 / FR-53: original wording; answered all-or-none (enforced here and
// server-side). FR-53 widened the checklist from five checks to ten,
// covering execution quality alongside the original planning-quality ones.
export const DILIGENCE_QUESTIONS = [
  { key: 'diligenceClearVision', label: tr('My vision for this area is still clear and specific') },
  { key: 'diligenceWorkedPlan', label: tr('I worked from a plan instead of just reacting') },
  { key: 'diligenceUsedLeverage', label: tr('I used tools or partners where they beat solo effort') },
  { key: 'diligencePriorityFirst', label: tr('The highest-priority work got my best hours') },
  { key: 'diligenceSmarterRoute', label: tr('Nothing I am doing the hard way has an obvious smarter route') },
  { key: 'diligenceRightlyPlanned', label: tr('I planned this properly before starting, with input where I needed it') },
  { key: 'diligenceRightlyPerformed', label: tr('I did the work to a standard I would stand behind') },
  { key: 'diligenceExpeditious', label: tr('I moved on this promptly rather than letting it sit') },
  { key: 'diligenceEfficient', label: tr('I used my time and tools well, without waste') },
  { key: 'diligenceQualityOutcome', label: 'The result is actually solid, not just finished' },
] as const;

export type DiligenceKey = (typeof DILIGENCE_QUESTIONS)[number]['key'];

export const EMPTY_DILIGENCE: Record<DiligenceKey, boolean | null> = {
  diligenceClearVision: null,
  diligenceWorkedPlan: null,
  diligenceUsedLeverage: null,
  diligencePriorityFirst: null,
  diligenceSmarterRoute: null,
  diligenceRightlyPlanned: null,
  diligenceRightlyPerformed: null,
  diligenceExpeditious: null,
  diligenceEfficient: null,
  diligenceQualityOutcome: null,
};
