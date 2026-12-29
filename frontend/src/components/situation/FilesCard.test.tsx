import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import {
  deleteSituationFile, downloadSituationFile, getSituationFileText, listSituationFiles, preparePastedText, readSituationText, saveSituationPart,
  uploadSituationFile,
} from '../../api/situationApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import type { CurrentSituation, SituationFact, SituationFile } from '../../types/situation';
import { saveBlob } from '../../utils/saveBlob';
import { FilesCard } from './FilesCard';

vi.mock('../../api/situationApi');
vi.mock('../../api/aiApi');
vi.mock('../../utils/saveBlob');

const situation: CurrentSituation = {
  started: true, roleTitle: 'Clerk', organisation: null, roleSince: null, duties: null, background: null, tools: null, limits: null, hoursPerWeek: null,
  entries: [], fields: [], noAiParts: [], privateParts: [], checkedAt: null, checkDue: false,
};
const word: SituationFile = { id: 1, kind: 'RESUME', fileName: 'cv.docx', type: 'DOCX', sizeBytes: 10, latest: true, uploadedAt: '2026-12-01T00:00:00Z' };
const older: SituationFile = { ...word, id: 2, fileName: 'old.pdf', type: 'PDF', latest: false };
const fact: SituationFact = { kind: 'SKILL', title: 'Excell', organisation: null, details: null, startDate: null, endDate: null, evidence: 'Used Excel' };
const status = (reason: string) => ({ available: reason === 'OK', reason, consentGiven: reason === 'OK', consentAt: null, dailyLimit: 20, messagesLeftToday: 5, pagesOff: [] });
const onSaved = vi.fn();
const show = () => renderPage(<FilesCard token="token" situation={situation} onSaved={onSaved} />);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listSituationFiles).mockResolvedValue([word, older]);
  vi.mocked(getAiStatus).mockResolvedValue(status('OK') as never);
});

