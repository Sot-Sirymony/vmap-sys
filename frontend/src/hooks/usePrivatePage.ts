import { useEffect } from 'react';

/**
 * RM-FR-47: keeps a page opened by a private link out of search engines and stops the
 * browser sending its address (which holds the token) to other sites, while
 * the page is open.
 */
export function usePrivatePage() {
  useEffect(() => {
    const added = [
      { name: 'robots', content: 'noindex, nofollow' },
      { name: 'referrer', content: 'no-referrer' },
    ].map(({ name, content }) => {
      const meta = document.createElement('meta');
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
      return meta;
    });
    return () => added.forEach((meta) => meta.remove());
  }, []);
}
