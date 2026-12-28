import { useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { sendEmailSignInTestEmail } from '../../api/securityAccessApi';
import { tr } from '../../i18n/translate';
import type { SecurityAccess, SecurityAccessInput } from '../../types/securityAccess';
import { Button } from '../common/Button';
import { SaveKind } from '../common/SaveKind';

/** V93 (FR-93-01, FR-93-02): the two switches of the Email sign-in card. */
export type PasswordlessDraft = { emailSignIn: boolean; emailForUsers: boolean };

export function passwordlessDraftOf(settings: SecurityAccess): PasswordlessDraft {
  return { emailSignIn: settings.emailSignIn ?? false, emailForUsers: settings.emailForUsers ?? false };
}

/** V93: only the switches that changed go to the server; a missing switch keeps its value. */
export function passwordlessInput(saved: SecurityAccess, draft: PasswordlessDraft): Pick<SecurityAccessInput, 'emailSignIn' | 'emailForUsers'> {
  const before = passwordlessDraftOf(saved);
  return {
    ...(before.emailSignIn !== draft.emailSignIn ? { emailSignIn: draft.emailSignIn } : {}),
    ...(before.emailForUsers !== draft.emailForUsers ? { emailForUsers: draft.emailForUsers } : {}),
  };
}

/** V93 (FR-93-08): what a draft changes, in plain words, with the people affected. */
export function describePasswordlessChanges(saved: SecurityAccess, draft: PasswordlessDraft): string[] {
  const before = passwordlessDraftOf(saved);
  const lines: string[] = [];
  if (before.emailSignIn !== draft.emailSignIn) {
    lines.push(draft.emailSignIn ? tr('Turn email sign-in on.')
      : tr('Turn email sign-in off for everyone, admins included. {count} people signed in by email will be signed out.',
        { count: saved.email?.openSessions ?? 0 }));
  }
  if (before.emailForUsers !== draft.emailForUsers) {
    if (!draft.emailSignIn) {
      lines.push(draft.emailForUsers ? tr('Other users may sign in by email once email sign-in is on.')
        : tr('Only admins may sign in by email once email sign-in is on.'));
    } else {
      lines.push(draft.emailForUsers ? tr('Let everyone who is not an admin sign in by email.')
        : tr('Stop other users signing in by email. Their email sessions end and their unused links stop working.'));
    }
  }
  return lines;
}

/** FR-93-04: who can use it now, from the saved switches. */
function whoNow(settings: SecurityAccess): string {
  if (!settings.emailSignIn) return tr('Nobody');
  return settings.emailForUsers ? tr('Everyone') : tr('Admins only');
}

type Props = {
  settings: SecurityAccess;
  draft: PasswordlessDraft;
  readOnly: boolean;
  token: string | null;
  onChange: (draft: PasswordlessDraft) => void;
  /** FR-93-06: V91's passkeys card, shown in this section when the server has it. */
  passkeys?: ReactNode;
  /** FR-93-06: switch 1 of the passkeys card, so "Turn all off" shows while either is on. */
  passkeysOn?: boolean;
  /** FR-93-06: turns switch 1 of every card off, in one save. Without it only email is turned off. */
  onTurnAllOff?: () => void;
};

/**
 * V93 (BRD V93.0.0, D-93-1 A): the "Passwordless sign-in" section of the
 * Security access page. One card per passwordless method, each with its own
 * two switches: email sign-in (V93) and, when the server has it, V91's
 * passkeys card (FR-93-06).
 */
export function PasswordlessSection({ settings, draft, readOnly, token, onChange, passkeys, passkeysOn = false, onTurnAllOff }: Props) {
  const available = settings.emailAvailable ?? false;
  // FR-93-07: without a mail server switch 1 cannot be turned on (it can still be turned off).
  const switchOneLocked = readOnly || (!available && !draft.emailSignIn);
  const usage = settings.email ?? { lastThirtyDays: 0, openSessions: 0, cannotUse: 0 };

  return (
    <Card component="section" aria-labelledby="passwordless-heading">
      <CardContent>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Typography id="passwordless-heading" variant="h6" component="h2">{tr('Passwordless sign-in')}</Typography>
          {/* FR-93-06: switch 1 of every card off, in one save. */}
          {!readOnly && (draft.emailSignIn || passkeysOn) && (
            <Button variant="secondary" onClick={() => (onTurnAllOff ? onTurnAllOff() : onChange({ ...draft, emailSignIn: false }))}>
              {tr('Turn all off')}
            </Button>
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {tr('Ways to sign in without a password. Password and Google sign-in stay, so nobody is locked out.')}
        </Typography>
        {!readOnly && <SaveKind />}
        <Stack divider={<Divider flexItem />} sx={{ mt: 1 }}>
          <Box component="section" aria-labelledby="email-sign-in-heading" sx={{ py: 1.5 }}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography id="email-sign-in-heading" variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                {tr('Email sign-in')}
              </Typography>
              <Chip size="small" variant="outlined" label={tr('Who can use it now: {who}', { who: whoNow(settings) })} />
              {!available && <Chip size="small" color="warning" variant="outlined" label={tr('Email is not set up on this server')} />}
            </Stack>
            <SwitchRow
              label={tr('Email sign-in: people can sign in with a link or code sent to their email.')}
              name={tr('Email sign-in')}
              checked={draft.emailSignIn}
              disabled={switchOneLocked}
              onChange={(value) => onChange({ ...draft, emailSignIn: value })}
            />
            <SwitchRow
              label={tr('Let other users use it: everyone who is not an Admin.')}
              name={tr('Let other users use it')}
              checked={draft.emailForUsers}
              disabled={readOnly || !draft.emailSignIn}
              hint={draft.emailSignIn ? undefined : tr('Turn on email sign-in first')}
              onChange={(value) => onChange({ ...draft, emailForUsers: value })}
            />
            <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
              <Chip size="small" variant="outlined"
                label={tr('{count} signed in this way in the last 30 days', { count: usage.lastThirtyDays })} />
              <Chip size="small" variant="outlined" label={tr('{count} signed in by email now', { count: usage.openSessions })} />
              <Chip size="small" variant="outlined"
                label={tr('{count} cannot use it until they set up an authenticator app', { count: usage.cannotUse })} />
            </Stack>
            {/* FR-93-05: the second sentence only when passkeys are on this server. */}
            <Alert severity="info" sx={{ mt: 1 }}>
              {tr('Whoever can open the mailbox can sign in.')}
              {passkeys ? ` ${tr('Fingerprint or face sign-in is safer.')}` : ''}
            </Alert>
            {!readOnly && <TestEmail token={token} />}
          </Box>
          {passkeys && <Box sx={{ py: 1.5 }}>{passkeys}</Box>}
        </Stack>
      </CardContent>
    </Card>
  );
}

type SwitchRowProps = {
  label: string;
  name: string;
  checked: boolean;
  disabled: boolean;
  hint?: string;
  onChange: (value: boolean) => void;
};

function SwitchRow({ label, name, checked, disabled, hint, onChange }: SwitchRowProps) {
  const status = checked ? tr('On') : tr('Off');
  return (
    <Stack direction="row" spacing={1.5} sx={{ pt: 1, alignItems: 'flex-start' }}>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        slotProps={{ input: { 'aria-label': tr('{name}: {status}', { name, status }) } }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography>{label}</Typography>
        {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
      </Box>
      <Typography variant="body2" sx={{ minWidth: 40, textAlign: 'right', color: checked ? 'var(--done-text)' : 'text.secondary' }}>
        {status}
      </Typography>
    </Stack>
  );
}

/** FR-93-07: "Send me a test email". */
function TestEmail({ token }: { token: string | null }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async () => {
    if (!token) return;
    setBusy(true);
    setResult(null);
    try {
      const answer = await sendEmailSignInTestEmail(token);
      if (answer.sent) {
        setResult({ ok: true, text: tr('Test email sent to {email}. Check the inbox and spam folder.', { email: answer.sentTo }) });
      } else {
        setResult({ ok: false, text: answer.reason === 'NO_MAIL_SERVER'
          ? tr('Email is not set up on this server') : tr('The mail server did not take the test email.') });
      }
    } catch (caught) {
      setResult({ ok: false, text: caught instanceof Error ? caught.message : tr('The mail server did not take the test email.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ mt: 1 }}>
      <Button variant="secondary" onClick={() => void send()} disabled={busy}>
        {busy ? tr('Sending...') : tr('Send me a test email')}
      </Button>
      {result && <Alert severity={result.ok ? 'success' : 'warning'} sx={{ mt: 1 }} role="status">{result.text}</Alert>}
    </Box>
  );
}
