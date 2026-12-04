import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { X } from 'lucide-react';
import { draftOutreach } from '../../api/aiDailyApi';
import { createCommunicationMessage } from '../../api/communicationApi';
import { listGoals } from '../../api/goalApi';
import { createHelper, getHelperMatches, listHelpers } from '../../api/helperApi';
import { createObstacle, getObstacle, updateObstacle } from '../../api/obstacleApi';
import { getPartner, updatePartnerStatus } from '../../api/partnerApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { useToast } from '../../context/ToastContext';
import { currentLanguage, tr } from '../../i18n/translate';
import type {
  CommunicationStatus, Goal, Helper, HelperKind, HelperMatches, Obstacle, ObstacleHelperLink, ObstacleType, Partner,
  Severity, TaskItem, VisionStep,
} from '../../types/vision';
import { obstacleTypeLabels, severityLabels } from '../../utils/enumLabels';
import { generateMessageBody } from '../../utils/communicationMessageGenerator';
import { DEFAULT_KIND, HELPER_KINDS, HELPER_KIND_LABELS, kindCanBePartner } from '../../utils/helperCategories';
import { localDateIso } from '../../utils/localDate';
import { helperLinkRequest, obstacleToRequest } from '../../utils/obstacleRequest';
import { WhenAiOn } from '../ai/WhenAiOn';
import { Button } from '../common/Button';
import { HelperActionDialog } from './HelperAction';
import { MAX_HELPERS } from './ObstacleHelperPicker';

const OBSTACLE_TYPES = Object.keys(obstacleTypeLabels) as ObstacleType[];
const SEVERITIES = Object.keys(severityLabels) as Severity[];

/** D-39-3: one plain line per type, so the choice needs no knowledge of the method. */
const TYPE_HINTS: Record<ObstacleType, string> = {
  KNOWLEDGE: tr("You don't know how, or what to do."),
  SKILL: tr("You know what to do, but can't do it well yet."),
  TIME: tr("There isn't enough time for it."),
  MONEY: tr("It needs money you don't have."),
  MOTIVATION: tr('You keep putting it off.'),
  PARTNER: tr("It's about someone you work with."),
  SYSTEM: tr('A tool, process, rule or access is in the way.'),
  DECISION: tr("You can't choose between options."),
  OTHER: tr('Something else.'),
};

/** Q-39-1: the follow-up is three days out unless the participant changes it. */
const FOLLOW_UP_DAYS = 3;

/** The four steps of D-39-1, then the summary (D-39-7). */
type Stage = 0 | 1 | 2 | 3 | 4;

/** What this run of the dialog has saved, for the summary and for "Saved so far". */
type Saved = {
  obstacle: Obstacle | null;
  helpersAdded: number;
  messages: { id: number; subject: string; sent: boolean; name: string }[];
  tasks: { name: string }[];
  partnersContacted: string[];
};

type Props = {
  token: string;
  /** D-39-2: an open obstacle starts at step 2. */
  obstacle?: Obstacle | null;
  /** D-39-2, GH-FR-03: a Blocked task fills step 1. */
  fromTask?: TaskItem | null;
  defaultOwner?: string;
  onClose: () => void;
  /** Something was saved, so the page that opened the dialog can reload. */
  onChanged?: () => void;
};

function followUpDefault() {
  const date = new Date();
  date.setDate(date.getDate() + FOLLOW_UP_DAYS);
  return localDateIso(date);
}

/**
 * V39 (BRD 39): Get help. One dialog that leads from "I'm stuck" to a helper, a
 * request and a follow-up date. Each step saves what it has (D-39-7), using the
 * same APIs as the full pages, which stay as they are (D-39-1).
 */
