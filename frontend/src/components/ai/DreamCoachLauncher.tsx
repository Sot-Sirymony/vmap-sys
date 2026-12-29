import { Suspense, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { History, Maximize2, Minimize2, Plus, Trash2, X } from 'lucide-react';
import { CoachIcon } from '../common/concept-icons';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import Fab from '@mui/material/Fab';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { deleteAiConversation } from '../../api/aiApi';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { lazyPart } from '../common/lazyPart';
import { Loading } from '../common/Loading';
import { draftKey, readDraft, removeDraft, writeDraft } from '../../utils/sessionDrafts';
import { useAiState, useUserKey } from './aiState';
import { AiStatusNotice } from './AiStatusNotice';
import { listPlanBatches } from '../../api/planBatchApi';
import { isActive, progressOf, putBatch, useFollowBatches, useRunningBatch } from './assistant/batch/planBatchStore';
import { LazyDreamCoachChat } from './LazyDreamCoachChat';
import { assistantPageFor, focusFor, quickActionsFor } from './aiFocus';
import { focusFields, useAssistantFocus, useAssistantOpenRequests } from './assistant/assistantBridge';
import { ASSISTANT_SETTINGS_PATH } from './assistant/assistantPaths';
import { useKeyboardSpace, useWidePanel } from './chat/panelChoices';
import { ICON_SIZE } from '../../design/sizes';
import './chat/assistant-panel.css';

const ConversationHistory = lazyPart(() => import('./chat/ConversationHistory').then((module) => ({ default: module.ConversationHistory })));

/** V132 (FR-132-04): takes the focus on a touch screen, so the keyboard does not cover the reply, and when the box cannot be used. */
function PanelTitle({ name, takesFocus }: Readonly<{ name: string; takesFocus: boolean }>) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (takesFocus) title.current?.focus();
  }, [takesFocus]);
  return <Typography variant="h6" component="h2" tabIndex={-1} ref={title}>{name}</Typography>;
}

/**
 * V9 (AI-FR-01, AI-FR-02): the assistant on every screen. The button opens a
 * side panel that knows the page, dream or module on screen and offers three
 * quick questions for it. The conversation carries on as the participant moves
 * between pages. It also opens over a form dialog, so a reply can be copied
 * into the form. Hidden while AI is switched off for everyone.
 * V132 (WP1, WP7): a floating panel that can be widened, with the saved
 * conversations inside it; the open one is remembered for this tab.
 */
