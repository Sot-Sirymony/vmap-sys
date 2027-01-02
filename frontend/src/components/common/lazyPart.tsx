import { lazy, useState, type ComponentProps, type ComponentType } from 'react';
import { afterTexts } from '../../i18n/afterTexts';

/** V100 (FR-100-01): the file of a page or part could not be loaded, as opposed to an error while drawing it. */
export class FileLoadError extends Error {
  constructor(cause: unknown) {
    super('The file could not be loaded', { cause });
    this.name = 'FileLoadError';
  }
}

let round = 0;

/** Called once a failure is on the screen: from then on, opening the part again loads its file again. */
export function allowNewAttempt() {
  round += 1;
}

/**
 * React's lazy() remembers a failed load for as long as the app is open, so a
 * page that failed once would never open again. This one starts afresh after
 * its failure was shown (allowNewAttempt).
 *
 * In Khmer it waits for every text. `early` is only for the files named in
 * khmerParts.ts, whose texts are there when the app starts.
 */
// `any` as in React's own lazy(): the props are those of whichever component is loaded.
export function lazyPart<C extends ComponentType<any>>(load: () => Promise<{ default: C }>, { early = false }: { early?: boolean | 'first' } = {}) {
  /** The part itself, once its file is there. */
  let loaded: C | null = null;
  const fetchPart = () => afterTexts(load, early).then((file) => {
    loaded = file.default;
    return file;
  });

  function attempt() {
    const state = { round, failed: false, Part: lazy(() => fetchPart().catch((error: unknown) => {
      state.failed = true;
      throw new FileLoadError(error);
    })) };
    return state;
  }
  let current = attempt();

  function LazyPart(props: ComponentProps<C>) {
    if (current.failed && current.round !== round) {
      current = attempt();
    }
    // V100 (FR-100-17): a file that is already there is drawn at once. Through lazy() React would first show the loading
    // sign, and then keep it for 300 ms. Decided once for each time the part opens, so that it never starts afresh.
    const [Part] = useState<ComponentType<any>>(() => loaded ?? current.Part);
    return <Part {...props} />;
  }
  /** V100 (FR-100-16): fetches the file in advance. A failure is left for when the part is opened. */
  LazyPart.preload = () => fetchPart().then(() => undefined, () => undefined);
  return LazyPart;
}
