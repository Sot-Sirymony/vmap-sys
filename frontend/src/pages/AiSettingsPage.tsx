import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useSearchParams } from 'react-router';
import { getAiSettings, updateAiSettings } from '../api/aiSettingsApi';
import { AiStateGroup, BudgetGroups, GuidelinesGroup } from '../components/ai/AiSettingsGroups';
import { changedKeys, draftOf, isValidDraft, settingsInput, type AiSettingsDraft } from '../components/ai/aiSettingsDraft';
import { ApiKeyCard } from '../components/ai/ApiKeyCard';
import { ApprovedResourcesCard } from '../components/ai/ApprovedResourcesCard';
import { AssistantAccuracyCard } from '../components/ai/assistant/AssistantAccuracyCard';
import { AssistantMetricsCard, AssistantToolsCard } from '../components/ai/assistant/AssistantAdminCards';
import { BatchMetricsCard } from '../components/ai/assistant/batch/BatchMetricsCard';
import { GetHelpAccuracyCard } from '../components/ai/GetHelpAccuracyCard';
import { PageMetricsCard } from '../components/ai/PageMetricsCard';
import { PlanAccuracyCard } from '../components/ai/PlanAccuracyCard';
import { PlanMetricsCard } from '../components/ai/PlanMetricsCard';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { UnsavedBar } from '../components/common/UnsavedBar';
import { StepUpMailWarning } from '../components/step-up/StepUpMailWarning';
import { useAuth } from '../context/AuthContext';
import { useUnsavedChangesPrompt } from '../hooks/useUnsavedChangesPrompt';
import { tr } from '../i18n/translate';
import type { AiSettings } from '../types/vision';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

/** FR-119-05: a typed key or a half-typed resource is only "something". */
function unsavedMessage(changes: number, somethingTyped: boolean): string | null {
  if (changes > 0) return tr('The AI settings are not saved.');
  return somethingTyped ? tr('Something you typed is not saved.') : null;
}

/**
 * V9 (AI-FR-24): admins set the Claude API key, model and monthly budget
 * without code or a restart. The key is sent once, stored encrypted, and only
 * its last four characters come back.
 *
 * V119 (FR-119-19): the settings and the reports stand on two tabs, each with its own address.
 */
export function AiSettingsPage() {
  const { token, user } = useAuth();
  const isAdmin = can(user, 'MANAGE_AI_SETTINGS');
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'reports' ? 'reports' : 'settings';
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [loadError, setLoadError] = useState('');
  const [edits, setEdits] = useState<Partial<AiSettingsDraft>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [keyTyped, setKeyTyped] = useState(false);
  const [resourceTyped, setResourceTyped] = useState(false);

  const load = useCallback(async () => {
    if (!token || !isAdmin) {
      return;
    }
    setLoadError('');
    try {
      setSettings(await getAiSettings(token));
    } catch (error) {
      setLoadError(error instanceof Error ? tr(error.message) : tr('Unable to load AI settings.'));
    }
  }, [token, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const changes = settings ? changedKeys(settings, edits).length : 0;
  const { question } = useUnsavedChangesPrompt(unsavedMessage(changes, keyTyped || resourceTyped));

  if (!isAdmin) {
    return (
      <PageSection title={tr('AI settings')} subtitle={tr('Claude API key, model and budget')}>
        <Alert severity="info">{tr('Only an administrator can change AI settings.')}</Alert>
      </PageSection>
    );
  }

  const draft = settings && { ...draftOf(settings), ...edits };

  function edit(change: Partial<AiSettingsDraft>) {
    setSaved(false);
    setSaveError('');
    setEdits((current) => ({ ...current, ...change }));
  }

  async function save() {
    if (!token || !draft) return;
    setSaving(true);
    setSaveError('');
    try {
      const sent = edits;
      setSettings(await updateAiSettings(token, settingsInput(draft)));
      // Something typed while the save was on its way stays.
      setEdits((current) => Object.fromEntries(Object.entries(current).filter(([key, value]) => value !== sent[key as keyof AiSettingsDraft])));
      setSaved(true);
    } catch (error) {
      setSaveError(error instanceof Error ? tr(error.message) : tr('Unable to save AI settings.'));
    } finally {
      setSaving(false);
    }
  }

  function openTab(next: string) {
    setParams((current) => {
      const address = new URLSearchParams(current);
      if (next === 'reports') address.set('tab', next);
      else address.delete('tab');
      return address;
    });
  }

  return (
    <PageSection title={tr('AI settings')} subtitle={tr('Claude API key, model and budget')}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tab} onChange={(_event, next: string) => openTab(next)} aria-label={tr('AI settings')}>
          <Tab value="settings" label={tr('Settings')} id="ai-tab-settings" aria-controls="ai-panel-settings" />
          <Tab value="reports" label={tr('Reports')} id="ai-tab-reports" aria-controls="ai-panel-reports" />
        </Tabs>
      </Box>
      {/* The settings stay on the page behind the reports, so nothing typed is lost by looking at a report. */}
      <Box role="tabpanel" id="ai-panel-settings" aria-labelledby="ai-tab-settings" hidden={tab !== 'settings'}>
        <StepUpMailWarning token={token} />
        {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} tryAgain />}
        {!settings && !loadError && <Loading />}
        {settings && draft && token && (
          <Stack spacing={2}>
            <AiStateGroup settings={settings} draft={draft} onEdit={edit} />
            <ApiKeyCard settings={settings} token={token} onChanged={setSettings} onTyped={setKeyTyped} />
            <BudgetGroups settings={settings} draft={draft} onEdit={edit} />
            <AssistantToolsCard settings={settings} token={token} onChanged={setSettings} />
            <GuidelinesGroup draft={draft} onEdit={edit} />
            <ApprovedResourcesCard token={token} onTyped={setResourceTyped} />
          </Stack>
        )}
      </Box>
      <Box role="tabpanel" id="ai-panel-reports" aria-labelledby="ai-tab-reports" hidden={tab !== 'reports'}>
        {tab === 'reports' && token && <AiReports token={token} />}
      </Box>
      <UnsavedBar count={changes} saved={saved} saveLabel={tr('Save settings')} busy={saving} error={saveError}
        invalid={!draft || !isValidDraft(draft)}
        onSave={() => void save()}
        onDiscard={() => {
          setEdits({});
          setSaveError('');
        }} />
      {question}
    </PageSection>
  );
}

/** V119 (FR-119-23): every report, with one period for those that have one. Loaded only when the tab is opened. */
function AiReports({ token }: Readonly<{ token: string }>) {
  const [days, setDays] = useState(30);
  return (
    <Stack spacing={2}>
      <Box>
        <Select size="small" value={days} onChange={(event) => setDays(Number(event.target.value))}
          SelectDisplayProps={{ 'aria-label': tr('Period') }}>
          <MenuItem value={7}>{tr('Last 7 days')}</MenuItem>
          <MenuItem value={30}>{tr('Last 30 days')}</MenuItem>
          <MenuItem value={90}>{tr('Last 90 days')}</MenuItem>
        </Select>
      </Box>
      <PlanMetricsCard token={token} days={days} />
      <PlanAccuracyCard token={token} days={days} />
      <GetHelpAccuracyCard token={token} days={days} />
      <PageMetricsCard token={token} days={days} />
      <AssistantMetricsCard token={token} days={days} />
      <AssistantAccuracyCard token={token} />
      <BatchMetricsCard token={token} />
    </Stack>
  );
}
