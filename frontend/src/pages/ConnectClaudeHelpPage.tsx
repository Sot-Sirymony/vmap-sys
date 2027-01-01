import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Collapse from '@mui/material/Collapse';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { getConnectorCoverage, getConnectorStatus } from '../api/connectorApi';
import { Button } from '../components/common/Button';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { ICON_SIZE } from '../design/sizes';
import { formatDate } from '../i18n/formatDate';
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
 * V114 (FR-114-34 to FR-114-37): the four steps and five examples stand open, the rest is folded; each example can be
 * copied; the page says whether Claude is off or connected, and what could not be loaded.
 */
const FIRST_PROMPTS = [
  'Plan my day: what is late, and what should be my three things for today?',
  'Write my weekly review from what I finished this week.',
  'Set start and target dates and priorities for all my dreams for the next 12 months, preview them, then save.',
  'I’m stuck on T-045. Who can help?',
  'What’s changed since last week?',
];

const MORE_PROMPTS = [
  'Move every date in my health dream two weeks later. Show me the preview first.',
  'Which dates in my plan do not fit together? Fix them after I agree.',
  'Change G-003 to "Finish the concept note", priority high, target 31 March.',
  'Put the steps of G-001 in this order: S-004, S-001, S-002.',
  'Add a helper for my time obstacle on S-005: my sister, who can look after the children on Saturdays.',
  'Draft a message to P-002 asking for 30 minutes of advice on my concept note.',
  'Undo the last change you made.',
  'Help me close my day and save my review.',
  'Which follow-ups are due this week? Snooze the ones that can wait until Monday.',
  'Add a checklist to T-004: open PubMed, search three keywords, save 15 articles.',
  'Start a Streamline review for G-002 and take me through the first stage.',
  'Give me my saved December report as a PDF.',
  'Export my plan to Excel.',
  'Check my research dream against the rules and ask me what is missing.',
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

/** `T`: loaded. A part that is not there yet says nothing; one that could not be loaded says so (FR-114-37). */
type Part<T> = T | 'loading' | 'failed';

export function ConnectClaudeHelpPage() {
  const { token } = useAuth();
  const [status, setStatus] = useState<Part<ConnectorStatus>>('loading');
  const [coverage, setCoverage] = useState<Part<ConnectorCoverage>>('loading');
  const loaded = typeof status === 'object' ? status : null;

  const loadStatus = useCallback(() => {
    if (!token) return;
    setStatus('loading');
    getConnectorStatus(token).then(setStatus).catch(() => setStatus('failed'));
  }, [token]);
  const loadCoverage = useCallback(() => {
    if (!token) return;
    setCoverage('loading');
    getConnectorCoverage(token).then(setCoverage).catch(() => setCoverage('failed'));
  }, [token]);
  useEffect(loadStatus, [loadStatus]);
  useEffect(loadCoverage, [loadCoverage]);

  return (
    <PageSection title={tr('Use VMS in Claude')} subtitle={tr('Ask Claude about your plan, and let it change your plan for you.')}>
      <Stack spacing={2}>
        {loaded?.available && loaded.apps.map((app) => (
          <Alert key={app.id} severity="success">
            <Typography variant="body2">
              {tr('{app} is connected since {date}.', { app: app.appName, date: formatDate(new Date(app.connectedAt)) })}{' '}
              <Link component={RouterLink} to="/settings/account">{tr('Account → Connected apps')}</Link>
            </Typography>
          </Alert>
        ))}

        <Card component="section" aria-labelledby="connect-steps-heading">
          <CardContent>
            <Typography id="connect-steps-heading" variant="h6" component="h2">
              {loaded && !loaded.available ? tr('Connect Claude') : tr('Connect in four steps')}
            </Typography>
            {status === 'failed' && <NotLoaded onRetry={loadStatus} />}
            {loaded && !loaded.available && (
              <Alert severity="info">{tr('The Claude connector is not turned on for your account yet. Ask your admin.')}</Alert>
            )}
            {(status === 'loading' || loaded?.available) && (
              <>
                <Box component="ol" sx={{ listStyle: 'decimal', pl: 3, mb: 0 }}>
                  <li>
                    <Typography variant="body2">{tr('Copy this address:')}</Typography>
                    {loaded ? <CopyLine text={loaded.mcpUrl} code /> : <Typography variant="body2">…</Typography>}
                  </li>
                  <li><Typography variant="body2">{tr('In Claude (claude.ai or the Claude app), open Settings → Connectors and choose Add custom connector.')}</Typography></li>
                  <li><Typography variant="body2">{tr('Name it Vision Mapping, paste the address and choose Add. Then choose Connect.')}</Typography></li>
                  <li><Typography variant="body2">{tr('Vision Mapping opens. Sign in if asked, read what Claude may do, and choose Allow.')}</Typography></li>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {tr('On a Claude Team or Enterprise plan, an owner adds the connector for everyone; each person then connects their own account.')}
                </Typography>
              </>
            )}
          </CardContent>
        </Card>

        <Card component="section" aria-labelledby="connect-prompts-heading">
          <CardContent>
            <Typography id="connect-prompts-heading" variant="h6" component="h2">{tr('Things to ask Claude')}</Typography>
            <Examples prompts={FIRST_PROMPTS} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {tr('Codes such as G-003 and S-004 are shown on each item in your plan.')}
            </Typography>
          </CardContent>
        </Card>

        <Topic title={tr('More examples')}>
          <Examples prompts={MORE_PROMPTS} />
          <Typography variant="subtitle2" component="h3" sx={{ mt: 2 }}>{tr('Ready-made in Claude')}</Typography>
          <Typography variant="body2" color="text.secondary">
            {tr('In Claude, open the + menu and choose Vision Mapping to start one of these:')}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'disc', pl: 3, mb: 0 }}>
            {READY_MADE.map((prompt) => (
              <li key={prompt.name}><Typography variant="body2">{tr(prompt.label)}</Typography></li>
            ))}
          </Box>
        </Topic>

        <Topic title={tr('What Claude can and cannot do')}>
          <Typography variant="subtitle2" component="h3">{tr('What Claude can do')}</Typography>
          <Box component="ul" sx={{ listStyle: 'disc', pl: 3, mb: 1 }}>
            <li><Typography variant="body2">{tr('Read Today, your dreams, goals, steps, tasks, what is late or blocked, and the helpers for an obstacle.')}</Typography></li>
            <li><Typography variant="body2">{tr('If you tick "Add and change items in my plan": add and edit vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners, messages and reviews; set start and target dates, priorities, statuses and progress; reorder and move items; and plan many dates at once with a preview. Claude asks you before each change.')}</Typography></li>
            <li><Typography variant="body2">{tr('If you also tick "Archive and restore items": archive an item after showing you what else is affected, and restore it later.')}</Typography></li>
            <li><Typography variant="body2">{tr('Beyond the plan: your week plan, follow-ups, checklists, habits, Streamline reviews, assessments, saved reports and learning journey. Files such as your Excel export come as a link that works once, for 10 minutes.')}</Typography></li>
            <li><Typography variant="body2">{tr('Your Weekly review: what was finished, stuck or late this week and what you planned last week, then saving it the way the Reviews page does.')}</Typography></li>
            <li><Typography variant="body2">{tr('If you tick "Read and write my private reflections" and AI is turned on in Settings: your journals, Daily Log reflections, goal gaps and growth logs.')}</Typography></li>
            <li><Typography variant="body2">{tr('Your Criticism Log is shared only when you tick its own box as well. The names of the people who criticised you are not sent.')}</Typography></li>
            <li><Typography variant="body2">{tr('Undo: ask Claude, or choose Undo under Account → Connected apps. A change can be undone for 7 days if nothing changed it since.')}</Typography></li>
          </Box>
          <Typography variant="subtitle2" component="h3">{tr('What Claude cannot do')}</Typography>
          <Box component="ul" sx={{ listStyle: 'disc', pl: 3, mb: 0 }}>
            <li><Typography variant="body2">{tr('Delete anything for good, or change your account or security settings.')}</Typography></li>
            <li><Typography variant="body2">{tr('See your private reflections, unless you tick that box when you connect.')}</Typography></li>
            <li><Typography variant="body2">{tr('Use admin or coach pages, settings, Excel import, share links or the dream commitment pledge.')}</Typography></li>
            <li><Typography variant="body2">{tr("See anyone else's plan, even if you are a coach or an admin.")}</Typography></li>
          </Box>
        </Topic>

        <Topic title={tr('Everything Claude can reach')}>
          {coverage === 'loading' && <Loading variant="table" />}
          {coverage === 'failed' && <NotLoaded onRetry={loadCoverage} />}
          {typeof coverage === 'object' && <Coverage coverage={coverage} />}
        </Topic>

        <Topic title={tr('Privacy and disconnecting')}>
          <Typography variant="body2">
            {tr('What Claude reads from your plan is sent to Anthropic to answer you. Changes Claude makes are listed under Recent changes via Claude.')}
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            {tr('To stop it, go to')}{' '}
            <Link component={RouterLink} to="/settings/account">{tr('Account → Connected apps')}</Link>
            {' '}{tr('and choose Disconnect. It stops at once. Changing your password also disconnects every app.')}
          </Typography>
        </Topic>
      </Stack>
    </PageSection>
  );
}

