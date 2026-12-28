import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Radio from '@mui/material/Radio';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { updateAiSettings } from '../../../api/aiSettingsApi';
import { listCohorts } from '../../../api/cohortApi';
import { getAssistantEvalStatus, getAssistantMetrics } from '../../../api/assistantApi';
import { tr } from '../../../i18n/translate';
import {
  ASSISTANT_TOOL_GROUPS, type AssistantMetrics, type AssistantToolGroup, type AssistantWarning,
} from '../../../types/assistant';
import { warningText } from './AssistantAccuracyCard';
import type { AiSettings, Cohort } from '../../../types/vision';
import { DeliberateRadioGroup } from '../../common/DeliberateRadioGroup';
import { SavedNote, SaveKind } from '../../common/SaveKind';
import { ReportCard, TableFrame } from '../ReportCard';

/** FR-83-25: what each group lets the assistant do, in words. */
export const GROUP_LABELS: Record<AssistantToolGroup, string> = {
  PLAN_READ: 'Look up the plan',
  PLAN_CHANGES: 'Change the plan',
  TODAY: 'Today',
  RECORDS: 'Other records',
  INSIGHTS: 'Checks and insights',
  ARCHIVE: 'Archive and restore',
};

type SettingsProps = { settings: AiSettings; token: string; onChanged: (next: AiSettings) => void };

/**
 * V83 (FR-83-25): the admin switch that lets the Dream Coach become
 * the Assistant, and the tool groups it may use. Saves on each change. Each
 * person still chooses what the assistant may do for them.
 */
