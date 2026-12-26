import { type FormEvent, type Ref, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { addCoachComment } from '../../../api/cohortApi';
import { draftCoachFeedback } from '../../../api/aiCoachApi';
import { useOptionalToast } from '../../../context/ToastContext';
import { useSessionDraft } from '../../../hooks/useSessionDraft';
import { useI18n } from '../../../i18n/I18nContext';
import { tr } from '../../../i18n/translate';
import type { CoachComment, CoachCommentTarget, CoachParticipantDetail } from '../../../types/vision';
import { WhenAiOn } from '../../ai/WhenAiOn';
import { Button } from '../../common/Button';
import { DraftRestoreBar } from '../../common/DraftRestoreBar';

export type CommentDraft = { target: string; body: string };

/**
 * The coach's comment box, at the top of the page (FR-104-12). What is typed is kept for this person only
 * (FR-104-15, FR-104-18): it never moves to another participant and is offered again on the way back.
 */
export function CommentForm({ detail, token, userId, draft, onDraft, inputRef, onSent }: Readonly<{
  detail: CoachParticipantDetail;
  token: string;
  userId: number;
  draft: CommentDraft;
  onDraft: (draft: CommentDraft) => void;
  inputRef: Ref<HTMLTextAreaElement>;
  onSent: (comment: CoachComment) => void;
}>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const { language } = useI18n();
  const { showToast } = useOptionalToast();
  const kept = useSessionDraft(`coach-comment:${userId}`, draft, (value) => !value.body.trim());

  const targets = useMemo(() => [
    { value: 'GENERAL', label: tr('General') },
    ...detail.dreams.map((dream) => ({ value: `DREAM:${dream.id}`, label: `${tr('Dream')}: ${dream.title}` })),
    ...detail.goals.map((goal) => ({ value: `GOAL:${goal.id}`, label: `${tr('Goal')}: ${goal.title}` })),
    ...detail.steps.map((step) => ({ value: `STEP:${step.id}`, label: `${tr('Step')}: ${step.title}` })),
  ], [detail]);
  // A kept draft may be about something that is gone by now.
  const target = targets.some((option) => option.value === draft.target) ? draft.target : 'GENERAL';

  // AI-FR-20: a draft fills the box; the coach edits it and decides whether to send.
  async function handleDraft() {
    const [type, id] = target.split(':');
    setDrafting(true);
    setError('');
    try {
      const answer = await draftCoachFeedback(token, userId, type as CoachCommentTarget, id ? Number(id) : null, language);
      onDraft({ target, body: answer.message ?? '' });
    } catch (draftError) {
      setError(draftError instanceof Error ? tr(draftError.message) : tr('AI help is temporarily unavailable.'));
    } finally {
      setDrafting(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.body.trim()) {
      return;
    }
    const [type, id] = target.split(':');
    setBusy(true);
    setError('');
    try {
      const sent = await addCoachComment(token, userId, type as CoachCommentTarget, id ? Number(id) : null, draft.body);
      kept.clear();
      onDraft({ target: 'GENERAL', body: '' });
      onSent(sent);
      showToast(tr('Comment sent. {name} sees it on Today.', { name: detail.summary.fullName }));
    } catch (sendError) {
      setError(sendError instanceof Error ? tr(sendError.message) : tr('Unable to send this comment.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box component="form" aria-label={tr('Write a comment')} onSubmit={(event) => void handleSubmit(event)} sx={{ display: 'grid', gap: 1 }}>
      {kept.offer && (
        <DraftRestoreBar onRestore={() => { const found = kept.restore(); if (found) onDraft(found); }} onDiscard={kept.discard} />
      )}
      <Select size="small" value={target} onChange={(event) => onDraft({ ...draft, target: event.target.value })} SelectDisplayProps={{ 'aria-label': tr('About') }}>
        {targets.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
      </Select>
      <TextField
        multiline
        minRows={2}
        size="small"
        value={draft.body}
        inputRef={inputRef}
        onChange={(event) => onDraft({ ...draft, body: event.target.value })}
        slotProps={{ htmlInput: { 'aria-label': tr('Comment'), maxLength: 2000 } }}
      />
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button type="submit" disabled={busy || !draft.body.trim()}>{tr('Send comment')}</Button>
        {detail.summary.aiConsent && (
          <WhenAiOn token={token}>
            <Button variant="secondary" disabled={drafting} onClick={() => void handleDraft()}>
              {drafting ? tr('The Dream Coach is thinking…') : tr('Draft with AI')}
            </Button>
          </WhenAiOn>
        )}
      </Box>
      {draft.body && !drafting && (
        <Typography variant="caption" color="text.secondary">{tr('Check and edit before you send. Nothing is sent until you click Send comment.')}</Typography>
      )}
    </Box>
  );
}
