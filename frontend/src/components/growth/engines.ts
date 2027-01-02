import type { Engines } from '../../types/growth';

/** BR-16 of V66: the engines counted, with their names on screen. */
export const ENGINES: [keyof Omit<Engines, 'used' | 'total'>, string][] = [
  ['productivity', 'Productivity'],
  ['partnering', 'Partnering'],
  ['persuasion', 'Persuasion'],
  ['persistence', 'Persistence'],
  ['time', 'Time'],
];
