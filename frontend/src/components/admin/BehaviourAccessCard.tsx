import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { getBehaviourAccess, updateBehaviourAccess } from '../../api/behaviourCheckApi';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { BehaviourAccess, BehaviourAction, BehaviourWhoCanUse, MaskedCount } from '../../types/behaviourCheck';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { isStepUpCancelled, useStepUp } from '../step-up/useStepUp';

type Draft = { behaviourCheck: boolean; forUsers: boolean; action: BehaviourAction };

const MIN_REASON = 10;

const WHO_CAN_USE: Record<BehaviourWhoCanUse, string> = {
  NOBODY: 'Nobody',
  ADMINS: 'Admins only',
  EVERYONE_WHO_AGREES: 'Everyone who agrees',
};

function draftOf(settings: BehaviourAccess): Draft {
  return { behaviourCheck: settings.behaviourCheck, forUsers: settings.forUsers, action: settings.action };
}

/** FR-92-39: 1 to 9 people come as null. */
export function countText(count: MaskedCount) {
  return count === null ? tr('fewer than 10') : String(count);
}

/** What a draft changes, in plain words (FR-92-07, as SA-FR-09). */
export function describeBehaviourChanges(saved: BehaviourAccess, draft: Draft): string[] {
  const lines: string[] = [];
  if (saved.behaviourCheck !== draft.behaviourCheck) {
    lines.push(draft.behaviourCheck ? tr('Turn the behaviour check on.')
      : tr('Turn the behaviour check off for everyone. Nothing is measured, and nobody is signed out.'));
  }
  if (saved.forUsers !== draft.forUsers) {
    lines.push(draft.forUsers ? tr('Let other users use the behaviour check, if they agree.')
      : tr('Stop other users from using the behaviour check. Only Admins who agreed keep it.'));
  }
  if (saved.action !== draft.action) {
    lines.push(draft.action === 'ASK' ? tr('When it looks unusual, ask the person to verify it is them.')
      : tr('When it looks unusual, only record it.'));
  }
  return lines;
}

/**
 * V92 (BRD V92.0.0, FR-92-01 to FR-92-08, FR-92-39): the behaviour check on
 * the Security access page, in its own section "Checks during a session".
 * Both switches start off and "Only record (test)" is the first choice; "Ask
 * to verify" stays marked as waiting for the phase 4 result (D-92-6). Saving
 * needs a reason and a fresh "Verify it's you" code. Counts only, never a
 * person's result.
 */
export function BehaviourAccessCard({ token }: Readonly<{ token: string | null }>) {
  const { showToast } = useToast();
  const stepUp = useStepUp(token);
  const [settings, setSettings] = useState<BehaviourAccess | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const next = await getBehaviourAccess(token);
      setSettings(next);
      setDraft(draftOf(next));
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr('Could not load the behaviour check.'));
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const changes = useMemo(() => (settings && draft ? describeBehaviourChanges(settings, draft) : []), [settings, draft]);

  if (!token) return null;
  const readOnly = !settings?.canChange;

  return (
    <Box component="section" aria-labelledby="session-checks-heading">
      <Typography id="session-checks-heading" variant="h6" component="h2" sx={{ mb: 1 }}>{tr('Checks during a session')}</Typography>
      <Card aria-labelledby="behaviour-check-heading">
        <CardContent>
          <Typography id="behaviour-check-heading" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
            {tr('Behaviour check')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {tr('VMS measures timing only, never what is typed. It can be wrong. Each person must agree first.')}
          </Typography>
          {error && <Box sx={{ mt: 1 }}><ErrorMessage message={error} /></Box>}
          {settings && draft && (
            <Stack spacing={1.5} sx={{ mt: 1.5 }}>
              <SwitchRow
                label={tr('Behaviour check')}
                description={tr('Notice when someone else seems to be using an open session.')}
                checked={draft.behaviourCheck}
                disabled={readOnly}
                onChange={(value) => setDraft({ ...draft, behaviourCheck: value })}
              />
              <SwitchRow
                label={tr('Let other users use it')}
                description={draft.behaviourCheck ? tr('Everyone who is not an Admin.') : tr('Turn on the behaviour check first')}
                checked={draft.forUsers}
                disabled={readOnly || !draft.behaviourCheck}
                onChange={(value) => setDraft({ ...draft, forUsers: value })}
              />
              <Box>
                <Typography id="behaviour-action-label" variant="body2" sx={{ fontWeight: 700 }}>{tr('When it looks unusual')}</Typography>
                <RadioGroup aria-labelledby="behaviour-action-label" value={draft.action}
                  onChange={(event) => setDraft({ ...draft, action: event.target.value as BehaviourAction })}>
                  <FormControlLabel value="RECORD" disabled={readOnly} control={<Radio />} label={tr('Only record (test)')} />
                  <FormControlLabel value="ASK" disabled={readOnly} control={<Radio />} label={tr('Ask to verify')} />
                </RadioGroup>
                {settings.waitingForTest && (draft.action === 'ASK' || settings.action === 'ASK') && (
                  <Alert severity="warning">
                    {tr('Waiting for the 4-week test. Keep "Only record" until the test shows the check is right often enough.')}
                  </Alert>
                )}
                {!settings.verifyAvailable && (
                  <Alert severity="info" sx={{ mt: 1 }}>
                    {tr('Codes cannot be sent from this server, so a warning is only recorded.')}
                  </Alert>
                )}
              </Box>

              <Typography variant="body2">
                {tr('Who can use it now: {who}', { who: tr(WHO_CAN_USE[settings.whoCanUse]) })}
              </Typography>
              <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }} aria-label={tr('Counts')}>
                <Chip size="small" variant="outlined" label={tr('Agreed: {count}', { count: countText(settings.counts.agreed) })} />
                <Chip size="small" variant="outlined" label={tr('Still learning: {count}', { count: countText(settings.counts.learning) })} />
                <Chip size="small" variant="outlined" label={tr('Ready: {count}', { count: countText(settings.counts.ready) })} />
                <Chip size="small" variant="outlined"
                  label={tr('Warned in the last 7 days: {count}', { count: countText(settings.counts.warnedLast7Days) })} />
              </Stack>
              <WeekTable settings={settings} />

              {!readOnly && changes.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} role="region"
                  aria-label={tr('Unsaved behaviour check changes')}>
                  <Typography variant="body2" sx={{ flex: 1 }}>{tr('{count} unsaved change(s)', { count: changes.length })}</Typography>
                  <Button variant="secondary" onClick={() => setDraft(draftOf(settings))}>{tr('Discard')}</Button>
                  <Button variant="secondary" onClick={() => setSaving(true)}>{tr('Save behaviour check')}</Button>
                </Stack>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      {saving && settings && draft && (
        <ReasonDialog
          changes={changes}
          onClose={() => setSaving(false)}
          onSave={async (reason) => {
            const saved = await stepUp.protect('ADMIN_SECURITY_ACCESS',
              (code) => updateBehaviourAccess(token, { ...draft, reason }, code));
            setSettings(saved);
            setDraft(draftOf(saved));
            setSaving(false);
            showToast(tr('Behaviour check saved.'));
          }}
        />
      )}
      {stepUp.dialog}
    </Box>
  );
}

