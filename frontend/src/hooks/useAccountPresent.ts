import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { getReminderSettings } from '../api/accountApi';
import { getAiStatus } from '../api/aiApi';
import { getPlanCapacity } from '../api/aiPlanApi';
import { reminderSummary } from '../components/dashboard/ReminderSummaryLine';
import { tr } from '../i18n/translate';

/**
 * V105 (FR-105-18): the present choices in the list of Account topics. Read
 * again when another topic is opened, so a change just made shows. A value
 * that cannot be read is left out; the topic still opens.
 */
export function useAccountPresent(token: string | null) {
  const { hash } = useLocation();
  const [present, setPresent] = useState<{ reminders?: string; hours?: string; ai?: string }>({});

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    const show = (next: typeof present) => {
      if (live) setPresent((current) => ({ ...current, ...next }));
    };
    const read = <T,>(request: () => Promise<T>, value: (answer: T) => typeof present) => {
      void Promise.resolve().then(request).then((answer) => show(value(answer))).catch(() => undefined);
    };
    read(() => getReminderSettings(token), (settings) => ({ reminders: tr('Reminders: {summary}', { summary: reminderSummary(settings) }) }));
    read(() => getPlanCapacity(token), (capacity) => ({ hours: capacity.hoursPerWeek == null ? undefined : tr('{hours} hours a week', { hours: capacity.hoursPerWeek }) }));
    read(() => getAiStatus(token), (status) => ({ ai: status.consentGiven && status.reason !== 'OFF' ? tr('AI help on') : tr('AI help off') }));
    return () => {
      live = false;
    };
  }, [token, hash]);

  return present;
}
