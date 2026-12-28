import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listUiTextOverrides, resetUiTextOverride, saveUiTextOverride } from '../api/uiTextApi';
import { InterfaceTextPage } from './InterfaceTextPage';

let role = 'ADMIN';
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { role } }) }));
vi.mock('../api/uiTextApi', () => ({
  listUiTextOverrides: vi.fn(),
  saveUiTextOverride: vi.fn(),
  resetUiTextOverride: vi.fn(),
}));

describe('InterfaceTextPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    role = 'ADMIN';
    vi.mocked(listUiTextOverrides).mockResolvedValue([]);
  });

  it('turns a non-admin away without loading anything', () => {
    role = 'USER';
    render(<MemoryRouter><InterfaceTextPage /></MemoryRouter>);
    expect(screen.getByText('Only an administrator can edit interface text.')).toBeInTheDocument();
    expect(listUiTextOverrides).not.toHaveBeenCalled();
  });

  it('finds a string by its English text, saves a change, then resets it', async () => {
    const saved = { id: 7, language: 'km' as const, sourceText: 'Today', text: 'ថ្ងៃនេះរបស់ខ្ញុំ', updatedAt: '2026-11-02T00:00:00Z' };
    vi.mocked(saveUiTextOverride).mockResolvedValue(saved);
    vi.mocked(resetUiTextOverride).mockResolvedValue(undefined);
    render(<MemoryRouter><InterfaceTextPage /></MemoryRouter>);

    await userEvent.click(await screen.findByRole('combobox', { name: 'Language' }));
    await userEvent.click(screen.getByRole('option', { name: 'ខ្មែរ (Khmer)' }));
    await waitFor(() => expect(listUiTextOverrides).toHaveBeenLastCalledWith('token', 'km'));
    // Pasted in one go: typing filters thousands of strings once per letter,
    // which made this test time out on CI with coverage on.
    await userEvent.click(await screen.findByPlaceholderText('Search text...'));
    await userEvent.paste('Today');
    const line = await screen.findByRole('button', { name: /^Today ?ថ្ងៃនេះ/ });
    expect(line).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(line);
    const field = await screen.findByRole('textbox', { name: 'Text for "Today"' });
    expect(field).toHaveValue('ថ្ងៃនេះ');
    await userEvent.clear(field);
    await userEvent.click(field);
    await userEvent.paste('ថ្ងៃនេះរបស់ខ្ញុំ');
    const row = within(field.closest('.MuiCard-root') as HTMLElement);
    await userEvent.click(row.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(saveUiTextOverride).toHaveBeenCalledWith('token', 'km', 'Today', 'ថ្ងៃនេះរបស់ខ្ញុំ'));

    expect(await screen.findByText('Saved. People see it when they load VMS again.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Text for "Today"' })).not.toBeInTheDocument();
    await userEvent.click(row.getByRole('button', { name: /^Today/ }));
    expect(await screen.findByText('Default: ថ្ងៃនេះ')).toBeInTheDocument();
    await userEvent.click(row.getByRole('button', { name: 'Reset to default' }));
    await waitFor(() => expect(resetUiTextOverride).toHaveBeenCalledWith('token', 7));
    await waitFor(() => expect(row.getByRole('button', { name: /^Today/ })).not.toHaveTextContent('Changed'));
  }, 30_000);
});
