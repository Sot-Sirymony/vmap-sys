import { type FormEvent, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { listAdminUsers } from '../../api/adminUsersApi';
import { createCohort, updateCohort, type CohortInput } from '../../api/cohortApi';
import { listRoles } from '../../api/rolesApi';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import type { Cohort } from '../../types/vision';
import { can } from '../../utils/permissions';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';

const EMPTY: CohortInput = { name: '', coachEmail: '', startDate: null };
const OTHER = 'other';

type CoachOption = { email: string; name: string };

/** FR-104-27: the people who can coach, for admins who may see accounts; null otherwise or when it fails. */
export function useCoaches(token: string | null) {
  const { user } = useAuth();
  const allowed = can(user, 'VIEW_USERS');
  const [coaches, setCoaches] = useState<CoachOption[] | null>(null);
  useEffect(() => {
    if (!token || !allowed) return;
    let active = true;
    (async () => {
      const roles = (await listRoles(token)).filter((role) => role.permissions.includes('COACH_COHORTS'));
      const pages = await Promise.all(roles.map((role) => listAdminUsers(token, { role: role.key, status: 'ACTIVE' }, 0, 100)));
      const found = pages.flatMap((page) => page.users.content).map((account) => ({ email: account.email, name: account.fullName }));
      if (active) setCoaches(found.sort((a, b) => a.name.localeCompare(b.name)));
    })().catch(() => active && setCoaches(null));
    return () => {
      active = false;
    };
  }, [token, allowed]);
  return coaches;
}

type CohortFormProps = { token: string | null; cohort?: Cohort; submitLabel: string; coaches: CoachOption[] | null; onSaved: (cohort: Cohort) => void };

export function CohortForm({ token, cohort, submitLabel, coaches, onSaved }: CohortFormProps) {
  const [input, setInput] = useState<CohortInput>(cohort
    ? { name: cohort.name, coachEmail: cohort.coachEmail ?? '', startDate: cohort.startDate ?? null }
    : EMPTY);
  const [other, setOther] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const stepUp = useStepUp(token);

  const known = coaches?.some((coach) => coach.email === input.coachEmail);
  const byEmail = !coaches || other || (input.coachEmail !== '' && !known);
  const entered = input.coachEmail.trim();
  // The cohort's own coach is a coach already.
  const changesRole = byEmail && entered !== '' && entered !== cohort?.coachEmail && !known;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      // V20 SV-FR-06, SV-FR-08: changing the coach needs a fresh code; the server names which one.
      const saved = await stepUp.protect(null, (code) => (cohort ? updateCohort(token, cohort.id, input, code) : createCohort(token, input, code)));
      onSaved(saved);
    } catch (saveError) {
      if (isStepUpCancelled(saveError)) return;
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this cohort.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box component="form" onSubmit={(event) => void handleSubmit(event)} sx={{ display: 'grid', gap: 1.5 }}>
      <label>
        {tr('Name')}
        <Input aria-label={tr('Cohort name')} value={input.name} onChange={(event) => setInput({ ...input, name: event.target.value })} required />
      </label>
      {coaches && (
        <TextField select size="small" label={tr('Coach')} value={byEmail ? OTHER : input.coachEmail}
          onChange={(event) => {
            setOther(event.target.value === OTHER);
            setInput({ ...input, coachEmail: event.target.value === OTHER ? '' : event.target.value });
          }}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
          <MenuItem value="">{tr('No coach yet')}</MenuItem>
          {coaches.map((coach) => <MenuItem key={coach.email} value={coach.email}>{coach.name}</MenuItem>)}
          <MenuItem value={OTHER}>{tr('Someone else, by email')}</MenuItem>
        </TextField>
      )}
      {byEmail && (
        <label>
          {tr('Coach email')}
          <Input type="email" aria-label={tr('Coach email')} value={input.coachEmail} onChange={(event) => setInput({ ...input, coachEmail: event.target.value })} />
        </label>
      )}
      {changesRole && (
        <Alert severity="info">
          {coaches
            ? tr('This gives {name} the Coach role and asks them to set up two-step sign-in.', { name: entered })
            : tr('If {name} is not a coach yet, this gives them the Coach role and asks them to set up two-step sign-in.', { name: entered })}
        </Alert>
      )}
      <label>
        {tr('Start date')}
        <Input type="date" aria-label={tr('Start date')} value={input.startDate ?? ''} onChange={(event) => setInput({ ...input, startDate: event.target.value || null })} />
      </label>
      {error && <Alert severity="error">{error}</Alert>}
      <Box><Button type="submit" disabled={busy || !input.name.trim()}>{submitLabel}</Button></Box>
      {stepUp.dialog}
    </Box>
  );
}
