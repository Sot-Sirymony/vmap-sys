import { formatDate, formatTime } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { LastReminder, ReminderReason } from '../../types/vision';
import { addDaysIso } from '../today/todayModel';
import { localDateIso, personNow } from '../../utils/localDate';

/** V118 (FR-118-18): why a message did not arrive. */
const REASONS: Record<ReminderReason, string> = {
  MAIL_NOT_TAKEN: 'The mail server did not take it.',
  NO_MAIL_SERVER: 'This server has no mail server set up.',
  NO_DEVICE: 'No device is turned on.',
  DEVICE_STOPPED: 'A device no longer accepts notifications.',
  DEVICE_NOT_REACHED: 'The device could not be reached.',
  NOTHING_TO_SAY: 'There was nothing to say.',
};

function when(at: string): string {
  const moment = personNow(new Date(at));
  const day = localDateIso(moment);
  const time = formatTime(moment);
  const today = localDateIso();
  if (day === today) return tr('today at {time}', { time });
  if (day === addDaysIso(today, -1)) return tr('yesterday at {time}', { time });
  return tr('{date} at {time}', { date: formatDate(moment), time });
}

function sent(last: LastReminder): string {
  const values = { when: last.at ? when(last.at) : '' };
  if (last.places.length > 1) return tr('Last reminder: {when}, by email and on your devices.', values);
  return last.places[0] === 'PUSH' ? tr('Last reminder: {when}, on your devices.', values) : tr('Last reminder: {when}, by email.', values);
}

function resting(day: string | null | undefined): string {
  if (!day) return tr('Your reminders rest. They start again when you use VMS.');
  if (day === addDaysIso(localDateIso(), 1)) return tr('Your reminders rest. They start again tomorrow.');
  return tr('Your reminders rest. They start again on {date}.', { date: formatDate(new Date(`${day}T00:00:00`)) });
}

/** V118 (FR-118-18, FR-118-19): what became of the last reminder, in one line, with the reasons after it. */
export function lastReminderText(last: LastReminder): string {
  switch (last.result) {
    case 'NOTHING_TO_SAY': return tr('Nothing to say today, so nothing was sent.');
    case 'RESTING': return resting(last.startsAgainOn);
    default: {
      const first = last.result === 'SENT' ? sent(last) : tr('Your last reminder did not arrive.');
      return [first, ...last.reasons.map((reason) => tr(REASONS[reason] ?? ''))].filter(Boolean).join(' ');
    }
  }
}
