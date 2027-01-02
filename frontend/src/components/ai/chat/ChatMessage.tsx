import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import type { AssistantTurn } from '../../../types/assistant';
import type { AiMessage } from '../../../types/vision';
import { CoachIcon } from '../../common/concept-icons';
import { ReplyActions } from './ReplyActions';
import { ReplyText } from './ReplyText';

/** D-132-6: the assistant's mark, the one gradient of the app besides Orbit. */
export function AssistantMark() {
  return <span className="ai-mark" aria-hidden="true"><CoachIcon size={ICON_SIZE.nav} /></span>;
}

type Props = {
  message: AiMessage;
  turn: AssistantTurn | undefined;
  /** The reply is still arriving. */
  writing: boolean;
  onRate: (rating: number, comment?: string) => void;
  /** Change cards, notes and the batch table of this reply. */
  children?: ReactNode;
};

/** V132 (FR-132-13): the person's words in a bubble at the right, a reply at the left without one. */
export function ChatMessage({ message, turn, writing, onRate, children }: Readonly<Props>) {
  if (message.role === 'USER') {
    return <div className="ai-bubble">{message.content}</div>;
  }
  if (message.safetyFlag === 'CRISIS') {
    // BR-132-6: its own look, before any formatting, never folded.
    return (
      <>
        <Alert severity="error" icon={false} sx={{ whiteSpace: 'pre-wrap' }}>{message.content}</Alert>
        {children}
      </>
    );
  }
  const links = turn?.links ?? {};
  return (
    <div className="ai-reply">
      <div className="ai-reply-head">
        <AssistantMark />
        <span className="ai-reply-name">{tr('Assistant')}</span>
        <Chip size="small" label={tr('AI suggestion')} />
      </div>
      {/* The app's own fixed replies have a Khmer entry; anything Claude wrote stays as it is. */}
      {message.content
        ? <ReplyText text={tr(message.content)} links={links} writing={writing} />
        : writing && <p className="ai-reply-waiting">{tr('The assistant is thinking…')}</p>}
      {children}
      {message.id > 0 && (
        <ReplyActions message={message} toolCalls={turn?.toolCalls ?? []} links={links} onRate={onRate}
          usedTools={(turn?.toolCalls.length ?? 0) > 0 || (turn?.changes.length ?? 0) > 0 || Boolean(turn?.batch)} />
      )}
    </div>
  );
}
