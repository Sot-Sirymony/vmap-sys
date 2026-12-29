import { useId, useState } from 'react';
import { ChevronDown, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import type { AssistantToolLine } from '../../../types/assistant';
import type { AiMessage } from '../../../types/vision';
import { Button } from '../../common/Button';
import { basedOn } from '../aiFocus';
import { ToolSummary } from '../assistant/AssistantParts';
import { replyAsText } from './replyFormat';

type Props = {
  message: AiMessage;
  toolCalls: AssistantToolLine[];
  links: Record<string, string>;
  /** V83: the reply looked things up or changed something, so "It did the wrong thing" is offered after a thumbs down. */
  usedTools: boolean;
  onRate: (rating: number, comment?: string) => void;
};

/** V132 (FR-132-23): one row under a reply: Helpful, Not helpful, Copy and Response context. */
export function ReplyActions({ message, toolCalls, links, usedTools, onRate }: Readonly<Props>) {
  const [copy, setCopy] = useState<'' | 'done' | 'refused'>('');
  const [open, setOpen] = useState(false);
  const contextId = useId();
  const reason = basedOn(message.contextSources);
  const hasContext = reason !== null || toolCalls.length > 0;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(replyAsText(tr(message.content), (count) => tr('and {count} more', { count })));
      setCopy('done');
    } catch {
      setCopy('refused');
    }
  }

  return (
    <>
      <div className="ai-reply-actions">
        <IconButton aria-label={tr('Helpful')} title={tr('Helpful')} aria-pressed={message.rating === 1} color={message.rating === 1 ? 'primary' : 'default'} onClick={() => onRate(1)}>
          <ThumbsUp size={ICON_SIZE.control} />
        </IconButton>
        <IconButton aria-label={tr('Not helpful')} title={tr('Not helpful')} aria-pressed={message.rating === -1} color={message.rating === -1 ? 'primary' : 'default'} onClick={() => onRate(-1)}>
          <ThumbsDown size={ICON_SIZE.control} />
        </IconButton>
        <IconButton aria-label={tr('Copy')} title={tr('Copy')} onClick={() => void handleCopy()}>
          <Copy size={ICON_SIZE.control} />
        </IconButton>
        {hasContext && (
          <Button variant="text" aria-expanded={open} aria-controls={contextId} onClick={() => setOpen((current) => !current)}
            endIcon={<ChevronDown size={ICON_SIZE.inline} className={open ? 'ai-turned' : undefined} aria-hidden="true" />}>
            {tr('Response context')}
          </Button>
        )}
        <span aria-live="polite" className="ai-reply-note">
          {copy === 'done' && tr('Copied')}
          {copy === 'refused' && tr('Your browser did not allow copying. Select the text and copy it yourself.')}
        </span>
        {usedTools && message.rating === -1 && (
          <Button variant="text" onClick={() => onRate(-1, 'It did the wrong thing')}>{tr('It did the wrong thing')}</Button>
        )}
      </div>
      {hasContext && (
        <div id={contextId} className="ai-reply-context" hidden={!open}>
          {reason && <p>{reason}</p>}
          <ToolSummary lines={toolCalls} links={links} />
        </div>
      )}
    </>
  );
}
