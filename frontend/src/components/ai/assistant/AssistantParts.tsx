import { Fragment, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../../i18n/translate';
import type {
  AssistantAnswered, AssistantApproval, AssistantChangeDone, AssistantToolLine, AssistantTurn,
} from '../../../types/assistant';
import { Button } from '../../common/Button';

/** Where the person chooses what the assistant may do (D-83-5). */
export const ASSISTANT_SETTINGS_PATH = '/settings/account#assistant';

/** FR-83-17: the Account → AI box for each scope. */
const BOXES: Record<string, string> = {
  'plan.read': 'See my plan',
  'plan.write': 'Add and change items',
  'plan.archive': 'Archive and restore',
  reflections: 'Private reflections',
  sharing: 'Share links',
  criticism: 'Criticism log',
};

const CODE = /\b(?:VA|D|G|S|T|P)-\d{1,6}\b/g;

/** FR-83-20: item codes in the text become links to their pages. */
export function LinkedText({ text, links }: { text: string; links: Record<string, string> }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(CODE)) {
    const path = links[match[0]];
    if (!path || match.index === undefined) {
      continue;
    }
    parts.push(text.slice(last, match.index));
    parts.push(<Link key={`${match[0]}-${match.index}`} component={RouterLink} to={path}>{match[0]}</Link>);
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts.map((part, index) => <Fragment key={index}>{part}</Fragment>)}</>;
}

function Codes({ codes, links }: { codes: string[]; links: Record<string, string> }) {
  if (codes.length === 0) {
    return null;
  }
  return (
    <>
      {': '}
      {codes.map((code, index) => (
        <Fragment key={code}>
          {index > 0 && ', '}
          {links[code] ? <Link component={RouterLink} to={links[code]}>{code}</Link> : code}
        </Fragment>
      ))}
    </>
  );
}

/** FR-83-19: the line shown while the assistant looks something up. */
export function LiveToolLine({ line }: { line: AssistantToolLine | null }) {
  return (
    <Typography variant="caption" color="text.secondary" role="status" aria-live="polite" sx={{ minHeight: '1.2em' }}>
      {line ? `${tr(line.label)}…` : ''}
    </Typography>
  );
}

/** FR-83-19: what the assistant looked up, folded under one line. Tool names are never shown (FR-83-24). */
export function ToolSummary({ lines, links }: { lines: AssistantToolLine[]; links: Record<string, string> }) {
  if (lines.length === 0) {
    return null;
  }
  const summary = lines.length === 1 ? tr('Looked up 1 thing') : tr('Looked up {count} things', { count: lines.length });
  return (
    <Box component="details" sx={{ typography: 'caption', color: 'text.secondary' }}>
      <Box component="summary" sx={{ cursor: 'pointer' }}>{summary}</Box>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {lines.map((line, index) => (
          <li key={index}>
            {tr(line.label)}
            <Codes codes={line.codes} links={links} />
            {line.status === 'REFUSED' && ` (${tr('not done')})`}
          </li>
        ))}
      </Box>
    </Box>
  );
}

type CardProps = {
  approval: AssistantApproval;
  links: Record<string, string>;
  now?: Date;
  onApprove: (approval: AssistantApproval) => Promise<void>;
  onDecline: (approval: AssistantApproval, reason: string) => Promise<void>;
};

/**
 * FR-83-08 to FR-83-11: one change waiting for the person. A change names the
 * item and each field as before → after; a preview shows its table. Nothing
 * happens until Approve or Not this; after 30 minutes the card does nothing.
 */
