import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, MessageCircleQuestionMark } from 'lucide-react';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { getAiConversation, getAiStatus, rateAiMessage, streamAiMessage } from '../../api/aiApi';
import { approveAllAssistantChanges, approveAssistantChange, declineAssistantChange } from '../../api/assistantApi';
import { undoConnectorChange } from '../../api/connectorApi';
import type {
  AssistantApproval, AssistantApprovalResult, AssistantChangeDone, AssistantFill, AssistantToolLine, AssistantTurn,
} from '../../types/assistant';
import { PlanBatchCard } from './assistant/batch/PlanBatchCard';
import { AssistantExtras, LiveToolLine } from './assistant/AssistantParts';
import { WorkWithPlanSwitch } from './assistant/WorkWithPlanSwitch';
import { useWorkWithPlan } from './assistant/workWithPlan';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { PlanBatch } from '../../types/planBatch';
import type { AiChatTurn, AiFocus, AiMessage, AiStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { draftKey, readDraft, removeDraft, writeDraft } from '../../utils/sessionDrafts';
import { ApiError } from '../../api/apiClient';
import { Loading } from '../common/Loading';
import { AiFailed } from './AiStateLine';
import { aiFailureText, useAfterAiRequest, useUserKey } from './aiState';
import { ChatComposer } from './chat/ChatComposer';
import { ChatMessage } from './chat/ChatMessage';
import { useFollowEnd } from './chat/useFollowEnd';
import './chat/assistant-chat.css';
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
  /**
   * V132 (D-132-1): where the chat stands. In the panel its messages scroll between a fixed head and box; on the
   * Assistant page the box stays at the foot of the screen; elsewhere it is part of the page.
   */
  layout?: 'panel' | 'page' | 'inline';
  /** V132 (FR-132-12): why AI cannot help right now, at the top of the messages. */
  notice?: ReactNode;
  /** V132 (FR-132-04): the box takes the focus when the chat opens. */
  autoFocus?: boolean;
  /** V132 (FR-132-32): the conversation to show no longer exists. */
  onGone?: () => void;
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
  toolsSwitch = true, draft: planDraft, layout = 'inline', notice, autoFocus = false, onGone,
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
  // V132: a saved conversation is on its way.
  const [opening, setOpening] = useState(conversationId !== null);
  // NFR-132-03: what was said before is not read aloud when it opens, only what comes after.
  const [talking, setTalking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const goneRef = useRef(onGone);
  goneRef.current = onGone;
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
      setOpening(false);
      return;
    }
    if (conversationId === createdHere.current) {
      return;
    }
    setOpening(true);
    setTalking(false);
    getAiConversation(token, conversationId)
      .then((conversation) => {
        setMessages(conversation.messages ?? []);
        setExtras(extrasFrom(conversation.assistant));
      })
      .catch((loadError: unknown) => {
        if (goneRef.current && loadError instanceof ApiError && loadError.status === 404) {
          goneRef.current();
          return;
        }
        setLoadFailed(true);
        setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to open this conversation.'));
      })
      .finally(() => setOpening(false));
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

  const { away, toEnd } = useFollowEnd(endRef, layout === 'panel' ? boxRef : null, messages, messages.length > 0);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) {
      return;
    }
    setSending(true);
    setTalking(true);
    toEnd();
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

  const showSwitch = hasTools && toolsSwitch;
  const empty = messages.length === 0;
  const isLong = messages.filter((item) => item.id > 0).length >= LONG_CHAT_MESSAGES;

  return (
    <div className={`ai-chat ai-chat--${layout}`}>
      {showSwitch && !empty && <WorkWithPlanSwitch compact disabled={sending} />}
      <div className="ai-chat-box" ref={boxRef}>
        {notice}
        {empty && opening && <Loading />}
        {empty && !opening && (
          <>
            {showSwitch && <WorkWithPlanSwitch disabled={sending} />}
            {canSend && (
              <div className="ai-welcome">
                <h3>{tr('What would you like to work on?')}</h3>
                {quickActions.map((action) => (
                  <button key={action} type="button" className="ai-question" disabled={sending} onClick={() => void send(action)}>
                    <MessageCircleQuestionMark size={ICON_SIZE.nav} aria-hidden="true" />
                    <span>{action}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {/* NFR-132-03: busy while a reply is written, so a screen reader reads the finished reply once. */}
        <div className="ai-chat-log" aria-live={talking ? 'polite' : 'off'} aria-busy={sending}>
          {messages.map((message) => {
            const turn = extras[message.id];
            return (
              <ChatMessage key={message.id} message={message} turn={turn} writing={message.id === STREAMING_ID}
                onRate={(rating, comment) => void handleRate(message, rating, comment)}>
                {turn && (
                  <AssistantExtras
                    turn={turn}
                    onApprove={(approval) => handleApprove(message.id, approval)}
                    onDecline={(approval, reason) => handleDecline(message.id, approval, reason)}
                    onUndo={handleUndo}
                    onApproveAll={(approvals) => handleApproveAll(message.id, approvals)}
                  />
                )}
                {turn?.batch && (
                  <PlanBatchCard
                    token={token}
                    batch={turn.batch}
                    onFix={canSend ? (text) => void send(text) : undefined}
                    busyChat={sending}
                    onSummary={handleSummary}
                  />
                )}
              </ChatMessage>
            );
          })}
        </div>
        <span className="sr-only" aria-live="polite">{sending ? tr('The assistant is writing a reply.') : ''}</span>
        {sending && assistant && <LiveToolLine line={liveLine} />}
        {!empty && canSend && !sending && (
          <div className="ai-follow-ups">
            {quickActions.map((action) => (
              <Chip key={action} variant="outlined" label={action} onClick={() => void send(action)} />
            ))}
          </div>
        )}
        <div ref={endRef} className="ai-chat-end" />
      </div>
      <div className="ai-chat-foot">
        {away && (
          <div className="ai-jump">
            <Button variant="secondary" onClick={toEnd} startIcon={<ArrowDown size={ICON_SIZE.control} aria-hidden="true" />}>{tr('Jump to latest')}</Button>
          </div>
        )}
        {error && loadFailed && <AiFailed message={error} onRetry={() => setLoads((current) => current + 1)} />}
        {/* V113 (FR-113-14): once AI cannot be used, the page's own sentence says why. */}
        {error && !loadFailed && (canSend || !retryable) && (
          <AiFailed message={error} onRetry={retryable && draft.trim() ? () => void send(draft) : undefined} busy={sending} />
        )}
        {onNewConversation && !sending && isLong && (
          <Alert
            severity="info"
            action={<Button variant="secondary" onClick={onNewConversation}>{tr('New conversation')}</Button>}
          >
            {tr('This conversation is getting long. The assistant only reads the most recent part, and long chats cost more. A new conversation is a fresh start.')}
          </Alert>
        )}
        <ChatComposer status={status} draft={planDraft} value={draft} onChange={type} onSend={() => void send(draft)} canSend={canSend}
          sending={sending} onStop={assistant ? () => stopRef.current?.abort() : undefined} autoFocus={autoFocus} />
        <Typography variant="caption" color="text.secondary" component="p" className="ai-safety">
          {assistant
            ? tr('The assistant can make mistakes. Check important details. It changes your plan only after you approve, and every change can be undone for 7 days.')
            : tr('The assistant can make mistakes. Check important details, and talk to your coach about big decisions. Nothing is saved to your plan unless you do it yourself.')}
        </Typography>
      </div>
    </div>
  );
}
