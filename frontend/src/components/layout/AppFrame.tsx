import { ArchiveProvider } from '../../context/ArchiveContext';
import { AppLayout } from './AppLayout';

/** The menu and the pages in it. Archive and restore live here: no page before sign-in uses them (V114, NFR-114-05). */
export function AppFrame() {
  return <ArchiveProvider><AppLayout /></ArchiveProvider>;
}
