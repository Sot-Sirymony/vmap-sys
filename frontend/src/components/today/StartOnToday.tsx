import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate, useNavigationType } from 'react-router';
import { getTodayPreferences } from '../../api/dailyPlanApi';
import { useAuth } from '../../context/AuthContext';
import { markStartChecked, startWasChecked } from '../../utils/tabMemory';
import { startOnTodayKey } from './todayModel';

function knownChoice(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * V55 (FR-55-13, BR-55-11): with Start on Today on, Today opens first after a
 * sign-in or when VMS is opened at its plain address, once. V117 (FR-117-01,
 * FR-117-02): a press on Dashboard always opens the Dashboard, and a reload is
 * not a new sign-in. The choice is on the server (all devices); this device's
 * last known answer is used first so the Dashboard does not flash.
 */
export function StartOnToday({ children }: Readonly<{ children: ReactNode }>) {
  const { token, user } = useAuth();
  const key = startOnTodayKey(user?.id);
  const navigate = useNavigate();
  const location = useLocation();
  // The sign-in pages lead here with REPLACE and a load of the page is POP; a press in the app is PUSH.
  const pressed = useNavigationType() === 'PUSH' || Boolean((location.state as { askedForDashboard?: boolean } | null)?.askedForDashboard);
  const [mayReplace] = useState(() => !pressed && !startWasChecked(user?.id));
  const known = knownChoice(key);
  const place = useRef(location.key);
  place.current = location.key;

  useEffect(() => {
    markStartChecked(user?.id);
    if (!mayReplace || known !== null || !token) return undefined;
    const openedAt = place.current;
    let left = false;
    getTodayPreferences(token)
      .then((saved) => {
        try {
          window.localStorage.setItem(key, saved.startOnToday ? '1' : '0');
        } catch {
          // Private mode.
        }
        // Someone who went on, or pressed Dashboard meanwhile, stays where they are.
        if (saved.startOnToday && !left && place.current === openedAt) navigate('/today', { replace: true });
      })
      .catch(() => undefined);
    return () => { left = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (mayReplace && known === '1') return <Navigate to="/today" replace />;
  return <>{children}</>;
}
