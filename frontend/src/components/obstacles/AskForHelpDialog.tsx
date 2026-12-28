import { FormEvent, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { askForHelp, createObstacle, listObstacles } from '../../api/obstacleApi';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { SendButtons } from '../support/SendButtons';
import { MessageLanguageSwitch } from '../common/MessageLanguageSwitch';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useMessageLanguage, type Say } from '../../hooks/useMessageLanguage';
import { tr } from '../../i18n/translate';
import type { Obstacle, TaskItem, VisionStep } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { formatDay } from '../../utils/formatDay';
import { localDateIso } from '../../utils/localDate';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { WhoToAsk, type Asked } from './WhoToAsk';
import { useSaveNumber } from '../../hooks/useSaveNumber';

/** FR-80-17: a follow-up a week after asking, unless changed. */
const FOLLOW_UP_DAYS = 7;
const TITLE_MAX = 220;

export type AskMode = 'ASK' | 'FOLLOW_UP';

/** FR-80-16: the message from its three short parts, in the message's language (V106 FR-106-33). */
export function composeMessage(name: string, need: string, why: string, ask: string, from: string, say: Say = tr): string {
  const greeting = name.trim() ? say('Hi {name},', { name: name.trim() }) : say('Hi,');
  const body = [need, why, ask].map((part) => part.trim()).filter(Boolean).join(' ');
  return [greeting, '', body, '', say('Thank you,'), from.trim()].join('\n').trim();
}