export function DreamCoachLauncher() {
  const { token } = useAuth();
  const { pathname, hash } = useLocation();
  const aiState = useAiState(token);
  const { status, setStatus, refresh } = aiState;
  const [clearing, setClearing] = useState(false);
  const [open, setOpen] = useState(false);
  // FR-132-32: only the number is kept, for this tab, and it goes on sign-out with the drafts.
  const openKey = draftKey(useUserKey(), 'assistant-conversation');
  const [conversationId, setConversationId] = useState<number | null>(() => readDraft<number>(openKey));
  // Another round for each conversation the person opens or starts, so nothing of the last one stays.
  const [round, setRound] = useState(0);
  const roundRef = useRef(0);
  const [history, setHistory] = useState(false);
  const [wide, setWide] = useWidePanel();
  const phone = useMediaQuery('(max-width: 599.95px)');
  const coarse = useMediaQuery('(pointer: coarse)');
  const historyButton = useRef<HTMLButtonElement>(null);
  useKeyboardSpace(open && phone);
  // V84 (FR-84-19 to FR-84-23): a page with its own assistant hands it to this one while tools are on.
  const pageFocus = useAssistantFocus();
  const openRequests = useAssistantOpenRequests();

  useEffect(() => {
    if (openRequests > 0) {
      setOpen(true);
    }
  }, [openRequests]);

  useEffect(() => {
    if (open) {
      void refresh();
    }
  }, [refresh, open]);

  useEffect(() => {
    // The panel would cover the page its own Permissions link leads to.
    if (pathname + hash === ASSISTANT_SETTINGS_PATH) {
      setOpen(false);
    }
  }, [pathname, hash]);

  function keep(id: number | null, fresh = false) {
    setConversationId(id);
    if (id === null) {
      removeDraft(openKey);
    } else {
      writeDraft(openKey, id);
    }
    if (fresh) {
      roundRef.current += 1;
      setRound(roundRef.current);
    }
  }

  function show(id: number | null) {
    setHistory(false);
    keep(id, true);
  }

  function closeHistory() {
    setHistory(false);
    historyButton.current?.focus();
  }

  /** FR-132-04: Esc steps back from the list first; a press beside the panel closes it. */
  function handleClose(_event: object, reason: 'backdropClick' | 'escapeKeyDown') {
    if (reason === 'escapeKeyDown' && history) {
      closeHistory();
    } else {
      setOpen(false);
    }
  }

  // V90 (FR-90-27): a batch goes on without the page that started it; the button shows how far it is.
  const running = useRunningBatch();
  const followToken = status?.assistantTools === true ? token : null;
  useFollowBatches(followToken);
  useEffect(() => {
    if (followToken) {
      listPlanBatches(followToken).then((all) => all.filter(isActive).forEach(putBatch)).catch(() => undefined);
    }
  }, [followToken]);

  async function handleClear() {
    if (token && conversationId !== null) {
      await deleteAiConversation(token, conversationId);
      show(null);
    }
  }

  // V11 Phase 7 (PB-FR-50): the Plan page and Build my plan have the plan assistant instead, so only one assistant is on screen.
  // V15 (AH-FR-11): the same on the five pages that have the page assistant.
  // V84 (D-84-6): with tools on, those pages hand over to this one Assistant; Build my plan keeps its own (FR-84-19).
  const planAssistantPage = pathname === '/plan' || /^\/dreams\/\d+\/build/.test(pathname) || assistantPageFor(pathname) !== null;
  const handedOver = status?.assistantTools === true && pageFocus !== null;
  if (!token || !status || status.reason === 'OFF' || pathname.startsWith('/dream-coach') || (planAssistantPage && !handedOver)) {
    return null;
  }

  const saved = running ? progressOf(running).percent : null;
  const buttonName = tr('Open the assistant');
  // V113 (FR-113-16): one name, with or without the plan.
  const name = tr('Assistant');

  return (
    <>
      <Fab
        color="primary"
        className="dream-coach-fab"
        aria-label={saved === null ? buttonName : `${buttonName}. ${tr('{percent}% saved', { percent: saved })}`}
        onClick={() => setOpen(true)}
        // Above dialogs, so the coach can be opened while a form is open: ask, copy a reply, paste it into the form.
        sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      >
        <CoachIcon size={ICON_SIZE.bar} />
        {saved !== null && (
          <CircularProgress
            aria-hidden="true"
            variant="determinate"
            value={Math.max(4, saved)}
            size="100%"
            thickness={3}
            color="inherit"
            sx={{ position: 'absolute', inset: 0 }}
          />
        )}
      </Fab>
      <Drawer
        anchor="right"
        open={open}
        onClose={handleClose}
        // Over any open form dialog; while open it takes the keyboard focus, and closing it returns to the form untouched.
        sx={{ zIndex: (theme) => theme.zIndex.modal + 2 }}
        slotProps={{
          backdrop: { className: 'assistant-backdrop' },
          paper: { className: wide ? 'assistant-panel assistant-panel--wide' : 'assistant-panel', 'aria-label': name },
        }}
      >
        <div className="assistant-panel-head">
          <div className="assistant-panel-title">
            <span className="ai-mark" aria-hidden="true"><CoachIcon size={ICON_SIZE.nav} /></span>
            <PanelTitle name={name} takesFocus={coarse || !status.available} />
            {!phone && (
              <IconButton aria-label={wide ? tr('Collapse') : tr('Expand')} title={wide ? tr('Collapse') : tr('Expand')} onClick={() => setWide(!wide)}>
                {wide ? <Minimize2 size={ICON_SIZE.nav} /> : <Maximize2 size={ICON_SIZE.nav} />}
              </IconButton>
            )}
            <IconButton aria-label={tr('Close')} onClick={() => setOpen(false)}><X size={ICON_SIZE.nav} /></IconButton>
          </div>
          <div className="assistant-panel-tools">
            <Button variant="text" onClick={() => show(null)} startIcon={<Plus size={ICON_SIZE.control} aria-hidden="true" />}>{tr('New conversation')}</Button>
            <Button variant="text" ref={historyButton} aria-expanded={history} onClick={() => setHistory(!history)}
              startIcon={<History size={ICON_SIZE.control} aria-hidden="true" />}>{tr('All conversations')}</Button>
            {conversationId !== null && !history && (
              <Button variant="text" onClick={() => setClearing(true)} startIcon={<Trash2 size={ICON_SIZE.control} aria-hidden="true" />}>{tr('Clear this chat')}</Button>
            )}
          </div>
        </div>
        {history && (
          <Suspense fallback={<Loading />}>
            <ConversationHistory token={token} activeId={conversationId} onOpen={show} onBack={closeHistory} onLeave={() => setOpen(false)}
              onDeleted={(id) => id === conversationId && keep(null, true)} />
          </Suspense>
        )}
        {/* The chat stays mounted behind the list, so a reply that is being written goes on. */}
        <div className="assistant-panel-chat" hidden={history}>
          <LazyDreamCoachChat
            key={round}
            layout="panel"
            autoFocus={!coarse}
            notice={<AiStatusNotice token={token} state={aiState} />}
            token={token}
            status={status}
            onStatusChange={setStatus}
            conversationId={conversationId}
            // A reply that ends after another conversation was opened does not bring the old one back.
            onConversationChange={(id) => round === roundRef.current && keep(id)}
            onGone={() => show(null)}
            focus={handedOver ? () => ({ ...focusFor(pathname), ...focusFields(pageFocus) }) : focusFor(pathname)}
            quickActions={quickActionsFor(pathname)}
            onNewConversation={() => show(null)}
            onFill={handedOver ? (fill) => pageFocus?.form.current?.apply(fill.field, fill.value) : undefined}
          />
        </div>
      </Drawer>
      {clearing && (
        <ConfirmDialog above danger title={tr('Delete this conversation?')} confirmLabel={tr('Delete conversation')} busyLabel={tr('Deleting…')}
          message={tr('This conversation with the assistant will be deleted. This cannot be undone. Your plan is not affected.')}
          onConfirm={handleClear} onClose={() => setClearing(false)} />
      )}
    </>
  );
}
