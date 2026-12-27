import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { km } from './km';
import { interfaceText } from './khmerV71.test';

// NFR-113-06: every text the interface shows in the files V113 changed has a Khmer entry (drafts, with a review file).
const FILES = [
  'components/ai/aiState.ts', 'components/ai/AiStateLine.tsx', 'components/ai/AiStatusNotice.tsx', 'components/ai/AiPlanAssistant.tsx',
  'components/ai/AiStartAssistant.tsx', 'components/ai/DreamCoachChat.tsx', 'components/ai/DreamCoachLauncher.tsx',
  'components/ai/plan-assistant/PlanAssistant.tsx', 'components/ai/page-assistant/PageAssistant.tsx',
  'components/plan-builder/BuilderNav.tsx', 'components/plan-builder/ClarifyStage.tsx', 'components/plan-builder/GapSheet.tsx',
  'components/plan-builder/GoalsStage.tsx', 'components/plan-builder/NewContactsOutreach.tsx', 'components/plan-builder/ReviewStage.tsx',
  'components/plan-builder/StepsStage.tsx', 'components/plan-builder/TasksStage.tsx',
  'components/streamline/GroundSuggestions.tsx', 'components/streamline/RepeatingTasksCard.tsx', 'components/streamline/StreamlineAiPicks.tsx',
  'components/streamline/StreamlineRecentChanges.tsx', 'components/streamline/StreamlineStart.tsx',
  'components/streamline/StreamlineSuggestionsPanel.tsx', 'components/dashboard/StreamlineCard.tsx',
  'pages/BuildMyPlanPage.tsx', 'pages/DreamCoachPage.tsx', 'pages/DreamCoachStartPage.tsx', 'pages/DreamsPage.tsx', 'pages/PlanBuilderPage.tsx',
  'pages/PlanPage.tsx', 'pages/StreamlineListPage.tsx', 'pages/StreamlineReviewPage.tsx',
];

describe('V113 Khmer entries (NFR-113-06)', () => {
  it.each(FILES)('%s has a Khmer entry for every string', (file) => {
    const missing = interfaceText(readFileSync(resolve(__dirname, '..', file), 'utf8')).filter((text) => !(text in km));
    expect(missing).toEqual([]);
  });
});
