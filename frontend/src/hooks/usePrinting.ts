import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * V125 (FR-125-31): true while the browser prints, so a page can put on paper what waits behind a button on the screen.
 * Paper is light: the dark colours are off while it prints.
 */
export function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    let theme: string | undefined;
    // The browser takes the page as it is when the event ends, so the change cannot wait.
    const before = () => {
      theme = root.dataset.theme;
      if (theme === 'dark') root.dataset.theme = 'light';
      flushSync(() => setPrinting(true));
    };
    const after = () => {
      if (theme) root.dataset.theme = theme;
      setPrinting(false);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  return printing;
}
