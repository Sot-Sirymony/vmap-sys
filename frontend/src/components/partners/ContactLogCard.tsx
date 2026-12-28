import { useEffect, useState, type FormEvent } from 'react';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { Plus } from 'lucide-react';
import { answerRequest } from '../../api/answerApi';
import { createContactLog } from '../../api/contactLogApi';
import { listWaitingRequests } from '../../api/followUpsDueApi';
import { tr } from '../../i18n/translate';
import type { ContactChannel, ContactLog, FollowUpDueRow, Goal, Partner, RequestAnswer, VisionStep } from '../../types/vision';
import { addDays } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';
import { dateFromText } from '../../utils/dateFromText';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { ICON_SIZE } from '../../design/sizes';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { ClearableDate } from '../common/ClearableDate';

const CHANNELS: ContactChannel[] = ['CALL', 'MESSAGE', 'MEETING', 'EMAIL', 'OTHER'];

export function channelLabel(channel: ContactChannel): string {
  switch (channel) {
    case 'CALL':
      return tr('Call');
    case 'MESSAGE':
      return tr('Message');
    case 'MEETING':
      return tr('Meeting');
    case 'EMAIL':
      return tr('Email');
    default:
      return tr('Other');
  }
}

/** {@code dateFromText}: the due date was read from the text, so typing more may change it. */
type PointDraft = { text: string; dueDate: string; makeTask: boolean; dateFromText?: boolean };

/**
 * V44 (FR-20 to FR-22) — "Log contact": helper, channel, date, summary, and
 * agreed points, each with "Make a task" (ticked by default). Ticked points
 * become tasks on the chosen step, linked back to the point. A partner still To
 * contact can move to Contacted in the same save.
 */