export function AssistantToolsCard({ settings, token, onChanged }: SettingsProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** V119 (FR-119-12): what the last change was; it goes when the next one starts. */
  const [done, setDone] = useState('');
  const on = settings.assistantToolsOn === true;
  const groups = settings.assistantToolGroups ?? ASSISTANT_TOOL_GROUPS;
  // V84 (FR-84-06): why a new test run may be wanted first. It never stops the admin.
  const [warnings, setWarnings] = useState<AssistantWarning[]>([]);

  useEffect(() => {
    getAssistantEvalStatus(token).then((status) => setWarnings(status.warnings)).catch(() => setWarnings([]));
  }, [token, settings.model]);

  // V84 (FR-84-25): who gets the tools; the cohorts are offered only for "These cohorts".
  const audience = settings.assistantToolsAudience ?? 'EVERYONE';
  const chosen = settings.assistantToolsCohorts ?? [];
  const [cohorts, setCohorts] = useState<Cohort[]>([]);

  useEffect(() => {
    listCohorts(token).then((all) => setCohorts(all.filter((cohort) => !cohort.archived))).catch(() => setCohorts([]));
  }, [token]);

  function toggleCohort(id: number, checked: boolean) {
    const next = checked ? [...chosen, id] : chosen.filter((item) => item !== id);
    void save({ assistantToolsAudience: 'COHORTS', assistantToolsCohorts: next },
      tr('the cohorts that get the tools'));
  }

  async function save(change: {
    assistantToolsOn?: boolean; assistantToolGroups?: AssistantToolGroup[];
    assistantToolsAudience?: 'EVERYONE' | 'COHORTS'; assistantToolsCohorts?: number[];
  }, what: string) {
    setBusy(true);
    setError('');
    setDone('');
    try {
      onChanged(await updateAiSettings(token, {
        enabled: settings.enabled, model: settings.model, monthlyBudgetUsd: settings.monthlyBudgetUsd, ...change,
      }));
      setDone(what);
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  function toggleGroup(group: AssistantToolGroup, checked: boolean) {
    const next = checked ? [...groups, group] : groups.filter((item) => item !== group);
    void save({ assistantToolGroups: ASSISTANT_TOOL_GROUPS.filter((item) => next.includes(item)) },
      checked ? tr('{name} is on', { name: tr(GROUP_LABELS[group]) }) : tr('{name} is off', { name: tr(GROUP_LABELS[group]) }));
  }

  return (
    <Card>
      <CardHeader
        title={tr('Assistant tools')}
        subheader={tr('Let the assistant look things up in a participant\'s plan and, when they approve, make changes.')}
      />
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <SaveKind atOnce />
        <FormControlLabel
          control={<Switch checked={on} disabled={busy} onChange={(event) => void save({ assistantToolsOn: event.target.checked },
            event.target.checked ? tr('Assistant tools are on') : tr('Assistant tools are off'))} />}
          label={on ? tr('Assistant tools are on') : tr('Assistant tools are off')}
        />
        {warnings.length > 0 && (
          <Alert severity="warning">
            {warnings.map((warning) => <div key={warning.text}>{warningText(warning)}</div>)}
            <div>{tr('You can still turn the tools on.')}</div>
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary">
          {tr('Each participant also chooses what the assistant may do for them under Account → AI. Admins get the tools on their own plan; coaches never get them.')}
        </Typography>
        <Typography variant="subtitle2" component="h3">{tr('Who gets them')}</Typography>
        <DeliberateRadioGroup
          aria-label={tr('Who gets them')}
          value={audience}
          onChange={(event) => {
            const next = event.target.value as 'EVERYONE' | 'COHORTS';
            if (next === 'COHORTS' && chosen.length === 0) {
              // Nothing is saved until one cohort is ticked: "These cohorts" with none would turn the tools off for all.
              onChanged({ ...settings, assistantToolsAudience: 'COHORTS' });
              return;
            }
            void save({ assistantToolsAudience: next }, next === 'EVERYONE' ? tr('every participant gets the tools') : tr('the chosen cohorts get the tools'));
          }}
        >
          <FormControlLabel value="EVERYONE" disabled={busy || !on} control={<Radio />} label={tr('Every participant')} />
          <FormControlLabel value="COHORTS" disabled={busy || !on} control={<Radio />} label={tr('These cohorts')} />
        </DeliberateRadioGroup>
        {audience === 'COHORTS' && (
          <FormGroup aria-label={tr('Cohorts that get the tools')} sx={{ pl: 3 }}>
            {cohorts.length === 0 && <Typography variant="body2" color="text.secondary">{tr('No active cohorts yet.')}</Typography>}
            {cohorts.map((cohort) => (
              <FormControlLabel
                key={cohort.id}
                disabled={busy || !on}
                control={<Checkbox checked={chosen.includes(cohort.id)} onChange={(event) => toggleCohort(cohort.id, event.target.checked)} />}
                label={cohort.name}
              />
            ))}
            {chosen.length === 0 && (
              <Typography variant="body2" color="text.secondary">{tr('Tick at least one cohort. Until then, the choice is not saved.')}</Typography>
            )}
          </FormGroup>
        )}
        <Typography variant="subtitle2" component="h3">{tr('Tool groups')}</Typography>
        <FormGroup aria-label={tr('Tool groups')}>
          {ASSISTANT_TOOL_GROUPS.map((group) => (
            <FormControlLabel
              key={group}
              disabled={busy || !on}
              control={<Checkbox checked={groups.includes(group)} onChange={(event) => toggleGroup(group, event.target.checked)} />}
              label={tr(GROUP_LABELS[group])}
            />
          ))}
        </FormGroup>
        {error && <Alert severity="error">{error}</Alert>}
        <SavedNote text={done} />
      </CardContent>
    </Card>
  );
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

/** FR-84-28: where the assistant was used. */
const MODE_LABELS = { CHAT: 'Lookups and changes in the chat', PAGE: 'Lookups and changes on a page', REVIEW: 'Lookups and changes in a review' };

/** FR-83-28: how the assistant's tools are used. Counts only; groups used by fewer than 5 people are hidden. */
export function AssistantMetricsCard({ token, days = 30 }: Readonly<{ token: string; days?: number }>) {
  const [metrics, setMetrics] = useState<AssistantMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setMetrics(null);
    setError('');
    getAssistantMetrics(token, days)
      .then(setMetrics)
      .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load assistant metrics.')));
  }, [token, days]);

  const rows: [string, string | number][] = metrics ? [
    ['Messages', metrics.messages],
    ['Messages that used tools', metrics.toolMessages],
    ['Lookups per message with tools', metrics.callsPerToolMessage.toFixed(1)],
    ['Changes approved', metrics.approved],
    ['Changes declined', metrics.declined],
    ['Changes expired', metrics.expired],
    ['Changes undone', metrics.undone],
    ['Approval rate', percent(metrics.approvalRate)],
    // V84 (FR-84-28).
    ['Undo rate', percent(metrics.undoRate ?? 0)],
    ['Weekly reviews with the assistant', metrics.reviews ?? 0],
    ...(['CHAT', 'PAGE', 'REVIEW'] as const).filter((mode) => metrics.callsByMode?.[mode] !== undefined)
      .map((mode): [string, number] => [MODE_LABELS[mode], metrics.callsByMode?.[mode] ?? 0]),
    ...ASSISTANT_TOOL_GROUPS.filter((group) => metrics.callsByGroup[group] !== undefined)
      .map((group): [string, number] => [GROUP_LABELS[group], metrics.callsByGroup[group] ?? 0]),
  ] : [];

  return (
    <ReportCard
      title={tr('Assistant use')}
      subheader={tr('Counts only. A group used by fewer than 5 people is not shown.')}
      error={error}
      loading={!metrics}
      empty={metrics && metrics.messages === 0 && (metrics.reviews ?? 0) === 0 ? tr('The assistant was not used in this period.') : null}
    >
        {metrics && (
          <TableFrame label={tr('Assistant use')}>
            <Table size="small" aria-label={tr('Assistant use')}>
              <TableBody>
                {rows.map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell component="th" scope="row">{tr(label)}</TableCell>
                    <TableCell align="right">{value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableFrame>
        )}
        {metrics && (metrics.byCohort ?? []).length > 0 && (
          <TableFrame label={tr('Assistant use by cohort')}>
            <Table size="small" aria-label={tr('Assistant use by cohort')}>
              <TableHead>
                <TableRow>
                  <TableCell>{tr('Cohort')}</TableCell>
                  <TableCell align="right">{tr('People')}</TableCell>
                  <TableCell align="right">{tr('Messages that used tools')}</TableCell>
                  <TableCell align="right">{tr('Approval rate')}</TableCell>
                  <TableCell align="right">{tr('Undo rate')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(metrics.byCohort ?? []).map((row) => (
                  <TableRow key={row.cohort}>
                    <TableCell component="th" scope="row">{row.cohort}</TableCell>
                    <TableCell align="right">{row.people}</TableCell>
                    <TableCell align="right">{row.toolMessages}</TableCell>
                    <TableCell align="right">{percent(row.approvalRate)}</TableCell>
                    <TableCell align="right">{percent(row.undoRate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableFrame>
        )}
    </ReportCard>
  );
}
