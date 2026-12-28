import { useFormLayer, usePageParams } from '../components/in-place/formLayer';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { FollowUpHistoryButton, followUpsBySource } from '../components/follow-ups/FollowUpHistory';
import { useFollowUps } from '../hooks/useFollowUps';
import { followUpDueDate } from '../utils/nextActionSuggestion';
import { useConvertToNextAction } from '../hooks/useConvertToNextAction';
import { useNavigate, } from 'react-router';
import { HelpWithThis, PageAssistantProvider, PageHelpButton, type PageFormSource } from '../components/ai/page-assistant/PageAssistant';
import { DraftPriorityCard } from '../components/communication/CommunicationListHelpers';
import { FollowUpsDueTab, type NewFollowUp } from '../components/communication/FollowUpsDueTab';
import { MessageFormFields } from '../components/communication/MessageFormFields';
import { useMessageForm, type MessageTextField } from '../components/communication/useMessageForm';
import { progressLine } from '../utils/messageTemplates';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import {
  archiveCommunicationMessage, permanentlyDeleteCommunicationMessage, createCommunicationMessage, getCommunicationMessage,
  listCommunicationMessages, markMessageSent, restoreCommunicationMessage, updateCommunicationMessage,
} from '../api/communicationApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listPartners } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { PhoneCard } from '../components/common/PhoneCard';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { ActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { StatusBadge } from '../components/common/StatusBadge';
import { StatusBoard } from '../components/common/StatusBoard';
import { ViewToggle, type ViewMode } from '../components/common/ViewToggle';
import { JourneyActions } from '../components/support/JourneyHeader';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { showDay } from '../components/support/storyLine';
import { useAnswerDialog } from '../components/support/useAnswerDialog';
import { requestFrom } from '../utils/messageRequest';
import { getObstacle } from '../api/obstacleApi';
import { useSentUndo } from '../components/support/useSentUndo';
import { useAuth } from '../context/AuthContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { keepPageInList, serverSort, useListAddress } from '../hooks/useListAddress';
import { useStoredState } from '../hooks/useStoredState';
import type { CommunicationMessage, CommunicationMessageRequest, CommunicationStatus, Dream, Goal, MessageSentResult, NewMessageDraft, Partner, TaskItem, VisionStep } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { communicationStatusLabels } from '../utils/enumLabels';
import { idOf, oneOf } from '../utils/listFilters';
import { PageSection } from './PageSection';
import { BOARD_SIZE, BoardCapNote } from '../components/common/BoardCapNote';
import { currentLanguage, tr } from '../i18n/translate';
import { draftOutreach } from '../api/aiDailyApi';
import { PitchCoachCard } from '../components/ai/PitchCoachCard';
import { WhenAiOn } from '../components/ai/WhenAiOn';
import { useFormDraft } from '../hooks/useFormDraft';

/** The link parameters a new message may be filled from (AH-FR-36, V38.12). */
const LINK_FILL: [string, MessageTextField][] = [
  ['partnerId', 'partnerId'], ['audience', 'audience'], ['purpose', 'purpose'], ['problem', 'problem'], ['request', 'request'],
  ['obstacleId', 'relatedObstacleId'], ['helperId', 'relatedHelperId'], ['subject', 'subject'],
  // V121 (FR-121-12): written from a goal or a task, the message stays linked to it.
  ['dreamId', 'relatedDreamId'], ['goalId', 'relatedGoalId'], ['taskId', 'relatedTaskId'],
];

/** The columns the server can sort messages by. */
const SORTABLE = ['subject', 'audience', 'status', 'followUpDate'];

