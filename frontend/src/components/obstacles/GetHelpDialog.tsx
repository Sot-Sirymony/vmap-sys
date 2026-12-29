import { useEffect, useMemo, useRef, useState } from 'react';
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
import { createCommunicationMessage } from '../../api/communicationApi';
import { listGoals } from '../../api/goalApi';
import { createHelper, getHelperMatches, listHelpers } from '../../api/helperApi';
import { createObstacle, getObstacle, updateObstacle } from '../../api/obstacleApi';
import { getPartner, updatePartnerStatus } from '../../api/partnerApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { createFollowUp } from '../../api/followUpApi';
import { useToast } from '../../context/ToastContext';
import { tr, translate } from '../../i18n/translate';
import { useMessageLanguage } from '../../hooks/useMessageLanguage';
import { MessageLanguageSwitch } from '../common/MessageLanguageSwitch';
import { SendButtons } from '../support/SendButtons';
import { obstacleTypeHint } from '../../utils/obstacleTypeHints';
import type {
  CommunicationStatus, GetHelpAnswer, GetHelpRuleResult, Goal, Helper, HelperKind, HelperMatches, Obstacle, ObstacleHelperLink,
  ObstacleType, Partner, Severity, TaskItem, VisionStep,
} from '../../types/vision';
import { obstacleTypeLabels, severityLabels } from '../../utils/enumLabels';
import { generateMessageBody } from '../../utils/communicationMessageGenerator';
import { DEFAULT_KIND, HELPER_KINDS, HELPER_KIND_LABELS, kindCanBePartner } from '../../utils/helperCategories';
import { localDateIso, personNow } from '../../utils/localDate';
import { helperLinkRequest, obstacleToRequest } from '../../utils/obstacleRequest';
import { FormError } from '../common/FormError';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { useFormDraft } from '../../hooks/useFormDraft';
import { LoadFailed } from '../common/LoadFailed';
import { Loading } from '../common/Loading';
import { showDay } from '../support/storyLine';
import { Button } from '../common/Button';
import { HelperActionDialog } from './HelperAction';
import { MAX_HELPERS } from './ObstacleHelperPicker';
import {
  QuestionsCard, RuleList, SuggestButton, Suggested, SuggestionCard, hasMustFailure, useGetHelpAssistant,
} from './GetHelpAssistant';
import { ICON_SIZE } from '../../design/sizes';
import { PlaceLink } from '../in-place/PlaceLink';
import { useSaveNumber } from '../../hooks/useSaveNumber';

const OBSTACLE_TYPES = Object.keys(obstacleTypeLabels) as ObstacleType[];
const SEVERITIES = Object.keys(severityLabels) as Severity[];

/** V106 (D-106-4): the follow-up is a week out unless the participant changes it. */
const FOLLOW_UP_DAYS = 7;

/** The four steps of D-39-1, then the summary (D-39-7). */
type Stage = 0 | 1 | 2 | 3 | 4;

/** What this run of the dialog has saved, for the summary and for "Saved so far". */
type Saved = {
  obstacle: Obstacle | null;
  helpersAdded: number;
  messages: { id: number; subject: string; sent: boolean; name: string }[];
  /** `to` is the address of the task or step made, which opens in the drawer (V121, FR-121-19). */
  tasks: { name: string; to: string }[];
  partnersContacted: { id: number; name: string }[];
  /** V42 (D-42-6): follow-up tasks made from step 4. */
  followUps?: { title: string; date: string; taskId: number }[];
};

type Props = {
  token: string;
  /** D-39-2: an open obstacle starts at step 2. */
  obstacle?: Obstacle | null;
  /** D-39-2, GH-FR-03: a Blocked task fills step 1. */
  fromTask?: TaskItem | null;
  /** V71 (FR-71-15): a blocked step fills step 1 the same way; the obstacle is saved on it (D-17-1). */
  fromStep?: VisionStep | null;
  defaultOwner?: string;
  onClose: () => void;
  /** Something was saved, so the page that opened the dialog can reload. */
  onChanged?: () => void;
};

function followUpDefault() {
  const date = personNow();
  date.setDate(date.getDate() + FOLLOW_UP_DAYS);
  return localDateIso(date);
}

/**
 * V39 (BRD 39): Get help. One dialog that leads from "I'm stuck" to a helper, a
 * request and a follow-up date. Each step saves what it has (D-39-7), using the
 * same APIs as the full pages, which stay as they are (D-39-1).
 */
