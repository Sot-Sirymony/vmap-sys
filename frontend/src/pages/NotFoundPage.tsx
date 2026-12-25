import { useLocation, useNavigate } from 'react-router';
import { Button } from '../components/common/Button';
import { useCommandPalette } from '../components/layout/command-palette-context';
import { tr } from '../i18n/translate';

/**
 * V102 (FR-102-22): a wrong address says so, inside the menu, and offers two ways on. Its name in the
 * browser and the focus on its title come from V101 (config/pageNames.ts, PageNavigation).
 */
export function NotFoundPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { openPalette } = useCommandPalette();
  return (
    <section className="page-problem" aria-labelledby="not-found-title">
      <h1 id="not-found-title">{tr('This page does not exist')}</h1>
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
