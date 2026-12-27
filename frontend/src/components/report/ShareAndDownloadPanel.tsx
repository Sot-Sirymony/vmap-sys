import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Eye } from 'lucide-react';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import { whoCanSeeText } from '../../utils/reportSharing';
import { Button } from '../common/Button';
import { ReportCoachShareCard } from './ReportCoachShareCard';
import { ReportExportHistory } from './ReportExportHistory';
import { ReportShareCard } from './ReportShareCard';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V51 FR-51-14, FR-51-15, V110 (FR-110-27, FR-110-29, D-110-5): everything that
 * leaves the app, in one place: who can see the report, its files, its share
 * links (state, dates, views, sections, Stop), its coach, and the download
 * history. A report in progress gives a draft copy; links and the coach wait
 * until it is final (RM-FR-46, BR-51-02).
 */
export function ShareAndDownloadPanel({
  token, reportId, isDraft, archived, blockReason, openLinks, coachShared, onOpenLinks, onCoachShared, downloadsKey, onFinalise, busy, files,
}: Readonly<{
  token: string;
  reportId: number;
  isDraft: boolean;
  archived: boolean;
  /** Why a final report cannot be shared (archived, or failed its check), or empty. */
  blockReason: string;
  openLinks: number;
  coachShared: boolean;
  onOpenLinks: (count: number) => void;
  onCoachShared: (shared: boolean) => void;
  downloadsKey: string;
  onFinalise: () => void;
  busy: boolean;
  /** The files, with what they include. */
  files: ReactNode;
}>) {
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Box component="section" aria-labelledby="who-can-see-title" sx={{ ...surface('card'), display: 'grid', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Eye size={ICON_SIZE.nav} aria-hidden="true" />
          <Typography id="who-can-see-title" component="h2" sx={{ fontWeight: 600, fontSize: 'var(--font-body)' }}>{tr('Who can see this')}</Typography>
        </Box>
        {isDraft ? (
          <>
            <Typography variant="body2" role="status">{tr('Only you. Share once the report is final, so your reader sees the figures you checked.')}</Typography>
            <Typography variant="body2">{tr('A share link and your coach need a final report.')}</Typography>
            <Box><Button variant="secondary" onClick={onFinalise} disabled={busy || archived}>{tr('Finalise')}</Button></Box>
          </>
        ) : (
          <Typography variant="body2" role="status">{whoCanSeeText(openLinks, coachShared)}</Typography>
        )}
      </Box>
      <Box component="section" id="report-files" aria-labelledby="report-files-title" sx={{ display: 'grid', gap: 1.5, scrollMarginTop: 80 }}>
        <Typography id="report-files-title" component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
          {isDraft ? tr('Download a draft copy') : tr('Files')}
        </Typography>
        {files}
      </Box>
      {!isDraft && (
        <>
          <Box id="report-share-link" sx={{ scrollMarginTop: 80 }}>
            <ReportShareCard token={token} reportId={reportId} onOpenLinks={onOpenLinks} reloadKey={`${archived}`} disabledReason={blockReason} />
          </Box>
          <Box id="report-share-coach" sx={{ scrollMarginTop: 80 }}>
            <ReportCoachShareCard token={token} reportId={reportId} onShared={onCoachShared} reloadKey={`${archived}`} disabledReason={blockReason} />
          </Box>
        </>
      )}
      <ReportExportHistory token={token} reportId={reportId} reloadKey={downloadsKey} />
    </Box>
  );
}
