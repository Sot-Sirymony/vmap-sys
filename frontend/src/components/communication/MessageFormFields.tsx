import { MessageAbout } from './MessageAbout';
import { MessageLanguageSwitch } from '../common/MessageLanguageSwitch';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { useState, type ReactNode } from 'react';
import { offered } from '../../utils/visibility';
import Alert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { tr } from '../../i18n/translate';
import type { CommunicationStatus, Dream, Goal, NewMessageDraft, Partner, TaskItem } from '../../types/vision';
import { communicationStatusLabels } from '../../utils/enumLabels';
import type { MessageTone } from '../../utils/communicationMessageGenerator';
import { HelpWithThis } from '../ai/page-assistant/PageAssistant';
import { MESSAGE_FIELD_LABELS } from '../ai/page-assistant/pageHelp';
import { Disclosure } from '../common/Disclosure';
import { Field } from '../common/Field';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import { CommunicationHelpers } from './CommunicationHelpers';
import { STRONGER_FIELDS, type MessageForm, type MessageTextField } from './useMessageForm';
import { ClearableDate } from '../common/ClearableDate';

/** V48 (FR-48-09, FR-48-16): each Make it stronger field, with a one-line example. */
const STRONGER: { field: MessageTextField; label: string; hint: string; short?: boolean }[] = [
  { field: 'audience', label: 'Audience', hint: 'Who will read it, if not the partner by name. For example: "the grants team".', short: true },
  { field: 'purpose', label: 'Purpose', hint: 'Why you are writing, in one line. For example: "to finish the survey design by March".' },
  {
    field: 'hook', label: 'Hook', short: true,
    hint: 'Open with something specific to them, not a generic greeting. For example: "Your talk on rural clinics changed how I plan my study."',
  },
  { field: 'problem', label: 'Problem', hint: 'What is in the way. For example: "I cannot get the sample size right."' },
  {
    field: 'wordPicture', label: 'Word picture',
    hint: 'A short scene that makes the ask concrete. For example: "It feels like driving a new city without a map."',
  },
  { field: 'socialProof', label: 'Social proof', hint: 'Why they can trust you: a past result or a reference. For example: "My last study was published in 2025."' },
  {
    field: 'valueComparison', label: 'Value comparison',
    hint: 'Why it is worth more to them than it costs. For example: "One hour of your time saves me three months."',
  },
  { field: 'objectionsAndAnswers', label: 'Objections and answers', hint: 'The pushback you expect, and your answer. For example: "Busy? A 20-minute call is enough."' },
  { field: 'expectedOutcome', label: 'Expected outcome', hint: 'What will be different after their help. For example: "a survey ready to send".' },
  {
    field: 'callToAction', label: 'Call to action',
    hint: 'The one next step you ask for; it replaces the closing line. For example: "Could we talk on Thursday?"',
  },
];
const STATUSES: CommunicationStatus[] = ['DRAFT', 'SENT', 'FOLLOWED_UP', 'REPLIED', 'CLOSED'];

type Props = {
  form: MessageForm;
  token: string | null;
  editingId: number | null;
  partners: Partner[];
  dreams: Dream[];
  goals: Goal[];
  tasks: TaskItem[];
  progressText: string;
  /** Make it stronger, open or closed, remembered for this user. */
  strongerOpen: boolean;
  onStrongerChange: (open: boolean) => void;
  onNewMessage: (draft: NewMessageDraft) => void;
  aiDraftError: string;
  /** V99 (FR-99-09): the page's helpers that write the message, in the line with the others. */
  helpers: ReactNode;
};

/**
 * V48 (FR-48-09): "Write a message". To, what you are asking for, why it
 * would help them, a suggested subject and the message written from those
 * answers come first. Make it stronger holds the method's other fields;
 * the plan links, status and follow-up date sit in their own section.
 * Every stored field is still here. V99 (FR-99-09): smaller boxes that grow
 * while typing, and the helpers in one line.
 */
