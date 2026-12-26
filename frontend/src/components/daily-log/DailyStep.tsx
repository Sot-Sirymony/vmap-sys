import { useId, type ReactNode, type Ref } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { Check, ChevronDown, ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';

/**
 * V101 (FR-101-08): one step of the Daily Log. Closed, it is one line with its
 * state in words; open, its content stands below. The content stays in place
 * once it was opened, so closing a step never loses what was typed.
 */
export function DailyStep({ title, state, done, open, seen, error, headingRef, onToggle, children }: Readonly<{
  title: string;
  /** "Done: Proverbs 24:3", "Not done". */
  state: string;
  done: boolean;
  open: boolean;
  /** It has been open before. */
  seen: boolean;
  error?: string;
  headingRef: Ref<HTMLHeadingElement>;
  onToggle: () => void;
  children: ReactNode;
}>) {
  const id = useId();
  return (
    <Box component="section" className="daily-step">
      <h2 className="daily-step__heading" ref={headingRef} tabIndex={-1}>
        <button type="button" className="daily-step__toggle" aria-expanded={open} aria-controls={seen ? id : undefined} onClick={onToggle}>
          {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden /> : <ChevronRight size={ICON_SIZE.control} aria-hidden />}
          <span className="daily-step__title">{title}</span>{' '}
          <span className={`daily-step__state${done ? ' daily-step__state--done' : ''}`}>
            {done && <Check size={ICON_SIZE.inline} aria-hidden />}
            <span className="daily-step__result">{state}</span>
          </span>
        </button>
      </h2>
      {(open || seen) && (
        <div id={id} className="daily-step__body" hidden={!open}>
          {children}
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </div>
      )}
    </Box>
  );
}
