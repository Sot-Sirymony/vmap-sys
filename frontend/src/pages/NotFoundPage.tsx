import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '../components/common/Button';
import { useCommandPalette } from '../components/layout/command-palette-context';
import { usePageTitle } from '../hooks/usePageTitle';
import { tr } from '../i18n/translate';

/** V102 (FR-102-22): a wrong address says so, inside the menu, and offers two ways on. Its title takes the focus, so it is read out. */
export function NotFoundPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { openPalette } = useCommandPalette();
  const heading = useRef<HTMLHeadingElement>(null);
  const title = tr('This page does not exist');
  usePageTitle(title);
  useEffect(() => heading.current?.focus(), [pathname]);
  return (
    <section className="page-problem" aria-labelledby="not-found-title">
      <h1 id="not-found-title" ref={heading} tabIndex={-1} aria-describedby="not-found-text">{title}</h1>
      <p id="not-found-text">{tr('No page has this address:')} <code>{decoded(pathname)}</code></p>
      <div className="row-actions">
        <Button onClick={() => navigate('/today')}>{tr('Go to Today')}</Button>
        <Button variant="secondary" onClick={openPalette}>{tr('Search')}</Button>
      </div>
    </section>
  );
}

/** The address as the person typed it; a broken one is shown as it is. */
function decoded(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}
