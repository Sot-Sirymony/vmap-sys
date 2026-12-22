import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { listAiConversations } from '../../api/aiApi';
import { tr } from '../../i18n/translate';
import type { AssistantFill } from '../../types/assistant';
import type { AiStatus } from '../../types/vision';
import { DreamCoachChat } from '../ai/DreamCoachChat';
import type { TopCandidate, TopChoice, WeeklyAnswers } from './weeklyReviewModel';
import { TOP_LIMIT } from './weeklyReviewModel';

/** FR-84-14: where each field the assistant fills lives on the review: its section, and what it sets. */
export const REVIEW_FIELD_SECTIONS: Record<string, { section: number; label: string }> = {
  moved: { section: 0, label: 'What moved' },
  stuck: { section: 1, label: 'What is stuck' },
  learned: { section: 2, label: 'What I learned' },
  nextActions: { section: 2, label: 'Next actions' },
  top3: { section: 3, label: 'Top 3 for next week' },
  summary: { section: 4, label: 'Summary' },
};

/**
 * FR-84-16: the three codes the assistant chose ("T-004, S-007"), as choices
 * from the candidates. A code that is not a candidate is left out.
 */
export function topFrom(value: string, candidates: TopCandidate[] | null): TopChoice[] {
  const codes = value.split(/[,\s]+/).map((code) => code.trim().toUpperCase()).filter(Boolean);
  const chosen: TopChoice[] = [];
  codes.forEach((code) => {
    const found = (candidates ?? []).find((candidate) => candidate.code?.toUpperCase() === code);
    if (found && chosen.length < TOP_LIMIT && !chosen.some((item) => item.kind === found.kind && item.id === found.id)) {
      chosen.push({ kind: found.kind, id: found.id, code: found.code, title: found.title });
    }
  });
  return chosen;
}

/** FR-84-14: what one fill changes in the answers; null for a field the review does not have. */
export function patchFor(fill: AssistantFill, candidates: TopCandidate[] | null): Partial<WeeklyAnswers> | null {
  switch (fill.field) {
    case 'moved':
      return { extraMoved: fill.value };
    case 'stuck':
      return { inTheWay: fill.value };
    case 'learned':
      return { lessons: fill.value };
    case 'nextActions':
      return { nextActions: fill.value };
    case 'summary':
      return { summary: fill.value };
    case 'top3': {
      const top = topFrom(fill.value, candidates);
      return top.length > 0 ? { top } : null;
    }
    default:
      return null;
  }
}

type Props = {
  token: string;
  status: AiStatus;
  onStatusChange: (status: AiStatus) => void;
  /** The Monday of the reviewed week. */
  weekStart: string;
  candidates: TopCandidate[] | null;
  update: (patch: Partial<WeeklyAnswers>) => void;
  onSection: (section: number) => void;
};

/**
 * V84 (FR-84-12 to FR-84-17, D-84-4): the weekly review with the assistant. It
 * looks up the week, asks the review questions one at a time and fills in the
 * form as the person answers; nothing is saved until they finish the review.
 * Coming back the same week continues the same conversation.
 */
export function ReviewWithAssistant({ token, status, onStatusChange, weekStart, candidates, update, onSection }: Props) {
  const [conversationId, setConversationId] = useState<number | null | undefined>(undefined);
  const [filled, setFilled] = useState('');

  useEffect(() => {
    let live = true;
    listAiConversations(token, { pageSection: `REVIEW:WEEKLY:${weekStart}` })
      .then((found) => live && setConversationId(found[0]?.id ?? null))
      .catch(() => live && setConversationId(null));
    return () => {
      live = false;
    };
  }, [token, weekStart]);

  function handleFill(fill: AssistantFill) {
    const patch = patchFor(fill, candidates);
    const place = REVIEW_FIELD_SECTIONS[fill.field];
    if (!patch || !place) {
      return;
    }
    update(patch);
    onSection(place.section);
    setFilled(tr('Filled in: {field}. Check it, then save when you are ready.', { field: tr(place.label) }));
  }

  return (
    <Box
      component="section"
      aria-label={tr('Review my week with the assistant')}
      sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1.5, display: 'grid', gap: 1 }}
    >
      <Typography variant="body2" color="text.secondary">
        {tr('The assistant looks up your week, asks each question in turn and fills in the review. Nothing is saved until you finish the review.')}
      </Typography>
      <Typography variant="body2" role="status" aria-live="polite" sx={{ minHeight: '1.2em' }}>{filled}</Typography>
      {conversationId !== undefined && (
        <DreamCoachChat
          token={token}
          status={status}
          onStatusChange={onStatusChange}
          conversationId={conversationId}
          onConversationChange={setConversationId}
          focus={{ page: '/reviews', reviewWeek: weekStart }}
          quickActions={[tr('Start my weekly review')]}
          onFill={handleFill}
          toolsSwitch={false}
        />
      )}
    </Box>
  );
}