const isOpen = (obstacle: Obstacle) => !obstacle.archived && (obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS');

/** FR-106-20: the open obstacles of the task, or of the step itself. */
function obstaclesOf(all: Obstacle[], task?: TaskItem | null, step?: VisionStep | null): Obstacle[] {
  return all.filter((obstacle) => isOpen(obstacle) && (task
    ? obstacle.relatedTaskId === task.id
    : obstacle.relatedStepId === step?.id && !obstacle.relatedTaskId));
}

/**
 * V80 (FR-80-15 to FR-80-18, D-80-3) and V106 (FR-106-19 to FR-106-25): the short window for asking one person for
 * help, from an obstacle row or from a blocked task or step. It uses the open obstacle there is, else asks what is
 * blocking and saves that with the request. The message can be copied, opened in the person's own email app or shared;
 * only the person says that it was sent (BR-106-2).
 */
export function AskForHelpDialog({
  token, obstacle: given = null, task = null, step = null, mode, helperId, stepTitle, goalTitle, userName, onClose, onDone, onOtherWays,
}: Readonly<{
  token: string;
  obstacle?: Obstacle | null;
  /** Without an obstacle: the blocked task or step the person pressed "Get help" on. */
  task?: TaskItem | null;
  step?: VisionStep | null;
  mode: AskMode;
  /** The helper the next step is about, chosen first. */
  helperId?: number | null;
  stepTitle?: string;
  goalTitle?: string;
  userName: string;
  onClose: () => void;
  onDone: (obstacle: Obstacle, sent: boolean) => void;
  /** FR-106-25: opens the four steps with what is known here. */
  onOtherWays?: (obstacle: Obstacle | null) => void;
}>) {
  const subjectTitle = task?.title ?? step?.title ?? '';
  const [found, setFound] = useState<Obstacle[] | null>(given ? [] : null);
  const [pickedId, setPickedId] = useState<number | null>(null);
  // Kept once saved, so a second try does not save a second obstacle.
  const [made, setMade] = useState<Obstacle | null>(null);
  const [blocking, setBlocking] = useState(task?.blockerReason?.trim() ?? '');
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (given) {
      return;
    }
    setLoadFailed(false);
    listObstacles(token)
      .then((all) => setFound(obstaclesOf(all, task, step)))
      .catch(() => setLoadFailed(true));
  }, [token, given, task, step, attempt]);

  const choices = found ?? [];
  const obstacle = given ?? made ?? choices.find((item) => item.id === pickedId) ?? (choices.length === 1 ? choices[0] : null);
  const needsChoice = !obstacle && choices.length > 1;
  const needsBlocking = !obstacle && found !== null && choices.length === 0;
  const about = obstacle?.title ?? blocking.trim();

  const followUp = mode === 'FOLLOW_UP';
  const [who, setWho] = useState<Asked | null>(null);
  const [needText, setNeed] = useState<string | null>(null);
  const { language, say, choose } = useMessageLanguage();
  // Each part follows the message's language until it is typed over.
  const need = needText ?? (about
    ? (followUp ? say('I wanted to follow up on my message about this: {title}.', { title: about }) : say('I am stuck on this: {title}.', { title: about }))
    : '');
  const [whyTyped, setWhy] = useState<string | null>(null);
  const why = whyTyped ?? (followUp ? '' : whyText(say, stepTitle, goalTitle));
  const [askTyped, setAsk] = useState<string | null>(null);
  const ask = askTyped ?? (followUp
    ? say('Is there a good time this week to talk about it?')
    : say('Could you spare 15 minutes this week to show me how you would handle it?'));
  const [edited, setEdited] = useState<string | null>(null);
  const [followUpDate, setFollowUpDate] = useState(() => addDays(localDateIso(), FOLLOW_UP_DAYS));
  const [noFollowUp, setNoFollowUp] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');
  const [left, setLeft] = useState(false);
  const saveNumber = useSaveNumber();

  // V106 (FR-106-29): closing the window or loading the page again keeps what was typed for this obstacle, with the
  // person it was written to; it is offered the next time.
  const where = obstacle ? `obstacle-${obstacle.id}` : task ? `task-${task.id}` : step ? `step-${step.id}` : 'none';
  const typed = [needText, whyTyped, askTyped, edited].some((text) => text !== null) || blocking !== (task?.blockerReason?.trim() ?? '')
    || Boolean(who && !who.helperId && who.name.trim());
  const draft = useFormDraft({
    name: `ask-${mode}`, id: where, open: true,
    values: { blocking, need: needText, why: whyTyped, ask: askTyped, message: edited, person: typed ? who : null },
    onRestore: (kept) => {
      if (kept.person) setWho(kept.person);
      setBlocking(kept.blocking);
      setNeed(kept.need);
      setWhy(kept.why);
      setAsk(kept.ask);
      setEdited(kept.message);
    },
  });

  const message = edited ?? composeMessage(who?.name ?? '', need, why, ask, userName, say);
  const subject = followUp
    ? say('Following up: {title}', { title: about })
    : say('Help with: {title}', { title: about });
  const ready = Boolean(message.trim()) && Boolean(who?.name.trim()) && Boolean(obstacle || (needsBlocking && blocking.trim()));

  /** The obstacle the request is saved on, saved first when there is none yet (FR-106-20). */
  async function obstacleToUse(): Promise<Obstacle> {
    if (obstacle) {
      return obstacle;
    }
    const created = await createObstacle(token, {
      title: blocking.trim().slice(0, TITLE_MAX), status: 'OPEN',
      relatedStepId: task ? task.stepId : step?.id, relatedTaskId: task?.id,
    }, saveNumber.of());
    setMade(created);
    return created;
  }

  async function save(markSent: boolean) {
    if (!ready || !who) {
      return;
    }
    setSaving(true);
    setError('');
    const done = draft.saving();
    try {
      const on = await obstacleToUse();
      const result = await askForHelp(token, on.id, {
        ...(who.helperId ? { helperId: who.helperId } : { personName: who.name.trim() }),
        subject: followUp ? subject : undefined,
        messageBody: message,
        followUpDate: noFollowUp ? undefined : followUpDate,
        ...(noFollowUp ? { noFollowUp } : {}),
        markSent,
      });
      done();
      onDone(result.obstacle, markSent);
    } catch (sendError) {
      setError(toFailure(sendError, tr('Unable to save this request.')));
    } finally {
      setSaving(false);
    }
  }

  const title = followUp ? tr('Follow up with {name}', { name: who?.name || tr('them') }) : subjectTitle ? tr('Get help') : tr('Ask for help');

  return (
    <Modal title={title} onClose={onClose} locked={saving}>
      <Box component="form" onSubmit={(event: FormEvent) => { event.preventDefault(); void save(true); }} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{subjectTitle || obstacle?.title}</Typography>
        {subjectTitle && obstacle && <Typography variant="body2" color="text.secondary">{obstacle.title}</Typography>}
        {draft.offered && <DraftRestoreBar onRestore={draft.restore} onDiscard={draft.discard} />}
        {loadFailed && (
          <Alert severity="error" action={<Button variant="text" onClick={() => setAttempt((count) => count + 1)}>{tr('Try again')}</Button>}>
            {tr('Could not load what is blocking this.')}
          </Alert>
        )}
        {!given && found !== null && choices.length > 1 && !made && (
          <label>
            {tr('About which one?')}
            <Select fullWidth size="small" displayEmpty SelectDisplayProps={{ 'aria-label': tr('About which one?') }} value={pickedId ?? ''}
              onChange={(event) => setPickedId(Number(event.target.value) || null)}>
              <MenuItem value="">{tr('Choose one')}</MenuItem>
              {choices.map((item) => <MenuItem value={item.id} key={item.id}>{item.title}</MenuItem>)}
            </Select>
          </label>
        )}
        {needsBlocking && (
          <label>
            {tr('What is blocking you?')}
            <Input value={blocking} maxLength={TITLE_MAX} onChange={(event) => { setBlocking(event.target.value); setEdited(null); }} />
          </label>
        )}
        {!needsChoice && (found !== null) && (
          <WhoToAsk key={obstacle?.id ?? 'new'} token={token} obstacle={obstacle} preferred={helperId} value={who} onChange={setWho} />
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
        <MessageLanguageSwitch value={language} edited={edited !== null || needText !== null || whyTyped !== null || askTyped !== null}
          onChange={(next, rewrite) => {
            // Keeping the text keeps it as it reads now; only what is written from here on changes language.
            if (rewrite) { setEdited(null); setNeed(null); setWhy(null); setAsk(null); } else { setEdited(message); }
            void choose(next);
          }} />
        <label>
          {tr('Message')}
          <Textarea value={message} onChange={(event) => setEdited(event.target.value)} />
        </label>
        <Disclosure label={noFollowUp ? tr('No follow-up') : tr('Follow up on {date}', { date: formatDay(followUpDate) })}
          open={detailsOpen} onToggle={setDetailsOpen}>
          <label>
            {tr('Follow up on')}
            <Input type="date" value={followUpDate} min={localDateIso()} disabled={noFollowUp}
              onChange={(event) => setFollowUpDate(event.target.value)} />
          </label>
          <FormControlLabel control={<Checkbox size="small" checked={noFollowUp} onChange={(event) => setNoFollowUp(event.target.checked)} />}
            label={tr('No follow-up')} />
        </Disclosure>
        {left && <Alert severity="success">{tr('Send it, then press Mark as sent.')}</Alert>}
        <FormError failure={error} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button type="submit" disabled={saving || !ready}>{saving ? tr('Saving…') : tr('Mark as sent')}</Button>
          <SendButtons subject={subject} body={message} email={who?.email} onLeft={() => { setError(''); setLeft(true); }} onError={setError} />
          <Button variant="secondary" disabled={saving || !ready} onClick={() => void save(false)}>{tr('Save as draft')}</Button>
          <Button variant="text" onClick={onClose}>{tr('Cancel')}</Button>
        </Box>
        {onOtherWays && (
          <Box><Button variant="text" onClick={() => onOtherWays(obstacle)}>{tr('Other ways to get help')}</Button></Box>
        )}
      </Box>
    </Modal>
  );
}

function whyText(say: Say, stepTitle?: string, goalTitle?: string): string {
  if (stepTitle && goalTitle) {
    return say('It is holding up "{step}", part of my goal "{goal}".', { step: stepTitle, goal: goalTitle });
  }
  if (stepTitle) {
    return say('It is holding up "{step}".', { step: stepTitle });
  }
  return '';
}
