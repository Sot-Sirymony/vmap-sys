import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Eye } from 'lucide-react';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { ReportFormat } from '../../api/reportApi';
import { whoCanSeeText } from '../../utils/reportSharing';
import { Button } from '../common/Button';
import { ReportCoachShareCard } from './ReportCoachShareCard';
import { ReportExportHistory } from './ReportExportHistory';
import { ReportShareCard } from './ReportShareCard';
import { ICON_SIZE } from '../../design/sizes';

const FORMATS: { format: ReportFormat; label: string }[] = [
  { format: 'pdf', label: 'PDF' },
  { format: 'pptx', label: 'PowerPoint' },
  { format: 'xlsx', label: 'Excel' },
  { format: 'html', label: 'HTML' },
];

/**
 * V51 FR-51-14, FR-51-15: Who can see this. One place for a report's share
 * links (state, dates, views, sections, Stop), sharing with the coach, and the
 * download history. A report in progress cannot be shared yet (RM-FR-46), so
 * the panel says so and offers Finalise. Nothing about the sharing rules
 * changes (BR-51-02).
 */
export function WhoCanSeeThisPanel({
  token, reportId, isDraft, archived, blockReason, openLinks, coachShared, onOpenLinks, onCoachShared, downloadsKey, onFinalise, busy, onDownload, downloading,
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
  /** Downloads a file of the report, with its remembered sections and language. */
  onDownload?: (format: ReportFormat) => void;
  downloading?: ReportFormat | null;
}>) {
  return (
    <Box component="section" aria-labelledby="who-can-see-title" sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ ...surface('card'), display: 'grid', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Eye size={ICON_SIZE.nav} aria-hidden="true" />
          <Typography id="who-can-see-title" component="h2" sx={{ fontWeight: 600, fontSize: 'var(--font-body)' }}>{tr('Who can see this')}</Typography>
        </Box>
        {isDraft ? (
          <>
            <Typography variant="body2" role="status">{tr('Only you. Share once the report is final, so your reader sees the figures you checked.')}</Typography>
            <Box><Button onClick={onFinalise} disabled={busy || archived}>{tr('Finalise')}</Button></Box>
          </>
        ) : (
          <Typography variant="body2" role="status">{whoCanSeeText(openLinks, coachShared)}</Typography>
        )}
        {!isDraft && onDownload && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }} role="group" aria-label={tr('Download a file')}>
            <Typography variant="body2">{tr('Download a file')}:</Typography>
            {FORMATS.map(({ format, label }) => (
              <Button key={format} variant="secondary" disabled={busy || archived || Boolean(downloading)} onClick={() => onDownload(format)}>
                {downloading === format ? tr('Preparing…') : label}
              </Button>
            ))}
          </Box>
        )}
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
