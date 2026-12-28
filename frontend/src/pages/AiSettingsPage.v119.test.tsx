import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiAdminApi from '../api/aiAdminApi';
import * as aiApi from '../api/aiApi';
import * as aiSettingsApi from '../api/aiSettingsApi';
import * as assistantApi from '../api/assistantApi';
import { currentLocation, renderPage } from '../test/render';
import type { AiSettings } from '../types/vision';
import { AiSettingsPage } from './AiSettingsPage';

vi.mock('../api/aiSettingsApi');
vi.mock('../api/aiAdminApi');
vi.mock('../api/aiApi');
vi.mock('../api/assistantApi');
vi.mock('../api/stepUpApi', () => ({ getStepUpStatus: vi.fn().mockRejectedValue(new Error('off')), stepUpHeader: () => ({}) }));

const settings = (extra: Partial<AiSettings> = {}): AiSettings => ({
  enabled: true, model: 'm1', models: [{ id: 'm1', label: 'Model one' }], monthlyBudgetUsd: 20, keySource: 'DATABASE', apiKeyLast4: 'wxyz',
  keyReadable: true, dailyMessageLimit: 20, helpLines: 'Call 117', spendThisMonthUsd: 4.1, requestsThisMonth: 9, aiReminders: false, ...extra,
});
const bar = () => screen.getByRole('region', { name: 'Unsaved changes' });
const limit = () => screen.findByRole('spinbutton', { name: 'AI requests per person per day' });

describe('AiSettingsPage V119', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(aiSettingsApi.getAiSettings).mockResolvedValue(settings());
    for (const api of [aiAdminApi, aiApi, assistantApi]) {
      Object.values(api).forEach((call) => { if (vi.isMockFunction(call)) call.mockRejectedValue(new Error('No figures.')); });
    }
  });

  it.each([
    [{ keySource: 'NONE' as const, enabled: false }, 'AI is off. Add a key first.'],
    [{ enabled: false }, 'AI is off. A key is saved.'],
    [{}, 'AI is on. $4.10 of $20.00 used this month.'],
  ])('AC-119-16: says the state in one line (%o)', async (extra, line) => {
    vi.mocked(aiSettingsApi.getAiSettings).mockResolvedValue(settings(extra));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    expect(await screen.findByText(line)).toBeInTheDocument();
  });

  it('FR-119-22: without a key the switch is off, with the reason and a way to the key', async () => {
    vi.mocked(aiSettingsApi.getAiSettings).mockResolvedValue(settings({ keySource: 'NONE', enabled: false }));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    const main = await screen.findByRole('switch', { name: 'Turn on AI features' });
    expect(main).toBeDisabled();
    expect(main).not.toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Go to the key' }));
    expect(screen.getByLabelText('New API key')).toHaveFocus();
  });

  it('warns when 80% of the budget is used', async () => {
    vi.mocked(aiSettingsApi.getAiSettings).mockResolvedValue(settings({ spendThisMonthUsd: 17 }));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    expect(await screen.findByText("AI spend has passed 80% of this month's budget.")).toBeInTheDocument();
  });

  it('AC-119-10, AC-119-15: a failed save keeps the typing; a good one says so until the next change', async () => {
    vi.mocked(aiSettingsApi.updateAiSettings).mockRejectedValueOnce(new Error('The server is busy.'))
      .mockResolvedValue(settings({ dailyMessageLimit: 25 }));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    const field = await limit();
    expect(screen.queryByRole('button', { name: 'Save settings' })).not.toBeInTheDocument();
    await userEvent.clear(field);
    expect(within(bar()).getByRole('button', { name: 'Save settings' })).toBeDisabled();
    await userEvent.type(field, '25');
    expect(bar()).toHaveTextContent('1 unsaved change');
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save settings' }));
    expect(await within(bar()).findByText('The server is busy.')).toBeInTheDocument();
    expect(field).toHaveValue(25);
    await userEvent.click(within(bar()).getByRole('button', { name: 'Save settings' }));
    const saved = await screen.findByRole('region', { name: 'Changes saved' });
    expect(saved).toHaveFocus();
    await userEvent.type(field, '0');
    expect(screen.queryByRole('region', { name: 'Changes saved' })).not.toBeInTheDocument();
    await userEvent.click(within(bar()).getByRole('button', { name: 'Discard' }));
    expect(field).toHaveValue(25);
  });

  it('a key saved at once leaves the typed settings alone, and says what was saved', async () => {
    vi.mocked(aiSettingsApi.saveAiApiKey).mockResolvedValue(settings({ apiKeyLast4: 'new2' }));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    const field = await limit();
    await userEvent.type(field, '5');
    await userEvent.type(screen.getByLabelText('New API key'), 'sk-ant-api03-abcdefghijklmnopnew2');
    await userEvent.click(screen.getByRole('button', { name: 'Replace key' }));
    expect(await screen.findByText('Saved: the key')).toBeInTheDocument();
    expect(field).toHaveValue(205);
  });

  it('AC-119-05: a typed key is only "something" in the question', async () => {
    renderPage(<><Link to="/tasks">Tasks</Link><AiSettingsPage /></>, { role: 'ADMIN' });
    await userEvent.type(await screen.findByLabelText('New API key'), 'sk-ant-secret');
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    const question = screen.getByRole('dialog', { name: 'Something you typed is not saved.' });
    expect(question).not.toHaveTextContent('sk-ant');
  });

  it('FR-119-19, FR-119-23: the reports have their own address and one period, and are loaded only there', async () => {
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    const field = await limit();
    await userEvent.type(field, '5');
    expect(assistantApi.getAssistantMetrics).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('tab', { name: 'Reports' }));
    expect(currentLocation()).toBe('/?tab=reports');
    await waitFor(() => expect(assistantApi.getAssistantMetrics).toHaveBeenLastCalledWith('token', 30));
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    await userEvent.click(screen.getByRole('combobox', { name: 'Period' }));
    await userEvent.click(screen.getByRole('option', { name: 'Last 7 days' }));
    await waitFor(() => expect(assistantApi.getAssistantMetrics).toHaveBeenLastCalledWith('token', 7));
    await userEvent.click(screen.getByRole('tab', { name: 'Settings' }));
    expect(currentLocation()).toBe('/');
    expect(field).toHaveValue(205);
  });

  it('says why the settings could not be loaded, with Try again', async () => {
    vi.mocked(aiSettingsApi.getAiSettings).mockRejectedValueOnce(new Error('Server unavailable'));
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await limit()).toBeInTheDocument();
  });

  it('approved resources save at once, with a message', async () => {
    const resource = { id: 1, name: 'Helpline', url: 'https://example.org', description: '', active: true };
    Object.entries(aiAdminApi).forEach(([name, call]) => {
      if (name === 'listApprovedResources' && vi.isMockFunction(call)) call.mockResolvedValue([resource]);
      if (/ApprovedResource$/.test(name) && vi.isMockFunction(call)) call.mockResolvedValue(resource);
    });
    renderPage(<AiSettingsPage />, { role: 'ADMIN' });
    const list = (await screen.findByText('Helpline')).closest('.MuiCard-root') as HTMLElement;
    expect(within(list).getByText('Saves at once')).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('switch'));
    expect(await within(list).findByText('Saved: Helpline is not offered')).toBeInTheDocument();
  });
});
