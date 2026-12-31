import { useSyncExternalStore } from 'react';
import type { Glass } from './serenitySurfaces';

/** BRD V146 (FR-146-16): puts the glass on the page, and lets Appearance say when a panel had to be more solid. */
let strengthened = false;
const listeners = new Set<() => void>();

const VARIABLES = ['--sr-sidebar', '--sr-nav', '--sr-card', '--sr-task', '--sr-panel', '--sr-input', '--sr-floating', '--sr-blur', '--sr-wash', '--sr-gradient', '--sr-own-filter'];

function tell(next: boolean) {
  if (next === strengthened) return;
  strengthened = next;
  listeners.forEach((listener) => listener());
}

export function showGlass(glass: Glass, blur: number, wash: number) {
  const { style } = document.documentElement;
  for (const [name, percent] of Object.entries(glass.opacity)) style.setProperty(`--sr-${name}`, `${percent}%`);
  style.setProperty('--sr-floating', `${glass.floating}%`);
  // The specification gives each surface its own blur; the slider scales them all, from 28 px.
  style.setProperty('--sr-blur', String(Math.round((blur / 28) * 100) / 100));
  style.setProperty('--sr-wash', `${wash}%`);
  tell(glass.strengthened);
}

export function clearGlass() {
  VARIABLES.forEach((name) => document.documentElement.style.removeProperty(name));
  tell(false);
}

export function useGlassStrengthened(): boolean {
  return useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => strengthened);
}