function Coverage({ coverage }: Readonly<{ coverage: ConnectorCoverage }>) {
  return (
    <>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {tr('Your plan: {items}.', { items: coverage.plan.map((item) => tr(item)).join(', ') })}
      </Typography>
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" aria-label={tr('Everything Claude can reach')}>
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
      <Box component="ul" sx={{ listStyle: 'disc', pl: 3, my: 0 }}>
        {coverage.notReachable.map((item) => (
          <li key={item}><Typography variant="body2" color="text.secondary">{tr(item)}</Typography></li>
        ))}
      </Box>
    </>
  );
}

/** FR-114-34: one press opens it. Its text stays in the page, so that a test and a screen reader find one structure. */
function Topic({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Card component="section" aria-label={title}>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        <Typography variant="h6" component="h2">
          <ButtonBase onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
            sx={{ width: '100%', minHeight: 44, gap: 1, justifyContent: 'flex-start', textAlign: 'left', font: 'inherit' }}>
            {open ? <ChevronDown size={ICON_SIZE.nav} aria-hidden /> : <ChevronRight size={ICON_SIZE.nav} aria-hidden />}
            {title}
          </ButtonBase>
        </Typography>
        <Collapse in={open} id={id}><Box sx={{ pt: 1 }}>{children}</Box></Collapse>
      </CardContent>
    </Card>
  );
}

