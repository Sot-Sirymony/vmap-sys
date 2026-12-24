import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getReminderSettings } from '../../api/accountApi';
import { tr } from '../../i18n/translate';
import type { ReminderSettings } from '../../types/vision';

const clock = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

/** "morning at 08:00, evening at 19:00", or "off" when no reminder is on (FR-89-12). */
export function reminderSummary(settings: ReminderSettings): string {
  const parts: string[] = [];
  if (settings.enabled || settings.morning) {
    parts.push(tr('morning at {time}', { time: clock(settings.morningHour ?? settings.defaultMorningHour ?? settings.sendHour) }));
  }
  if (settings.evening) {
    parts.push(tr('evening at {time}', { time: clock(settings.eveningHour ?? settings.defaultEveningHour ?? 19) }));
  }
  if (settings.planWeek) parts.push(tr('week plan on Mondays'));
  if (settings.weeklyReview) parts.push(tr('weekly review on Sundays'));
  if (settings.reportReminder === 'WEEKLY') parts.push(tr('report every week'));
  if (settings.reportReminder === 'MONTHLY') parts.push(tr('report every month'));
  return parts.length > 0 ? parts.join(', ') : tr('off');
}

/**
 * V89 (FR-89-12, D-89-1 A, BR-89-3): the Dashboard says which reminders are
 * on; the settings themselves live on Account settings only.
 */
export function ReminderSummaryLine({ token }: Readonly<{ token: string | null }>) {
  const [settings, setSettings] = useState<ReminderSettings | null>(null);

  useEffect(() => {
    if (!token) return undefined;
    let live = true;
    // Without an answer the line still leads to the settings.
    getReminderSettings(token).then((next) => live && setSettings(next)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token]);

  return (
    <Link to="/settings/account#reminders" className="dash-reminder-line">
      <span>{settings ? tr('Reminders: {summary}', { summary: reminderSummary(settings) }) : tr('Reminders')} · <b>{tr('Change')}</b></span>
    </Link>
  );
}
