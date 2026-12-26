import { ChangeEvent, useState } from 'react';
import { exportExcelWorkbook, importExcelWorkbook } from '../api/excelApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import MuiButton from '@mui/material/Button';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { useAuth } from '../context/AuthContext';
import { saveBlob } from '../utils/saveBlob';
import type { ExcelImportSummary } from '../types/vision';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';

export function ImportExportPage() {
  const { token } = useAuth();
  const [summary, setSummary] = useState<ExcelImportSummary | null>(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState('');
  const [error, setError] = useState('');

  async function handleExport() {
    if (!token) {
      return;
    }
    setExporting(true);
    setExported('');
    setError('');
    try {
      const blob = await exportExcelWorkbook(token);
      const fileName = `vision-mapping-export-${new Date().toISOString().slice(0, 10)}.xlsx`;
      saveBlob(blob, fileName);
      setExported(fileName);
    } catch (exportError) {
      setError(exportError instanceof Error ? tr(exportError.message) : tr('Unable to export workbook.'));
    } finally {
      setExporting(false);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!token || !file) {
      return;
    }
    setFileName(file.name);
    setLoading(true);
    try {
      setSummary(await importExcelWorkbook(token, file));
      setError('');
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : tr('Unable to import workbook.'));
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  }

  return (
    <PageSection title={tr('Import / Export')} subtitle={tr('Move Vision Mapping data between the system and Excel.')}>
      {error && <ErrorMessage message={error} />}
      <div className="two-column">
        <Card>
          <CardHeader title={tr('Import Excel')} subheader={tr('Upload an exported .xlsx workbook to recreate its vision areas, dreams, goals, steps, and tasks.')} />
          <CardContent className="card-action">
            <MuiButton component="label" variant="outlined" color="secondary" size="small" loading={loading} loadingPosition="start" aria-busy={loading || undefined}>
              {loading ? tr('Importing...') : tr('Choose workbook')}
              <input type="file" accept=".xlsx" hidden onChange={(event) => void handleImport(event)} />
            </MuiButton>
            {fileName && <p className="field-hint">Selected: {fileName}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={tr('Export Excel')} subheader={tr('Download all current Vision Mapping data as a formatted workbook.')} />
          <CardContent className="card-action">
            <Button type="button" onClick={() => void handleExport()} disabled={exporting} aria-busy={exporting || undefined}>
              {exporting ? tr('Exporting…') : tr('Export workbook')}
            </Button>
            {exporting && <p className="field-hint" role="status">{tr('Building your workbook. This can take a few seconds.')}</p>}
            {exported && (
              <p className="field-hint" role="status">
                {tr('{file} was downloaded. Look in your Downloads folder.', { file: exported })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      {summary && (
        <Card>
          <CardHeader title={tr('Import Summary')} />
          <CardContent>
            <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="metric-card">
                <p>{tr('Records created')}</p>
                <strong>{summary.createdRecords}</strong>
              </div>
              <div className="metric-card">
                <p>{tr('Rows skipped')}</p>
                <strong>{summary.skippedRecords}</strong>
              </div>
              <div className="metric-card">
                <p>{tr('Errors')}</p>
                <strong>{summary.validationErrors.length}</strong>
              </div>
            </div>
            {Object.keys(summary.rowsBySheet).length > 0 && (
              <p className="field-hint" style={{ color: 'var(--muted-foreground)' }}>
                {Object.entries(summary.rowsBySheet).map(([sheet, count]) => `${sheet}: ${count}`).join(' · ')}
              </p>
            )}
            {summary.backupFile && (
              <p className="field-hint">
                {tr('A copy of your data from before the import was saved on the server as {file}. It is kept for 30 days; ask an admin if you need it restored.', { file: summary.backupFile })}
              </p>
            )}
            {summary.createdRecords > 0 && (
              <p className="field-hint">{tr('Open Goals, Steps, or Tasks to see the imported records.')}</p>
            )}
            {(summary.warnings ?? []).length > 0 && (
              // V17 BL-FR-41: imported rows that need attention, e.g. obstacles not on a step yet.
              <ul className="field-hint placement-missing-hint">
                {(summary.warnings ?? []).map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
            )}
            {summary.validationErrors.length > 0 && (
              <div className="stack-list">
                {summary.validationErrors.map((validationError) => (
                  <ErrorMessage message={validationError} key={validationError} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
