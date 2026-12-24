import { lazy, type ComponentProps, type ComponentType } from 'react';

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
 */
// `any` as in React's own lazy(): the props are those of whichever component is loaded.
export function lazyPart<C extends ComponentType<any>>(load: () => Promise<{ default: C }>) {
  function attempt() {
    const state = { round, failed: false, Part: lazy(() => load().catch((error: unknown) => {
      state.failed = true;
      throw new FileLoadError(error);
    })) };
    return state;
  }
  let current = attempt();

  return function LazyPart(props: ComponentProps<C>) {
    if (current.failed && current.round !== round) {
      current = attempt();
    }
    const { Part } = current;
    return <Part {...props} />;
  };
}
