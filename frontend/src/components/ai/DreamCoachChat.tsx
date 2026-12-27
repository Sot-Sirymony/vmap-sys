import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { getAiConversation, getAiStatus, rateAiMessage, streamAiMessage } from '../../api/aiApi';
import { approveAllAssistantChanges, approveAssistantChange, declineAssistantChange } from '../../api/assistantApi';
import { undoConnectorChange } from '../../api/connectorApi';
import type {
  AssistantApproval, AssistantApprovalResult, AssistantChangeDone, AssistantFill, AssistantToolLine, AssistantTurn,
} from '../../types/assistant';
import { PlanBatchCard } from './assistant/batch/PlanBatchCard';
import { AssistantExtras, AssistantIntro, LinkedText, LiveToolLine } from './assistant/AssistantParts';
import { WorkWithPlanSwitch } from './assistant/WorkWithPlanSwitch';
import { useWorkWithPlan } from './assistant/workWithPlan';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { PlanBatch } from '../../types/planBatch';
import type { AiChatTurn, AiFocus, AiMessage, AiStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { draftKey, readDraft, removeDraft, writeDraft } from '../../utils/sessionDrafts';
import { AiFailed, AiLeftLine } from './AiStateLine';
import { aiFailureText, useAfterAiRequest, useUserKey } from './aiState';
import { basedOn } from './aiFocus';
import { ICON_SIZE } from '../../design/sizes';

const PENDING_ID = -1;
const STREAMING_ID = -2;
/** The backend sends Claude only the most recent 20 messages; past that, a new chat costs less and loses little. */
export const LONG_CHAT_MESSAGES = 20;

type Props = {
  token: string;
  status: AiStatus;
  onStatusChange: (status: AiStatus) => void;
  conversationId: number | null;
  onConversationChange: (id: number) => void;
  onSent?: (turn: AiChatTurn) => void;
  /** What is on screen. V15: a function is read when a message is sent, so the page assistant sends the form as it is then. */
  focus: AiFocus | (() => AiFocus);
  // Off for the weekly review, which always works with the plan.
  toolsSwitch?: boolean;
  quickActions: string[];
  /** Starts a fresh conversation; offered when this one gets long. */
  onNewConversation?: () => void;
  /** V84 (FR-84-14, FR-84-21): the assistant filled in a field of the form on screen. */
  onFill?: (fill: AssistantFill) => void;
  /** V113 (FR-113-19): in Build my plan, the AI requests the draft has used, and its limit. */
  draft?: { used: number; limit: number } | null;
};

/** V84 (FR-84-07): the assistant's part of each reply, by reply id, as the conversation came back from the server. */
export function extrasFrom(assistant: Record<string, AssistantTurn> | null | undefined): Record<number, AssistantTurn> {
  const extras: Record<number, AssistantTurn> = {};
  Object.entries(assistant ?? {}).forEach(([id, turn]) => {
    // Fills were made when the reply came; a reload does not fill the form again.
    extras[Number(id)] = { ...turn, fills: [] };
  });
  return extras;
}

/**
 * V9 (AI-FR-01 to AI-FR-06, AI-NFR-01): one conversation with the assistant. The
 * reply streams in as it is written; when it is done, the saved text replaces
 * it. Replies are labelled AI suggestions with the records they used, can be
 * copied, and can be rated.
 */
export function DreamCoachChat({
  token, status, onStatusChange, conversationId, onConversationChange, onSent, focus, quickActions, onNewConversation, onFill,
  toolsSwitch = true, draft: planDraft,
}: Props) {
  const { language } = useI18n();
  const [messages, setMessages] = useState<AiMessage[]>([]);
  // V113 (FR-113-09): what was typed stays when the panel closes, until it is sent, cleared or the person signs out.
  const storedKey = draftKey(useUserKey(), 'assistant-message');
  const [draft, setDraft] = useState(() => readDraft<string>(storedKey) ?? '');
  const typed = useRef(draft);
  const afterRequest = useAfterAiRequest();
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryable, setRetryable] = useState(false);
  const [loads, setLoads] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  // V83: what the assistant did under each reply, by reply id; and the line shown while it looks something up.
  const [extras, setExtras] = useState<Record<number, AssistantTurn>>({});
  const [liveLine, setLiveLine] = useState<AssistantToolLine | null>(null);
  const stopRef = useRef<AbortController | null>(null);
  const workWithPlan = useWorkWithPlan();
  const hasTools = status.assistantTools === true;
  // The person's "Work with my plan" switch: off, this message goes to the coach without tools.
  const assistant = hasTools && (!toolsSwitch || workWithPlan);
  // The conversation this component just created; no need to reload it.
  const createdHere = useRef<number | null>(null);
  // V90 (FR-90-25): the end message of a batch, waiting to be read from the server.
  const [awaited, setAwaited] = useState<number | null>(null);
  const handleSummary = useCallback((messageId: number) => setAwaited(messageId), []);

  function type(text: string) {
    typed.current = text;
    setDraft(text);
    if (text) {
      writeDraft(storedKey, text);
    } else {
      removeDraft(storedKey);
    }
  }

  useEffect(() => {
    setError('');
    setLoadFailed(false);
    if (conversationId === null) {
      setMessages([]);
      setExtras({});
      return;
    }
    if (conversationId === createdHere.current) {
      return;
    }
    getAiConversation(token, conversationId)
      .then((conversation) => {
        setMessages(conversation.messages ?? []);
        setExtras(extrasFrom(conversation.assistant));
      })
      .catch((loadError: unknown) => {
        setLoadFailed(true);
        setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to open this conversation.'));
      });
  }, [token, conversationId, loads]);

  useEffect(() => {
    if (awaited === null || sending || conversationId === null || messages.length === 0) {
      return;
    }
    setAwaited(null);
    if (messages.some((message) => message.id === awaited)) {
      return;
    }
    // The conversation again, with the message the assistant wrote when the batch ended.
    getAiConversation(token, conversationId)
      .then((conversation) => {
        setMessages(conversation.messages ?? []);
        setExtras((current) => ({ ...current, ...extrasFrom(conversation.assistant) }));
      })
      .catch(() => undefined);
  }, [token, conversationId, awaited, sending, messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) {
      return;
    }
    setSending(true);
    setError('');
    setLoadFailed(false);
    setRetryable(false);
    // The kept text goes only once the message has arrived.
    writeDraft(storedKey, message);
    typed.current = '';
    setDraft('');
    const now = new Date().toISOString();
    setMessages((current) => [
      ...current,
      { id: PENDING_ID, role: 'USER', content: message, createdAt: now },
      { id: STREAMING_ID, role: 'ASSISTANT', content: '', createdAt: now },
    ]);
    const stop = new AbortController();
    stopRef.current = stop;
    const streamed: AssistantTurn = { toolCalls: [], approvals: [], changes: [], stoppedAtLimit: false, needsPermission: null, links: {} };
    try {
      const turn = await streamAiMessage(token, conversationId, message, language, withSwitch(typeof focus === 'function' ? focus() : focus), (piece) => {
        setLiveLine(null);
        setMessages((current) => current.map((item) => (item.id === STREAMING_ID ? { ...item, content: item.content + piece } : item)));
      }, (event, payload) => {
        if (event === 'tool') {
          setLiveLine(payload as AssistantToolLine);
        } else if (event === 'field') {
          onFill?.(payload as AssistantFill);
        } else if (event === 'approval') {
          streamed.approvals.push(payload as AssistantApproval);
          setExtras((current) => ({ ...current, [STREAMING_ID]: { ...streamed } }));
        } else if (event === 'batch') {
          streamed.batch = payload as PlanBatch;
          setExtras((current) => ({ ...current, [STREAMING_ID]: { ...streamed } }));
        }
      }, stop.signal);
      setMessages((current) => [...current.filter((item) => item.id >= 0), turn.participantMessage, turn.reply]);
      setExtras((current) => {
        const next = { ...current };
        delete next[STREAMING_ID];
        return turn.assistant ? { ...next, [turn.reply.id]: turn.assistant } : next;
      });
      if (!typed.current) {
        removeDraft(storedKey);
      }
      if (turn.conversationId !== conversationId) {
        createdHere.current = turn.conversationId;
        onConversationChange(turn.conversationId);
      }
      onSent?.(turn);
      onStatusChange({ ...status, messagesLeftToday: Math.max(0, status.messagesLeftToday - 1) });
    } catch (sendError) {
      setMessages((current) => current.filter((item) => item.id >= 0));
      setExtras((current) => {
        const next = { ...current };
        delete next[STREAMING_ID];
        return next;
      });
      type(typed.current.trim() ? `${message}\n${typed.current}` : message);
      if (stop.signal.aborted) {
        setError(tr('Stopped. Nothing was changed.'));
      } else {
        setRetryable(true);
        setError(aiFailureText(sendError));
        getAiStatus(token).then(onStatusChange).catch(() => undefined);
      }
    } finally {
      stopRef.current = null;
      setLiveLine(null);
      setSending(false);
      afterRequest();
    }
  }

  /** FR-83-09: after an answer, the card goes, the change shows, and the reply carries on once every card is answered. */
  function applyResult(replyId: number, result: AssistantApprovalResult) {
    setExtras((current) => {
      const turn = current[replyId];
      if (!turn) {
        return current;
      }
      const changes = result.change ? [...turn.changes, result.change] : turn.changes;
      const next = { ...current, [replyId]: { ...turn, approvals: turn.approvals.filter((item) => item.callId !== result.callId), changes } };
      return next;
    });
    showTurn(result.turn);
    if (result.message && result.status !== 'APPROVED' && result.status !== 'DECLINED') {
      setError(tr(result.message));
    }
  }

  /** The assistant's next reply after the cards were answered; its fills go to the form (FR-84-14). */
  function showTurn(turn: AiChatTurn | null) {
    if (!turn) {
      return;
    }
    const { reply, assistant: replyTurn } = turn;
    if (replyTurn) {
      setExtras((current) => ({ ...current, [reply.id]: replyTurn }));
      (replyTurn.fills ?? []).forEach((fill) => onFill?.(fill));
    }
    setMessages((current) => [...current, reply]);
  }

  /** V84 (FR-84-10): approves the cards in order; the server stops at the first that fails. */
  async function handleApproveAll(replyId: number, approvals: AssistantApproval[]) {
    if (conversationId === null) {
      return;
    }
    const answer = await approveAllAssistantChanges(token, conversationId, approvals.map((approval) => approval.callId), language);
    answer.results.forEach((result) => applyResult(replyId, { ...result, turn: null }));
    showTurn(answer.turn);
  }

  async function handleApprove(replyId: number, approval: AssistantApproval) {
    if (conversationId === null) {
      return;
    }
    applyResult(replyId, await approveAssistantChange(token, conversationId, approval.callId, language));
  }

  async function handleDecline(replyId: number, approval: AssistantApproval, reason: string) {
    if (conversationId === null) {
      return;
    }
    applyResult(replyId, await declineAssistantChange(token, conversationId, approval.callId, reason, language));
  }

  async function handleUndo(change: AssistantChangeDone) {
    if (change.changeId !== null) {
      await undoConnectorChange(token, change.changeId);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send(draft);
    }
  }

  async function handleRate(message: AiMessage, rating: number, comment?: string) {
    try {
      const next = message.rating === rating && !comment ? 0 : rating;
      const saved = comment ? await rateAiMessage(token, message.id, next, comment) : await rateAiMessage(token, message.id, next);
      setMessages((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    } catch (rateError) {
      setError(rateError instanceof Error ? tr(rateError.message) : tr('Unable to save this.'));
    }
  }

  const canSend = status.available && !(planDraft && planDraft.used >= planDraft.limit);

  /** The switch is sent only where it shows, so the server keeps its own choice everywhere else. */
  function withSwitch(base: AiFocus): AiFocus {
    return hasTools && toolsSwitch ? { ...base, useTools: workWithPlan } : base;
  }

  return (
    <Stack spacing={1.5}>
      {hasTools && toolsSwitch && <WorkWithPlanSwitch disabled={sending} />}
      {assistant && <AssistantIntro />}
      <Box aria-live="polite" sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {messages.length === 0 && (
          <Box>
            <Typography variant="body1" sx={{ mb: 1 }}>{tr('What would you like to work on?')}</Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {quickActions.map((action) => (
                <Chip key={action} label={action} onClick={canSend ? () => void send(action) : undefined} disabled={!canSend} />
              ))}
            </Box>
          </Box>
        )}
        {messages.map((message) => {
          const turn = extras[message.id];
          return (
            <Box key={message.id} sx={{ display: 'flex', flexDirection: 'column' }}>
              <MessageBubble
                message={message}
                links={turn?.links ?? {}}
                usedTools={(turn?.toolCalls.length ?? 0) > 0 || (turn?.changes.length ?? 0) > 0 || Boolean(turn?.batch)}
                onRate={(rating, comment) => void handleRate(message, rating, comment)}
              />
              {turn && (
                <Box sx={{ alignSelf: 'flex-start', maxWidth: '88%', width: '100%' }}>
                  <AssistantExtras
                    turn={turn}
                    onApprove={(approval) => handleApprove(message.id, approval)}
                    onDecline={(approval, reason) => handleDecline(message.id, approval, reason)}
                    onUndo={handleUndo}
                    onApproveAll={(approvals) => handleApproveAll(message.id, approvals)}
                  />
                  {turn.batch && (
                    <Box sx={{ mt: 1 }}>
                      <PlanBatchCard
                        token={token}
                        batch={turn.batch}
                        onFix={canSend ? (text) => void send(text) : undefined}
                        busyChat={sending}
                        onSummary={handleSummary}
                      />
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          );
        })}
        {sending && assistant && <LiveToolLine line={liveLine} />}
        <div ref={endRef} />
      </Box>
      {error && loadFailed && <AiFailed message={error} onRetry={() => setLoads((current) => current + 1)} />}
      {/* V113 (FR-113-14): once AI cannot be used, the page's own sentence says why. */}
      {error && !loadFailed && (canSend || !retryable) && (
        <AiFailed message={error} onRetry={retryable && draft.trim() ? () => void send(draft) : undefined} busy={sending} />
      )}
      {onNewConversation && !sending && messages.filter((item) => item.id > 0).length >= LONG_CHAT_MESSAGES && (
        <Alert
          severity="info"
          action={<Button variant="secondary" onClick={onNewConversation}>{tr('New conversation')}</Button>}
        >
          {tr('This conversation is getting long. The assistant only reads the most recent part, and long chats cost more. A new conversation is a fresh start.')}
        </Alert>
      )}
      {messages.length > 0 && canSend && !sending && (
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {quickActions.map((action) => (
            <Chip key={action} size="small" variant="outlined" label={action} onClick={() => void send(action)} />
          ))}
        </Box>
      )}
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 1 }}>
        <TextField
          multiline
          minRows={2}
          maxRows={8}
          size="small"
          value={draft}
          disabled={!canSend}
          placeholder={canSend ? tr('Ask the assistant…') : ''}
          onChange={(event) => type(event.target.value)}
          onKeyDown={handleKeyDown}
          slotProps={{ htmlInput: { 'aria-label': tr('Your message'), maxLength: 4000 } }}
        />
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <Box>{canSend && <AiLeftLine status={status} draft={planDraft} />}</Box>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            {sending && assistant && (
              <Button variant="text" onClick={() => stopRef.current?.abort()}>{tr('Stop')}</Button>
            )}
            <Button type="submit" disabled={!canSend || sending || !draft.trim()}>{sending ? tr('The assistant is thinking…') : tr('Send')}</Button>
          </Box>
        </Box>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {assistant
          ? tr('The assistant can make mistakes. Check important details. It changes your plan only after you approve, and every change can be undone for 7 days.')
          : tr('The assistant can make mistakes. Check important details, and talk to your coach about big decisions. Nothing is saved to your plan unless you do it yourself.')}
      </Typography>
    </Stack>
  );
}

type BubbleProps = {
  message: AiMessage;
  links: Record<string, string>;
  /** V83: the reply looked things up or changed something, so "It did the wrong thing" is offered after a thumbs down. */
  usedTools: boolean;
  onRate: (rating: number, comment?: string) => void;
};

function MessageBubble({ message, links, usedTools, onRate }: BubbleProps) {
  const [copied, setCopied] = useState(false);
  const mine = message.role === 'USER';
  if (!mine && message.safetyFlag === 'CRISIS') {
    return (
      <Alert severity="error" icon={false} sx={{ whiteSpace: 'pre-wrap' }}>
        {message.content}
      </Alert>
    );
  }
  const reason = mine ? null : basedOn(message.contextSources);
  const streaming = message.id === STREAMING_ID;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Box sx={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%' }}>
      {!mine && <Chip size="small" label={tr('AI suggestion')} sx={{ mb: 0.5 }} />}
      <Box
        sx={{
          px: 1.5,
          py: 1,
          borderRadius: 'var(--style-radius-control)',
          bgcolor: mine ? 'primary.main' : 'action.hover',
          color: mine ? 'primary.contrastText' : 'text.primary',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
        }}
      >
        <Typography variant="body2">
          {/* The app's own fixed replies have a Khmer entry; anything Claude or the person wrote stays as it is. */}
          {message.content ? <LinkedText text={mine ? message.content : tr(message.content)} links={links} /> : (streaming ? tr('The assistant is thinking…') : '')}
        </Typography>
      </Box>
      {!mine && message.id > 0 && (
        <Box sx={{ display: 'flex', gap: 0.5, mt: 0.25, alignItems: 'center', flexWrap: 'wrap' }}>
          <IconButton size="small" aria-label={tr('Helpful')} aria-pressed={message.rating === 1} color={message.rating === 1 ? 'primary' : 'default'} onClick={() => onRate(1)}>
            <ThumbsUp size={ICON_SIZE.inline} />
          </IconButton>
          <IconButton size="small" aria-label={tr('Not helpful')} aria-pressed={message.rating === -1} color={message.rating === -1 ? 'primary' : 'default'} onClick={() => onRate(-1)}>
            <ThumbsDown size={ICON_SIZE.inline} />
          </IconButton>
          <IconButton size="small" aria-label={copied ? tr('Copied') : tr('Copy')} onClick={() => void handleCopy()}>
            <Copy size={ICON_SIZE.inline} />
          </IconButton>
          {reason && <Typography variant="caption" color="text.secondary">{reason}</Typography>}
          {usedTools && message.rating === -1 && (
            <Button variant="text" onClick={() => onRate(-1, 'It did the wrong thing')}>{tr('It did the wrong thing')}</Button>
          )}
        </Box>
      )}
    </Box>
  );
}
