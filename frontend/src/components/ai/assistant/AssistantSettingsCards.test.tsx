import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateAiSettings } from '../../../api/aiSettingsApi';
import { getAssistantMetrics, getAssistantPermissions, saveAssistantPermissions } from '../../../api/assistantApi';
import type { AssistantPermissions } from '../../../types/assistant';
import type { AiSettings } from '../../../types/vision';
import { AssistantMetricsCard, AssistantToolsCard } from './AssistantAdminCards';
import { AssistantPermissionsCard } from './AssistantPermissionsCard';

vi.mock('../../../api/assistantApi', () => ({
  getAssistantPermissions: vi.fn(),
  saveAssistantPermissions: vi.fn(),
  getAssistantMetrics: vi.fn(),
  getAssistantEvalStatus: vi.fn().mockResolvedValue({ run: null, modelInUse: 'claude-opus-5-6', warnings: [] }),
}));
vi.mock('../../../api/aiSettingsApi', () => ({ updateAiSettings: vi.fn() }));
vi.mock('../../../api/cohortApi', () => ({ listCohorts: vi.fn().mockResolvedValue([]) }));

const permissions: AssistantPermissions = {
  seePlan: true, changeItems: true, archive: false, reflections: false, sharing: false, criticism: false, toolsOn: true,
};

const settings = {
  enabled: true, model: 'claude-opus-5-6', models: [], monthlyBudgetUsd: 50, keySource: 'DATABASE', keyReadable: true,
  dailyMessageLimit: 20, helpLines: '', spendThisMonthUsd: 0, requestsThisMonth: 0, aiReminders: false,
  assistantToolsOn: true, assistantToolGroups: ['PLAN_READ', 'PLAN_CHANGES', 'TODAY'],
} as AiSettings;

describe('Assistant settings (V83 Phases 4 and 5)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is hidden while the admin has the tools off', async () => {
    vi.mocked(getAssistantPermissions).mockResolvedValue({ ...permissions, toolsOn: false });
    const { container } = render(<AssistantPermissionsCard token="token" />);
    await waitFor(() => expect(getAssistantPermissions).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('saves each box as it is ticked, and turning off See my plan turns off the changes too', async () => {
    vi.mocked(getAssistantPermissions).mockResolvedValue(permissions);
    vi.mocked(saveAssistantPermissions).mockImplementation(async (_token, body) => ({ ...body, toolsOn: true }));
    render(<AssistantPermissionsCard token="token" />);

    await userEvent.click(await screen.findByRole('checkbox', { name: /Archive and restore/ }));
    expect(saveAssistantPermissions).toHaveBeenLastCalledWith('token', { ...permissions, archive: true, toolsOn: undefined });
    expect(await screen.findByText('Saved')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: /See my plan/ }));
    expect(saveAssistantPermissions).toHaveBeenLastCalledWith('token', expect.objectContaining({ seePlan: false, changeItems: false, archive: false }));
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Add and change items/ })).toBeDisabled());
    expect(screen.getByRole('checkbox', { name: /Private reflections/ })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: /See my plan/ })).toBeEnabled();
  });

  it('says why a save failed', async () => {
    vi.mocked(getAssistantPermissions).mockResolvedValue(permissions);
    vi.mocked(saveAssistantPermissions).mockRejectedValue(new Error('Unable to save this.'));
    render(<AssistantPermissionsCard token="token" />);
    await userEvent.click(await screen.findByRole('checkbox', { name: /Share links/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save this.');
  });

  it('the admin switch and groups save at once, in catalog order', async () => {
    const onChanged = vi.fn();
    vi.mocked(updateAiSettings).mockImplementation(async (_token, input) => ({ ...settings, ...input } as AiSettings));
    render(<AssistantToolsCard settings={settings} token="token" onChanged={onChanged} />);

    await userEvent.click(screen.getByRole('checkbox', { name: 'Archive and restore' }));
    expect(updateAiSettings).toHaveBeenLastCalledWith('token', {
      enabled: true, model: 'claude-opus-5-6', monthlyBudgetUsd: 50, assistantToolGroups: ['PLAN_READ', 'PLAN_CHANGES', 'TODAY', 'ARCHIVE'],
    });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Today' }));
    expect(updateAiSettings).toHaveBeenLastCalledWith('token', expect.objectContaining({ assistantToolGroups: ['PLAN_READ', 'PLAN_CHANGES'] }));
    await userEvent.click(screen.getByRole('switch', { name: 'Assistant tools are on' }));
    expect(updateAiSettings).toHaveBeenLastCalledWith('token', expect.objectContaining({ assistantToolsOn: false }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(3));
  });

  it('the groups wait while the switch is off, and a failed save says so', async () => {
    vi.mocked(updateAiSettings).mockRejectedValue(new Error('Unable to save this.'));
    render(<AssistantToolsCard settings={{ ...settings, assistantToolsOn: false, assistantToolGroups: undefined }} token="token" onChanged={vi.fn()} />);
    expect(screen.getByRole('checkbox', { name: 'Look up the plan' })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: 'Look up the plan' })).toBeChecked();
    await userEvent.click(screen.getByRole('switch', { name: 'Assistant tools are off' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save this.');
  });

  it('shows the counts, and only the groups the server sends', async () => {
    vi.mocked(getAssistantMetrics).mockResolvedValue({
      days: 30, messages: 40, toolMessages: 10, callsByGroup: { PLAN_READ: 25 }, approved: 6, declined: 2, expired: 1, undone: 1,
      callsPerToolMessage: 2.5, approvalRate: 0.6667,
    });
    render(<AssistantMetricsCard token="token" />);
    expect(await screen.findByRole('cell', { name: '2.5' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Look up the plan' })).toBeInTheDocument();
    expect(screen.queryByRole('rowheader', { name: 'Change the plan' })).not.toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '67%' })).toBeInTheDocument();
  });

  it('says when the counts cannot be loaded', async () => {
    vi.mocked(getAssistantMetrics).mockRejectedValue(new Error('Unable to load assistant metrics.'));
    render(<AssistantMetricsCard token="token" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load assistant metrics.');
  });
});