function NotLoaded({ onRetry }: Readonly<{ onRetry: () => void }>) {
  return (
    <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
      <ErrorMessage message={tr('This part could not be loaded.')} />
      <Button variant="secondary" onClick={onRetry}>{tr('Try again')}</Button>
    </Stack>
  );
}

function Examples({ prompts }: Readonly<{ prompts: string[] }>) {
  return (
    <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {prompts.map((prompt) => <li key={prompt}><CopyLine text={tr(prompt)} /></li>)}
    </Box>
  );
}

/** FR-114-35: a text with Copy. When the browser does not allow it, the text is marked for the person to copy. */
function CopyLine({ text, code = false }: Readonly<{ text: string; code?: boolean }>) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null);
  const line = useRef<HTMLSpanElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult('copied');
    } catch {
      if (line.current) window.getSelection()?.selectAllChildren(line.current);
      setResult('failed');
    }
  };

  return (
    <Box sx={{ py: 0.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: code ? 'flex-start' : 'space-between' }}>
        {code ? (
          <Box component="code" ref={line} sx={{ px: 1, py: 0.5, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover', wordBreak: 'break-all' }}>
            {text}
          </Box>
        ) : <Typography variant="body2" component="span" ref={line}>{text}</Typography>}
        <Button variant={code ? 'secondary' : 'text'} onClick={() => void copy()} aria-label={tr('Copy: {text}', { text })}>
          {result === 'copied' ? tr('Copied') : tr('Copy')}
        </Button>
      </Stack>
      <Typography variant="body2" role="status" className={result === 'failed' ? undefined : 'sr-only'}>
        {result === 'copied' && tr('Copied.')}
        {result === 'failed' && tr('Could not copy. The text is marked, so you can copy it yourself.')}
      </Typography>
    </Box>
  );
}
