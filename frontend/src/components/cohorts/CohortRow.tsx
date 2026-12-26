import { type FormEvent, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import {
  addCohortMember, listCohortMembers, newJoinCode, removeCohortMember, setCohortArchived, updateCohort, type CohortInput,
} from '../../api/cohortApi';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { Cohort, CohortMember } from '../../types/vision';
import { adminDate } from '../../utils/adminDate';
import { PageSwitchesField } from '../ai/page-assistant/PageSwitchesField';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ErrorMessage } from '../common/ErrorMessage';
import { Input } from '../common/Input';
import { CohortForm, useCoaches } from './CohortForm';
import { JoinCode } from './JoinCode';

type CohortRowProps = {
  token: string;
  cohort: Cohort;
  coaches: ReturnType<typeof useCoaches>;
  onChanged: (cohort: Cohort) => void;
  onReload: () => void;
};

type Question = { kind: 'code' } | { kind: 'archive' } | { kind: 'remove'; member: CohortMember };

/** One cohort on one line (FR-104-28); a press opens its members, AI switches and actions. */
export function CohortRow({ token, cohort, coaches, onChanged, onReload }: CohortRowProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [members, setMembers] = useState<CohortMember[] | null>(null);
  const [membersFailed, setMembersFailed] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const { showToast } = useOptionalToast();

  const saved: CohortInput = { name: cohort.name, coachEmail: cohort.coachEmail ?? '', startDate: cohort.startDate ?? null };

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? tr(actionError.message) : tr('Unable to save this cohort.'));
    } finally {
      setBusy(false);
    }
  }

  function loadMembers() {
    setMembersFailed(false);
    listCohortMembers(token, cohort.id).then(setMembers).catch(() => setMembersFailed(true));
  }

  function toggle() {
    if (!open) loadMembers();
    setOpen(!open);
  }

  async function add(address: string) {
    const member = await addCohortMember(token, cohort.id, address);
    showToast(tr('{name} added to {cohort}.', { name: member.fullName, cohort: cohort.name }));
    loadMembers();
    onReload();
  }

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    void run(async () => {
      await add(email.trim());
      setEmail('');
    });
  }

  const undo = (action: () => Promise<void>) => ({ label: tr('Undo'), onClick: () => void run(action) });

  async function restore() {
    onChanged(await setCohortArchived(token, cohort.id, false));
    showToast(tr('"{name}" restored.', { name: cohort.name }));
  }

  // FR-104-25, FR-104-26: each action that ends something asks first, and says afterwards what was done.
  async function makeNewCode() {
    const changed = await newJoinCode(token, cohort.id);
    onChanged(changed);
    showToast(tr('New join code for "{name}": {code}. The old code no longer works.', { name: cohort.name, code: changed.joinCode }));
  }

  async function archive() {
    onChanged(await setCohortArchived(token, cohort.id, true));
    showToast(tr('"{name}" archived.', { name: cohort.name }), { action: undo(restore) });
  }

  async function remove(member: CohortMember) {
    await removeCohortMember(token, cohort.id, member.userId);
    showToast(tr('{name} removed from {cohort}.', { name: member.fullName, cohort: cohort.name }), { action: undo(() => add(member.email)) });
    loadMembers();
    onReload();
  }

  return (
    <Card variant="outlined" component="section" aria-label={cohort.name}>
      <CardContent>
        <Stack spacing={1.5}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>{cohort.name}</Typography>
            {cohort.archived && <Chip size="small" label={tr('Archived')} />}
            <Typography variant="body2" color="text.secondary">
              {cohort.coachName ? tr('Coach: {name}', { name: cohort.coachName }) : tr('No coach yet')}
              {cohort.coachBlocked && ` · ${tr('coach blocked')}`}
              {` · ${tr('{count} member(s)', { count: cohort.memberCount })}`}
              {cohort.startDate ? ` · ${tr('Starts: {date}', { date: adminDate(cohort.startDate) })}` : ''}
            </Typography>
            <JoinCode code={cohort.joinCode} cohortName={cohort.name} />
            <Box sx={{ ml: 'auto' }}>
              <Button type="button" variant="secondary" aria-expanded={open} aria-label={tr(open ? 'Close {name}' : 'Open {name}', { name: cohort.name })} onClick={toggle}>
                {open ? tr('Close') : tr('Open')}
              </Button>
            </Box>
          </Box>
          {error && <Alert severity="error">{error}</Alert>}
          {open && (
            <Stack spacing={1.5}>
              {membersFailed && <ErrorMessage message={tr('The members could not be loaded.')} tryAgain onRetry={loadMembers} />}
              {members && (
                <Stack spacing={1}>
                  <Typography variant="subtitle2" component="h3">{tr('Members')}</Typography>
                  {members.length === 0 && <Typography variant="body2">{tr('No members yet.')}</Typography>}
                  {members.map((member) => (
                    <Box key={member.userId} sx={{ display: 'flex', gap: 1, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{member.fullName} · {member.email}</Typography>
                      <Button type="button" variant="secondary" disabled={busy} aria-label={tr('Remove {name}', { name: member.fullName })}
                        onClick={() => setQuestion({ kind: 'remove', member })}>
                        {tr('Remove')}
                      </Button>
                    </Box>
                  ))}
                  <Box component="form" onSubmit={handleAdd} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                    <Box sx={{ flex: 1, minWidth: 200 }}>
                      <label>
                        {tr('Add by email')}
                        <Input type="email" aria-label={tr('Add by email')} value={email} onChange={(event) => setEmail(event.target.value)} />
                      </label>
                    </Box>
                    <Button type="submit" disabled={busy || !email.trim()}>{tr('Add')}</Button>
                  </Box>
                </Stack>
              )}
              <FormControlLabel
                control={(
                  <Switch checked={cohort.aiEnabled} disabled={busy}
                    onChange={(event) => void run(async () => {
                      onChanged(await updateCohort(token, cohort.id, { ...saved, aiEnabled: event.target.checked }));
                      showToast(event.target.checked ? tr('AI help is on for this cohort') : tr('AI help is off for this cohort'));
                    })} />
                )}
                label={cohort.aiEnabled ? tr('AI help is on for this cohort') : tr('AI help is off for this cohort')}
              />
              {cohort.aiEnabled && (
                // V15 (AH-FR-57): the page assistant and helpers, page by page, for this cohort.
                <PageSwitchesField legend={tr('Page assistant and helpers are on for this cohort on')} disabled={busy}
                  pagesOff={cohort.aiPagesOff ?? []}
                  onChange={(next) => void run(async () => {
                    onChanged(await updateCohort(token, cohort.id, { ...saved, aiPagesOff: next }));
                    showToast(tr('Cohort saved.'));
                  })} />
              )}
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setEditing(!editing)}>{tr('Edit')}</Button>
                <Button type="button" variant="secondary" disabled={busy} onClick={() => setQuestion({ kind: 'code' })}>{tr('New join code')}</Button>
                {cohort.archived
                  ? <Button type="button" variant="secondary" disabled={busy} onClick={() => void run(restore)}>{tr('Restore')}</Button>
                  : <Button type="button" variant="secondary" disabled={busy} onClick={() => setQuestion({ kind: 'archive' })}>{tr('Archive')}</Button>}
              </Box>
              {editing && (
                <CohortForm token={token} cohort={cohort} coaches={coaches} submitLabel={tr('Save changes')}
                  onSaved={(changed) => { onChanged(changed); setEditing(false); showToast(tr('Cohort saved.')); }} />
              )}
            </Stack>
          )}
        </Stack>
      </CardContent>
      {question?.kind === 'code' && (
        <ConfirmDialog title={tr('Make a new join code for "{name}"?', { name: cohort.name })}
          message={tr('The old code stops working at once, and this cannot be undone. People already in the cohort stay.')}
          confirmLabel={tr('Make a new code')} onConfirm={makeNewCode} onClose={() => setQuestion(null)} />
      )}
      {question?.kind === 'archive' && (
        <ConfirmDialog title={tr('Archive "{name}"?', { name: cohort.name })}
          message={tr('Its coach will no longer see the plans of its {count} members, and the join code stops working. The members keep their accounts and plans.', { count: cohort.memberCount })}
          confirmLabel={tr('Archive cohort')} onConfirm={archive} onClose={() => setQuestion(null)} />
      )}
      {question?.kind === 'remove' && (
        <ConfirmDialog title={tr('Remove {name} from "{cohort}"?', { name: question.member.fullName, cohort: cohort.name })}
          message={tr('The coach of this cohort will no longer see their plan. They keep their account and plan.')}
          confirmLabel={tr('Remove member')} onConfirm={() => remove(question.member)} onClose={() => setQuestion(null)} />
      )}
    </Card>
  );
}
