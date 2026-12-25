import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { listAiSafetyAlerts } from '../../api/aiApi';
import { tr } from '../../i18n/translate';
import type { AuthUser } from '../../types/auth';
import { can } from '../../utils/permissions';
import type { Notice } from '../today/NoticesBlock';

/**
 * V104 (FR-104-10, BR-104-1, BR-104-4): the line on a coach's Today about open
 * wellbeing alerts. It names nobody, has no Hide, and says so when the alerts
 * could not be loaded. Null for everyone else and when none is open.
 */
export function useCoachAlertNotice(token: string | null, user: AuthUser | null | undefined): Notice | null {
  const navigate = useNavigate();
  const coach = can(user, 'COACH_COHORTS');
  const [open, setOpen] = useState<number | 'failed'>(0);

  const load = useCallback(() => {
    if (!token || !coach) return;
    listAiSafetyAlerts(token)
      .then((alerts) => setOpen(alerts.filter((alert) => !alert.acknowledgedAt).length))
      .catch(() => setOpen('failed'));
  }, [token, coach]);

  useEffect(load, [load]);

  return useMemo(() => {
    if (open === 'failed') {
      return { id: 'wellbeing', text: tr('Wellbeing alerts could not be loaded.'), actionLabel: tr('Try again'), onAction: load, keep: true };
    }
    if (open === 0) return null;
    return {
      id: 'wellbeing',
      text: open === 1 ? tr('1 wellbeing alert is waiting for a check-in.') : tr('{count} wellbeing alerts are waiting for a check-in.', { count: open }),
      actionLabel: tr('Open Coaching'),
      onAction: () => navigate('/coach'),
      keep: true,
    };
  }, [open, load, navigate]);
}