function SwitchRow({ label, description, checked, disabled, onChange }: Readonly<{
  label: string; description: string; checked: boolean; disabled: boolean; onChange: (value: boolean) => void;
}>) {
  const status = checked ? tr('On') : tr('Off');
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <Switch checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)}
        slotProps={{ input: { 'aria-label': tr('{name}: {status}', { name: label, status }) } }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
        <Typography variant="body2" color="text.secondary">{description}</Typography>
      </Box>
      <Typography variant="body2" sx={{ minWidth: 40, textAlign: 'right', color: checked ? 'success.main' : 'text.secondary' }}>
        {status}
      </Typography>
    </Stack>
  );
}

/** FR-92-39: counts by week, never a person. */
function WeekTable({ settings }: Readonly<{ settings: BehaviourAccess }>) {
  if (settings.weeks.length === 0) {
    return <Typography variant="body2" color="text.secondary">{tr('No warnings or checks yet.')}</Typography>;
  }
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box component="table" sx={{ borderCollapse: 'collapse', width: '100%', '& th, & td': { textAlign: 'left', py: 0.5, pr: 2 } }}>
        <caption className="sr-only">{tr('Behaviour check by week')}</caption>
        <thead>
          <tr>
            <th scope="col">{tr('Week from')}</th>
            <th scope="col">{tr('Warnings')}</th>
            <th scope="col">{tr('Asked to verify')}</th>
            <th scope="col">{tr('Verified')}</th>
            <th scope="col">{tr('Sessions ended')}</th>
          </tr>
        </thead>
        <tbody>
          {settings.weeks.map((week) => (
            <tr key={week.weekStart}>
              <td>{formatDate(new Date(`${week.weekStart}T00:00:00`), { year: true })}</td>
              <td>{countText(week.warnings)}</td>
              <td>{countText(week.verifyAsked)}</td>
              <td>{countText(week.verified)}</td>
              <td>{countText(week.failed)}</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}

function ReasonDialog({ changes, onClose, onSave }: Readonly<{
  changes: string[]; onClose: () => void; onSave: (reason: string) => Promise<void>;
}>) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onSave(reason.trim());
    } catch (caught) {
      if (!isStepUpCancelled(caught)) {
        setError(caught instanceof Error ? tr(caught.message) : tr('Could not save the behaviour check.'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth aria-labelledby="behaviour-save-title">
      <DialogTitle id="behaviour-save-title">{tr('Save these changes?')}</DialogTitle>
      <DialogContent>
        <Box component="ul" sx={{ mt: 0, pl: 3 }}>
          {changes.map((line) => <li key={line}><Typography variant="body2">{line}</Typography></li>)}
        </Box>
        <TextField
          label={tr('Reason')}
          helperText={tr('At least {count} characters. Kept in the security log.', { count: MIN_REASON })}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          fullWidth
          multiline
          minRows={2}
          slotProps={{ htmlInput: { maxLength: 300 } }}
        />
        {error && <Box sx={{ mt: 2 }}><ErrorMessage message={error} /></Box>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={() => void submit()} disabled={reason.trim().length < MIN_REASON || busy}>
          {busy ? tr('Saving...') : tr('Confirm and save')}
        </Button>
        <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