export function LogContactDialog({ token, partner, goals, steps, defaultStepId, owner, onClose, onSaved }: {
  token: string;
  partner: Partner;
  goals: Goal[];
  steps: VisionStep[];
  defaultStepId: number | null;
  owner: string;
  onClose: () => void;
  /** moved: the save moved the partner from To contact to Contacted (V48, FR-48-14). */
  onSaved: (log: ContactLog, moved: boolean) => void;
}) {
  const [channel, setChannel] = useState<ContactChannel>('CALL');
  const [occurredOn, setOccurredOn] = useState(localDateIso());
  const [summary, setSummary] = useState('');
  const [points, setPoints] = useState<PointDraft[]>([{ text: '', dueDate: '', makeTask: true }]);
  const [stepId, setStepId] = useState(defaultStepId ? String(defaultStepId) : '');
  const [moveToContacted, setMoveToContacted] = useState(partner.status === 'TO_CONTACT');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<FormFailure | string>('');
  // V106 (FR-106-08): the requests to this person that still wait; the talk may have answered one.
  const [waiting, setWaiting] = useState<FollowUpDueRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, RequestAnswer | ''>>({});
  useEffect(() => {
    Promise.resolve().then(() => listWaitingRequests(token))
      .then((rows) => setWaiting(rows.filter((row) => row.partnerId === partner.id)))
      // The question is a help; logging the contact works without it.
      .catch(() => setWaiting([]));
  }, [token, partner.id]);
  const filled = points.filter((point) => point.text.trim());
  const needsStep = filled.some((point) => point.makeTask) && !stepId;
  const liveGoals = goals.filter((goal) => !goal.archived);
  const liveSteps = steps.filter((step) => !step.archived);

  /** A date set or cleared by hand is no longer the one read from the point's words. */
  const setPointDate = (index: number, dueDate: string) =>
    setPoints((current) => current.map((item, at) => (at === index ? { ...item, dueDate, dateFromText: false } : item)));

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await createContactLog(token, {
        partnerId: partner.id,
        channel,
        occurredOn,
        summary: summary.trim() || undefined,
        points: filled.map((point) => ({ text: point.text.trim(), dueDate: point.dueDate || null, makeTask: point.makeTask })),
        stepId: stepId ? Number(stepId) : null,
        owner,
        moveToContacted,
      });
      for (const row of waiting) {
        const answer = answers[`${row.type}:${row.recordId}`];
        if (!answer) continue;
        const target = row.messageId ? { messageId: row.messageId } : { obstacleId: row.obstacleId!, helperId: row.helperId! };
        // "Not now" asks again in two weeks; the date can be changed on the request.
        await answerRequest(token, target, { answer, followUpDate: answer === 'NOT_NOW' ? addDays(localDateIso(), 14) : undefined });
      }
      onSaved(saved, moveToContacted && partner.status === 'TO_CONTACT');
    } catch (caught) {
      setError(toFailure(caught, tr('Could not save. Please try again.')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={tr('Log contact with {name}', { name: partner.name })} onClose={onClose}>
      <form className="form-grid" onSubmit={(event) => void onSubmit(event)} aria-label={tr('Log contact')}>
        <label>
          {tr('Channel')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Channel') }} value={channel} onChange={(event) => setChannel(event.target.value as ContactChannel)}>
              {CHANNELS.map((value) => <MenuItem key={value} value={value}>{channelLabel(value)}</MenuItem>)}
            </Select>
          </FormControl>
        </label>
        <label>
          {tr('Date')}
          <Input type="date" value={occurredOn} max={localDateIso()} onChange={(event) => setOccurredOn(event.target.value)} required />
        </label>
        <label className="field-full">
          {tr('Summary')}
          <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={2000} />
        </label>
        <div className="field-full" role="group" aria-label={tr('Agreed points')}>
          <span className="form-section">{tr('Agreed points')}</span>
          {points.map((point, index) => (
            <div className="contact-point-row" key={index}>
              <Input aria-label={tr('Agreed point {number}', { number: index + 1 })} value={point.text} maxLength={500}
                onChange={(event) => {
                  const text = event.target.value;
                  // FR-16: a date stated in the point fills its due date, unless the user set one by hand.
                  setPoints((current) => current.map((item, at) => {
                    if (at !== index) return item;
                    // V129: a date the person set or cleared by hand stays as they left it.
                    if (item.dateFromText === false) return { ...item, text };
                    const found = dateFromText(text);
                    return { ...item, text, dueDate: found ?? '', dateFromText: found ? true : undefined };
                  }));
                }} />
              <ClearableDate label={tr('Due date for point {number}', { number: index + 1 })} value={point.dueDate}
                onClear={() => setPointDate(index, '')}>
                <Input type="date" aria-label={tr('Due date for point {number}', { number: index + 1 })} value={point.dueDate}
                  onChange={(event) => setPointDate(index, event.target.value)} />
              </ClearableDate>
              <FormControlLabel
                control={<Checkbox size="small" checked={point.makeTask}
                  onChange={(event) => setPoints((current) => current.map((item, at) => (at === index ? { ...item, makeTask: event.target.checked } : item)))} />}
                label={tr('Make a task')}
              />
            </div>
          ))}
          {points.length < 20 && (
            <Button type="button" variant="secondary" startIcon={<Plus size={ICON_SIZE.inline} />}
              onClick={() => setPoints((current) => [...current, { text: '', dueDate: '', makeTask: true }])}>
              {tr('Add a point')}
            </Button>
          )}
        </div>
        {filled.some((point) => point.makeTask) && (
          <label className="field-full">
            {tr('Tasks go on step')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Tasks go on step') }} displayEmpty value={stepId} onChange={(event) => setStepId(event.target.value)}>
                <MenuItem value="" disabled>{tr('Choose a step')}</MenuItem>
                {liveGoals.flatMap((goal) => {
                  const goalSteps = liveSteps.filter((step) => step.goalId === goal.id);
                  return goalSteps.length === 0 ? [] : [
                    <ListSubheader key={`goal-${goal.id}`}>{goal.title}</ListSubheader>,
                    ...goalSteps.map((step) => <MenuItem key={step.id} value={String(step.id)}>{step.title}</MenuItem>),
                  ];
                })}
              </Select>
            </FormControl>
            <span className="field-hint">{tr('A date in the point ("by Friday", "20 Dec") fills its due date. A point with no date is due in three days.')}</span>
          </label>
        )}
        {waiting.map((row) => {
          const key = `${row.type}:${row.recordId}`;
          const question = tr('Did this answer your request about {title}?', { title: row.obstacleTitle || row.about || '' });
          return (
            <label className="field-full" key={key}>
              {question}
              <FormControl fullWidth size="small">
                <Select SelectDisplayProps={{ 'aria-label': question }} displayEmpty value={answers[key] ?? ''}
                  onChange={(event) => setAnswers((current) => ({ ...current, [key]: event.target.value as RequestAnswer | '' }))}>
                  <MenuItem value="">{tr('No, still waiting')}</MenuItem>
                  <MenuItem value="WILL_HELP">{tr('Yes: will help')}</MenuItem>
                  <MenuItem value="NOT_NOW">{tr('Yes: not now, remind me in 2 weeks')}</MenuItem>
                  <MenuItem value="CANNOT_HELP">{tr('Yes: cannot help')}</MenuItem>
                </Select>
              </FormControl>
            </label>
          );
        })}
        {partner.status === 'TO_CONTACT' && (
          <FormControlLabel className="field-full"
            control={<Checkbox checked={moveToContacted} onChange={(event) => setMoveToContacted(event.target.checked)} />}
            label={tr('Move {name} to Contacted', { name: partner.name })} />
        )}
        <FormError failure={error} />
        <div className="field-full row-actions dialog-actions">
          <Button type="submit" disabled={saving || needsStep}>{tr('Save contact')}</Button>
          <Button type="button" variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}
