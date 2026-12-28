import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiSettings, saveAiApiKey, updateAiSettings } from '../api/aiSettingsApi';
import type { AiSettings } from '../types/vision';
import { ApiError } from '../api/apiClient';
import { AiSettingsPage } from './AiSettingsPage';

let role = 'ADMIN';
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { role } }) }));
vi.mock('../api/aiSettingsApi', () => ({
  getAiSettings: vi.fn(),
  saveAiApiKey: vi.fn(),
  removeAiApiKey: vi.fn(),
  testAiConnection: vi.fn(),
  updateAiSettings: vi.fn(),
}));
// The real dialog sends and checks a code; here it stands for a verified code (challenge 77).
vi.mock('../components/step-up/StepUpDialog', () => ({
  StepUpDialog: ({ onVerified }: { onVerified: (id: number) => void }) => (
    <button type="button" onClick={() => onVerified(77)}>Verify it's you</button>
  ),
}));

const base: AiSettings = {
  enabled: false,
  model: 'claude-opus-5-5',
  models: [{ id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (recommended)' }],
  monthlyBudgetUsd: 20,
  keySource: 'NONE',
  keyReadable: true,
  dailyMessageLimit: 20,
  helpLines: 'Call 117',
  spendThisMonthUsd: 0,
  requestsThisMonth: 0,
  aiReminders: false,
};

describe('AiSettingsPage (AI-FR-24)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    role = 'ADMIN';
  });

  it('turns away someone who is not an admin without loading anything', () => {
    role = 'USER';
    render(<MemoryRouter><AiSettingsPage /></MemoryRouter>);
    expect(screen.getByText('Only an administrator can change AI settings.')).toBeInTheDocument();
    expect(getAiSettings).not.toHaveBeenCalled();
  });

  it('saves a key, clears the field and shows only the last four characters', async () => {
    vi.mocked(getAiSettings).mockResolvedValue(base);
    vi.mocked(saveAiApiKey).mockResolvedValue({ ...base, keySource: 'DATABASE', apiKeyLast4: 'wxyz' });
    render(<MemoryRouter><AiSettingsPage /></MemoryRouter>);

    const field = await screen.findByLabelText('New API key');
    expect(field).toHaveAttribute('type', 'password');
    await userEvent.type(field, 'sk-ant-api03-abcdefghijklmnopwxyz');
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }));

    expect(saveAiApiKey).toHaveBeenCalledWith('token', 'sk-ant-api03-abcdefghijklmnopwxyz', undefined);
    expect(await screen.findByText('sk-ant-…wxyz')).toBeInTheDocument();
    expect(field).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Replace key' })).toBeInTheDocument();
  });

  it('asks "Verify it\'s you" when the server wants a code, then saves the key with it (SV-FR-07)', async () => {
    vi.mocked(getAiSettings).mockResolvedValue({ ...base, keySource: 'DATABASE', apiKeyLast4: 'old1' });
    vi.mocked(saveAiApiKey)
      .mockRejectedValueOnce(new ApiError("Verify it's you to continue.", 403, 'STEP_UP_REQUIRED', undefined, 'ADMIN_AI_KEY'))
      .mockResolvedValueOnce({ ...base, keySource: 'DATABASE', apiKeyLast4: 'new2' });
    render(<MemoryRouter><AiSettingsPage /></MemoryRouter>);

    await userEvent.type(await screen.findByLabelText('New API key'), 'sk-ant-api03-abcdefghijklmnopnew2');
    await userEvent.click(screen.getByRole('button', { name: 'Replace key' }));
    await userEvent.click(await screen.findByRole('button', { name: "Verify it's you" }));

    expect(saveAiApiKey).toHaveBeenLastCalledWith('token', 'sk-ant-api03-abcdefghijklmnopnew2', 77);
    expect(await screen.findByText('sk-ant-…new2')).toBeInTheDocument();
  });

  it('saves extra owner roles with the other settings (V31 DC-FR-66)', async () => {
    vi.mocked(getAiSettings).mockResolvedValue({ ...base, ownerRoles: 'Translator' });
    vi.mocked(updateAiSettings).mockResolvedValue({ ...base, ownerRoles: 'Translator\nEnumerator' });
    render(<MemoryRouter><AiSettingsPage /></MemoryRouter>);

    const roles = await screen.findByRole('textbox', { name: 'Extra owner roles (optional)' });
    expect(roles).toHaveValue('Translator');
    await userEvent.type(roles, '{enter}Enumerator');
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(updateAiSettings).toHaveBeenCalledWith('token', expect.objectContaining({ ownerRoles: 'Translator\nEnumerator' }));
  });

  it('saves the AI requests per Build my plan session (PB-NFR-03)', async () => {
    vi.mocked(getAiSettings).mockResolvedValue({ ...base, planSessionLimit: 15 });
    vi.mocked(updateAiSettings).mockResolvedValue({ ...base, planSessionLimit: 30 });
    render(<MemoryRouter><AiSettingsPage /></MemoryRouter>);

    const field = await screen.findByRole('spinbutton', { name: 'AI requests per Build my plan session' });
    expect(field).toHaveValue(15);
    await userEvent.clear(field);
    await userEvent.type(field, '30');
    await userEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(updateAiSettings).toHaveBeenCalledWith('token', expect.objectContaining({ planSessionLimit: 30 }));
  });
});
