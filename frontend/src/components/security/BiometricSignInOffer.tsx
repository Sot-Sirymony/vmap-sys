import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import { useNavigate } from 'react-router';
import { getBiometricDevices } from '../../api/biometricApi';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import { builtInReaderAvailable } from '../../utils/webauthn';
import { Button } from '../common/Button';

const DUE_KEY = 'vmap.biometricOfferDue';
const NOT_NOW_KEY = 'vmap.biometricOfferNotNowUntil';
const NOT_NOW_DAYS = 90;

/** Called by Sign In after a password sign-in: the offer may show once on the next page. */
export function markBiometricOfferDue() {
  try {
    sessionStorage.setItem(DUE_KEY, '1');
  } catch {
    // Storage blocked: no offer, nothing else changes.
  }
}

function takeDue(): boolean {
  try {
    const due = sessionStorage.getItem(DUE_KEY) === '1';
    sessionStorage.removeItem(DUE_KEY);
    return due;
  } catch {
    return false;
  }
}

function hiddenByNotNow(now: number): boolean {
  try {
    return Number(localStorage.getItem(NOT_NOW_KEY) ?? 0) > now;
  } catch {
    return false;
  }
}

/**
 * V91 (FR-91-24): after a password sign-in, on a device with its own
 * fingerprint or face reader, a person who may use biometric sign-in and has
 * no device saved sees one offer: "Sign in faster next time?". "Not now" hides
 * it for 90 days on this device.
 */
export function BiometricSignInOffer() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!token || !takeDue() || hiddenByNotNow(Date.now())) return;
    let active = true;
    void (async () => {
      if (!(await builtInReaderAvailable())) return;
      const devices = await getBiometricDevices(token).catch(() => null);
      if (active && devices?.allowed && devices.devices.length === 0) setOpen(true);
    })();
    return () => { active = false; };
  }, [token]);

  function notNow() {
    try {
      localStorage.setItem(NOT_NOW_KEY, String(Date.now() + NOT_NOW_DAYS * 24 * 60 * 60 * 1000));
    } catch {
      // Storage blocked: the offer simply comes back next time.
    }
    setOpen(false);
  }

  return (
    <Snackbar open={open} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
      <Alert severity="info" sx={{ alignItems: 'center' }}
        action={(
          <Stack direction="row" spacing={1}>
            <Button onClick={() => { setOpen(false); navigate('/settings/security'); }}>{tr('Set up')}</Button>
            <Button variant="secondary" onClick={notNow}>{tr('Not now')}</Button>
          </Stack>
        )}>
        {tr('Sign in faster next time? Use the fingerprint or face check on this device.')}
      </Alert>
    </Snackbar>
  );
}
