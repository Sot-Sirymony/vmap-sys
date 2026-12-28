import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as excelApi from '../api/excelApi';
import { setCurrentLanguage } from '../i18n/translate';
import { renderPage } from '../test/render';
import { expectErrorInDialog } from '../test/dialogErrors';
import type { ExcelImportSummary, ImportOutcome, ImportRemark, UndoableImport } from '../types/vision';
import { ImportExportPage } from './ImportExportPage';

vi.mock('../api/excelApi');

const workbook = () => new File(['xlsx'], 'my-vision-map.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;

const outcome = (overrides: Partial<ImportOutcome> = {}): ImportOutcome => ({
  toAdd: 1, skipped: 0, alreadyThere: 0, toAddBySheet: { 'Vision Areas': 0, Tasks: 1 }, alreadyThereBySheet: {}, problems: [], remarks: [], ...overrides,
});

const summary = (overrides: Partial<ExcelImportSummary> = {}): ExcelImportSummary => ({
  createdRecords: 1, skippedRecords: 0, validationErrors: [], rowsBySheet: { Tasks: 1 }, alreadyThere: 0, problems: [], remarks: [], importId: 7,
  backupFile: 'vision-mapping-backup-20261107-101010-0a1b2c3d.xlsx', ...overrides,
});

const earlier = (overrides: Partial<UndoableImport> = {}): UndoableImport => ({
  id: 7, fileName: 'my-vision-map.xlsx', importedAt: '2026-12-26T10:15:00', undoUntil: '2027-01-02T10:15:00', records: 46, addedSince: 0, ...overrides,
});

const tooLong: ImportRemark = { sheet: 'Tasks', row: 5, message: '"{column}" is too long. It can have at most {max} characters.', values: { column: 'Title', max: '220' } };

describe('ImportExportPage (CLAUDE.md page 11)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(excelApi.listUndoableImports).mockResolvedValue([]);
    URL.createObjectURL = vi.fn(() => 'blob:workbook');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => setCurrentLanguage('en'));

  it('accepts only .xlsx workbooks', () => {
    renderPage(<ImportExportPage />);
    expect(fileInput()).toHaveAttribute('accept', '.xlsx');
  });

  it('only looks at a chosen file, leaves out what is there, and adds after the button that says how much (AC-108-17, AC-110-04, AC-110-05)', async () => {
    vi.mocked(excelApi.checkExcelWorkbook).mockResolvedValue({
      leaveOut: outcome({ alreadyThere: 5, alreadyThereBySheet: { 'Vision Areas': 1, Tasks: 4 }, skipped: 1, problems: [tooLong] }),
      addAgain: outcome({ toAdd: 6, toAddBySheet: { 'Vision Areas': 1, Tasks: 5 }, skipped: 1, problems: [tooLong] }),
    });
    vi.mocked(excelApi.importExcelWorkbook).mockResolvedValue(summary({ alreadyThere: 5, skippedRecords: 1, problems: [tooLong] }));
    renderPage(<ImportExportPage />);
    const file = workbook();
    await userEvent.upload(fileInput(), file);

    const card = within(await screen.findByRole('region', { name: 'What this file adds' }));
    expect(screen.getByRole('heading', { name: 'What this file adds' })).toHaveFocus();
    expect(excelApi.importExcelWorkbook).not.toHaveBeenCalled();
    expect(card.getByText('my-vision-map.xlsx')).toBeInTheDocument();
    expect(card.getByText('1 record will be added. 1 row will be skipped.')).toBeInTheDocument();
    expect(card.getByText('Tasks: 1 to add, 4 already in your plan')).toBeInTheDocument();
    expect(card.getByText('Tasks, row 5: "Title" is too long. It can have at most 220 characters.')).toBeInTheDocument();
    expect(card.getByRole('radio', { name: 'Leave them out' })).toBeChecked();
    await userEvent.click(card.getByRole('radio', { name: 'Add them again' }));
    expect(card.getByText('You then have them twice.')).toBeInTheDocument();
    expect(card.getByRole('button', { name: 'Add 6 records' })).toBeInTheDocument();
    await userEvent.click(card.getByRole('radio', { name: 'Leave them out' }));
    await userEvent.click(card.getByRole('button', { name: 'Add 1 record' }));

    expect(excelApi.importExcelWorkbook).toHaveBeenCalledExactlyOnceWith('token', file, 'LEAVE_OUT');
    const done = within(await screen.findByRole('region', { name: 'Import Summary' }));
    expect(done.getByText('1 record was added. 5 rows were left out, because they are already in your plan. 1 row was skipped.')).toBeInTheDocument();
    expect(done.getByText(/saved on the server as vision-mapping-backup-20261107-101010-0a1b2c3d\.xlsx\. It is kept for 30 days/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'What this file adds' })).not.toBeInTheDocument();
    // The input is cleared, so the same file can be chosen again.
    expect(fileInput().value).toBe('');
    await userEvent.click(done.getByRole('button', { name: 'Open the Vision Map' }));
    expect(screen.getByLabelText('Current location')).toHaveTextContent('/vision-map');
  });

  it('adds nothing on Cancel, and has no button when there is nothing to add (AC-110-04, AC-110-07)', async () => {
    const nothing = outcome({ toAdd: 0, toAddBySheet: { Tasks: 0 }, problems: [{ message: 'This file is not a readable .xlsx workbook.', values: {} }] });
    vi.mocked(excelApi.checkExcelWorkbook).mockResolvedValue({ leaveOut: nothing, addAgain: nothing });
    renderPage(<ImportExportPage />);
    await userEvent.upload(fileInput(), workbook());
    expect(await screen.findByText('This file has nothing to add.')).toBeInTheDocument();
    expect(screen.getByText('This file is not a readable .xlsx workbook.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Add/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('This file has nothing to add.')).not.toBeInTheDocument();
    expect(excelApi.importExcelWorkbook).not.toHaveBeenCalled();
  });

  it('shows ten reasons first and the rest on request', async () => {
    const problems = Array.from({ length: 12 }, (_, index) => ({ ...tooLong, row: index + 2 }));
    vi.mocked(excelApi.checkExcelWorkbook).mockResolvedValue({ leaveOut: outcome({ problems }), addAgain: outcome({ problems }) });
    renderPage(<ImportExportPage />);
    await userEvent.upload(fileInput(), workbook());
    const reasons = within(await screen.findByRole('region', { name: 'Skipped, and why' }));
    expect(reasons.getAllByRole('listitem')).toHaveLength(10);
    await userEvent.click(reasons.getByRole('button', { name: 'Show all 12' }));
    expect(reasons.getAllByRole('listitem')).toHaveLength(12);
  });

  it('shows why a check or an import failed, and keeps the check', async () => {
    vi.mocked(excelApi.checkExcelWorkbook).mockRejectedValueOnce(new Error('No connection')).mockResolvedValue({ leaveOut: outcome(), addAgain: outcome() });
    vi.mocked(excelApi.importExcelWorkbook).mockRejectedValue(new Error('Not now'));
    renderPage(<ImportExportPage />);
    await userEvent.upload(fileInput(), workbook());
    // V110 (FR-110-12): the message is in the Import card, and Try again checks the same file.
    const importCard = screen.getByText('Import Excel').closest('.MuiCard-root') as HTMLElement;
    expect(await within(importCard).findByText(/: No connection$/)).toBeInTheDocument();
    await userEvent.click(within(importCard).getByRole('button', { name: 'Try again' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add 1 record' }));
    expect(await screen.findByText('Not now')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add 1 record' })).toBeEnabled();
  });

  it('undoes an import of the days before without a question (AC-108-18)', async () => {
    vi.mocked(excelApi.listUndoableImports).mockResolvedValueOnce([earlier()]).mockResolvedValueOnce([earlier()]).mockResolvedValue([]);
    vi.mocked(excelApi.undoImport).mockResolvedValue(undefined);
    renderPage(<ImportExportPage />);
    const list = within(await screen.findByRole('region', { name: 'Imports you can undo' }));
    expect(list.getByText('Dec 26, 2026, 10:15 · 46 records')).toBeInTheDocument();
    await userEvent.click(list.getByRole('button', { name: 'Undo the import of my-vision-map.xlsx' }));
    expect(await screen.findByText('The import was undone. What it added is in the archive.')).toBeInTheDocument();
    expect(excelApi.undoImport).toHaveBeenCalledExactlyOnceWith('token', 7, false);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Imports you can undo' })).not.toBeInTheDocument());
  });

  it('asks first when something was added under the records since, and keeps the question when it is refused (FR-110-10)', async () => {
    vi.mocked(excelApi.listUndoableImports).mockResolvedValueOnce([earlier()]).mockResolvedValue([earlier({ addedSince: 2 })]);
    vi.mocked(excelApi.undoImport).mockRejectedValueOnce(new Error('Not now')).mockResolvedValue(undefined);
    renderPage(<ImportExportPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Undo the import of my-vision-map.xlsx' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Undo this import?' }));
    expect(dialog.getByText('You added 2 items under these records since. They go to the archive too, and you can restore them there.')).toBeInTheDocument();
    expect(excelApi.undoImport).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole('button', { name: 'Undo the import' }));
    await expectErrorInDialog('Not now');
    await userEvent.click(dialog.getByRole('button', { name: 'Undo the import' }));
    expect(await screen.findByText('The import was undone. What it added is in the archive.')).toBeInTheDocument();
    expect(excelApi.undoImport).toHaveBeenLastCalledWith('token', 7, true);
  });

  it('downloads the export as a dated .xlsx file, says so, and releases the file a minute later', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(excelApi.exportExcelWorkbook).mockResolvedValue(new Blob(['xlsx']));
    let onPage = false;
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      onPage = this.isConnected;
    });
    renderPage(<ImportExportPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Export workbook' }));

    await waitFor(() => expect(click).toHaveBeenCalled());
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^vision-mapping-export-\d{4}-\d{2}-\d{2}\.xlsx$/);
    expect(link.href).toBe('blob:workbook');
    // Safari and Firefox need the link on the page and the address kept a while.
    expect(onPage).toBe(true);
    expect(link.isConnected).toBe(false);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    expect(await screen.findByText(/vision-mapping-export-.*\.xlsx was downloaded\. Look in your Downloads folder\./)).toBeInTheDocument();
    vi.advanceTimersByTime(60_000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:workbook');
    click.mockRestore();
    vi.useRealTimers();
  });

  it('shows that it is working and stops a second click while the workbook is built', async () => {
    let finish: (blob: Blob) => void = () => undefined;
    vi.mocked(excelApi.exportExcelWorkbook).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    renderPage(<ImportExportPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Export workbook' }));
    expect(screen.getByRole('button', { name: 'Exporting…' })).toBeDisabled();
    expect(screen.getByText('Building your workbook. This can take a few seconds.')).toBeInTheDocument();
    finish(new Blob(['xlsx']));
    expect(await screen.findByRole('button', { name: 'Export workbook' })).toBeEnabled();
    expect(excelApi.exportExcelWorkbook).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  it('shows why an export failed', async () => {
    vi.mocked(excelApi.exportExcelWorkbook).mockRejectedValue(new Error('Export failed with status 500'));
    renderPage(<ImportExportPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Export workbook' }));
    expect(await screen.findByText('Export failed with status 500')).toBeInTheDocument();
  });

  it('shows the page in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    vi.mocked(excelApi.checkExcelWorkbook).mockResolvedValue({ leaveOut: outcome({ problems: [tooLong] }), addAgain: outcome() });
    renderPage(<ImportExportPage />);
    expect(screen.getByText('ជ្រើសសៀវភៅបញ្ជី')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'នាំចេញសៀវភៅបញ្ជី' })).toBeInTheDocument();
    await userEvent.upload(fileInput(), workbook());
    // AC-108-19: the reason is in Khmer, with sheet and row.
    expect(await screen.findByText('Tasks ជួរទី 5៖ "Title" វែងពេក។ វាអាចមានច្រើនបំផុត 220 តួអក្សរ។')).toBeInTheDocument();
  });
});
