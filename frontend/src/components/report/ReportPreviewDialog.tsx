import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { previewSavedReport } from '../../api/savedReportApi';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { ReportSection, SharedReport } from '../../types/vision';
import { ALL_SECTIONS, SECTION_LABELS } from '../../utils/managementReport';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { DEFAULT_SHARE_SECTIONS } from './ReportShareCard';
import { SharedReportView } from './SharedReportView';

/**
 * V50 FR-50-10: Preview as reader. Shows the shared view of this report
 * (in progress or final) with the chosen sections, exactly as a reviewer or
 * coach would see it. It never makes a link (NFR-50-03).
 */
export function ReportPreviewDialog({ token, reportId, onClose }: Readonly<{ token: string; reportId: number; onClose: () => void }>) {
  const fullScreen = useMediaQuery('(max-width:599.95px)');
  const [sections, setSections] = useState<ReportSection[]>(DEFAULT_SHARE_SECTIONS);
  const [preview, setPreview] = useState<SharedReport | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setError('');
    previewSavedReport(token, reportId, sections)
      .then((next) => active && setPreview(next))
      .catch((loadError) => active && setError(loadError instanceof Error ? loadError.message : tr('Unable to load the preview.')));
    return () => {
      active = false;
    };
  }, [token, reportId, sections]);

  function toggle(section: ReportSection, on: boolean) {
    setSections(ALL_SECTIONS.filter((value) => (value === section ? on : sections.includes(value))));
  }

  return (
    <Dialog open onClose={onClose} fullScreen={fullScreen} fullWidth maxWidth="lg" aria-labelledby="report-preview-title">
      <DialogTitle id="report-preview-title">{tr('Preview as reader')}</DialogTitle>
      <DialogContent dividers sx={{ display: 'grid', gap: 2 }}>
        <Alert severity="info">
          {tr('This is what a reviewer or your coach sees with these sections. No link is made until you share it.')}
        </Alert>
        <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Typography component="legend" variant="body2" sx={{ mb: 0.5 }}>{tr('Sections the reader sees')}</Typography>
          {ALL_SECTIONS.map((section) => (
            <label className="checkbox-field" key={section}>
              <Checkbox checked={sections.includes(section)} onChange={(event) => toggle(section, event.target.checked)} />
              {tr(SECTION_LABELS[section])}
            </label>
          ))}
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        {!preview && !error && <Loading />}
        {preview && (
          <Box sx={{ ...surface('card'), p: { xs: 1.5, sm: 3 } }} data-testid="reader-preview">
            <SharedReportView shared={preview} reloadKey={`preview-${reportId}-${sections.join(',')}`} titleLevel="h2"
              sharedLine={tr('{name} shared this report with you', { name: preview.sharedBy })} />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{tr('Close the preview')}</Button>
      </DialogActions>
    </Dialog>
  );
}
