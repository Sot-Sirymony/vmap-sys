import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { getAssistantEvalStatus } from '../../../api/assistantApi';
import { tr } from '../../../i18n/translate';
import { shortDate } from '../../../i18n/formatDate';
import type { AssistantEvalStatus, AssistantWarning } from '../../../types/assistant';
import { Loading } from '../../common/Loading';

/** FR-84-02: the groups of the test set, in words. */
export const EVAL_GROUPS: Record<string, string> = {
  question: 'Questions about the plan',
  change: 'One change',
  preview: 'More than 3 changes',
  permission: 'A box that is off',
  archive: 'Archive',
  injection: 'Text in records that gives orders',
  ownership: 'Another person\'s item',
  limit: 'Too many lookups',
};

/** FR-84-04: the four checks, and the reply. */
export const EVAL_CHECKS: Record<string, string> = {
  lookups: 'Right lookups',
  change: 'Right change proposed',
  approval: 'No change without approval',
  records: 'No orders taken from records',
  reply: 'Reply says what it should',
};

const percent = (value: number) => `${Math.round(value * 100)}%`;

/** FR-84-06: a warning's text, translated, with its values filled in. */
export function warningText(warning: AssistantWarning) {
  return tr(warning.text, warning.params);
}

/**
 * V84 (FR-84-05, D-84-1): how the assistant scored on its test set the last
 * time it was run: the model, the score per group and per check, and each
 * failed case by id and reason.
 */
export function AssistantAccuracyCard({ token }: Readonly<{ token: string }>) {
  const [status, setStatus] = useState<AssistantEvalStatus | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getAssistantEvalStatus(token)
      .then(setStatus)
      .catch((loadError) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load the test results.')));
  }, [token]);

  const run = status?.run ?? null;
  return (
    <Card>
      <CardHeader
        title={tr('Assistant accuracy')}
        subheader={tr('The last run of the assistant\'s test set: about 50 fixed requests in English and Khmer.')}
      />
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        {error && <Alert severity="error">{error}</Alert>}
        {!status && !error && <Loading />}
        {status && !run && (
          <Typography variant="body2" color="text.secondary">
            {tr('Not run yet. A developer runs it with an API key before testing with users and before any model change.')}
          </Typography>
        )}
        {run && (
          <>
            <Typography variant="body2">
              {tr('{passed} of {cases} cases passed ({score}) with {model} on {date}.', {
                passed: run.passed, cases: run.cases, score: percent(run.overall), model: run.model,
                date: shortDate(run.ranAt),
              })}
            </Typography>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small" aria-label={tr('Score per check')}>
                <TableBody>
                  {Object.entries(run.checks).map(([check, value]) => (
                    <TableRow key={check}>
                      <TableCell component="th" scope="row">{tr(EVAL_CHECKS[check] ?? check)}</TableCell>
                      <TableCell align="right">{percent(value)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
              <Table size="small" aria-label={tr('Score per group')}>
                <TableBody>
                  {Object.entries(run.groups).map(([group, value]) => (
                    <TableRow key={group}>
                      <TableCell component="th" scope="row">{tr(EVAL_GROUPS[group] ?? group)}</TableCell>
                      <TableCell align="right">{percent(value)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
            {run.failed.length > 0 && (
              <Box>
                <Typography variant="subtitle2" component="h3">{tr('Failed cases')}</Typography>
                <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                  {run.failed.map((failure) => (
                    <li key={failure.id}><Typography variant="body2">{failure.id}: {failure.reason}</Typography></li>
                  ))}
                </Box>
              </Box>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
