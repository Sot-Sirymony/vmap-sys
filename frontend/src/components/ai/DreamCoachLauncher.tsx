import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { X } from 'lucide-react';
import { CoachIcon } from '../common/concept-icons';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import Fab from '@mui/material/Fab';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { deleteAiConversation, getAiStatus } from '../../api/aiApi';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import type { AiStatus } from '../../types/vision';
import { AiConsentCard } from '../common/AiConsentCard';
import { Button } from '../common/Button';
import { AiStatusNotice } from './AiStatusNotice';
import { listPlanBatches } from '../../api/planBatchApi';
import { isActive, progressOf, putBatch, useFollowBatches, useRunningBatch } from './assistant/batch/planBatchStore';
import { useWorkWithPlan } from './assistant/workWithPlan';
import { DreamCoachChat } from './DreamCoachChat';
import { assistantPageFor, focusFor, quickActionsFor } from './aiFocus';
import { focusFields, useAssistantFocus, useAssistantOpenRequests } from './assistant/assistantBridge';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V9 (AI-FR-01, AI-FR-02): the Dream Coach on every screen. The button opens a
 * side panel that knows the page, dream or module on screen and offers three
 * quick questions for it. The conversation carries on as the participant moves
 * between pages. It also opens over a form dialog, so a reply can be copied
 * into the form. Hidden while AI is switched off for everyone.
 */
export function DreamCoachLauncher() {
  const { token } = useAuth();
  const { pathname } = useLocation();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  // V84 (FR-84-19 to FR-84-23): a page with its own assistant hands it to this one while tools are on.
  const pageFocus = useAssistantFocus();
  const openRequests = useAssistantOpenRequests();

  useEffect(() => {
    if (openRequests > 0) {
      setOpen(true);
    }
  }, [openRequests]);

  useEffect(() => {
    if (!token) {
      return;
    }
    getAiStatus(token).then(setStatus).catch(() => setStatus(null));
  }, [token, open]);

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
    if (!token || conversationId === null || !window.confirm(tr('Delete this conversation? This cannot be undone.'))) {
      return;
    }
    try {
      await deleteAiConversation(token, conversationId);
    } finally {
      setConversationId(null);
    }
  }

  // V11 Phase 7 (PB-FR-50): the Plan page and Build my plan have the plan assistant instead, so only one assistant is on screen.
  // V15 (AH-FR-11): the same on the five pages that have the page assistant.
  // V84 (D-84-6): with tools on, those pages hand over to this one Assistant; Build my plan keeps its own (FR-84-19).
  const workWithPlan = useWorkWithPlan();
  const planAssistantPage = pathname === '/plan' || /^\/dreams\/\d+\/build/.test(pathname) || assistantPageFor(pathname) !== null;
  const handedOver = status?.assistantTools === true && pageFocus !== null;
  if (!token || !status || status.reason === 'OFF' || pathname.startsWith('/dream-coach') || (planAssistantPage && !handedOver)) {
    return null;
  }

  // V83 (FR-83-21): with tools on, the Dream Coach is the Assistant.
  const withPlan = status.assistantTools === true && workWithPlan;
  const saved = running ? progressOf(running).percent : null;
  const buttonName = withPlan ? tr('Open the assistant') : tr('Open the Dream Coach');
  const name = withPlan ? tr('Assistant') : tr('Dream Coach');

  return (
    <>
      <Fab
        color="primary"
        className="dream-coach-fab"
        aria-label={saved === null ? buttonName : `${buttonName}. ${tr('{percent}% saved', { percent: saved })}`}
        onClick={() => setOpen(true)}
        // Above dialogs, so the coach can be opened while a form is open: ask, copy a reply, paste it into the form.
        sx={{ position: 'fixed', right: { xs: 16, md: 24 }, bottom: { xs: 88, md: 24 }, zIndex: (theme) => theme.zIndex.modal + 1 }}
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
        onClose={() => setOpen(false)}
        // Over any open form dialog; while open it takes the keyboard focus, and closing it returns to the form untouched.
        sx={{ zIndex: (theme) => theme.zIndex.modal + 2 }}
        slotProps={{ paper: { sx: { width: { xs: '100%', sm: 420 }, p: 2 }, 'aria-label': name } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="h6" component="h2">{name}</Typography>
          <IconButton aria-label={tr('Close')} onClick={() => setOpen(false)}><X size={ICON_SIZE.nav} /></IconButton>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => setConversationId(null)}>{tr('New conversation')}</Button>
          {conversationId !== null && (
            <Button variant="secondary" onClick={() => void handleClear()}>{tr('Clear this chat')}</Button>
          )}
          <Link component={RouterLink} to="/dream-coach" onClick={() => setOpen(false)} variant="body2">{tr('All conversations')}</Link>
        </Box>
        {status.reason === 'NO_CONSENT' && <AiConsentCard token={token} onChange={setStatus} />}
        <AiStatusNotice status={status} />
        <Box sx={{ mt: 1 }}>
          <DreamCoachChat
            token={token}
            status={status}
            onStatusChange={setStatus}
            conversationId={conversationId}
            onConversationChange={setConversationId}
            focus={handedOver ? () => ({ ...focusFor(pathname), ...focusFields(pageFocus) }) : focusFor(pathname)}
            quickActions={quickActionsFor(pathname)}
            onNewConversation={() => setConversationId(null)}
            onFill={handedOver ? (fill) => pageFocus?.form.current?.apply(fill.field, fill.value) : undefined}
          />
        </Box>
      </Drawer>
    </>
  );
}