describe('V134: resume and cover letter (FR-134-09 to 15)', () => {
  it('lists the present and the earlier file, and downloads one', async () => {
    const blob = new Blob(['x']);
    vi.mocked(downloadSituationFile).mockResolvedValue(blob);
    show();
    expect(await screen.findByText(/Earlier version, added on/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Read it for me' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Download old.pdf' }));
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith(blob, 'old.pdf'));
  });

  it('uploads a file, and says at once when it is too large', async () => {
    vi.mocked(listSituationFiles).mockResolvedValue([]);
    vi.mocked(uploadSituationFile).mockResolvedValue([{ ...word, type: 'PDF', fileName: 'cv.pdf' }]);
    show();
    expect(await screen.findByRole('button', { name: 'Upload: Resume' })).toBeInTheDocument();
    const big = new File(['x'], 'big.pdf');
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
    fireEvent.change(screen.getByTestId('file-RESUME'), { target: { files: [big] } });
    expect(await screen.findByText(/larger than 5 MB/)).toBeInTheDocument();
    expect(uploadSituationFile).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('file-RESUME'), { target: { files: [new File(['x'], 'cv.pdf')] } });
    expect(await screen.findByRole('button', { name: 'Read it for me' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replace: Resume' })).toBeInTheDocument();
  });

  it('deletes only after a question that names the backups', async () => {
    vi.mocked(deleteSituationFile).mockResolvedValue(undefined);
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete old.pdf' }));
    expect(screen.getByText(/Backups of the database may hold a copy/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
    await waitFor(() => expect(screen.queryByText('old.pdf', { exact: false })).not.toBeInTheDocument());
    expect(deleteSituationFile).toHaveBeenCalledWith('token', 2);
  });

  it('shows the text first, sends it as changed, and saves a corrected fact only on Use this', async () => {
    vi.mocked(getSituationFileText).mockResolvedValue({ text: 'Dara Used Excel', shortened: true });
    vi.mocked(readSituationText).mockResolvedValue({ facts: [fact, { ...fact, kind: 'CURRENT_ROLE', title: 'Data officer', details: 'Reports', startDate: '2021-03-01' }] });
    vi.mocked(saveSituationPart).mockResolvedValue(situation);
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Read it for me' }));
    const text = await screen.findByRole('textbox', { name: 'Text to send' });
    expect(text).toHaveValue('Dara Used Excel');
    expect(screen.getByText(/its end was cut off/)).toBeInTheDocument();
    fireEvent.change(text, { target: { value: 'Used Excel' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send to AI' })).toBeEnabled());
    expect(readSituationText).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Send to AI' }));
    expect(readSituationText).toHaveBeenCalledWith('token', 'RESUME', 'Used Excel', 'en');

    const skill = within(await screen.findByRole('group', { name: 'Skill: Excell' }));
    expect(skill.getByText('From your text: “Used Excel”')).toBeInTheDocument();
    expect(saveSituationPart).not.toHaveBeenCalled();
    await userEvent.type(skill.getByRole('textbox'), '{Backspace}');
    await userEvent.click(skill.getByRole('button', { name: 'Use this' }));
    expect(saveSituationPart).toHaveBeenCalledWith('token', 'SKILLS', expect.objectContaining({ entries: [expect.objectContaining({ title: 'Excel', source: 'RESUME' })] }));
    expect(await skill.findByText(/Saved to your situation/)).toBeInTheDocument();

    const role = within(screen.getByRole('group', { name: 'Current role: Data officer' }));
    expect(role.getByText('On the page now: Clerk')).toBeInTheDocument();
    expect(role.getByText('2021-03 – …')).toBeInTheDocument();
    await userEvent.click(role.getByRole('button', { name: 'Leave out' }));
    expect(screen.queryByRole('group', { name: 'Current role: Data officer' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(saveSituationPart).toHaveBeenCalledTimes(1);
  });

  it('keeps each window open with the reason when the server refuses', async () => {
    vi.mocked(deleteSituationFile).mockRejectedValue(new Error('The file is in use.'));
    vi.mocked(getSituationFileText).mockResolvedValue({ text: 'Used Excel', shortened: false });
    vi.mocked(readSituationText).mockRejectedValueOnce(new Error('AI is busy.')).mockResolvedValue({ facts: [fact] });
    vi.mocked(saveSituationPart).mockRejectedValue(new Error('Too many rows.'));
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete old.pdf' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete for good' }));
    await expectErrorInDialog('The file is in use.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await userEvent.click(await screen.findByRole('button', { name: 'Read it for me' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send to AI' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Send to AI' }));
    await expectErrorInDialog('AI is busy.');
    expect(screen.getByRole('textbox', { name: 'Text to send' })).toHaveValue('Used Excel');
    await userEvent.click(screen.getByRole('button', { name: 'Send to AI' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Use this' }));
    await expectErrorInDialog('Too many rows.');
    expect(screen.getByRole('button', { name: 'Use this' })).toBeInTheDocument();
  });

  it('says why a PDF cannot be read, and what to do instead', async () => {
    vi.mocked(listSituationFiles).mockResolvedValue([{ ...word, type: 'PDF', fileName: 'cv.pdf' }]);
    vi.mocked(getSituationFileText).mockRejectedValue(new Error('The words of this PDF cannot be read reliably. Upload the document as a Word file, or paste its text.'));
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Read it for me' }));
    await expectErrorInDialog('or paste its text');
    expect(screen.queryByRole('button', { name: 'Send to AI' })).not.toBeInTheDocument();
  });

  it('takes a pasted text, and cannot send it without consent', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(status('NO_CONSENT') as never);
    vi.mocked(preparePastedText).mockResolvedValue({ text: 'Call […]', shortened: false });
    show();
    await userEvent.click(await screen.findByRole('button', { name: 'Paste the text: Cover letter' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Call 012 345 678' } });
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('textbox', { name: 'Text to send' })).toHaveValue('Call […]');
    expect(screen.getByRole('button', { name: 'Allow AI' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send to AI' })).toBeDisabled();
  });

  it('says so when nothing new was found, and when the files cannot be loaded', async () => {
    vi.mocked(listSituationFiles).mockRejectedValueOnce(new Error('x')).mockResolvedValue([word]);
    vi.mocked(getSituationFileText).mockResolvedValue({ text: 'x', shortened: false });
    vi.mocked(readSituationText).mockResolvedValue({ facts: [] });
    show();
    expect(await screen.findByText('Your files could not be loaded.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Read it for me' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send to AI' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Send to AI' }));
    expect(await screen.findByText(/AI found no new facts/)).toBeInTheDocument();
  });
});
