import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { getGetHelpAccuracy } from '../../api/getHelpAssistantApi';
import { tr } from '../../i18n/translate';
import type { GetHelpAccuracyMetrics, GetHelpMode } from '../../types/vision';
import { Loading } from '../common/Loading';

const percent = (value?: number | null) => (value === null || value === undefined ? '–' : `${Math.round(value * 100)}%`);

const MODE_NAMES: Record<GetHelpMode, string> = {
  DESCRIBE: 'Step 1: what is blocking you',
  MATCH: 'Step 2: who can help',
  REQUEST_MESSAGE: 'Step 3: message',
  REQUEST_TASK: 'Step 3: task for a resource',
  FOLLOW_UP: 'Step 4: follow-up',
  CHECK: 'Check my request',
};

/** BRD 40 section 4: what each rule checks, for the admin table. */
export const GET_HELP_RULE_NAMES: Record<string, string> = {
  'GA-R-01': 'Only the participant’s own steps, tasks, helpers and partners',
  'GA-R-02': 'Only valid types, severities and kinds',
  'GA-R-03': 'Dates from today, not after the dream’s target date',
  'GA-R-04': 'Dates not after the date they protect',
  'GA-R-05': 'No invented names, numbers, dates or links',
  'GA-R-06': 'One specific request',
  'GA-R-07': 'A benefit to the partner and an expected outcome',
  'GA-R-08': 'Respectful tone and readable length',
  'GA-R-09': 'Greets by name; no email or phone',
  'GA-R-10': 'Obstacle complete, with a helper and a request',
};

/**
 * V40 (BRD 40 section 6): how the Get help assistant's suggestions are used,
 * and how often its rules fail. Counts only; no text is stored.
 */
export function GetHelpAccuracyCard({ token }: { token: string }) {
  const [days, setDays] = useState(30);
  const [metrics, setMetrics] = useState<GetHelpAccuracyMetrics | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setMetrics(null);
    setError('');
    getGetHelpAccuracy(token, days)
      .then(setMetrics)
      .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load Get help accuracy.')));
  }, [token, days]);

  return (
    <Card>
      <CardHeader
        title={tr('Get help assistant accuracy')}
        subheader={tr('How often its suggestions are used, edited or dismissed, and how often the accuracy rules catch something.')}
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
          <Box sx={{ display: 'grid', gap: 2, overflowX: 'auto' }}>
            <Table size="small" aria-label={tr('Suggestions by step')}>
              <TableHead>
                <TableRow>
                  <TableCell>{tr('Step')}</TableCell>
                  <TableCell align="right">{tr('Calls')}</TableCell>
                  <TableCell align="right">{tr('Asked questions')}</TableCell>
                  <TableCell align="right">{tr('Shown')}</TableCell>
                  <TableCell align="right">{tr('Used')}</TableCell>
                  <TableCell align="right">{tr('Edited')}</TableCell>
                  <TableCell align="right">{tr('Dismissed')}</TableCell>
                  <TableCell align="right">{tr('Used or edited (target 60%)')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {metrics.modes.map((mode) => (
                  <TableRow key={mode.mode}>
                    <TableCell>{tr(MODE_NAMES[mode.mode])}</TableCell>
                    <TableCell align="right">{mode.calls}</TableCell>
                    <TableCell align="right">{mode.questions}</TableCell>
                    <TableCell align="right">{mode.shown}</TableCell>
                    <TableCell align="right">{mode.used}</TableCell>
                    <TableCell align="right">{mode.edited}</TableCell>
                    <TableCell align="right">{mode.dismissed}</TableCell>
                    <TableCell align="right">{percent(mode.useRate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Table size="small" aria-label={tr('Get help rule results')}>
              <TableHead>
                <TableRow>
                  <TableCell>{tr('Rule')}</TableCell>
                  <TableCell align="right">{tr('Caught in AI answers')}</TableCell>
                  <TableCell align="right">{tr('Failed when checked')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {metrics.rules.map((rule) => (
                  <TableRow key={rule.rule}>
                    <TableCell>{rule.rule} · {tr(GET_HELP_RULE_NAMES[rule.rule] ?? '')}</TableCell>
                    <TableCell align="right">{rule.answerFails}</TableCell>
                    <TableCell align="right">{tr('{fails} of {checks}', { fails: rule.checkFails, checks: rule.checks })}</TableCell>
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