export function GetHelpDialog({ token, obstacle: startObstacle = null, fromTask = null, defaultOwner = '', onClose, onChanged }: Readonly<Props>) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const { showToast } = useToast();
  const [stage, setStage] = useState<Stage>(startObstacle ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<Saved>({ obstacle: startObstacle, helpersAdded: 0, messages: [], tasks: [], partnersContacted: [] });

  // Step 1: what is blocking you.
  const [title, setTitle] = useState(fromTask ? (fromTask.blockerReason?.trim() || fromTask.title) : '');
  const [obstacleType, setObstacleType] = useState<ObstacleType>(startObstacle?.obstacleType ?? 'KNOWLEDGE');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [stepId, setStepId] = useState(fromTask ? String(fromTask.stepId) : '');
  const [taskId, setTaskId] = useState(fromTask ? String(fromTask.id) : '');
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [triedStep1, setTriedStep1] = useState(false);

  // Step 2: who or what can help.
  const [matches, setMatches] = useState<HelperMatches | null>(null);
  const [allHelpers, setAllHelpers] = useState<Helper[]>([]);
  const [pickedHelpers, setPickedHelpers] = useState<number[]>([]);
  const [pickedPartners, setPickedPartners] = useState<number[]>([]);
  const [created, setCreated] = useState<Helper[]>([]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<HelperKind>(DEFAULT_KIND[obstacleType]);
  const [newAlsoPartner, setNewAlsoPartner] = useState(true);

  // Steps 3 and 4: one helper at a time.
  const [queue, setQueue] = useState<ObstacleHelperLink[]>([]);
  const [current, setCurrent] = useState(0);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [subject, setSubject] = useState('');
  const [request, setRequest] = useState('');
  const [body, setBody] = useState('');
  const [bodyEdited, setBodyEdited] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [followUpDate, setFollowUpDate] = useState(followUpDefault());
  const [messageStatus, setMessageStatus] = useState<CommunicationStatus>('DRAFT');
  const [acting, setActing] = useState(false);

  const obstacle = saved.obstacle;
  const obstacleTitle = obstacle?.title ?? title;
  const link = queue[current] ?? null;

  // Step 1 lists the participant's own open steps and tasks.
  useEffect(() => {
    if (startObstacle) {
      return;
    }
    Promise.all([listSteps(token), listTasks(token), listGoals(token)])
      .then(([stepData, taskData, goalData]) => {
        setSteps(stepData.filter((step) => !step.archived));
        setTasks(taskData.filter((task) => !task.archived));
        setGoals(goalData);
      })
      .catch(() => setError(tr('Unable to load your steps.')));
  }, [token, startObstacle]);

  // Step 2 asks for helpers that suit the type (D-38-10).
  useEffect(() => {
    if (stage !== 1) {
      return;
    }
    getHelperMatches(token, obstacleType, obstacle?.id ?? null).then(setMatches).catch(() => setMatches(null));
    listHelpers(token, { size: 500 }).then((page) => setAllHelpers(page.content)).catch(() => setAllHelpers([]));
  }, [token, stage, obstacleType, obstacle?.id]);

  // Step 3 fills the message for a helper who stands for a partner. It starts
  // afresh only when the helper changes, so Back from step 4 keeps the edits.
  const linkHelperId = link?.helperId;
  const linkPartnerId = link?.partnerId;
  useEffect(() => {
    setPartner(null);
    if (!linkHelperId || !linkPartnerId) {
      return;
    }
    getPartner(token, linkPartnerId).then(setPartner).catch(() => setPartner(null));
    setSubject(tr('Could you help with {title}?', { title: obstacleTitle }));
    setRequest('');
    setBodyEdited(false);
    setFollowUpDate(followUpDefault());
    setMessageStatus('DRAFT');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, linkHelperId, linkPartnerId]);

  // GH-FR-08: the template writes the body until the participant edits it.
  useEffect(() => {
    if (stage !== 2 || !link?.partnerId || bodyEdited) {
      return;
    }
    setBody(generateMessageBody({
      recipient: partner?.name ?? link.name,
      purpose: tr('Help with: {title}', { title: obstacleTitle }),
      problem: obstacle?.description ?? '',
      request,
      wordPicture: '', objectionsAndAnswers: '', socialProof: '', valueComparison: '',
      expectedOutcome: '', benefitToPartner: '', callToAction: '', hook: '',
    }));
  }, [stage, link, partner, request, bodyEdited, obstacleTitle, obstacle?.description]);

  const goalTitle = useMemo(() => new Map(goals.map((goal) => [goal.id, goal.title])), [goals]);
  const stepTasks = tasks.filter((task) => String(task.stepId) === stepId);
  const needsStep = obstacleType !== 'PARTNER';
  const titleMissing = !title.trim();
  const stepMissing = needsStep && !stepId;

  const existingCount = obstacle?.helpers?.length ?? 0;
  const partnerIdsWithHelper = new Set(allHelpers.filter((helper) => helper.partnerId && !helper.archived).map((helper) => helper.partnerId));
  const suggestedHelpers = [
    ...created.map((helper) => ({ id: helper.id, name: helper.name, kind: helper.kind, sameCategory: true })),
    ...(matches?.helpers ?? []).filter((helper) => !created.some((item) => item.id === helper.id))
      .sort((a, b) => Number(b.sameCategory) - Number(a.sameCategory) || a.name.localeCompare(b.name)),
  ];
  const suggestedPartners = (matches?.partners ?? []).filter((item) => !partnerIdsWithHelper.has(item.id));
  const pickedCount = pickedHelpers.length + pickedPartners.length;
  const full = existingCount + pickedCount >= MAX_HELPERS;

  function rememberSaved(change: Partial<Saved>) {
    setSaved((value) => ({ ...value, ...change }));
    onChanged?.();
  }

  function errorText(caught: unknown, fallback: string) {
    return caught instanceof Error ? tr(caught.message) : fallback;
  }

  function toggle(list: number[], id: number, set: (next: number[]) => void) {
    if (list.includes(id)) {
      set(list.filter((item) => item !== id));
    } else if (!full) {
      set([...list, id]);
    }
  }

  function step1Next() {
    setTriedStep1(true);
    if (titleMissing || stepMissing) {
      return;
    }
    setError('');
    setNewKind(DEFAULT_KIND[obstacleType]);
    setStage(1);
  }

  async function saveNewHelper() {
    if (!newName.trim() || full) {
      return;
    }
    setError('');
    try {
      const helper = await createHelper(token, {
        category: obstacleType, kind: newKind, name: newName.trim(),
        alsoAddAsPartner: kindCanBePartner(newKind) && newAlsoPartner,
      });
      setCreated((value) => [helper, ...value]);
      setPickedHelpers((value) => [...value, helper.id]);
      setAdding(false);
      setNewName('');
    } catch (caught) {
      setError(errorText(caught, tr('Unable to save the helper.')));
    }
  }

  /** GH-FR-06: leaving step 2 saves the obstacle with the ticked helpers, at To ask. */
  async function step2Save() {
    setBusy(true);
    setError('');
    try {
      // A ticked partner gets a person helper that stands for them (V38.12).
      const partnerHelpers = await Promise.all(pickedPartners.map((partnerId) => {
        const match = matches?.partners.find((item) => item.id === partnerId);
        return createHelper(token, { category: obstacleType, kind: 'PERSON', name: match?.name ?? tr('Partner'), partnerId });
      }));
      const newIds = [...pickedHelpers, ...partnerHelpers.map((helper) => helper.id)];
      const newLinks = newIds.map((helperId) => helperLinkRequest({ helperId, helpStatus: 'TO_ASK', note: null }));
      let result: Obstacle;
      if (obstacle) {
        const fresh = await getObstacle(token, obstacle.id);
        result = await updateObstacle(token, fresh.id,
          obstacleToRequest(fresh, [...(fresh.helpers ?? []).map(helperLinkRequest), ...newLinks]));
      } else {
        result = await createObstacle(token, {
          title: title.trim(), obstacleType, severity, status: 'OPEN',
          relatedStepId: stepId ? Number(stepId) : undefined,
          relatedTaskId: taskId ? Number(taskId) : undefined,
          helpers: newLinks,
        });
      }
      rememberSaved({ obstacle: result, helpersAdded: saved.helpersAdded + newIds.length });
      const added = (result.helpers ?? []).filter((item) => newIds.includes(item.helperId));
      setQueue(added);
      setCurrent(0);
      setStage(added.length > 0 ? 2 : 4);
    } catch (caught) {
      setError(errorText(caught, tr('Unable to save the obstacle.')));
    } finally {
      setBusy(false);
    }
  }

  function nextHelper() {
    setError('');
    if (current + 1 < queue.length) {
      setCurrent(current + 1);
      setStage(2);
    } else {
      setStage(4);
    }
  }

  async function draftWithAi() {
    if (!request.trim()) {
      setError(tr('Write what you are asking for first.'));
      return;
    }
    setAiBusy(true);
    setError('');
    try {
      const draft = await draftOutreach(token, {
        partnerId: link?.partnerId ?? null,
        relatedDreamId: obstacle?.relatedDreamId ?? null,
        purpose: tr('Help with: {title}', { title: obstacleTitle }),
        request,
      }, currentLanguage());
      if (draft.subject) {
        setSubject(draft.subject);
      }
      setBody(draft.message ?? '');
      setBodyEdited(true);
    } catch (caught) {
      setError(errorText(caught, tr('AI help is temporarily unavailable.')));
    } finally {
      setAiBusy(false);
    }
  }

  /** GH-FR-09: the message, linked to the obstacle and helper; Sent marks the helper Asked and the partner Contacted. */
  async function saveMessage() {
    if (!obstacle || !link) {
      return;
    }
    if (!followUpDate || followUpDate < localDateIso()) {
      setError(tr('Choose a follow-up date from today on.'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const message = await createCommunicationMessage(token, {
        partnerId: link.partnerId ?? undefined,
        relatedDreamId: obstacle.relatedDreamId,
        relatedGoalId: obstacle.relatedGoalId,
        relatedTaskId: obstacle.relatedTaskId,
        relatedObstacleId: obstacle.id,
        relatedHelperId: link.helperId,
        audience: partner?.name ?? link.name,
        purpose: tr('Help with: {title}', { title: obstacleTitle }),
        subject: subject.trim(),
        problem: obstacle.description ?? '',
        request: request.trim(),
        messageBody: body,
        status: messageStatus,
        followUpDate,
      });
      const sent = messageStatus === 'SENT';
      let latest = obstacle;
      const contacted = [...saved.partnersContacted];
      if (sent) {
        const fresh = await getObstacle(token, obstacle.id);
        latest = await updateObstacle(token, fresh.id, obstacleToRequest(fresh, (fresh.helpers ?? []).map((item) => helperLinkRequest(
          item.helperId === link.helperId && item.helpStatus === 'TO_ASK' ? { ...item, helpStatus: 'ASKED' } : item))));
        // Q-39-4: only a partner still waiting to be contacted moves on.
        if (partner && partner.status === 'TO_CONTACT' && !partner.archived) {
          await updatePartnerStatus(token, partner.id, 'CONTACTED');
          contacted.push(partner.name);
        }
      }
      rememberSaved({
        obstacle: latest,
        messages: [...saved.messages, { id: message.id, subject: message.subject || tr('(No subject)'), sent, name: link.name }],
        partnersContacted: contacted,
      });
      nextHelper();
    } catch (caught) {
      setError(errorText(caught, tr('Unable to save the message.')));
    } finally {
      setBusy(false);
    }
  }

  /** GH-FR-11: closing part-way keeps what was saved, and says so. */
  function close() {
    if (stage !== 4 && saved.obstacle && saved.obstacle !== startObstacle) {
      const parts = [tr('the obstacle')];
      if (saved.messages.length > 0) {
        parts.push(tr('{count} message(s)', { count: saved.messages.length }));
      }
      if (saved.tasks.length > 0) {
        parts.push(tr('{count} task(s)', { count: saved.tasks.length }));
      }
      showToast(tr('Saved so far: {items}', { items: parts.join(', ') }));
    }
    onClose();
  }

  const stepNames = [tr('What is blocking you?'), tr('Who or what can help?'), tr('Ask for help'), tr('When will you follow up?')];
  const activeStep = Math.min(stage, 3);

  return (
    <Dialog open onClose={close} maxWidth="md" fullWidth fullScreen={!wide} aria-labelledby="get-help-title">
      <DialogTitle id="get-help-title" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        {tr('Get help')}
        <IconButton aria-label={tr('Close')} onClick={close} size="small"><X size={18} /></IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ display: 'grid', gap: 2 }}>
        {stage < 4 && (wide ? (
          <Stepper activeStep={activeStep} alternativeLabel aria-label={tr('Get help steps')}>
            {stepNames.map((name) => <Step key={name}><StepLabel>{name}</StepLabel></Step>)}
          </Stepper>
        ) : (
          <Typography variant="caption" color="text.secondary">
            {tr('Step {number} of {total}', { number: activeStep + 1, total: 4 })}
          </Typography>
        ))}
        {stage < 4 && <Typography variant="h6" component="h2">{stepNames[activeStep]}</Typography>}
        {error && <Alert severity="error">{error}</Alert>}

        {stage === 0 && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <TextField label={tr('What is blocking you?')} value={title} required autoFocus
              onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 220 } }}
              error={triedStep1 && titleMissing} helperText={triedStep1 && titleMissing ? tr('Write a short title.') : tr('One short line, e.g. "Not sure how to write the methods section".')} />
            <TextField select label={tr('What kind of blocker is it?')} value={obstacleType}
              onChange={(event) => setObstacleType(event.target.value as ObstacleType)} helperText={TYPE_HINTS[obstacleType]}>
              {OBSTACLE_TYPES.map((type) => <MenuItem key={type} value={type}>{obstacleTypeLabels[type]}</MenuItem>)}
            </TextField>
            <TextField select label={tr('Which step does it block?')} value={stepId} required={needsStep}
              onChange={(event) => { setStepId(event.target.value); setTaskId(''); }}
              error={triedStep1 && stepMissing}
              helperText={triedStep1 && stepMissing ? tr('Choose the step it blocks.') : (needsStep ? '' : tr('Optional for a blocker about a partner.'))}>
              <MenuItem value="">{steps.length === 0 ? tr('Add a step first') : tr('Choose a step')}</MenuItem>
              {steps.map((step) => (
                <MenuItem key={step.id} value={String(step.id)}>
                  {goalTitle.get(step.goalId) ? `${goalTitle.get(step.goalId)} › ${step.title}` : step.title}
                </MenuItem>
              ))}
            </TextField>
            {stepId && stepTasks.length > 0 && (
              <TextField select label={tr('Task (optional)')} value={taskId} onChange={(event) => setTaskId(event.target.value)}>
                <MenuItem value="">{tr('The whole step')}</MenuItem>
                {stepTasks.map((task) => <MenuItem key={task.id} value={String(task.id)}>{task.title}</MenuItem>)}
              </TextField>
            )}
            <TextField select label={tr('How serious is it?')} value={severity} onChange={(event) => setSeverity(event.target.value as Severity)}>
              {SEVERITIES.map((item) => <MenuItem key={item} value={item}>{severityLabels[item]}</MenuItem>)}
            </TextField>
          </Box>
        )}

        {stage === 1 && (
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            <Typography variant="body2">
              {tr('Blocker: {title}', { title: obstacleTitle })} · {obstacleTypeLabels[obstacleType]}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {tr('{count} of {max} helpers on this obstacle', { count: existingCount + pickedCount, max: MAX_HELPERS })}
            </Typography>
            <Box component="section" aria-label={tr('Your helpers')}>
              <Typography variant="subtitle2" component="h3">{tr('Your helpers')}</Typography>
              {suggestedHelpers.length === 0 && (
                <Typography variant="body2" color="text.secondary">{tr('No helpers yet. Add one below.')}</Typography>
              )}
              {suggestedHelpers.map((helper) => (
                <FormControlLabel key={`h-${helper.id}`} sx={{ display: 'flex' }}
                  control={<Checkbox checked={pickedHelpers.includes(helper.id)} disabled={full && !pickedHelpers.includes(helper.id)}
                    onChange={() => toggle(pickedHelpers, helper.id, setPickedHelpers)} />}
                  label={`${helper.name} · ${HELPER_KIND_LABELS[helper.kind]}${helper.sameCategory ? ` · ${tr('suggested')}` : ''}`} />
              ))}
            </Box>
            {suggestedPartners.length > 0 && (
              <Box component="section" aria-label={tr('Partners who could help')}>
                <Typography variant="subtitle2" component="h3">{tr('Partners who could help')}</Typography>
                {suggestedPartners.map((item) => (
                  <FormControlLabel key={`p-${item.id}`} sx={{ display: 'flex' }}
                    control={<Checkbox checked={pickedPartners.includes(item.id)} disabled={full && !pickedPartners.includes(item.id)}
                      onChange={() => toggle(pickedPartners, item.id, setPickedPartners)} />}
                    label={item.role ? `${item.name} · ${item.role}` : item.name} />
                ))}
              </Box>
            )}
            {full && <Typography variant="caption" color="text.secondary">{tr('An obstacle can have at most 10 helpers.')}</Typography>}
            {!adding ? (
              <Box><Button variant="secondary" disabled={full} onClick={() => setAdding(true)}>{tr('Add a new helper')}</Button></Box>
            ) : (
              <Box role="group" aria-label={tr('New helper')} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <TextField size="small" label={tr('Helper name')} value={newName} sx={{ flex: '1 1 12rem' }}
                  onChange={(event) => setNewName(event.target.value)} slotProps={{ htmlInput: { maxLength: 220 } }} />
                <TextField size="small" select label={tr('Kind')} value={newKind} sx={{ minWidth: '9rem' }}
                  onChange={(event) => setNewKind(event.target.value as HelperKind)}>
                  {HELPER_KINDS.map((kind) => <MenuItem key={kind} value={kind}>{HELPER_KIND_LABELS[kind]}</MenuItem>)}
                </TextField>
                {kindCanBePartner(newKind) && (
                  <FormControlLabel label={tr('Also add as a partner')}
                    control={<Checkbox checked={newAlsoPartner} onChange={(event) => setNewAlsoPartner(event.target.checked)} />} />
                )}
                <Button disabled={!newName.trim()} onClick={() => void saveNewHelper()}>{tr('Save helper')}</Button>
                <Button variant="secondary" onClick={() => setAdding(false)}>{tr('Cancel')}</Button>
              </Box>
            )}
          </Box>
        )}

        {stage === 2 && link && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {queue.length > 1 && (
              <Typography variant="caption" color="text.secondary">
                {tr('Helper {number} of {total}', { number: current + 1, total: queue.length })}
              </Typography>
            )}
            <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
              {link.name} · {HELPER_KIND_LABELS[link.kind]}
            </Typography>
            {link.partnerId ? (
              <>
                <TextField label={tr('What are you asking for?')} value={request} autoFocus
                  onChange={(event) => setRequest(event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }}
                  helperText={tr('One clear request, e.g. "30 minutes to review my draft".')} />
                <TextField label={tr('Subject')} value={subject} onChange={(event) => setSubject(event.target.value)}
                  slotProps={{ htmlInput: { maxLength: 220 } }} />
                <TextField label={tr('Message')} value={body} multiline minRows={6}
                  onChange={(event) => { setBody(event.target.value); setBodyEdited(true); }}
                  slotProps={{ htmlInput: { maxLength: 6000 } }}
                  helperText={bodyEdited ? '' : tr('Written for you from your request. Edit it as you like.')} />
                <WhenAiOn token={token}>
                  <Box>
                    <Button variant="secondary" disabled={aiBusy} onClick={() => void draftWithAi()}>
                      {aiBusy ? tr('The Dream Coach is thinking…') : tr('Draft with AI')}
                    </Button>
                  </Box>
                </WhenAiOn>
              </>
            ) : (
              <>
                <Typography variant="body2">
                  {tr('A {kind} cannot get a message. Add a task to use it, so it shows on your plan.', { kind: HELPER_KIND_LABELS[link.kind].toLowerCase() })}
                </Typography>
                <Box><Button onClick={() => setActing(true)}>{tr('Add a task to use it')}</Button></Box>
              </>
            )}
          </Box>
        )}

        {stage === 3 && link && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            <Typography variant="body2">{tr('Message to {name}: {subject}', { name: partner?.name ?? link.name, subject: subject || tr('(No subject)') })}</Typography>
            <TextField type="date" label={tr('Follow up on')} value={followUpDate} required
              onChange={(event) => setFollowUpDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: localDateIso() } }}
              helperText={tr('You will see it on your follow-ups from this day.')} />
            <RadioGroup aria-label={tr('Have you sent it?')} value={messageStatus}
              onChange={(event) => setMessageStatus(event.target.value as CommunicationStatus)}>
              <FormControlLabel value="DRAFT" control={<Radio />} label={tr('Not sent yet: keep it as a draft')} />
              <FormControlLabel value="SENT" control={<Radio />} label={tr('I have sent it')} />
            </RadioGroup>
          </Box>
        )}

        {stage === 4 && obstacle && (
          <Box sx={{ display: 'grid', gap: 1 }} role="status">
            <Typography variant="h6" component="h2">{tr('Done. Here is what was saved')}</Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.5 }}>
              <li>
                <Link component={RouterLink} to={`/obstacles?edit=${obstacle.id}`} onClick={onClose}>
                  {tr('Obstacle: {title}', { title: obstacle.title })}
                </Link>
              </li>
              {saved.helpersAdded > 0 && (
                <li>
                  <Link component={RouterLink} to={`/helpers?obstacleId=${obstacle.id}`} onClick={onClose}>
                    {tr('{count} helper(s) on it', { count: saved.helpersAdded })}
                  </Link>
                </li>
              )}
              {saved.messages.map((message) => (
                <li key={message.id}>
                  <Link component={RouterLink} to="/communication" onClick={onClose}>
                    {tr('Message to {name}: {subject}', { name: message.name, subject: message.subject })}
                  </Link>
                  {' · '}{message.sent ? tr('Sent') : tr('Draft')}
                </li>
              ))}
              {saved.tasks.map((task) => (
                <li key={task.name}>
                  <Link component={RouterLink} to="/tasks" onClick={onClose}>{tr('Task to use {name}', { name: task.name })}</Link>
                </li>
              ))}
              {saved.partnersContacted.map((name) => (
                <li key={name}>
                  <Link component={RouterLink} to="/partners" onClick={onClose}>{tr('{name} is now Contacted', { name })}</Link>
                </li>
              ))}
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        {stage === 0 && <Button onClick={step1Next}>{tr('Next')}</Button>}
        {stage === 1 && (
          <>
            {!startObstacle && <Button variant="secondary" disabled={busy} onClick={() => setStage(0)}>{tr('Back')}</Button>}
            <Button disabled={busy} onClick={() => void step2Save()}>
              {pickedCount > 0 ? tr('Save and continue') : tr('Save without a helper')}
            </Button>
          </>
        )}
        {stage === 2 && link && (
          <>
            <Button variant="secondary" onClick={nextHelper}>{tr('Skip this helper')}</Button>
            {link.partnerId && <Button disabled={!body.trim()} onClick={() => { setError(''); setStage(3); }}>{tr('Next')}</Button>}
          </>
        )}
        {stage === 3 && (
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setStage(2)}>{tr('Back')}</Button>
            <Button disabled={busy} onClick={() => void saveMessage()}>{tr('Save message')}</Button>
          </>
        )}
        {stage === 4 && <Button onClick={onClose}>{tr('Done')}</Button>}
      </DialogActions>

      {acting && link && obstacle && (
        <HelperActionDialog token={token} obstacleId={obstacle.id} obstacleSeverity={obstacle.severity}
          helper={{ helperId: link.helperId, name: link.name, kind: link.kind }} kind="TASK"
          defaultOwner={defaultOwner} partnerLinked={Boolean(link.partnerId)} onClose={() => setActing(false)}
          onCreated={(updated) => {
            setActing(false);
            rememberSaved({ obstacle: updated, tasks: [...saved.tasks, { name: link.name }] });
            nextHelper();
          }} />
      )}
    </Dialog>
  );
}
