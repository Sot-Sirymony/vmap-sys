/** V117 (FR-117-05 to FR-117-08): what a page or action is found by. */
export type Findable = {
  /** The name on the line. */
  label: string;
  /** Its name in the other language. */
  names?: string[];
  words?: string[];
};

export type Found<T> = { command: T; /** The other word it was found by (FR-117-07). */ word?: string };

/** FR-117-08: from this many letters on, letters inside a word count too. */
const INSIDE_FROM = 3;

/** Small letters, with one space for a dash, a slash or a comma, so "follow-up" is "follow up". */
export function plain(text: string): string {
  return text.normalize('NFC').toLowerCase().replaceAll('\u200b', '').replace(/[\s\-–/&,.:៖'’]+/g, ' ').trim();
}

/**
 * The commands that fit what was typed, the best first: a name that begins with it, a name with a word that begins
 * with it, a common word that does, then the rest. Equal ones keep their order.
 */
export function findCommands<T extends Findable>(commands: T[], typed: string): Found<T>[] {
  const needle = plain(typed);
  if (!needle) return [];
  const begins = (text: string) => plain(text).startsWith(needle);
  const hasWord = (text: string) => ` ${plain(text)}`.includes(` ${needle}`);
  const inside = (text: string) => [...needle].length >= INSIDE_FROM && plain(text).includes(needle);

  const ranked = commands.flatMap((command) => {
    const names = [command.label, ...(command.names ?? [])];
    const words = command.words ?? [];
    const tries: [string[], (text: string) => boolean][] = [[names, begins], [names, hasWord], [words, hasWord], [names, inside], [words, inside]];
    for (const [rank, [texts, fits]] of tries.entries()) {
      const text = texts.find(fits);
      if (text !== undefined) return [{ command, rank, word: text === command.label ? undefined : text }];
    }
    return [];
  });
  return ranked.sort((a, b) => a.rank - b.rank).map(({ command, word }) => ({ command, word }));
}
