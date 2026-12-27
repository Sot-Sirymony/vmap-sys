import { inZone } from './localDate';

/** "Asia/Phnom_Penh" as "Phnom Penh". */
export function zoneCity(zone: string): string {
  return zone.slice(zone.lastIndexOf('/') + 1).replace(/_/g, ' ');
}

/** The present time in a zone, "14:05". */
export function zoneTime(zone: string, now: Date = new Date()): string {
  const there = inZone(now, zone);
  return `${String(there.getHours()).padStart(2, '0')}:${String(there.getMinutes()).padStart(2, '0')}`;
}

/** Two names can be one time: Phnom Penh and Bangkok. Compared by the clock they show now, not by name. */
export function sameTime(first: string, second: string, now: Date = new Date()): boolean {
  return first === second || inZone(now, first).getTime() === inZone(now, second).getTime();
}

/** Every zone this browser knows, with the ones in use, which it may know under another name. */
export function allZones(...inUse: string[]): string[] {
  const known = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  return [...new Set([...known, 'UTC', ...inUse.filter(Boolean)])].sort((a, b) => a.localeCompare(b));
}

/** V111 (FR-111-03): the zones a person said Keep to, on this device. */
const keptKey = (userId: number) => `vms.timeZone.kept.${userId}`;

export function keptZones(userId: number): string[] {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(keptKey(userId)) ?? '[]');
    return Array.isArray(kept) ? kept.filter((zone): zone is string => typeof zone === 'string') : [];
  } catch {
    return [];
  }
}

export function keepZone(userId: number, zone: string) {
  try {
    window.localStorage.setItem(keptKey(userId), JSON.stringify([...new Set([...keptZones(userId), zone])]));
  } catch {
    // Private mode: kept for this visit only.
  }
}
