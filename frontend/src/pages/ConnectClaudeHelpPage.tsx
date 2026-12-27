import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { getConnectorCoverage, getConnectorStatus } from '../api/connectorApi';
import { Button } from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { ConnectorCoverage, ConnectorGrowthRow, ConnectorRecordKind, ConnectorStatus } from '../types/connector';
import { PageSection } from './PageSection';

/**
 * V72 (FR-72-20): how to add Vision Mapping to Claude as a custom connector,
 * what Claude can and cannot do, and how to disconnect.
 * V72.1 (FR-72.1-32): prompts to try, including a 12-month timeline, and Undo.
 * V73 (FR-73-32 to 35): what Claude can reach, as a table built from the
 * server's live catalogue, the ready-made prompts, and private reflections.
 * V74 (FR-74-28, 29, 57): resources, the new prompts, and one coverage
 * section per growth system.
 */
const PROMPTS = [
  'Set start and target dates and priorities for all my dreams for the next 12 months, preview them, then save.',
  'Move every date in my health dream two weeks later. Show me the preview first.',
  'Which dates in my plan do not fit together? Fix them after I agree.',
  'Change G-003 to "Finish the concept note", priority high, target 31 March.',
  'Put the steps of G-001 in this order: S-004, S-001, S-002.',
  'Add a helper for my time obstacle on S-005: my sister, who can look after the children on Saturdays.',
  'Draft a message to P-002 asking for 30 minutes of advice on my concept note.',
  'Write my weekly review from what I finished this week.',
  'Undo the last change you made.',
  'Plan my day: what is late, and what should be my three things for today?',
  'Help me close my day and save my review.',
  'Which follow-ups are due this week? Snooze the ones that can wait until Monday.',
  'Add a checklist to T-004: open PubMed, search three keywords, save 15 articles.',
  'Start a Streamline review for G-002 and take me through the first stage.',
  'Give me my saved December report as a PDF.',
  'Export my plan to Excel.',
  'What’s changed since last week?',
  'Check my research dream against the rules and ask me what is missing.',
  'I’m stuck on T-045. Who can help?',
  'Put this week’s tasks in my calendar.',
  'Bring in this plan (then paste your list).',
  'Email Dara about the venue.',
];

/** Ready-made conversations in Claude's prompt menu (FR-73-18). */
const READY_MADE = [
  { name: 'plan_my_day', label: 'Plan my day' },
  { name: 'close_my_day', label: 'Close my day' },
  { name: 'weekly_review', label: 'Weekly review' },
  { name: 'monthly_review', label: 'Monthly review' },
  { name: 'plan_12_months', label: 'Plan 12 months' },
  { name: 'get_unstuck', label: 'Get unstuck' },
  { name: 'clarify_dream', label: 'Clarify a dream' },
  { name: 'break_down', label: 'Break it down' },
  { name: 'partner_outreach', label: 'Ask a partner for help' },
  { name: 'plan_my_week', label: 'Plan my week' },
  { name: 'bring_in_my_plan', label: 'Bring in a plan' },
  { name: 'wisdom_morning', label: 'Wisdom morning' },
  { name: 'wisdom_evening', label: 'Wisdom evening' },
  { name: 'mentoring_session', label: 'Mentoring session' },
  { name: 'chain_cutting_week', label: 'Chain-cutting week' },
  { name: 'growth_weekly_review', label: 'Growth weekly review' },
  { name: 'growth_monthly_review', label: 'Growth monthly review' },
];

const REACH_TEXT: Record<ConnectorGrowthRow['reach'], string> = {
  change: 'Read and change',
  read: 'Read',
  out: 'Not reachable',
};

function canText(kind: ConnectorRecordKind): string {
  const parts = [tr('read')];
  if (kind.canAdd) parts.push(tr('add'));
  if (kind.canChange) parts.push(tr('change'));
  if (kind.canArchive) parts.push(tr('archive'));
  if (kind.actions.length > 0) parts.push(tr('{count} more actions', { count: kind.actions.length }));
  return parts.join(', ');
}

