import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { checkExcelWorkbook, exportExcelWorkbook, importExcelWorkbook, listUndoableImports } from '../api/excelApi';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ImportCheckCard } from '../components/excel/ImportCheckCard';
import { ImportRemarks } from '../components/excel/ImportRemarks';
import { UndoImport } from '../components/excel/UndoImport';
import { useAuth } from '../context/AuthContext';
import { localDateIso } from '../utils/localDate';
import { saveBlob } from '../utils/saveBlob';
import type { ExcelImportCheck, ExcelImportSummary, ExistingRows, UndoableImport } from '../types/vision';
import { PageSection } from './PageSection';
import { formatDateTime } from '../i18n/formatDate';
import { tr } from '../i18n/translate';

export function ImportExportPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ExcelImportSummary | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ExcelImportCheck | null>(null);
  const [existing, setExisting] = useState<ExistingRows>('LEAVE_OUT');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [undone, setUndone] = useState(false);
  const [recent, setRecent] = useState<UndoableImport[]>([]);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState('');
  const [exportError, setExportError] = useState('');
  const [checkError, setCheckError] = useState('');
  const chooser = useRef<HTMLInputElement>(null);

  // Without this list the page still works; it only offers no undo of earlier imports.
  const loadRecent = useCallback(() => {
    if (token) listUndoableImports(token).then(setRecent).catch(() => setRecent([]));
  }, [token]);

  useEffect(loadRecent, [loadRecent]);

  // The check and the summary appear below the buttons, so a keyboard or screen reader is taken there.
  useEffect(() => {
    if (check || summary) resultHeading.current?.focus();
  }, [check, summary]);

  async function handleExport() {
    if (!token) {
      return;
    }
    setExporting(true);
    setExported('');
    setExportError('');
    try {
      const blob = await exportExcelWorkbook(token);
      const fileName = `vision-mapping-export-${localDateIso()}.xlsx`;
      saveBlob(blob, fileName);
      setExported(fileName);
    } catch (failure) {
      setExportError(failure instanceof Error ? tr(failure.message) : tr('Unable to export workbook.'));
    } finally {
      setExporting(false);
    }
  }

  /** V108 (FR-110-06): choosing a file only looks at it. */
  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const chosen = input.files?.[0];
    if (!chosen) {
      return;
    }
    await checkFile(chosen);
    input.value = '';
  }

  async function checkFile(chosen: File) {
    if (!token) {
      return;
    }
    setFile(chosen);
    setCheck(null);
    setSummary(null);
    setUndone(false);
    setExisting('LEAVE_OUT');
    setAddError('');
    setCheckError('');
    setLoading(true);
    try {
      setCheck(await checkExcelWorkbook(token, chosen));
    } catch (failure) {
      setCheckError(failure instanceof Error ? tr(failure.message) : tr('Unable to read this workbook.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleAdd() {
    if (!token || !file) {
      return;
    }
    setAdding(true);
    setAddError('');
    try {
      const result = await importExcelWorkbook(token, file, existing);
      setCheck(null);
      setSummary(result);
      loadRecent();
    } catch (importError) {
      setAddError(importError instanceof Error ? tr(importError.message) : tr('Unable to import workbook.'));
    } finally {
      setAdding(false);
    }
  }

  function handleUndone() {
    setSummary(null);
    setUndone(true);
    loadRecent();
  }

  const others = recent.filter((item) => item.id !== summary?.importId);

  return (
    <PageSection title={tr('Import / Export')} subtitle={tr('Move Vision Mapping data between the system and Excel.')}>
      <div className="two-column">
        <Card>
          <CardHeader title={tr('Import Excel')} subheader={tr('Upload an exported .xlsx workbook to recreate its vision areas, dreams, goals, steps, and tasks.')} />
          <CardContent className="card-action">
            <MuiButton component="label" variant="outlined" color="secondary" size="small" loading={loading} loadingPosition="start" aria-busy={loading || undefined}>
              {loading ? tr('Checking the file…') : tr('Choose workbook')}
              <input ref={chooser} type="file" accept=".xlsx" hidden onChange={(event) => void handleFile(event)} />
            </MuiButton>
            <p className="field-hint">{tr('You see what a file adds before anything is added.')}</p>
            {/* V110 (FR-110-12): what a file can bring back, said before one is chosen. */}
            <p className="field-hint">{tr('Read from the file: vision areas, dreams, goals, steps, tasks, obstacles and helpers.')}</p>
            {checkError && file && (
              <ErrorMessage message={`${file.name}: ${checkError}`} tryAgain onRetry={() => void checkFile(file)} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={tr('Export Excel')} subheader={tr('Download all current Vision Mapping data as a formatted workbook.')} />
          <CardContent className="card-action">
            <Button type="button" variant={check || summary ? 'secondary' : 'primary'} onClick={() => void handleExport()} disabled={exporting} aria-busy={exporting || undefined}>
              {exporting ? tr('Exporting…') : tr('Export workbook')}
            </Button>
            <p className="field-hint">
              {tr('Archived plan records are not in the file. Partners, messages, reviews and progress notes in it are for reading only: an import does not bring them back.')}
            </p>
            {exportError && <ErrorMessage message={exportError} tryAgain onRetry={() => void handleExport()} />}
            {exporting && <p className="field-hint" role="status">{tr('Building your workbook. This can take a few seconds.')}</p>}
            {exported && (
              <p className="field-hint" role="status">
                {tr('{file} was downloaded. Look in your Downloads folder.', { file: exported })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      {undone && <p role="status">{tr('The import was undone. What it added is in the archive.')}</p>}
      {check && file && (
        <ImportCheckCard check={check} fileName={file.name} existing={existing} onExisting={setExisting} onAdd={() => void handleAdd()}
          onCancel={() => setCheck(null)} onChooseAnother={() => chooser.current?.click()} adding={adding} error={addError} headingRef={resultHeading} />
      )}
      {summary && token && (
        <Card component="section" aria-labelledby="import-summary">
          <CardContent sx={{ display: 'grid', gap: 2 }}>
            <Typography id="import-summary" variant="h6" component="h2" ref={resultHeading} tabIndex={-1}>{tr('Import Summary')}</Typography>
            <Typography variant="body1" role="status">
              {tr('{count} records were added.', { count: summary.createdRecords })}
              {summary.alreadyThere > 0 && ` ${tr('{count} rows were left out, because they are already in your plan.', { count: summary.alreadyThere })}`}
              {summary.skippedRecords > 0 && ` ${tr('{count} rows were skipped.', { count: summary.skippedRecords })}`}
            </Typography>
            <ImportRemarks title={tr('Skipped, and why')} remarks={summary.problems} />
            <ImportRemarks title={tr('Good to know')} remarks={summary.remarks} />
            {summary.backupFile && (
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                {tr('A copy of your data from before the import was saved on the server as {file}. It is kept for 30 days; ask an admin if you need it restored.', { file: summary.backupFile })}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              {summary.createdRecords > 0 && <Button onClick={() => navigate('/vision-map')}>{tr('Open the Vision Map')}</Button>}
              {summary.importId != null && <UndoImport token={token} id={summary.importId} fileName={file?.name ?? ''} onUndone={handleUndone} />}
            </Box>
          </CardContent>
        </Card>
      )}
      {token && others.length > 0 && (
        <Card component="section" aria-labelledby="recent-imports">
          <CardContent>
            <Typography id="recent-imports" variant="h6" component="h2">{tr('Imports you can undo')}</Typography>
            <Typography variant="body2" color="text.secondary">{tr('For 7 days after an import, Undo moves what it added to the archive.')}</Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {others.map((item) => (
                <Box component="li" key={item.id} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', py: 1 }}>
                  <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography variant="body1">{item.fileName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatDateTime(new Date(item.importedAt))} · {tr('{count} records', { count: item.records })}
                    </Typography>
                  </Box>
                  <UndoImport token={token} id={item.id} fileName={item.fileName} onUndone={handleUndone} />
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}
    </PageSection>
  );
}