export function GetHelpDialog({ token, obstacle: startObstacle = null, fromTask = null, fromStep = null, defaultOwner = '', onClose, onChanged }: Readonly<Props>) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const { showToast } = useToast();
  const [stage, setStage] = useState<Stage>(startObstacle ? 1 : 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // V80 (FR-80-02): said when a new person helper was linked to a partner the user already had.
  const [linkedNote, setLinkedNote] = useState('');
  const [saved, setSaved] = useState<Saved>({ obstacle: startObstacle, helpersAdded: 0, messages: [], tasks: [], partnersContacted: [] });
  // V40 (BRD 40): the assistant, one card per step. With AI off none of it shows (D-40-4).
  const assistant = useGetHelpAssistant(token);
  const [description, setDescription] = useState(fromTask ? (fromTask.blockerReason?.trim() || '') : '');
  const [describeAnswer, setDescribeAnswer] = useState<GetHelpAnswer | null>(null);
  const [matchAnswer, setMatchAnswer] = useState<GetHelpAnswer | null>(null);
  const [messageAnswer, setMessageAnswer] = useState<GetHelpAnswer | null>(null);
  const [taskAnswer, setTaskAnswer] = useState<GetHelpAnswer | null>(null);
  const [followAnswer, setFollowAnswer] = useState<GetHelpAnswer | null>(null);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [messageRules, setMessageRules] = useState<GetHelpRuleResult[]>([]);
  const [keepAsIs, setKeepAsIs] = useState(false);
  const [saveRules, setSaveRules] = useState<GetHelpRuleResult[]>([]);
  const [flowRules, setFlowRules] = useState<GetHelpRuleResult[]>([]);
  const [followNote, setFollowNote] = useState('');
  const [ideaHint, setIdeaHint] = useState('');
  const [handled, setHandled] = useState<{ helperId: number; outcome: 'MESSAGE' | 'TASK' | 'SKIPPED' }[]>([]);
  const [taskInitial, setTaskInitial] = useState<{ title: string; date: string | null } | null>(null);
  const [matchKept, setMatchKept] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // Step 1: what is blocking you.
  const [title, setTitle] = useState(fromTask ? (fromTask.blockerReason?.trim() || fromTask.title) : (fromStep?.title ?? ''));
  const [obstacleType, setObstacleType] = useState<ObstacleType>(startObstacle?.obstacleType ?? 'KNOWLEDGE');
  const [severity, setSeverity] = useState<Severity>('MEDIUM');
  const [stepId, setStepId] = useState(fromTask ? String(fromTask.stepId) : (fromStep ? String(fromStep.id) : ''));
  const [taskId, setTaskId] = useState(fromTask ? String(fromTask.id) : '');
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [triedStep1, setTriedStep1] = useState(false);

  // Step 2: who or what can help.
  const [matches, setMatches] = useState<HelperMatches | null>(null);
  const [allHelpers, setAllHelpers] = useState<Helper[]>([]);
  // V106 (FR-106-30): "No helpers yet" shows only when the server answered with none.
  const [peopleState, setPeopleState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [peopleAttempt, setPeopleAttempt] = useState(0);
  const [pickedHelpers, setPickedHelpers] = useState<number[]>([]);
  const [pickedPartners, setPickedPartners] = useState<number[]>([]);
  const [showOthers, setShowOthers] = useState(false);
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
  const [followUpDate, setFollowUpDate] = useState(followUpDefault());
  // V106 (D-106-5): the follow-up task is offered unticked, so one request has one reminder.
  const [addFollowUpTask, setAddFollowUpTask] = useState(false);
  // V106 (FR-106-33): the message's own language.
  const { language, say, choose } = useMessageLanguage();
  const [left, setLeft] = useState(false);
  const [messageStatus, setMessageStatus] = useState<CommunicationStatus>('DRAFT');
  const [acting, setActing] = useState(false);

  // V106 (FR-106-29): unsaved text is kept for this tab, for this obstacle and person.
  const where = startObstacle ? `obstacle-${startObstacle.id}` : fromTask ? `task-${fromTask.id}` : fromStep ? `step-${fromStep.id}` : 'new';
  const [subjectTyped, setSubjectTyped] = useState(false);
  const blockerDraft = useFormDraft({
    name: 'get-help-blocker', id: where, open: !startObstacle && stage === 0, values: { title, description },
    onRestore: (kept) => { setTitle(kept.title); setDescription(kept.description); },
  });
  const requestDraft = useFormDraft({
    name: `get-help-${where}`, id: queue[current]?.helperId ?? null, open: stage === 2 && Boolean(queue[current]),
    values: { request, subject: subjectTyped ? subject : '', body: bodyEdited ? body : '' },
    onRestore: (kept) => {
      setRequest(kept.request);
      if (kept.subject) { setSubject(kept.subject); setSubjectTyped(true); }
      if (kept.body) { setBody(kept.body); setBodyEdited(true); }
    },
  });
  const offeredDraft = stage === 0 ? blockerDraft : stage === 2 ? requestDraft : null;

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
    setPeopleState('loading');
    Promise.all([getHelperMatches(token, obstacleType, obstacle?.id ?? null, obstacle?.title ?? title), listHelpers(token, { size: 500 })])
      .then(([found, page]) => {
        setMatches(found);
        setAllHelpers(page.content);
        setPeopleState('ready');
      })
      .catch(() => setPeopleState('failed'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, stage, obstacleType, obstacle?.id, peopleAttempt]);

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
    setSubject(say('Could you help with {title}?', { title: obstacleTitle }));
    setLeft(false);
    setSubjectTyped(false);
    setRequest('');
    setBodyEdited(false);
    setFollowUpDate(followUpDefault());
    setMessageStatus('DRAFT');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, linkHelperId, linkPartnerId]);

  // V40: each helper gets its own suggestions and checks.
  useEffect(() => {
    setMessageAnswer(null);
    setTaskAnswer(null);
    setFollowAnswer(null);
    setFlagged([]);
    setMessageRules([]);
    setSaveRules([]);
    setKeepAsIs(false);
    setFollowNote('');
    setTaskInitial(null);
  }, [linkHelperId]);

  // GA-R-10: the summary is checked once, when it opens.
  const handledKey = JSON.stringify(handled);
  useEffect(() => {
    if (stage !== 4 || !assistant.aiOn || !saved.obstacle) {
      return;
    }
    void assistant.check({ obstacleId: saved.obstacle.id, handled }).then(setFlowRules);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, assistant.aiOn, saved.obstacle?.id, handledKey]);

  // GH-FR-08: the template writes the body until the participant edits it.
  useEffect(() => {
    if (stage !== 2 || !link?.partnerId || bodyEdited) {
      return;
    }
    setBody(generateMessageBody({
      recipient: partner?.name ?? link.name,
      // V106 (FR-106-34): a whole sentence, not "I am working on Help with: ...".
      hook: say('I am stuck on this: {title}.', { title: obstacleTitle }),
      purpose: '',
      problem: obstacle?.description ?? '',
      request,
      wordPicture: '', objectionsAndAnswers: '', socialProof: '', valueComparison: '',
      expectedOutcome: '', benefitToPartner: '', callToAction: '',
    }, 'DEFAULT', language));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, link, partner, request, bodyEdited, obstacleTitle, obstacle?.description, language]);

  const goalTitle = useMemo(() => new Map(goals.map((goal) => [goal.id, goal.title])), [goals]);
  const stepTasks = tasks.filter((task) => String(task.stepId) === stepId);
  const needsStep = obstacleType !== 'PARTNER';
  const titleMissing = !title.trim();
  const stepMissing = needsStep && !stepId;

  const existingCount = obstacle?.helpers?.length ?? 0;
  const partnerIdsWithHelper = new Set(allHelpers.filter((helper) => helper.partnerId && !helper.archived).map((helper) => helper.partnerId));
  // V133: the server's order is kept, best match first.
  const suggestedHelpers = [
    ...created.map((helper) => ({ id: helper.id, name: helper.name, kind: helper.kind, matchedOn: [] as string[] })),
    ...(matches?.helpers ?? []).filter((helper) => !created.some((item) => item.id === helper.id)),
  ];
  // V133 (FR-133-11): the rest stay one click away, and are never mixed into the suggestions.
  const linkedIds = new Set((obstacle?.helpers ?? []).map((item) => item.helperId));
  const suggestedIds = new Set(suggestedHelpers.map((helper) => helper.id));
  const otherHelpers = allHelpers.filter((helper) => !helper.archived && !suggestedIds.has(helper.id) && !linkedIds.has(helper.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const suggestedPartners = (matches?.partners ?? []).filter((item) => !partnerIdsWithHelper.has(item.id));
  // V40 (GA-FR-04): with a ranking, the lists follow it, and each item shows why; poor fits move down, never away.
  const ranking = useMemo(() => {
    const map = new Map<string, { index: number; fit: string; reason: string }>();
    (matchAnswer?.match?.ranked ?? []).forEach((item, index) => {
      map.set(item.helperId ? `h-${item.helperId}` : `p-${item.partnerId}`, { index, fit: item.fit, reason: item.reason });
    });
    return map;
  }, [matchAnswer]);
  const byRank = (key: string) => ranking.get(key)?.index ?? Number.MAX_SAFE_INTEGER;
  if (ranking.size > 0) {
    suggestedHelpers.sort((a, b) => byRank(`h-${a.id}`) - byRank(`h-${b.id}`));
    suggestedPartners.sort((a, b) => byRank(`p-${a.id}`) - byRank(`p-${b.id}`));
  }
  function rankNote(key: string) {
    const item = ranking.get(key);
    if (!item) {
      return null;
    }
    return (
      <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }}>
        {item.fit === 'POOR' ? `${tr('Less likely to help with this')} · ` : ''}{item.reason}
      </Typography>
    );
  }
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

  // ---------- V40: the assistant ----------

  async function suggestDescribe(answers?: { question: string; answer: string }[]) {
    setDescribeAnswer(await assistant.ask({
      mode: 'DESCRIBE', description, answers,
      stepId: fromTask ? fromTask.stepId : (fromStep?.id ?? null), taskId: fromTask ? fromTask.id : null,
    }));
  }

  function useDescribe(edit: boolean) {
    const suggestion = describeAnswer?.describe;
    if (!suggestion) {
      return;
    }
    if (suggestion.title) {
      setTitle(suggestion.title);
    }
    if (suggestion.obstacleType) {
      setObstacleType(suggestion.obstacleType);
    }
    if (suggestion.severity) {
      setSeverity(suggestion.severity);
    }
    if (suggestion.stepId) {
      setStepId(String(suggestion.stepId));
      setTaskId(suggestion.taskId ? String(suggestion.taskId) : '');
    }
    assistant.outcome('DESCRIBE', edit ? 'EDITED' : 'USED');
    setDescribeAnswer(null);
    if (edit) {
      setTimeout(() => titleRef.current?.focus(), 0);
    }
  }

  async function suggestMatch() {
    setMatchKept(false);
    setMatchAnswer(await assistant.ask({
      mode: 'MATCH', obstacleId: obstacle?.id ?? null, title: obstacleTitle, obstacleType, severity,
      description: description.trim() || undefined, stepId: stepId ? Number(stepId) : null, taskId: taskId ? Number(taskId) : null,
    }));
  }

  function addIdea(kind: HelperKind, idea: string) {
    setAdding(true);
    setNewKind(kind);
    setNewName('');
    setIdeaHint(idea);
    assistant.outcome('MATCH', 'USED');
  }

  async function suggestMessage(answers?: { question: string; answer: string }[]) {
    if (!obstacle || !link) {
      return;
    }
    setMessageAnswer(await assistant.ask({ mode: 'REQUEST_MESSAGE', obstacleId: obstacle.id, helperId: link.helperId, request, answers }));
  }

  function useMessage(edit: boolean) {
    const suggestion = messageAnswer?.message;
    if (!suggestion || !messageAnswer) {
      return;
    }
    if (suggestion.subject) {
      setSubject(suggestion.subject);
    }
    if (!request.trim() && suggestion.request) {
      setRequest(suggestion.request);
    }
    setBody(suggestion.body);
    setBodyEdited(true);
    setFlagged(suggestion.flagged);
    setMessageRules(messageAnswer.rules);
    setKeepAsIs(false);
    assistant.outcome('REQUEST_MESSAGE', edit ? 'EDITED' : 'USED');
    setMessageAnswer(null);
    if (edit) {
      setTimeout(() => bodyRef.current?.focus(), 0);
    }
  }

  async function suggestTask() {
    if (!obstacle || !link) {
      return;
    }
    setTaskAnswer(await assistant.ask({ mode: 'REQUEST_TASK', obstacleId: obstacle.id, helperId: link.helperId }));
  }

  function useTask(edit: boolean) {
    const suggestion = taskAnswer?.task;
    if (!suggestion) {
      return;
    }
    setTaskInitial({ title: suggestion.title, date: suggestion.dueDate });
    assistant.outcome('REQUEST_TASK', edit ? 'EDITED' : 'USED');
    setTaskAnswer(null);
    setActing(true);
  }

  async function suggestFollowUp() {
    if (!obstacle) {
      return;
    }
    setFollowAnswer(await assistant.ask({
      mode: 'FOLLOW_UP', obstacleId: obstacle.id, helperId: link?.helperId ?? null, sent: messageStatus === 'SENT',
    }));
  }

  function useFollowUp(edit: boolean) {
    const suggestion = followAnswer?.followUp;
    if (!suggestion) {
      return;
    }
    if (suggestion.followUpDate) {
      setFollowUpDate(suggestion.followUpDate);
    }
    setFollowNote(suggestion.followUpNote);
    assistant.outcome('FOLLOW_UP', edit ? 'EDITED' : 'USED');
    setFollowAnswer(null);
  }

  function dismiss(mode: 'DESCRIBE' | 'MATCH' | 'REQUEST_MESSAGE' | 'REQUEST_TASK' | 'FOLLOW_UP', clear: () => void) {
    assistant.outcome(mode, 'DISMISSED');
    clear();
  }

  /** GA-FR-09: with the assistant on, the message is checked before step 4; Must blocks, Should needs "Keep as is". */
  async function step3Next() {
    setError('');
    if (assistant.aiOn && obstacle && link) {
      const rules = await assistant.check({ obstacleId: obstacle.id, helperId: link.helperId, request, subject, body, flagged });
      setMessageRules(rules);
      if (hasMustFailure(rules)) {
        return;
      }
      if (rules.some((rule) => !rule.passed && rule.level === 'SHOULD') && !keepAsIs) {
        return;
      }
    }
    setStage(3);
  }

  function skipHelper() {
    if (link) {
      setHandled((value) => [...value, { helperId: link.helperId, outcome: 'SKIPPED' }]);
    }
    nextHelper();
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

  const saveNumber = useSaveNumber();

  async function saveNewHelper() {
    if (!newName.trim() || full) {
      return;
    }
    setError('');
    try {
      const helper = await createHelper(token, {
        category: obstacleType, kind: newKind, name: newName.trim(),
        alsoAddAsPartner: kindCanBePartner(newKind) && newAlsoPartner,
      }, saveNumber.of('helper'));
      saveNumber.renew('helper');
      setCreated((value) => [helper, ...value]);
      setLinkedNote(helper.partnerMatched ? tr('Linked to your partner {name}.', { name: helper.partnerName ?? helper.name }) : '');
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
        return createHelper(token, { category: obstacleType, kind: 'PERSON', name: match?.name ?? tr('Partner'), partnerId }, saveNumber.of(`partner-${partnerId}`));
      }));
      const newIds = [...pickedHelpers, ...partnerHelpers.map((helper) => helper.id)];
      const newLinks = newIds.map((helperId) => helperLinkRequest({ helperId, helpStatus: 'TO_ASK', note: null }));
      let result: Obstacle;
      if (obstacle) {
        const fresh = await getObstacle(token, obstacle.id);
        result = await updateObstacle(token, fresh.id,
          obstacleToRequest(fresh, [...(fresh.helpers ?? []).map(helperLinkRequest), ...newLinks]));
      } else {
        blockerDraft.saving()();
        result = await createObstacle(token, {
          title: title.trim(), obstacleType, severity, status: 'OPEN',
          relatedStepId: stepId ? Number(stepId) : undefined,
          relatedTaskId: taskId ? Number(taskId) : undefined,
          helpers: newLinks,
        }, saveNumber.of('obstacle'));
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

  /** GH-FR-09: the message, linked to the obstacle and helper; Sent marks the helper Asked and the partner Contacted. */
  async function saveMessage() {
    if (!obstacle || !link) {
      return;
    }
    if (!followUpDate || followUpDate < localDateIso()) {
      setError(tr('Choose a follow-up date from today on.'));
      return;
    }
    if (assistant.aiOn) {
      const rules = await assistant.check({ obstacleId: obstacle.id, helperId: link.helperId, followUpDate });
      setSaveRules(rules);
      if (hasMustFailure(rules)) {
        return;
      }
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
      }, saveNumber.of(`message-${link.helperId}`));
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
          contacted.push({ id: partner.id, name: partner.name });
        }
      }
      // V42 (D-42-6): the follow-up date as a tracked task on the obstacle's step, linked to the message.
      const followUps = [...(saved.followUps ?? [])];
      if (addFollowUpTask) {
        const stepId = obstacle.relatedStepId
          ?? (obstacle.relatedTaskId ? (await listTasks(token)).find((task) => task.id === obstacle.relatedTaskId)?.stepId : undefined);
        if (stepId) {
          const title = tr('Follow up: {subject}', { subject: subject.trim() || tr('message to {name}', { name: partner?.name ?? link.name }) }).slice(0, 220);
          // The message is already saved; a follow-up task that fails is reported, never blocking (D-39-7).
          try {
            const created = await createFollowUp(token, {
              sourceType: 'MESSAGE', sourceId: message.id, kind: 'TASK', title, owner: defaultOwner || tr('Me'),
              priority: obstacle.severity === 'CRITICAL' ? 'CRITICAL' : obstacle.severity === 'HIGH' ? 'HIGH' : 'MEDIUM',
              date: followUpDate, stepId,
            });
            followUps.push({ title: created.title, date: followUpDate, taskId: created.recordId });
          } catch {
            setError(tr('The message is saved, but the follow-up task could not be added. Add it from the message.'));
          }
        }
      }
      requestDraft.saving()();
      rememberSaved({
        obstacle: latest,
        messages: [...saved.messages, { id: message.id, subject: message.subject || tr('(No subject)'), sent, name: link.name }],
        partnersContacted: contacted,
        followUps,
      });
      setHandled((value) => [...value, { helperId: link.helperId, outcome: 'MESSAGE' }]);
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
        <IconButton aria-label={tr('Close')} onClick={close} size="small"><X size={ICON_SIZE.nav} /></IconButton>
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
        {offeredDraft?.offered && <DraftRestoreBar onRestore={offeredDraft.restore} onDiscard={offeredDraft.discard} />}
        {linkedNote && <Alert severity="info" role="status">{linkedNote}</Alert>}
        {assistant.crisis && <Alert severity="info" role="alert" sx={{ whiteSpace: 'pre-wrap' }}>{assistant.crisis}</Alert>}
        {assistant.error && <Alert severity="warning">{assistant.error}</Alert>}

        {stage === 0 && (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {assistant.aiOn && (
              <Box sx={{ display: 'grid', gap: 1 }}>
                <TextField label={tr('Describe what is stopping you, in your own words')} value={description} multiline minRows={2}
                  onChange={(event) => setDescription(event.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }}
                  helperText={tr('The assistant can fill in the fields below from this.')} />
                <SuggestButton assistant={assistant} mode="DESCRIBE" label={tr('Suggest')} disabled={!description.trim()}
                  onClick={() => void suggestDescribe()} />
              </Box>
            )}
            {describeAnswer && describeAnswer.questions.length > 0 && (
              <QuestionsCard questions={describeAnswer.questions} busy={assistant.busy !== null}
                onAsk={(answers) => void suggestDescribe(answers)} onDismiss={() => dismiss('DESCRIBE', () => setDescribeAnswer(null))} />
            )}
            {describeAnswer?.describe && (
              <SuggestionCard title={tr('Suggested by the assistant')} useLabel={tr('Use all')}
                onUse={() => useDescribe(false)} onEdit={() => useDescribe(true)}
                onDismiss={() => dismiss('DESCRIBE', () => setDescribeAnswer(null))}>
                {describeAnswer.describe.title && <Suggested label={tr('Title')} value={describeAnswer.describe.title} />}
                {describeAnswer.describe.obstacleType && (
                  <Suggested label={tr('Kind of blocker')} value={obstacleTypeLabels[describeAnswer.describe.obstacleType]}
                    reason={describeAnswer.describe.typeReason} />
                )}
                {describeAnswer.describe.severity && (
                  <Suggested label={tr('How serious')} value={severityLabels[describeAnswer.describe.severity]}
                    reason={describeAnswer.describe.severityReason} />
                )}
                {describeAnswer.describe.stepId && (
                  <Suggested label={tr('Where it sits')}
                    value={[steps.find((item) => item.id === describeAnswer.describe?.stepId)?.title,
                      tasks.find((item) => item.id === describeAnswer.describe?.taskId)?.title].filter(Boolean).join(' › ')}
                    reason={describeAnswer.describe.placementReason} />
                )}
                <RuleList rules={describeAnswer.rules} />
              </SuggestionCard>
            )}
            <TextField label={tr('What is blocking you?')} value={title} required autoFocus inputRef={titleRef}
              onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 220 } }}
              error={triedStep1 && titleMissing} helperText={triedStep1 && titleMissing ? tr('Write a short title.') : tr('One short line, e.g. "Not sure how to write the methods section".')} />
            <TextField select label={tr('What kind of blocker is it?')} value={obstacleType}
              onChange={(event) => setObstacleType(event.target.value as ObstacleType)} helperText={obstacleTypeHint(obstacleType)}>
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
            <SuggestButton assistant={assistant} mode="MATCH" label={matchAnswer ? tr('Rank again') : tr('Rank with AI')}
              onClick={() => void suggestMatch()} />
            {matchAnswer?.match && !matchKept && (
              <SuggestionCard title={tr('Ranked by the assistant')} useLabel={tr('Keep this order')}
                onUse={() => { setMatchKept(true); assistant.outcome('MATCH', 'USED'); }}
                onDismiss={() => dismiss('MATCH', () => setMatchAnswer(null))}>
                <Typography variant="body2">
                  {matchAnswer.match.ranked.length > 0
                    ? tr('Your helpers are now in the order most likely to help, with a reason under each.')
                    : tr('No good match found among your helpers.')}
                </Typography>
                {matchAnswer.match.ideas.length > 0 && (
                  <Box component="section" aria-label={tr('Ideas for a new helper')} sx={{ display: 'grid', gap: 1 }}>
                    <Typography variant="subtitle2" component="h4">{tr('Ideas for a new helper')}</Typography>
                    {matchAnswer.match.ideas.map((idea) => (
                      <Box key={idea.description} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Box sx={{ flex: '1 1 14rem' }}>
                          <Typography variant="body2">{HELPER_KIND_LABELS[idea.kind]}: {idea.description}</Typography>
                          <Typography variant="caption" color="text.secondary">{idea.reason}</Typography>
                        </Box>
                        <Button variant="secondary" disabled={full} onClick={() => addIdea(idea.kind, idea.description)}>{tr('Add this')}</Button>
                      </Box>
                    ))}
                  </Box>
                )}
                <RuleList rules={matchAnswer.rules} />
              </SuggestionCard>
            )}
            <Box component="section" aria-label={tr('Your helpers')}>
              <Typography variant="subtitle2" component="h3">{tr('Your helpers')}</Typography>
              {peopleState === 'loading' && <Loading />}
              {peopleState === 'failed' && (
                <LoadFailed text={tr('Could not load your helpers.')} onRetry={() => setPeopleAttempt((count) => count + 1)} />
              )}
              {peopleState === 'ready' && suggestedHelpers.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  {otherHelpers.length === 0 ? tr('No helpers yet. Add one below.') : tr('None of your helpers fits this yet. Use Add a new helper below.')}
                </Typography>
              )}
              {suggestedHelpers.map((helper) => (
                <FormControlLabel key={`h-${helper.id}`} sx={{ display: 'flex' }}
                  control={<Checkbox checked={pickedHelpers.includes(helper.id)} disabled={full && !pickedHelpers.includes(helper.id)}
                    onChange={() => toggle(pickedHelpers, helper.id, setPickedHelpers)} />}
                  label={<>
                    {`${helper.name} · ${HELPER_KIND_LABELS[helper.kind]}`}
                    {helper.matchedOn.length > 0 && (
                      <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }}>
                        {tr('Matches: {words}', { words: helper.matchedOn.join(', ') })}
                      </Typography>
                    )}
                    {rankNote(`h-${helper.id}`)}
                  </>} />
              ))}
              {peopleState === 'ready' && otherHelpers.length > 0 && (
                <>
                  <Button variant="secondary" aria-expanded={showOthers} onClick={() => setShowOthers((shown) => !shown)}>
                    {showOthers ? tr('Hide other helpers') : tr('Show other helpers ({count})', { count: otherHelpers.length })}
                  </Button>
                  {showOthers && otherHelpers.map((helper) => (
                    <FormControlLabel key={`o-${helper.id}`} sx={{ display: 'flex' }}
                      control={<Checkbox checked={pickedHelpers.includes(helper.id)} disabled={full && !pickedHelpers.includes(helper.id)}
                        onChange={() => toggle(pickedHelpers, helper.id, setPickedHelpers)} />}
                      label={`${helper.name} · ${HELPER_KIND_LABELS[helper.kind]}`} />
                  ))}
                </>
              )}
            </Box>
            {suggestedPartners.length > 0 && (
              <Box component="section" aria-label={tr('Partners who could help')}>
                <Typography variant="subtitle2" component="h3">{tr('Partners who could help')}</Typography>
                {suggestedPartners.map((item) => (
                  <FormControlLabel key={`p-${item.id}`} sx={{ display: 'flex' }}
                    control={<Checkbox checked={pickedPartners.includes(item.id)} disabled={full && !pickedPartners.includes(item.id)}
                      onChange={() => toggle(pickedPartners, item.id, setPickedPartners)} />}
                    label={<>{item.role ? `${item.name} · ${item.role}` : item.name}{rankNote(`p-${item.id}`)}</>} />
                ))}
              </Box>
            )}
            {full && <Typography variant="caption" color="text.secondary">{tr('An obstacle can have at most 10 helpers.')}</Typography>}
            {!adding ? (
              <Box><Button variant="secondary" disabled={full} onClick={() => setAdding(true)}>{tr('Add a new helper')}</Button></Box>
            ) : (
              <Box role="group" aria-label={tr('New helper')} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <TextField size="small" label={tr('Helper name')} value={newName} sx={{ flex: '1 1 12rem' }}
                  onChange={(event) => setNewName(event.target.value)} slotProps={{ htmlInput: { maxLength: 220 } }}
                  helperText={ideaHint ? tr('Idea: {idea}. Type the real name.', { idea: ideaHint }) : undefined} />
                <TextField size="small" select label={tr('Kind')} value={newKind} sx={{ minWidth: '9rem' }}
                  onChange={(event) => setNewKind(event.target.value as HelperKind)}>
                  {HELPER_KINDS.map((kind) => <MenuItem key={kind} value={kind}>{HELPER_KIND_LABELS[kind]}</MenuItem>)}
                </TextField>
                {kindCanBePartner(newKind) && (
                  <FormControlLabel label={tr('Also add as a partner')}
                    control={<Checkbox checked={newAlsoPartner} onChange={(event) => setNewAlsoPartner(event.target.checked)} />} />
                )}
                <Button disabled={!newName.trim()} onClick={() => void saveNewHelper()}>{tr('Save helper')}</Button>
                <Button variant="secondary" onClick={() => { setAdding(false); setIdeaHint(''); }}>{tr('Cancel')}</Button>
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
                {/* D-40-12: Suggest a message replaces Draft with AI, and is checked by the same rules. */}
                <SuggestButton assistant={assistant} mode="REQUEST_MESSAGE" label={tr('Suggest a message')}
                  onClick={() => void suggestMessage()} />
                {messageAnswer && messageAnswer.questions.length > 0 && (
                  <QuestionsCard questions={messageAnswer.questions} busy={assistant.busy !== null}
                    onAsk={(answers) => void suggestMessage(answers)}
                    onDismiss={() => dismiss('REQUEST_MESSAGE', () => setMessageAnswer(null))} />
                )}
                {messageAnswer?.message && (
                  <SuggestionCard title={tr('A message from the assistant')} onUse={() => useMessage(false)} onEdit={() => useMessage(true)}
                    onDismiss={() => dismiss('REQUEST_MESSAGE', () => setMessageAnswer(null))}>
                    <Suggested label={tr('Purpose')} value={messageAnswer.message.purpose} />
                    <Suggested label={tr('The request')} value={messageAnswer.message.request} />
                    <Suggested label={tr('What they gain')} value={messageAnswer.message.benefitToPartner} />
                    <Suggested label={tr('What it makes possible')} value={messageAnswer.message.expectedOutcome} />
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', p: 1, bgcolor: 'action.hover', borderRadius: 'var(--style-radius-control)' }}>
                      {messageAnswer.message.body}
                    </Typography>
                    <RuleList rules={messageAnswer.rules} />
                  </SuggestionCard>
                )}
                <RuleList rules={messageRules} label={tr('Check the message')} />
                {!hasMustFailure(messageRules) && messageRules.some((rule) => !rule.passed && rule.level === 'SHOULD') && (
                  <FormControlLabel label={tr('Keep as is')}
                    control={<Checkbox checked={keepAsIs} onChange={(event) => setKeepAsIs(event.target.checked)} />} />
                )}
                <MessageLanguageSwitch value={language} edited={bodyEdited}
                  onChange={(next, rewrite) => {
                    void choose(next).then(() => {
                      if (!rewrite) return;
                      setSubject(translate(next, 'Could you help with {title}?', { title: obstacleTitle }));
                      setBodyEdited(false);
                    });
                  }} />
                <TextField label={tr('Subject')} value={subject} onChange={(event) => { setSubject(event.target.value); setSubjectTyped(true); }}
                  slotProps={{ htmlInput: { maxLength: 220 } }} />
                <TextField label={tr('Message')} value={body} multiline minRows={6} inputRef={bodyRef}
                  onChange={(event) => { setBody(event.target.value); setBodyEdited(true); }}
                  slotProps={{ htmlInput: { maxLength: 6000 } }}
                  helperText={bodyEdited ? '' : tr('Written for you from your request. Edit it as you like.')} />
                {/* V106 (FR-106-25): the same ways to take the message out; it is marked sent on the next step. */}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <SendButtons subject={subject} body={body} email={partner?.email} onError={setError}
                    onLeft={() => { setError(''); setLeft(true); }} />
                </Box>
                {left && <Alert severity="success">{tr('Send it, then say on the next step that you have sent it.')}</Alert>}
              </>
            ) : (
              <>
                <Typography variant="body2">
                  {tr('A {kind} cannot get a message. Add a task to use it, so it shows on your plan.', { kind: HELPER_KIND_LABELS[link.kind].toLowerCase() })}
                </Typography>
                <SuggestButton assistant={assistant} mode="REQUEST_TASK" label={tr('Suggest a task')} onClick={() => void suggestTask()} />
                {taskAnswer?.task && (
                  <SuggestionCard title={tr('A task from the assistant')} onUse={() => useTask(false)} onEdit={() => useTask(true)}
                    onDismiss={() => dismiss('REQUEST_TASK', () => setTaskAnswer(null))}>
                    <Suggested label={tr('Task')} value={taskAnswer.task.title} />
                    {taskAnswer.task.dueDate && <Suggested label={tr('Due')} value={taskAnswer.task.dueDate} reason={taskAnswer.task.dateReason} />}
                    {taskAnswer.task.estimatedHours !== null && (
                      <Suggested label={tr('About how long')} value={tr('{hours} hour(s)', { hours: taskAnswer.task.estimatedHours })} />
                    )}
                    <RuleList rules={taskAnswer.rules} />
                  </SuggestionCard>
                )}
                <Box><Button onClick={() => { setTaskInitial(null); setActing(true); }}>{tr('Add a task to use it')}</Button></Box>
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
            <FormControlLabel
              control={<Checkbox checked={addFollowUpTask} onChange={(event) => setAddFollowUpTask(event.target.checked)} />}
              label={tr('Add a follow-up task on {date}', { date: showDay(followUpDate) })}
            />
            <SuggestButton assistant={assistant} mode="FOLLOW_UP" label={tr('Suggest a date')} onClick={() => void suggestFollowUp()} />
            {followAnswer?.followUp && (
              <SuggestionCard title={tr('When to follow up')} onUse={() => useFollowUp(false)} onEdit={() => useFollowUp(true)}
                onDismiss={() => dismiss('FOLLOW_UP', () => setFollowAnswer(null))}>
                {followAnswer.followUp.followUpDate && (
                  <Suggested label={tr('Follow up on')} value={followAnswer.followUp.followUpDate} reason={followAnswer.followUp.dateReason} />
                )}
                {followAnswer.followUp.followUpNote && (
                  <Suggested label={tr('Note to send if there is no reply')} value={followAnswer.followUp.followUpNote} />
                )}
                <RuleList rules={followAnswer.rules} />
              </SuggestionCard>
            )}
            {followNote && (
              <Box sx={{ display: 'grid', gap: 1 }}>
                <TextField label={tr('Note to send if there is no reply')} value={followNote} multiline minRows={2}
                  onChange={(event) => setFollowNote(event.target.value)}
                  helperText={tr('Copy it for your follow-up day; it is not saved with the message.')} />
                <Box>
                  <Button variant="secondary" onClick={() => { void navigator.clipboard?.writeText(followNote); showToast(tr('Copied.')); }}>
                    {tr('Copy the note')}
                  </Button>
                </Box>
              </Box>
            )}
            <RuleList rules={saveRules} label={tr('Check the follow-up date')} />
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
            <RuleList rules={flowRules} label={tr('Check my request')} />
            {flowRules.some((rule) => !rule.passed && rule.field === 'helpers') && (
              <Box><Button variant="secondary" onClick={() => setStage(1)}>{tr('Fix: add a helper')}</Button></Box>
            )}
            <Box component="ul" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.5 }}>
              <li>
                <Link component={PlaceLink} to={`/obstacles/${obstacle.id}`} onClick={onClose}>
                  {tr('Obstacle: {title}', { title: obstacle.title })}
                </Link>
              </li>
              {saved.helpersAdded > 0 && (
                <li>
                  <Link component={PlaceLink} to={`/obstacles/${obstacle.id}`} onClick={onClose}>
                    {tr('{count} helper(s) on it', { count: saved.helpersAdded })}
                  </Link>
                </li>
              )}
              {saved.messages.map((message) => (
                <li key={message.id}>
                  <Link component={PlaceLink} to={`/communication?open=${message.id}&openKind=message`} onClick={onClose}>
                    {tr('Message to {name}: {subject}', { name: message.name, subject: message.subject })}
                  </Link>
                  {' · '}{message.sent ? tr('Sent') : tr('Draft')}
                </li>
              ))}
              {(saved.followUps ?? []).map((followUp) => (
                <li key={followUp.taskId}>
                  <Link component={PlaceLink} to={`/tasks/${followUp.taskId}`} onClick={onClose}>
                    {tr('Follow-up task: {title}, due {date}', { title: followUp.title, date: showDay(followUp.date) })}
                  </Link>
                </li>
              ))}
              {saved.tasks.map((task) => (
                <li key={task.name}>
                  <Link component={PlaceLink} to={task.to} onClick={onClose}>{tr('Task to use {name}', { name: task.name })}</Link>
                </li>
              ))}
              {saved.partnersContacted.map(({ id, name }) => (
                <li key={id}>
                  <Link component={PlaceLink} to={`/partners/${id}`} onClick={onClose}>{tr('{name} is now Contacted', { name })}</Link>
                </li>
              ))}
            </Box>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <FormError failure={error} />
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
            <Button variant="secondary" onClick={skipHelper}>{tr('Skip this helper')}</Button>
            {link.partnerId && <Button disabled={!body.trim() || assistant.busy !== null} onClick={() => void step3Next()}>{tr('Next')}</Button>}
          </>
        )}
        {stage === 3 && (
          <>
            <Button variant="secondary" disabled={busy} onClick={() => setStage(2)}>{tr('Back')}</Button>
            <Button disabled={busy} onClick={() => void saveMessage()}>{tr('Save message')}</Button>
          </>
        )}
        {stage === 4 && <Button disabled={hasMustFailure(flowRules)} onClick={onClose}>{tr('Done')}</Button>}
      </DialogActions>

      {acting && link && obstacle && (
        <HelperActionDialog token={token} obstacleId={obstacle.id} obstacleSeverity={obstacle.severity}
          helper={{ helperId: link.helperId, name: link.name, kind: link.kind }} kind="TASK"
          initialTitle={taskInitial?.title} initialDate={taskInitial?.date ?? undefined}
          defaultOwner={defaultOwner} partnerLinked={Boolean(link.partnerId)} onClose={() => setActing(false)}
          onCreated={(updated) => {
            setActing(false);
            setHandled((value) => [...value, { helperId: link.helperId, outcome: 'TASK' }]);
            const action = updated.helpers?.find((item) => item.helperId === link.helperId)?.action;
            const to = action ? `/${action.kind === 'STEP' ? 'steps' : 'tasks'}/${action.id}` : '/tasks';
            rememberSaved({ obstacle: updated, tasks: [...saved.tasks, { name: link.name, to }] });
            nextHelper();
          }} />
      )}
    </Dialog>
  );
}
