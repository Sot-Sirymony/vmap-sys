import type { ReminderTestState } from '../../types/vision';

/** FR-87-24: what happened in one place, in words. */
export const EMAIL_TEST: Record<ReminderTestState, string> = {
  SENT: 'Email: sent to {email}. Check your inbox and spam folder.',
  ON_ITS_WAY: 'Email: on its way to {email}. Check your inbox and spam folder.',
  FAILED: 'Email: not sent. The mail server did not take it.',
  NOT_SET_UP: 'Email: not sent. This server has no mail server set up.',
  NO_DEVICE: '',
};
export const DEVICE_TEST: Record<ReminderTestState, string> = {
  SENT: 'Device: sent.',
  ON_ITS_WAY: 'Device: on its way.',
  FAILED: 'Device: not sent. Try again in a minute.',
  NOT_SET_UP: 'Device: not sent. Notifications are not set up on this server yet.',
  NO_DEVICE: 'Device: not sent. No device is turned on.',
};
