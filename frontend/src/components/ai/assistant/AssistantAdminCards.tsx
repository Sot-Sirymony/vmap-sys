import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { updateAiSettings } from '../../../api/aiSettingsApi';
import { getAssistantMetrics } from '../../../api/assistantApi';
import { tr } from '../../../i18n/translate';
import { ASSISTANT_TOOL_GROUPS, type AssistantMetrics, type AssistantToolGroup } from '../../../types/assistant';
import type { AiSettings } from '../../../types/vision';
import { Loading } from '../../common/Loading';

/** FR-83-26: what each group lets the assistant do, in words. */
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
 * V83 (FR-83-25, FR-83-26): the admin switch that lets the Dream Coach become
 * the Assistant, and the tool groups it may use. Saves on each change. Each
 * person still chooses what the assistant may do for them.
 */
export function AssistantToolsCard({ settings, token, onChanged }: SettingsProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const on = settings.assistantToolsOn === true;
  const groups = settings.assistantToolGroups ?? ASSISTANT_TOOL_GROUPS;

  async function save(change: { assistantToolsOn?: boolean; assistantToolGroups?: AssistantToolGroup[] }) {
    setBusy(true);
    setError('');
    try {
      onChanged(await updateAiSettings(token, {
        enabled: settings.enabled, model: settings.model, monthlyBudgetUsd: settings.monthlyBudgetUsd, ...change,
      }));
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  function toggleGroup(group: AssistantToolGroup, checked: boolean) {
    const next = checked ? [...groups, group] : groups.filter((item) => item !== group);
    void save({ assistantToolGroups: ASSISTANT_TOOL_GROUPS.filter((item) => next.includes(item)) });
  }

  return (
    <Card>
      <CardHeader
        title={tr('Assistant tools')}
        subheader={tr('Let the Dream Coach look things up in a participant\'s plan and, when they approve, make changes.')}
      />
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <FormControlLabel
          control={<Switch checked={on} disabled={busy} onChange={(event) => void save({ assistantToolsOn: event.target.checked })} />}
          label={on ? tr('Assistant tools are on') : tr('Assistant tools are off')}
        />
        <Typography variant="body2" color="text.secondary">
          {tr('Each participant also chooses what the assistant may do for them under Account → AI. Coaches and admins never get tools.')}
        </Typography>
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
      </CardContent>
    </Card>
  );
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

/** FR-83-28: how the assistant's tools are used. Counts only; groups used by fewer than 5 people are hidden. */
export function AssistantMetricsCard({ token }: Readonly<{ token: string }>) {
  const [days, setDays] = useState(30);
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
    ...ASSISTANT_TOOL_GROUPS.filter((group) => metrics.callsByGroup[group] !== undefined)
      .map((group): [string, number] => [GROUP_LABELS[group], metrics.callsByGroup[group] ?? 0]),
  ] : [];

  return (
    <Card>
      <CardHeader
        title={tr('Assistant use')}
        subheader={tr('Counts only. A group used by fewer than 5 people is not shown.')}
        action={
          <Select size="small" value={days} onChange={(event) => setDays(Number(event.target.value))}
            SelectDisplayProps={{ 'aria-label': tr('Period') }}>
            <MenuItem value={7}>{tr('Last 7 days')}</MenuItem>
            <MenuItem value={30}>{tr('Last 30 days')}</MenuItem>
            <MenuItem value={90}>{tr('Last 90 days')}</MenuItem>
          </Select>
        }
      />
      <CardContent>
        {error && <Alert severity="error">{error}</Alert>}
        {!metrics && !error && <Loading />}
        {metrics && (
          <Box sx={{ overflowX: 'auto' }}>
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
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
