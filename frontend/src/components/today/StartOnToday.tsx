import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { getTodayPreferences } from '../../api/dailyPlanApi';
import { useAuth } from '../../context/AuthContext';
import { startOnTodayKey } from './todayModel';

/** Once per sign-in, so the Dashboard link in the sidebar still opens the Dashboard. */
const SESSION_KEY = 'vms.today.startChecked';

/** A short tag of the session token, so a new sign-in in the same tab is checked again. */
function sessionTag(token: string | null | undefined): string {
  let hash = 0;
  for (const char of token ?? '') hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return String(hash);
}

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function markChecked(tag: string) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, tag);
  } catch {
    // Private mode: checked again next time, which is harmless.
  }
}

/**
 * V55 (FR-55-13, BR-55-11): with Start on Today on, the first visit to / in a
 * session opens Today; the Dashboard stays in the sidebar. The choice is on
 * the server (all devices); this device's last known answer is used first so
 * the Dashboard does not flash.
 */
export function StartOnToday({ children }: Readonly<{ children: ReactNode }>) {
  const { token, user } = useAuth();
  const key = startOnTodayKey(user?.id);
  const navigate = useNavigate();
  const [firstVisit] = useState(() => read(() => window.sessionStorage, SESSION_KEY) !== sessionTag(token));
  const known = read(() => window.localStorage, key);

  useEffect(() => {
    if (!firstVisit) return;
    markChecked(sessionTag(token));
    if (known !== null || !token) return;
    getTodayPreferences(token)
      .then((saved) => {
        try {
          window.localStorage.setItem(key, saved.startOnToday ? '1' : '0');
        } catch {
          // Private mode.
        }
        if (saved.startOnToday) navigate('/today', { replace: true });
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (firstVisit && known === '1') return <Navigate to="/today" replace />;
  return <>{children}</>;
}