export function ApprovalCard({ approval, links, now = new Date(), onApprove, onDecline }: CardProps) {
  const [busy, setBusy] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const preview = approval.kind === 'PREVIEW';
  const expired = new Date(approval.expiresAt).getTime() < now.getTime();
  const heading = tr(approval.title);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (actionError) {
      setError(actionError instanceof Error ? tr(actionError.message) : tr('Unable to save this.'));
      setBusy(false);
    }
  }

  return (
    <Box
      component="section"
      aria-label={heading}
      sx={{ border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', p: 1.5, display: 'grid', gap: 1 }}
    >
      <Typography variant="subtitle2" component="h4">
        {heading}
        {approval.itemCode && (
          <>
            {' '}
            {links[approval.itemCode]
              ? <Link component={RouterLink} to={links[approval.itemCode]}>{approval.itemCode}</Link>
              : approval.itemCode}
          </>
        )}
        {approval.itemTitle && ` '${approval.itemTitle}'`}
      </Typography>
      {!preview && approval.fields.length > 0 && (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {approval.fields.map((field) => (
            <li key={field.name}>
              <Typography variant="body2" component="span">
                {tr(capitalize(field.name))}: {field.before === null ? field.after : `${field.before} → ${field.after}`}
              </Typography>
            </li>
          ))}
        </Box>
      )}
      {preview && <PreviewTable rows={approval.rows} links={links} />}
      {(approval.problems ?? []).length > 0 && (
        // V84 (FR-84-22): the page's own rules, in words; a broken Must rule keeps Approve off.
        <Alert severity={approval.blocked ? 'error' : 'warning'}>
          {approval.blocked && <div>{tr('This change breaks a rule of this page. Ask the assistant for another version.')}</div>}
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {(approval.problems ?? []).map((problem) => <li key={problem.text}>{tr(problem.text, problem.params)}</li>)}
          </Box>
        </Alert>
      )}
      {expired && <Typography variant="body2" color="text.secondary">{tr('Not done: this request expired')}</Typography>}
      {error && <Alert severity="error">{error}</Alert>}
      {!expired && !declining && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button disabled={busy || approval.blocked === true} onClick={() => void run(() => onApprove(approval))}>
            {preview ? tr('Apply all') : tr('Approve')}
          </Button>
          <Button variant="text" disabled={busy} onClick={() => setDeclining(true)}>{preview ? tr('Not now') : tr('Not this')}</Button>
        </Box>
      )}
      {!expired && declining && (
        <Box sx={{ display: 'grid', gap: 1 }}>
          <TextField
            size="small"
            label={tr('Why not? (optional)')}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => onDecline(approval, reason))}>
              {preview ? tr('Not now') : tr('Not this')}
            </Button>
            <Button variant="text" disabled={busy} onClick={() => setDeclining(false)}>{tr('Back')}</Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}

function PreviewTable({ rows, links }: { rows: Record<string, unknown>[]; links: Record<string, string> }) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small" aria-label={tr('Changes to approve')}>
        <TableHead>
          <TableRow>
            <TableCell>{tr('Item')}</TableCell>
            <TableCell>{tr('Change')}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => {
            const item = text(row.item) || text(row.already_there);
            const title = text(row.title);
            return (
              <TableRow key={index}>
                <TableCell>
                  {item && (links[item] ? <Link component={RouterLink} to={links[item]}>{item}</Link> : item)}
                  {row.new ? `${tr('New')} ${text(row.new)}` : ''}
                  {title && ` '${title}'`}
                </TableCell>
                <TableCell>{describeRow(row)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
}

/** The old → new values of one preview row, in words. */
export function describeRow(row: Record<string, unknown>): string {
  if (row.note) {
    return text(row.note);
  }
  const fields = row.fields && typeof row.fields === 'object' ? (row.fields as Record<string, unknown>) : null;
  const parts: string[] = [];
  if (fields) {
    Object.entries(fields).forEach(([name, value]) => parts.push(`${name.replace(/_/g, ' ')}: ${text(value)}`));
  }
  ['under', 'start_date', 'target_date', 'due_date', 'priority', 'status'].forEach((name) => {
    if (row[name] !== undefined && row[name] !== null) {
      parts.push(`${name.replace(/_/g, ' ')}: ${text(row[name])}`);
    }
  });
  return parts.join('; ');
}

function text(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** FR-83-12: a change made after approval, with Undo for 7 days. */
export function ChangeDoneNote({ change, onUndo }: { change: AssistantChangeDone; onUndo: (change: AssistantChangeDone) => Promise<void> }) {
  // V84 (FR-84-08): after a reload, a change undone since shows as undone.
  const [state, setState] = useState<'done' | 'busy' | 'undone'>(change.undone ? 'undone' : 'done');
  const [error, setError] = useState('');

  async function handleUndo() {
    setState('busy');
    setError('');
    try {
      await onUndo(change);
      setState('undone');
    } catch (undoError) {
      setError(undoError instanceof Error ? tr(undoError.message) : tr('Unable to save this.'));
      setState('done');
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="body2">
          {state === 'undone' ? tr('Undone: {change}', { change: change.text }) : tr('Done: {change}', { change: change.text })}
        </Typography>
        {state !== 'undone' && change.changeId !== null && (
          <Button variant="text" disabled={state === 'busy'} onClick={() => void handleUndo()}>{tr('Undo')}</Button>
        )}
      </Box>
      {error && <Alert severity="error">{error}</Alert>}
    </Box>
  );
}

/** FR-83-17: what the person would have to allow, with the way there. */
export function PermissionNotice({ scope }: { scope: string }) {
  return (
    <Typography variant="body2" color="text.secondary">
      {tr('To allow this, tick "{box}" in', { box: tr(BOXES[scope] ?? scope) })}{' '}
      <Link component={RouterLink} to={ASSISTANT_SETTINGS_PATH}>{tr('Account → AI')}</Link>.
    </Typography>
  );
}

/** V84 (FR-84-08): a card answered without a change, as it shows after a reload. */
export function AnsweredNote({ answered }: { answered: AssistantAnswered }) {
  return <Typography variant="body2" color="text.secondary">{tr(answered.text)}</Typography>;
}

/** V84 (FR-84-10, FR-84-11): the single changes Approve all may take: two or three, none expired. */
export function approvableTogether(approvals: AssistantApproval[], now = new Date()): AssistantApproval[] {
  const together = approvals.filter((approval) => approval.canApproveAll === true
    && new Date(approval.expiresAt).getTime() >= now.getTime());
  return together.length >= 2 && together.length <= 3 ? together : [];
}

type ExtrasProps = {
  turn: AssistantTurn;
  onApprove: CardProps['onApprove'];
  onDecline: CardProps['onDecline'];
  onUndo: (change: AssistantChangeDone) => Promise<void>;
  /** V84 (FR-84-10): approves these cards in order. */
  onApproveAll?: (approvals: AssistantApproval[]) => Promise<void>;
};

/** Everything the assistant adds under one reply: what it looked up, its cards and its changes. */
export function AssistantExtras({ turn, onApprove, onDecline, onUndo, onApproveAll }: ExtrasProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const together = onApproveAll ? approvableTogether(turn.approvals) : [];
  const fills = turn.fills ?? [];

  async function handleApproveAll() {
    if (!onApproveAll) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onApproveAll(together);
    } catch (approveError) {
      setError(approveError instanceof Error ? tr(approveError.message) : tr('Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 1, mt: 0.5 }}>
      <ToolSummary lines={turn.toolCalls} links={turn.links} />
      {fills.length > 0 && (
        <Typography variant="caption" color="text.secondary">
          {tr('Filled in on the form: {fields}. Nothing is saved until you save.', { fields: fills.map((fill) => fill.field).join(', ') })}
        </Typography>
      )}
      {turn.approvals.map((approval) => (
        <ApprovalCard key={approval.callId} approval={approval} links={turn.links} onApprove={onApprove} onDecline={onDecline} />
      ))}
      {together.length > 0 && (
        <Box>
          <Button variant="text" disabled={busy} onClick={() => void handleApproveAll()}>
            {tr('Approve all ({count})', { count: together.length })}
          </Button>
        </Box>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      {turn.changes.map((change) => <ChangeDoneNote key={change.callId} change={change} onUndo={onUndo} />)}
      {(turn.answered ?? []).map((answered) => <AnsweredNote key={answered.callId} answered={answered} />)}
      {turn.needsPermission && <PermissionNotice scope={turn.needsPermission} />}
    </Box>
  );
}

const INTRO_KEY = 'vm.assistantIntroSeen';

/** FR-83-21: the line shown the first time the Assistant opens. */
export function AssistantIntro() {
  const [seen, setSeen] = useState(() => {
    try {
      return window.localStorage.getItem(INTRO_KEY) === 'yes';
    } catch {
      return false;
    }
  });
  if (seen) {
    return null;
  }
  function dismiss() {
    try {
      window.localStorage.setItem(INTRO_KEY, 'yes');
    } catch {
      // Private browsing: show it again next time.
    }
    setSeen(true);
  }
  return (
    <Alert severity="info" onClose={dismiss} slotProps={{ closeButton: { 'aria-label': tr('Close') } }}>
      {tr('The assistant can now look things up in your plan and, when you approve, make changes.')}{' '}
      <Link component={RouterLink} to={ASSISTANT_SETTINGS_PATH}>{tr('Choose what it may do')}</Link>
    </Alert>
  );
}
