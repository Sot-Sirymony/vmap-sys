import { type FormEvent, type KeyboardEvent, useEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import InputBase from '@mui/material/InputBase';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import type { AiStatus } from '../../../types/vision';
import { Button } from '../../common/Button';
import { AiLeftLine } from '../AiStateLine';

export const MAX_MESSAGE = 4000;
/** FR-132-27: from here on, the box says how many characters are left. */
const COUNT_FROM = 3500;

type Props = {
  status: AiStatus;
  draft: { used: number; limit: number } | null | undefined;
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  canSend: boolean;
  sending: boolean;
  /** Left out where a reply cannot be stopped. */
  onStop?: () => void;
  autoFocus: boolean;
};

/** V132 (FR-132-24 to FR-132-27): one box with the text, the requests left and Send or Stop. */
export function ChatComposer({ status, draft, value, onChange, onSend, canSend, sending, onStop, autoFocus }: Readonly<Props>) {
  const box = useRef<HTMLTextAreaElement>(null);
  const focusFirst = useRef(autoFocus && canSend);

  useEffect(() => {
    if (focusFirst.current) box.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSend();
  }

  function handleKeyDown(event: KeyboardEvent) {
    // FR-132-25: Enter that ends a word being composed (Khmer and other keyboards) does not send.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
      event.preventDefault();
      onSend();
    }
  }

  const left = MAX_MESSAGE - value.length;
  return (
    <form className="ai-composer" onSubmit={handleSubmit}>
      <InputBase
        multiline
        fullWidth
        maxRows={5}
        inputRef={box}
        value={value}
        disabled={!canSend}
        placeholder={canSend ? tr('Ask the assistant…') : ''}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        slotProps={{ input: { 'aria-label': tr('Your message'), maxLength: MAX_MESSAGE } }}
      />
      <div className="ai-composer-foot">
        <div className="ai-composer-notes">
          {canSend && <AiLeftLine status={status} draft={draft} />}
          {value.length >= COUNT_FROM && <span aria-live="polite">{tr('{count} characters left', { count: left })}</span>}
        </div>
        {sending && onStop ? (
          <Button variant="secondary" onClick={onStop} startIcon={<Square size={ICON_SIZE.inline} aria-hidden="true" />}>{tr('Stop')}</Button>
        ) : (
          <Button type="submit" disabled={!canSend || sending || !value.trim()} endIcon={<ArrowUp size={ICON_SIZE.control} aria-hidden="true" />}>
            {tr('Send')}
          </Button>
        )}
      </div>
    </form>
  );
}
