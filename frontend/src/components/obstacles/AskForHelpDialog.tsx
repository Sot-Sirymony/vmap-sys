import { FormEvent, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { askForHelp } from '../../api/obstacleApi';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';
import type { Obstacle } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { formatDay } from '../../utils/formatDay';
import { localDateIso } from '../../utils/localDate';
import { toFailure, type FormFailure } from '../../utils/formErrors';

/** FR-80-17: a follow-up a week after asking, unless changed. */
const FOLLOW_UP_DAYS = 7;
const SOMEONE_ELSE = 'new';

export type AskMode = 'ASK' | 'FOLLOW_UP';

/** FR-80-16: the message from its three short parts. */
export function composeMessage(name: string, need: string, why: string, ask: string, from: string): string {
  const greeting = name.trim() ? tr('Hi {name},', { name: name.trim() }) : tr('Hi,');
  const body = [need, why, ask].map((part) => part.trim()).filter(Boolean).join(' ');
  return [greeting, '', body, '', tr('Thank you,'), from.trim()].join('\n').trim();
}

/**
 * V80 (FR-80-15 to FR-80-18, D-80-3): ask one person for help from the obstacle row. Pick a person on the obstacle or
 * type a name (found among your partners, else added), edit a short drafted message, then copy it or mark it sent with
 * a follow-up date. The full 8-part builder stays on Requests.
 */
export function AskForHelpDialog({ token, obstacle, mode, helperId, stepTitle, goalTitle, userName, onClose, onDone }: Readonly<{
  token: string;
  obstacle: Obstacle;
  mode: AskMode;
  /** The helper the next step is about, chosen first. */
  helperId?: number | null;
  stepTitle?: string;
  goalTitle?: string;
  userName: string;
  onClose: () => void;
  onDone: (obstacle: Obstacle, sent: boolean) => void;
}>) {
  const people = (obstacle.helpers ?? []).filter((helper) => !helper.archived && (helper.kind === 'PERSON' || helper.kind === 'ORGANIZATION'));
  const first = people.find((helper) => helper.helperId === helperId) ?? people.find((helper) => helper.helpStatus === 'TO_ASK') ?? people[0];
  const [who, setWho] = useState(first ? String(first.helperId) : SOMEONE_ELSE);
  const [name, setName] = useState('');
  const followUp = mode === 'FOLLOW_UP';
  const [need, setNeed] = useState(followUp
    ? tr('I wanted to follow up on my message about this: {title}.', { title: obstacle.title })
    : tr('I am stuck on this: {title}.', { title: obstacle.title }));
  const [why, setWhy] = useState(followUp ? '' : whyText(stepTitle, goalTitle));
  const [ask, setAsk] = useState(followUp
    ? tr('Is there a good time this week to talk about it?')
    : tr('Could you spare 15 minutes this week to show me how you would handle it?'));
  const [edited, setEdited] = useState<string | null>(null);
  const [followUpDate, setFollowUpDate] = useState(() => addDays(localDateIso(), FOLLOW_UP_DAYS));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');
  const [copied, setCopied] = useState(false);

  const personName = who === SOMEONE_ELSE ? name : people.find((helper) => String(helper.helperId) === who)?.name ?? '';
  const message = edited ?? composeMessage(personName, need, why, ask, userName);
  const ready = Boolean(message.trim()) && (who !== SOMEONE_ELSE || Boolean(name.trim()));

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setError(tr('Unable to copy. Select the message and copy it yourself.'));
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    setSaving(true);
    setError('');
    try {
      const result = await askForHelp(token, obstacle.id, {
        ...(who === SOMEONE_ELSE ? { personName: name.trim() } : { helperId: Number(who) }),
        subject: followUp ? tr('Following up: {title}', { title: obstacle.title }) : undefined,
        messageBody: message,
        followUpDate,
        markSent: true,
      });
      onDone(result.obstacle, true);
    } catch (sendError) {
      setError(toFailure(sendError, tr('Unable to save this request.')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={followUp ? tr('Follow up with {name}', { name: personName || tr('them') }) : tr('Ask for help')} onClose={onClose}>
      <Box component="form" onSubmit={(event: FormEvent) => void send(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{obstacle.title}</Typography>
        <label>
          {tr('Who will you ask?')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Who will you ask?') }} value={who} onChange={(event) => setWho(event.target.value)}>
              {people.map((helper) => <MenuItem value={String(helper.helperId)} key={helper.helperId}>{helper.name}</MenuItem>)}
              <MenuItem value={SOMEONE_ELSE}>{tr('Someone else')}</MenuItem>
            </Select>
          </FormControl>
        </label>
        {who === SOMEONE_ELSE && (
          <label>
            {tr('Their name')}
            <Input value={name} maxLength={180} onChange={(event) => setName(event.target.value)} autoFocus />
            <span className="field-hint">{tr('If they are already one of your people, they are linked, not added twice.')}</span>
          </label>
        )}
        <label>
          {tr('What I need')}
          <Input value={need} maxLength={500} onChange={(event) => { setNeed(event.target.value); setEdited(null); }} />
        </label>
        {!followUp && (
          <label>
            {tr('Why it matters')}
            <Input value={why} maxLength={500} onChange={(event) => { setWhy(event.target.value); setEdited(null); }} />
          </label>
        )}
        <label>
          {tr('The ask')}
          <Input value={ask} maxLength={500} onChange={(event) => { setAsk(event.target.value); setEdited(null); }} />
        </label>
        <label>
          {tr('Message')}
          <Textarea value={message} onChange={(event) => setEdited(event.target.value)} />
        </label>
        <Disclosure label={tr('Follow up on {date}', { date: formatDay(followUpDate) })} open={detailsOpen} onToggle={setDetailsOpen}>
          <label>
            {tr('Follow up on')}
            <Input type="date" value={followUpDate} min={localDateIso()} onChange={(event) => setFollowUpDate(event.target.value)} />
          </label>
        </Disclosure>
        {copied && <Alert severity="success">{tr('Copied. Send it, then press Mark as sent.')}</Alert>}
        <FormError failure={error} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button type="submit" disabled={saving || !ready}>{saving ? tr('Saving…') : tr('Mark as sent')}</Button>
          <Button variant="secondary" disabled={!message.trim()} onClick={() => void copy()}>{tr('Copy message')}</Button>
          <Button variant="text" onClick={onClose}>{tr('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}

function whyText(stepTitle?: string, goalTitle?: string): string {
  if (stepTitle && goalTitle) {
    return tr('It is holding up "{step}", part of my goal "{goal}".', { step: stepTitle, goal: goalTitle });
  }
  if (stepTitle) {
    return tr('It is holding up "{step}".', { step: stepTitle });
  }
  return '';
}