export function CommunicationBuilderPage() {
  const { token, user } = useAuth();
  // V38.10: the message a new task or step is being made for.
  const [acting, setActing] = useState<{ message: CommunicationMessage; kind: 'TASK' | 'STEP' } | null>(null);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  // V38.12: saving a message from an obstacle's helper goes back to that obstacle.
  const [returnToObstacle, setReturnToObstacle] = useState<number | null>(null);
  const navigate = useNavigate();
  // Messages are paged and sorted by the server, so the table only renders what
  // the current request returned.
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRows, setTotalRows] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [partners, setPartners] = useState<Partner[]>([]);
  // V98: in the address. Search and the filters both run on the server, so they span every page.
  const list = useListAddress({ partnerId: idOf(partners), status: oneOf(communicationStatusLabels) });
  const { partnerId: filterPartnerId, status: filterStatus } = list.filters;
  const { page } = list.table;
  const sort = serverSort(list.table, SORTABLE);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  // The message in the form was a draft when it was opened, and what marking it as sent changed.
  const editingDraft = useRef(false);
  const statusOnOpen = useRef<CommunicationStatus | null>(null);
  const justSent = useRef<MessageSentResult | null>(null);
  // A new message that was saved but could not be marked as sent: saving again changes it, and makes no second one.
  const unfinishedId = useRef<number | null>(null);

  /** V106 (FR-106-15): saves the text as a draft, then does what "I sent it" does. */
  async function saveAsSent(request: CommunicationMessageRequest, saveDraft: (draft: CommunicationMessageRequest) => Promise<CommunicationMessage>) {
    const { id } = await saveDraft({ ...request, status: 'DRAFT' });
    unfinishedId.current = id;
    const result = await markMessageSent(token ?? '', id, keptFollowUp(request.followUpDate));
    justSent.current = result;
    return result.message;
  }

  const crud = useCrudEntity<CommunicationMessage, CommunicationMessageRequest>({
    token,
    entityLabel: 'communication messages',
    list: async (currentToken, includeArchived) => {
      // V109 (FR-109-01): the board holds every match, whatever page of the table was open.
      const board = viewMode === 'board';
      const result = await listCommunicationMessages(currentToken, board ? 0 : page, board ? BOARD_SIZE : rowsPerPage, includeArchived,
        sort, list.settledSearch, { partnerId: filterPartnerId, status: filterStatus });
      setTotalRows(result.totalElements);
      if (!board) keepPageInList(list.table, result.totalElements, rowsPerPage);
      return result.content;
    },
    create: (currentToken, request, saveNumber) => {
      const id = unfinishedId.current;
      const save = (next: CommunicationMessageRequest) => (id === null
        ? createCommunicationMessage(currentToken, next, saveNumber) : updateCommunicationMessage(currentToken, id, next));
      return request.status === 'SENT' ? saveAsSent(request, save) : save(request);
    },
    update: (currentToken, id, request) => {
      const save = (next: CommunicationMessageRequest) => updateCommunicationMessage(currentToken, id, next);
      if (editingDraft.current && request.status === 'SENT') {
        return saveAsSent(request, save);
      }
      // FR-106-09: asked only when this save is what changed the status.
      const changed = statusOnOpen.current !== request.status;
      return save(request).then((saved) => {
        if (changed) {
          void askForTheAnswer(saved);
        }
        return saved;
      });
    },
    archive: archiveCommunicationMessage,
    permanentlyDelete: permanentlyDeleteCommunicationMessage,
    restore: restoreCommunicationMessage,
    undoableArchive: true,
  });
  // V44 (FR-05): every action each message has had, from one request. V44 (FR-01, FR-08): convert with Undo.
  const followUps = useFollowUps(token);
  const actionsBySource = followUpsBySource(followUps.all);
  const convert = useConvertToNextAction(token, async () => {
    await crud.reload();
    await followUps.reload();
  });
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const form = useMessageForm(partners);
  // V48 (FR-48-09): Make it stronger stays as this user last left it.
  const [strongerOpen, setStrongerOpen] = useStoredState<boolean>(`vms.message.stronger.${user?.id ?? 'anon'}`, false);
  // AI-FR-17: a draft the participant edits and sends themselves.
  const [aiDrafting, setAiDrafting] = useState(false);
  const [aiDraftError, setAiDraftError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [searchParams, setSearchParams] = usePageParams();
  const inWindow = useFormLayer() !== null;
  // V48 (FR-48-13): the Follow-ups due tab, linked as ?tab=follow-ups.
  const tab = searchParams.get('tab') === 'follow-ups' ? 'follow-ups' : 'messages';
  const [dueReload, setDueReload] = useState(0);
  // V48 (FR-48-04): messages (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onChanged: () => {
      void crud.reload();
      setDueReload((count) => count + 1);
    },
  });

  const offerSentUndo = useSentUndo(token, () => {
    void crud.reload();
    setDueReload((count) => count + 1);
  });

  // V106 (FR-106-01): "They answered" from the list, the board and the phone cards.
  const answering = useAnswerDialog(token, () => {
    void crud.reload();
    setDueReload((count) => count + 1);
  });

  function answerAbout(message: CommunicationMessage, askOnce = false) {
    answering.answer({
      target: { messageId: message.id }, who: partnerName(message), about: message.subject, partnerId: message.partnerId,
      obstacleId: message.relatedObstacleId, askOnce,
    });
  }

  /** V106 (FR-106-09): Replied or Closed set by hand while the person is still Asked: ask once what they said. */
  async function askForTheAnswer(message: CommunicationMessage) {
    if (!token || !message.relatedObstacleId || (message.status !== 'REPLIED' && message.status !== 'CLOSED')) {
      return;
    }
    const obstacle = await getObstacle(token, message.relatedObstacleId).catch(() => null);
    const asked = obstacle?.helpers?.some((link) => link.helpStatus === 'ASKED'
      && (message.relatedHelperId ? link.helperId === message.relatedHelperId : link.partnerId === message.partnerId));
    if (asked) {
      answerAbout(message, true);
    }
  }

  function stripParams(keys: string[]) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      keys.forEach((key) => next.delete(key));
      return next;
    }, { replace: true });
  }

  function setTab(next: 'messages' | 'follow-ups') {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      if (next === 'follow-ups') {
        params.set('tab', 'follow-ups');
      } else {
        params.delete('tab');
      }
      return params;
    }, { replace: true });
  }

  // V15 (AH-FR-36): "Draft a message to them" opens a new message filled from the link. Nothing is saved until the
  // participant saves it here; the params are stripped so a refresh does not reopen it.
  useEffect(() => {
    if (searchParams.get('create') !== 'message') {
      return;
    }
    const fill: Partial<Record<MessageTextField, string>> = {};
    for (const [param, field] of LINK_FILL) {
      const value = searchParams.get(param);
      if (value) {
        fill[field] = value;
      }
    }
    const fromObstacle = Number(searchParams.get('obstacleId'));
    cancelEdit();
    form.fillFrom(fill);
    setReturnToObstacle(Number.isInteger(fromObstacle) && fromObstacle > 0 ? fromObstacle : null);
    setCreateOpen(true);
    stripParams(['create', ...LINK_FILL.map(([param]) => param)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // V48 (FR-48-04): ?edit={id} opens a message to edit (from the drawer or another page), loaded if not on this page.
  const editParam = searchParams.get('edit');
  useEffect(() => {
    if (!editParam || !token) {
      return;
    }
    stripParams(['edit']);
    const id = Number(editParam);
    const loaded = crud.items.find((item) => item.id === id);
    if (loaded) {
      startEdit(loaded);
      return;
    }
    getCommunicationMessage(token, id).then(startEdit).catch(() => crud.setError(tr('That message could not be opened.')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, token]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page, rowsPerPage, sort, list.settledSearch, filterPartnerId, filterStatus, viewMode]);

  useEffect(() => {
    if (!token) {
      return;
    }
    void Promise.all([listPartners(token, 0, 500), listDreams(token), listGoals(token), listTasks(token), listSteps(token)]).then(
      ([partnerPage, dreamData, goalData, taskData, stepData]) => {
        setPartners(partnerPage.content);
        setDreams(dreamData);
        setGoals(goalData);
        setTasks(taskData);
        setSteps(stepData);
      },
    );
  }, [token]);

  async function handleAiDraft() {
    if (!token) {
      return;
    }
    if (!form.values.request.trim()) {
      setAiDraftError(tr('Write what you are asking for first.'));
      return;
    }
    setAiDrafting(true);
    setAiDraftError('');
    try {
      const draft = await draftOutreach(token, {
        partnerId: form.values.partnerId ? Number(form.values.partnerId) : null,
        relatedDreamId: form.values.relatedDreamId ? Number(form.values.relatedDreamId) : null,
        purpose: form.values.purpose,
        request: form.values.request,
      }, currentLanguage());
      if (draft.subject) {
        form.set('subject')(draft.subject);
      }
      form.set('messageBody')(draft.message ?? '');
    } catch (draftError) {
      setAiDraftError(draftError instanceof Error ? tr(draftError.message) : tr('AI help is temporarily unavailable.'));
    } finally {
      setAiDrafting(false);
    }
  }

  const draft = useFormDraft({
    name: 'message', id: crud.editingId, open: createOpen || crud.editingId !== null, values: form.kept, onRestore: form.restoreKept,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    justSent.current = null;
    const success = await crud.save(form.toRequest());
    const sent = justSent.current as MessageSentResult | null;
    if (success && sent) {
      offerSentUndo(sent.message.id, sent);
    }
    if (success) {
      unfinishedId.current = null;
      setDueReload((count) => count + 1);
    }
    if (success && returnToObstacle) {
      // V38.12: back to the obstacle, where the helper now shows the message and can get a follow-up task.
      const obstacleId = returnToObstacle;
      setReturnToObstacle(null);
      form.reset();
      // V121: in a window, the person is still where they were.
      if (!inWindow) navigate(`/obstacles?edit=${obstacleId}`);
      return success;
    }
    if (success) {
      form.clearWriting();
    }
    return success;
  }

  function startEdit(message: CommunicationMessage) {
    crud.startEdit(message.id);
    unfinishedId.current = null;
    editingDraft.current = isOpenDraft(message);
    statusOnOpen.current = message.status;
    form.load(message);
    setReturnToObstacle(null);
  }

  function cancelEdit() {
    crud.cancelEdit();
    if (unfinishedId.current !== null) {
      // Closed after it was saved but not marked as sent: the list shows it as a draft.
      unfinishedId.current = null;
      void crud.reload();
    }
    form.reset();
    setReturnToObstacle(null);
  }

  function openWriting() {
    cancelEdit();
    setCreateOpen(true);
  }

  // Board drag/dropdown move. There is no status PATCH endpoint for messages,
  // so the move sends a full update built from the loaded entity. V106 (FR-106-15): a draft
  // moved to Sent does what "I sent it" does instead, with the same note and Undo.
  async function handleMove(message: CommunicationMessage, nextStatus: CommunicationStatus) {
    if (!token || message.status === nextStatus) {
      return;
    }
    try {
      if (isOpenDraft(message) && nextStatus === 'SENT') {
        offerSentUndo(message.id, await markMessageSent(token, message.id, keptFollowUp(message.followUpDate)));
        setDueReload((count) => count + 1);
      } else {
        await askForTheAnswer(await updateCommunicationMessage(token, message.id, requestFrom(message, nextStatus)));
      }
      await crud.reload();
    } catch (moveError) {
      crud.setError(moveError instanceof Error ? moveError.message : tr('Unable to update message status.'));
    }
  }

  // Shared by the table, the board's cards and the phone cards.
  function renderMessageActions(message: CommunicationMessage) {
    return (
      <>
      <HelpWithThis compact area="item" itemId={message.id} title={message.subject || tr('Message')} />
      <RowActionsMenu
        onEdit={() => startEdit(message)}
        onArchive={() => crud.archive(message.id)}
        onRestore={() => crud.restore(message.id)}
        onDeletePermanently={() => crud.permanentlyDelete(message.id)}
        archived={message.archived}
        label={tr('Message actions')}
        extraActions={[
          ...(!message.archived && (message.status === 'SENT' || message.status === 'FOLLOWED_UP')
            ? [{ label: tr('They answered'), onClick: () => answerAbout(message) }] : []),
          ...(actionIsOpen(message.action) ? [] : [
            { label: tr('Add task'), onClick: () => setActing({ message, kind: 'TASK' }) },
            { label: tr('Add step'), onClick: () => setActing({ message, kind: 'STEP' }) },
          ]),
        ]}
      />
      </>
    );
  }

  const partnerName = (message: CommunicationMessage) =>
    partners.find((partner) => partner.id === message.partnerId)?.name || message.audience || '-';
  const subjectOf = (message: CommunicationMessage) => message.subject || tr('(No subject)');
  const openInDrawer = (message: CommunicationMessage) => drawer.open('message', message.id);

  // Column keys double as the server's sort fields, so they match CommunicationMessage's JPA property names.
  const columns: DataTableColumn<CommunicationMessage>[] = [
    {
      key: 'subject', label: tr('Subject'), sortValue: (message) => message.subject, sx: { fontWeight: 500 },
      render: (message) => <button type="button" className="link-button row-title-link" onClick={() => openInDrawer(message)}>{subjectOf(message)}</button>,
    },
    { key: 'audience', label: tr('To'), sortValue: (message) => message.audience, render: partnerName },
    { key: 'status', label: tr('Status'), sortValue: (message) => message.status, render: (message) => <StatusBadge status={message.status} /> },
    {
      key: 'followUpDate', label: tr('Follow up'), sortValue: (message) => message.followUpDate,
      render: (message) => (message.followUpDate ? showDay(message.followUpDate) : '-'),
    },
    {
      // V38.10: the task or step acting on this message, with its status and progress.
      key: 'nextAction', label: tr('Next action'),
      render: (message) => (
        <>
          {message.action ? <HelperActionSummary action={message.action} /> : '—'}
          <FollowUpHistoryButton followUps={actionsBySource.get(`MESSAGE:${message.id}`) ?? []} sourceName={subjectOf(message)} />
        </>
      ),
    },
    { key: 'actions', label: tr('Action'), className: 'row-actions', render: renderMessageActions },
  ];

  // V15 (AH-FR-05, AH-FR-06): while the form is open, the assistant reads it as typed and a card fills one field.
  const formOpen = createOpen || crud.editingId !== null;
  const formSource: PageFormSource | null = formOpen ? { itemId: crud.editingId, read: form.read, apply: form.apply } : null;
  const formTopic = formOpen ? { area: 'message', itemId: crud.editingId, title: form.values.subject || tr('New message') } : null;

  // V15 (AH-FR-49, AH-FR-65): a follow-up or thank-you opens as a new message to the same partner, to edit and save.
  function openNewMessage(draft: NewMessageDraft) {
    cancelEdit();
    form.fillDraft(draft);
    setCreateOpen(true);
  }

  // V48 (FR-48-13): a follow-up to a helper or partner with no earlier message.
  function openFollowUp(draft: NewFollowUp) {
    cancelEdit();
    const { subject, ...links } = draft;
    form.fillFrom({ ...links, subject });
    setCreateOpen(true);
  }

  // AH-FR-65: progress for the thank-you, from the linked task, else the linked goal.
  const linkedTask = tasks.find((task) => String(task.id) === form.values.relatedTaskId);
  const linkedGoal = goals.find((goal) => String(goal.id) === form.values.relatedGoalId);
  const progressText = linkedTask ? progressLine(linkedTask.title, linkedTask.progressPercent)
    : progressLine(linkedGoal?.title, linkedGoal?.progressPercent);

  // V99 (FR-99-23): with nothing to filter, the explanation and its button come first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !list.hasFilters;

  return (
    // V15 (AH-FR-01): the page assistant on the Communication page.
    <PageAssistantProvider page="COMMUNICATION" form={formSource} current={formTopic}>
    <PageSection
      title={tr('Requests')}
      subtitle={tr('Prepare support requests and follow-up messages.')}
      // V98 (FR-98-05, FR-98-26): Get help and Follow-ups due sit in the heading; on a phone the button is the +.
      phoneCompact
      createAction={{ label: tr('Write a message'), onClick: openWriting }}
      titleActions={<PageHelpButton />}
      actions={<JourneyActions token={token} reloadKey={dueReload} />}
    >
      <CrudModalForm
        creating={createOpen}
        onCreatingChange={setCreateOpen}
        editing={crud.editingId !== null}
        createLabel={tr('Save message')}
        createTitle={tr('Write a message')}
        editTitle={tr('Edit message')}
        hideTrigger
        form={crud.form}
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
        draft={draft}
      >
        <MessageFormFields
          key={crud.editingId ?? 'new'}
          form={form} token={token} editingId={crud.editingId} partners={partners} dreams={dreams} goals={goals} tasks={tasks}
          progressText={progressText} strongerOpen={strongerOpen} onStrongerChange={setStrongerOpen}
          onNewMessage={openNewMessage} aiDraftError={aiDraftError}
          helpers={(
            <>
              <Button type="button" variant="secondary" onClick={form.regenerate}>{tr('Generate message')}</Button>
              {/* AI-NFR-02: no AI controls while AI is off. */}
              <WhenAiOn token={token}>
                <Button type="button" variant="secondary" disabled={aiDrafting} onClick={() => void handleAiDraft()}>
                  {aiDrafting ? tr('The assistant is thinking…') : tr('Draft with AI')}
                </Button>
              </WhenAiOn>
            </>
          )}
        />
      </CrudModalForm>
      <Tabs value={tab} onChange={(_event, next: 'messages' | 'follow-ups') => setTab(next)} aria-label={tr('Requests')} sx={{ mb: 2 }}>
        <Tab value="messages" label={tr('Messages')} />
        <Tab value="follow-ups" label={tr('Follow-ups due')} />
      </Tabs>
      {tab === 'follow-ups' && token && (
        <FollowUpsDueTab token={token} reloadKey={dueReload} onOpenRecord={drawer.open}
          onOpenMessage={(message) => { void crud.reload(); startEdit(message); }}
          onWriteNew={openFollowUp} onChanged={() => setDueReload((count) => count + 1)} />
      )}
      {tab === 'messages' && (
      <>
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <ListToolbar list={list} entityLabel="messages" results={crud.loading ? undefined : totalRows} emptyList={nothingYet}
        archived={{ shown: crud.showArchived, toggle: crud.toggleShowArchived }}
        filters={[
          { key: 'partnerId', label: tr('Person'), kind: 'choice', options: optionsFromEntities(partners, (partner) => partner.name) },
          { key: 'status', label: tr('Status'), kind: 'choice', options: optionsFromLabels(communicationStatusLabels) },
        ]}
        view={(
          <>
            <ViewToggle value={viewMode} onChange={setViewMode} label={tr('Message view')} />
            <HelpWithThis area="list" label={tr('your messages')} />
          </>
        )}
      />
      {viewMode === 'board' && !nothingYet && (
        <>
        <BoardCapNote shown={crud.items.length} total={totalRows} />
        <StatusBoard
          boardKey="messages"
          items={crud.items}
          columns={Object.entries(communicationStatusLabels).map(([value, label]) => ({ value: value as CommunicationStatus, label }))}
          statusOf={(message) => message.status}
          entityLabel="messages"
          onMove={(message, nextStatus) => handleMove(message, nextStatus)}
          renderCard={(message) => (
            <>
              <strong>{subjectOf(message)}</strong>
              <p>
                {message.audience || tr('No audience')}
                {message.followUpDate ? ` · ${tr('Follow up {date}', { date: message.followUpDate })}` : ''}
              </p>
              {message.action && <HelperActionSummary action={message.action} />}
            </>
          )}
          cardActions={renderMessageActions}
        />
        </>
      )}
      {(viewMode === 'list' || nothingYet) && (
      <Card>
        <CardContent>
        <DataTable
          rows={crud.items}
          columns={columns}
          // V48 (FR-48-17): an empty list says where messages come from, with the button.
          emptyMessage={list.hasFilters ? tr('No messages match these filters.') : tr('No messages yet. Messages start from a person or a resource: Write a message.')}
          emptyAction={list.hasFilters ? undefined : <Button type="button" variant="secondary" onClick={openWriting}>{tr('Write a message')}</Button>}
          rowClassName={(message) => (message.archived ? 'row-archived' : '')}
          // V48 (FR-48-18): a card per message on a phone.
          mobileCard={(message) => (
            // V98 (FR-98-27): the phone card of V86.
            <PhoneCard title={subjectOf(message)} onOpen={() => openInDrawer(message)} menu={renderMessageActions(message)}
              status={<StatusBadge status={message.status} />}
              meta={message.followUpDate && tr('Follow up {date}', { date: showDay(message.followUpDate) })}
              path={tr('To {name}', { name: partnerName(message) })}>
              {message.action && <div className="support-card__next"><HelperActionSummary action={message.action} /></div>}
            </PhoneCard>
          )}
          address={list.table}
          serverPaging={{
            page, rowsPerPage, totalRows,
            onPageChange: list.table.onPage,
            onRowsPerPageChange: (nextRowsPerPage) => { setRowsPerPage(nextRowsPerPage); list.table.onPage(0); },
            // The address keeps the sorting, and its change loads the list again.
            onSortChange: () => undefined,
          }}
          selection={{
            selectedIds,
            onChange: setSelectedIds,
            rowLabel: (message) => message.subject || 'message',
            actions: (
              <BulkArchiveAction
                selectedIds={selectedIds}
                onSelectionChange={setSelectedIds}
                items={crud.items}
                entityLabel={tr('messages')} singularLabel={tr('message')}
                onArchive={crud.archiveMany}
                onRestore={crud.restoreMany}
                onDeletePermanently={crud.permanentlyDeleteMany}
              />
            ),
          }}
        />
        </CardContent>
      </Card>
      )}
      {/* V98 (FR-98-05): under the list, so that the list starts high on the page. */}
      {token && <DraftPriorityCard token={token} />}
      {token && <PitchCoachCard token={token} />}
      </>
      )}
      {drawer.drawer}
      {answering.dialog}
      {acting && token && (
        <ActionDialog
          heading={tr('Take action on {subject}', { subject: subjectOf(acting.message) })}
          kind={acting.kind}
          initialTitle={messageActionTitle(acting.message, partners)}
          initialDate={followUpDueDate(acting.message.followUpDate)}
          allowChecklist
          defaultOwner={user?.fullName ?? ''}
          places={{
            goals, steps,
            defaultStepId: tasks.find((task) => task.id === acting.message.relatedTaskId)?.stepId ?? null,
            defaultGoalId: acting.message.relatedGoalId ?? null,
          }}
          stepHint={tr('A step of its own. If the message is about a task in that goal, it goes just before that task\'s step.')}
          followText={tr('The message status follows it: when it is completed, a Draft becomes Sent and a Sent message becomes Followed Up.')}
          onClose={() => setActing(null)}
          submit={async (request) => {
            await convert({ ...request, sourceType: 'MESSAGE', sourceId: acting.message.id }, subjectOf(acting.message));
            setActing(null);
          }}
        />
      )}
    </PageSection>
    </PageAssistantProvider>
  );
}

const isOpenDraft = (message: CommunicationMessage) => message.status === 'DRAFT' && !message.archived;

/** A follow-up date chosen earlier stays, unless it has passed; without one the server sets its usual date. */
function keptFollowUp(date?: string | null): string | undefined {
  return date && date >= localDateIso() ? date : undefined;
}

/** V38.10: a first title for a message's action: send a draft, follow up a sent one. */
function messageActionTitle(message: CommunicationMessage, partners: Partner[]): string {
  const partner = partners.find((item) => item.id === message.partnerId)?.name;
  const what = message.subject ? `"${message.subject}"` : tr('the message');
  if (message.status === 'DRAFT') {
    return partner ? tr('Send {what} to {partner}', { what, partner }) : tr('Send {what}', { what });
  }
  return partner ? tr('Follow up {what} with {partner}', { what, partner }) : tr('Follow up {what}', { what });
}
