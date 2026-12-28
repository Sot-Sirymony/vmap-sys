import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { SecurityAccess } from '../../types/securityAccess';

/** V91 (BRD 91.0.0): the two biometric switches as the page's unsaved draft holds them. */
export type BiometricDraft = { biometricSignIn: boolean; biometricForUsers: boolean };

export function biometricDraftOf(settings: SecurityAccess): BiometricDraft {
  return { biometricSignIn: settings.biometricSignIn ?? false, biometricForUsers: settings.biometricForUsers ?? false };
}

/**
 * The switches to send with a save: only those that changed. A switch left out stays as it is on the server, so a
 * save from this page never turns biometric sign-in off by accident.
 */
export function biometricInput(saved: SecurityAccess, draft: BiometricDraft): Partial<BiometricDraft> {
  const before = biometricDraftOf(saved);
  return {
    ...(before.biometricSignIn === draft.biometricSignIn ? {} : { biometricSignIn: draft.biometricSignIn }),
    ...(before.biometricForUsers === draft.biometricForUsers ? {} : { biometricForUsers: draft.biometricForUsers }),
  };
}

/** FR-91-08: what a change to the switches does, with the number of people it signs out. */
export function describeBiometricChanges(saved: SecurityAccess, draft: BiometricDraft): string[] {
  const before = biometricDraftOf(saved);
  const usage = saved.biometric;
  const lines: string[] = [];
  if (before.biometricSignIn !== draft.biometricSignIn) {
    lines.push(draft.biometricSignIn
      ? tr('Turn biometric sign-in on.')
      : tr('Turn biometric sign-in off for everyone, admins included. {count} people signed in this way will be signed out. They can still use their password or Google.',
        { count: usage?.openSessions ?? 0 }));
  }
  if (before.biometricForUsers !== draft.biometricForUsers) {
    if (draft.biometricForUsers) {
      lines.push(tr('Let other users use biometric sign-in.'));
    } else if (draft.biometricSignIn && before.biometricSignIn) {
      lines.push(tr('Stop other users using biometric sign-in. {count} people signed in this way will be signed out. They can still use their password or Google.',
        { count: usage?.othersOpenSessions ?? 0 }));
    } else {
      lines.push(tr('Stop other users using biometric sign-in.'));
    }
  }
  return lines;
}

/** FR-91-04: who can use it now, from the saved switches. */
function whoNow(settings: SecurityAccess): string {
  if (!settings.biometricSignIn || !settings.biometricAvailable) return tr('Nobody');
  return settings.biometricForUsers ? tr('Everyone') : tr('Admins only');
}

type Props = {
  saved: SecurityAccess;
  draft: BiometricDraft;
  readOnly: boolean;
  onChange: (draft: BiometricDraft) => void;
};

/**
 * V91 (BRD 91.0.0, FR-91-01 to FR-91-06, FR-91-11): switch 1 turns biometric
 * sign-in on or off for everybody, Admins included (D-91-8); switch 2 lets
 * people who are not Admins use it (D-91-1). Both start off. Saving goes
 * through the page's own bar, reason and "Verify it's you" (FR-91-07).
 */
export function BiometricAccessCard({ saved, draft, readOnly, onChange }: Props) {
  const available = saved.biometricAvailable ?? false;
  // FR-91-11: not set up means it cannot be turned on; it can always be turned off.
  const switchOneLocked = readOnly || (!available && !draft.biometricSignIn);
  const usage = saved.biometric ?? { people: 0, devices: 0, openSessions: 0, othersOpenSessions: 0 };
  const label1 = tr('Biometric sign-in');
  const label2 = tr('Let other users use it');

  return (
    <Card component="section" aria-labelledby="biometric-heading">
      <CardContent>
        <Typography id="biometric-heading" variant="h6" component="h2">{label1}</Typography>
        <Typography variant="body2" color="text.secondary">
          {tr('Who can use it now: {who}', { who: whoNow(saved) })}
        </Typography>
        <Stack divider={<Divider flexItem />} sx={{ mt: 1 }}>
          <SwitchRow
            label={label1}
            description={tr('People can sign in with the fingerprint or face check on their own device.')}
            checked={draft.biometricSignIn}
            disabled={switchOneLocked}
            note={available ? undefined : tr('Not set up on this server')}
            onChange={(value) => onChange({ ...draft, biometricSignIn: value })}
          />
          <SwitchRow
            label={label2}
            description={tr('Everyone who is not an admin: participants, coaches and other roles.')}
            checked={draft.biometricForUsers}
            disabled={readOnly || !draft.biometricSignIn}
            hint={draft.biometricSignIn ? undefined : tr('Turn on biometric sign-in first')}
            onChange={(value) => onChange({ ...draft, biometricForUsers: value })}
          />
        </Stack>
        <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 1 }}>
          <Chip size="small" variant="outlined" label={tr('{count} people added a device', { count: usage.people })} />
          <Chip size="small" variant="outlined" label={tr('{count} devices', { count: usage.devices })} />
          <Chip size="small" variant="outlined" label={tr('{count} signed in now', { count: usage.openSessions })} />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {tr('VMS never receives a fingerprint or face. A device may let the person use its PIN instead.')}
        </Typography>
      </CardContent>
    </Card>
  );
}

type SwitchRowProps = {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  note?: string;
  hint?: string;
  onChange: (value: boolean) => void;
};

function SwitchRow({ label, description, checked, disabled, note, hint, onChange }: SwitchRowProps) {
  const status = checked ? tr('On') : tr('Off');
  return (
    <Stack direction="row" spacing={1.5} sx={{ py: 1.5, alignItems: 'flex-start' }}>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        slotProps={{ input: { 'aria-label': tr('{name}: {status}', { name: label, status }) } }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 600 }}>{label}</Typography>
          {note && <Chip size="small" color="warning" variant="outlined" label={note} />}
        </Stack>
        <Typography variant="body2" color="text.secondary">{description}</Typography>
        {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
      </Box>
      <Typography variant="body2" sx={{ minWidth: 40, textAlign: 'right', color: checked ? 'var(--done-text)' : 'text.secondary' }}>
        {status}
      </Typography>
    </Stack>
  );
}
