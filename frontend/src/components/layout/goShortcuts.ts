import { pageFor } from '../../config/pageNames';

/** `g` then a letter opens a page of the menu. The help window names it as the menu does (V117, FR-117-24, BR-117-2). */
export const GO_TARGETS: Record<string, string> = {
  y: '/today',
  d: '/',
  m: '/vision-map',
  g: '/goals',
  s: '/steps',
  t: '/tasks',
  a: '/vision-areas',
  p: '/who-can-help',
  // D-117-6: the review to do, not the past ones.
  r: '/reviews?type=WEEKLY',
};

/** The English name of the page behind a letter. */
export function goName(target: string): string {
  const [path, search] = target.split('?');
  return pageFor(path, search).name;
}
