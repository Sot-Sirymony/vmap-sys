/** A name written without regard to capitals, dots and the order of its parts. */
function plain(name: string): string {
  return name.toLocaleLowerCase().replace(/[.,]/g, ' ').split(/\s+/)
    .filter((part) => part && !['dr', 'mr', 'ms', 'mrs', 'prof'].includes(part)).sort((first, second) => first.localeCompare(second)).join(' ');
}

/** How many single-letter changes turn one text into the other. */
function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** V106 (FR-106-21): the two names probably mean one person: "Dara Chan" and "Chan Dara", "Sophea" and "Sophia". */
export function similarName(known: string, typed: string): boolean {
  const a = plain(known);
  const b = plain(typed);
  if (b.length < 3) {
    return false;
  }
  return a === b || a.split(' ').includes(b) || distance(a, b) <= (b.length > 5 ? 2 : 1);
}