export function ConnectClaudeHelpPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<ConnectorStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [coverage, setCoverage] = useState<ConnectorCoverage | null>(null);

  useEffect(() => {
    if (!token) return;
    getConnectorStatus(token).then(setStatus).catch(() => setStatus(null));
    getConnectorCoverage(token).then(setCoverage).catch(() => setCoverage(null));
  }, [token]);

  const copy = async () => {
    if (!status) return;
    try {
      await navigator.clipboard.writeText(status.mcpUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <PageSection title={tr('Use VMS in Claude')} subtitle={tr('Ask Claude about your plan, and let it change your plan for you.')}>
      <Stack spacing={2}>
        {status && !status.available && (
          <Alert severity="info">{tr('The Claude connector is not turned on for your account yet. Ask your admin.')}</Alert>
        )}

        <Card component="section" aria-labelledby="connect-steps-heading">
          <CardContent>
            <Typography id="connect-steps-heading" variant="h6" component="h2">{tr('Connect in four steps')}</Typography>
            <Box component="ol" sx={{ pl: 3, mb: 0 }}>
              <li>
                <Typography variant="body2">{tr('Copy this address:')}</Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', my: 1 }}>
                  <Box component="code" sx={{ px: 1, py: 0.5, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover', wordBreak: 'break-all' }}>
                    {status?.mcpUrl ?? '…'}
                  </Box>
                  <Button variant="secondary" onClick={() => void copy()} disabled={!status}>
                    {copied ? tr('Copied') : tr('Copy')}
                  </Button>
                </Stack>
              </li>
              <li><Typography variant="body2">{tr('In Claude (claude.ai or the Claude app), open Settings → Connectors and choose Add custom connector.')}</Typography></li>
              <li><Typography variant="body2">{tr('Name it Vision Mapping, paste the address and choose Add. Then choose Connect.')}</Typography></li>
              <li><Typography variant="body2">{tr('Vision Mapping opens. Sign in if asked, read what Claude may do, and choose Allow.')}</Typography></li>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {tr('On a Claude Team or Enterprise plan, an owner adds the connector for everyone; each person then connects their own account.')}
            </Typography>
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="connect-can-heading">
          <CardContent>
            <Typography id="connect-can-heading" variant="h6" component="h2">{tr('What Claude can do')}</Typography>
            <Box component="ul" sx={{ pl: 3, mb: 1 }}>
              <li><Typography variant="body2">{tr('Read Today, your dreams, goals, steps, tasks, what is late or blocked, and the helpers for an obstacle.')}</Typography></li>
              <li><Typography variant="body2">{tr('If you tick "Add and change items in my plan": add and edit vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners, messages and reviews; set start and target dates, priorities, statuses and progress; reorder and move items; and plan many dates at once with a preview. Claude asks you before each change.')}</Typography></li>
              <li><Typography variant="body2">{tr('If you also tick "Archive and restore items": archive an item after showing you what else is affected, and restore it later.')}</Typography></li>
              <li><Typography variant="body2">{tr('Beyond the plan: your week plan, follow-ups, checklists, habits, Streamline reviews, assessments, saved reports and learning journey. Files such as your Excel export come as a link that works once, for 10 minutes.')}</Typography></li>
              <li><Typography variant="body2">{tr('If you tick "Read and write my private reflections" and AI is turned on in Settings: your journals, Daily Log reflections, goal gaps and growth logs.')}</Typography></li>
              <li><Typography variant="body2">{tr('Your Criticism Log is shared only when you tick its own box as well. The names of the people who criticised you are not sent.')}</Typography></li>
              <li><Typography variant="body2">{tr('Undo: ask Claude, or choose Undo under Account → Connected apps. A change can be undone for 7 days if nothing changed it since.')}</Typography></li>
            </Box>
            <Typography variant="h6" component="h2">{tr('What Claude cannot do')}</Typography>
            <Box component="ul" sx={{ pl: 3, mb: 0 }}>
              <li><Typography variant="body2">{tr('Delete anything for good, or change your account or security settings.')}</Typography></li>
              <li><Typography variant="body2">{tr('See your private reflections, unless you tick that box when you connect.')}</Typography></li>
              <li><Typography variant="body2">{tr('Use admin or coach pages, settings, Excel import, share links or the dream commitment pledge.')}</Typography></li>
              <li><Typography variant="body2">{tr("See anyone else's plan, even if you are a coach or an admin.")}</Typography></li>
            </Box>
          </CardContent>
        </Card>

        {coverage && (
          <Card component="section" aria-labelledby="connect-coverage-heading">
            <CardContent>
              <Typography id="connect-coverage-heading" variant="h6" component="h2">{tr('Everything Claude can reach')}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {tr('Your plan: {items}.', { items: coverage.plan.map((item) => tr(item)).join(', ') })}
              </Typography>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" aria-labelledby="connect-coverage-heading">
                  <TableHead>
                    <TableRow>
                      <TableCell>{tr('Record')}</TableCell>
                      <TableCell>{tr('Claude can')}</TableCell>
                      <TableCell>{tr('Private')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {coverage.records.map((kind) => (
                      <TableRow key={kind.name}>
                        <TableCell>{tr(kind.label)}</TableCell>
                        <TableCell>{canText(kind)}</TableCell>
                        <TableCell>{kind.reflection ? tr('Yes, needs the reflections box') : ''}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
              {coverage.growth?.map((system) => (
                <Box key={system.name} sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" component="h3">{tr(system.name)}</Typography>
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small" aria-label={tr(system.name)}>
                      <TableHead>
                        <TableRow>
                          <TableCell>{tr('Feature')}</TableCell>
                          <TableCell>{tr('Claude can')}</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {system.rows.map((row) => (
                          <TableRow key={`${row.source}-${row.through}`}>
                            <TableCell>{tr(row.feature)}</TableCell>
                            <TableCell>{row.reason ? `${tr(REACH_TEXT[row.reach])}: ${tr(row.reason)}` : tr(REACH_TEXT[row.reach])}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
              ))}
              {coverage.resources && coverage.resources.length > 0 && (
                <>
                  <Typography variant="subtitle2" component="h3" sx={{ mt: 2 }}>{tr('Resources you can attach in Claude')}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {tr('The method, coaching and review questions, the growth guides, and your plan, today and week: {items}.', {
                      items: coverage.resources.join(', '),
                    })}
                  </Typography>
                </>
              )}
              <Typography variant="subtitle2" component="h3" sx={{ mt: 2 }}>{tr('Never reachable, and why')}</Typography>
              <Box component="ul" sx={{ pl: 3, my: 0 }}>
                {coverage.notReachable.map((item) => (
                  <li key={item}><Typography variant="body2" color="text.secondary">{tr(item)}</Typography></li>
                ))}
              </Box>
            </CardContent>
          </Card>
        )}

        <Card component="section" aria-labelledby="connect-prompts-heading">
          <CardContent>
            <Typography id="connect-prompts-heading" variant="h6" component="h2">{tr('Things to ask Claude')}</Typography>
            <Box component="ul" sx={{ pl: 3, mb: 0 }}>
              {PROMPTS.map((prompt) => (
                <li key={prompt}><Typography variant="body2">“{tr(prompt)}”</Typography></li>
              ))}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {tr('Codes such as G-003 and S-004 are shown on each item in your plan.')}
            </Typography>
            <Typography variant="subtitle2" component="h3" sx={{ mt: 2 }}>{tr('Ready-made in Claude')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {tr('In Claude, open the + menu and choose Vision Mapping to start one of these:')}
            </Typography>
            <Box component="ul" sx={{ pl: 3, mb: 0 }}>
              {READY_MADE.map((prompt) => (
                <li key={prompt.name}><Typography variant="body2">{tr(prompt.label)}</Typography></li>
              ))}
            </Box>
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="connect-privacy-heading">
          <CardContent>
            <Typography id="connect-privacy-heading" variant="h6" component="h2">{tr('Privacy and disconnecting')}</Typography>
            <Typography variant="body2">
              {tr('What Claude reads from your plan is sent to Anthropic to answer you. Changes Claude makes are listed under Recent changes via Claude.')}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {tr('To stop it, go to')}{' '}
              <Link component={RouterLink} to="/settings/account">{tr('Account → Connected apps')}</Link>
              {' '}{tr('and choose Disconnect. It stops at once. Changing your password also disconnects every app.')}
            </Typography>
          </CardContent>
        </Card>
      </Stack>
    </PageSection>
  );
}