export function MessageFormFields(props: Readonly<Props>) {
  const { form, token, editingId, partners, dreams, goals, tasks } = props;
  const { values, set } = form;
  const strongerFilled = STRONGER_FIELDS.some((field) => values[field].trim());
  const linked = Boolean(values.relatedDreamId || values.relatedGoalId || values.relatedTaskId || values.followUpDate) || form.status !== 'DRAFT';
  const [linksOpen, setLinksOpen] = useState(linked);
  // Opens as last left, or when its fields hold something; the page remembers the choice (FR-48-09).
  const [stronger, setStronger] = useState(props.strongerOpen || strongerFilled);
  const toggleStronger = (open: boolean) => {
    setStronger(open);
    props.onStrongerChange(open);
  };

  const select = (field: MessageTextField, label: string, options: { id: number; name: string }[]) => (
    <Field name={field}>
      {tr(label)}
      <FormControl fullWidth size="small">
        <Select SelectDisplayProps={{ 'aria-label': tr(label) }} displayEmpty value={values[field]} onChange={(event) => set(field)(event.target.value)}>
          <MenuItem value="">{tr('None')}</MenuItem>
          {options.map((option) => <MenuItem value={String(option.id)} key={option.id}>{option.name}</MenuItem>)}
        </Select>
      </FormControl>
    </Field>
  );

  const textArea = (field: MessageTextField, label: string, hint: string, single = false) => (
    <Field name={field} className="field-full" htmlFor={`message-${field}`} key={field}>
      {tr(label)}
      <HelpWithThis compact area={`field:${field}`} itemId={editingId} label={tr(MESSAGE_FIELD_LABELS[field] ?? label)} />
      {single
        ? <Input value={values[field]} id={`message-${field}`} onChange={(event) => set(field)(event.target.value)} />
        : <Textarea rows={2} value={values[field]} id={`message-${field}`} onChange={(event) => set(field)(event.target.value)} />}
      <span className="field-hint">{tr(hint)}</span>
    </Field>
  );

  return (
    <>
      {token && (
        // V15 Phase 3 (AH-FR-44 to AH-FR-65): helpers that fill this form or open a new message or task.
        <CommunicationHelpers token={token} messageId={editingId} status={form.status}
          partnerName={form.partner?.name ?? null} progressText={props.progressText}
          read={form.read} apply={form.apply} onRebuildWithTemplate={form.regenerate} onNewMessage={props.onNewMessage}
          partnerStyle={form.partner?.workStyleType ?? null} partnerMotivator={form.partner?.primaryMotivator ?? null}>
          <HelpWithThis area="message" itemId={editingId} title={values.subject || tr('New message')} label={tr('your message')} />
          {props.helpers}
        </CommunicationHelpers>
      )}
      {select('partnerId', 'To', partners.map((partner) => ({ id: partner.id, name: partner.name })))}
      {token && <MessageAbout token={token} form={form} creating={editingId === null} tasks={tasks} />}
      {textArea('request', 'What you are asking for', 'The specific help you want, in a sentence or two.')}
      {textArea('benefitToPartner', 'Why it would help them', 'What they gain: a result, a chance to teach, a shared goal.')}
      {textArea('subject', 'Subject', 'Suggested from what you are asking for. Change it if you like.', true)}
      <MessageLanguageSwitch value={form.language} edited={form.bodyByHand}
        onChange={(next, rewrite) => void form.chooseLanguage(next, rewrite)} />
      <Field name="messageBody" className="field-full" htmlFor="message-messageBody">
        {tr('Message')}
        <HelpWithThis compact area="field:messageBody" itemId={editingId} label={tr(MESSAGE_FIELD_LABELS.messageBody)} />
        <Textarea rows={4} value={values.messageBody} id="message-messageBody" onChange={(event) => set('messageBody')(event.target.value)} />
        <span className="field-hint">{tr('Written from your answers. Edit it freely; Generate message writes it again.')}</span>
        {props.aiDraftError && <Alert severity="error" sx={{ mt: 1 }}>{props.aiDraftError}</Alert>}
      </Field>
      <Disclosure label={tr('Make it stronger')} open={stronger} onToggle={toggleStronger}
        hint={tr('Hook, problem, word picture, social proof and more; each adds to the message')} fieldNames={[...STRONGER_FIELDS, 'theirLoss', 'myProof', 'nextStep']}>
        <label>
          {tr('Tone')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Tone') }} value={form.tone} onChange={(event) => form.chooseTone(event.target.value as MessageTone)}>
              <MenuItem value="DEFAULT">{tr('Default tone')}</MenuItem>
              <MenuItem value="CONSTRUCTIVE_FEEDBACK">{tr('Constructive feedback')}</MenuItem>
            </Select>
          </FormControl>
        </label>
        {/* V69 (DC-FR-06): here, not up front, so the form still opens with few fields (V99); the message shows it after the ask. */}
        {textArea('nextStep', 'The next step (optional)', 'If they say yes, what happens next?', true)}
        {STRONGER.map((item) => textArea(item.field, item.label, item.hint, item.short))}
        {textArea('theirLoss', 'What they lose by saying no', 'The cost to them of not helping, said kindly.')}
        {textArea('myProof', 'My proof', 'What shows you will follow through: past results, work already done.')}
      </Disclosure>
      <Disclosure label={tr('Plan links and follow-up')} open={linksOpen} onToggle={setLinksOpen}
        hint={tr('Dream, goal, task, status and follow-up date')}
        fieldNames={['relatedDreamId', 'relatedGoalId', 'relatedTaskId', 'status', 'result', 'followUpDate']}>
        {select('relatedDreamId', 'Dream', offered(dreams, values.relatedDreamId).map((dream) => ({ id: dream.id, name: dream.title })))}
        {select('relatedGoalId', 'Goal', offered(goals, values.relatedGoalId).map((goal) => ({ id: goal.id, name: goal.title })))}
        {select('relatedTaskId', 'Task', offered(tasks, values.relatedTaskId).map((task) => ({ id: task.id, name: task.title })))}
        <Field name="status">
          {tr('Status')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('Status') }} value={form.status} onChange={(event) => form.setStatus(event.target.value as CommunicationStatus)}>
              {STATUSES.map((value) => <MenuItem value={value} key={value}>{communicationStatusLabels[value]}</MenuItem>)}
            </Select>
          </FormControl>
        </Field>
        {textArea('result', 'Result', 'What happened after you sent it.')}
        <Field name="followUpDate">
          {tr('Follow up')}
          <ClearableDate label={tr('Follow up')} value={values.followUpDate} disabled={form.noFollowUp} onClear={() => set('followUpDate')('')}>
            <Input type="date" aria-label={tr('Follow up')} value={values.followUpDate} disabled={form.noFollowUp}
              onChange={(event) => set('followUpDate')(event.target.value)} />
          </ClearableDate>
        </Field>
        <FormControlLabel
          control={<Checkbox size="small" checked={form.noFollowUp} onChange={(event) => form.setNoFollowUp(event.target.checked)} />}
          label={tr('No follow-up')} />
      </Disclosure>
    </>
  );
}
