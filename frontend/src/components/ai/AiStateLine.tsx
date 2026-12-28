import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { AiStatus } from '../../types/vision';
import { AiConsentCard } from '../common/AiConsentCard';
import { type AiState, aiStateText, useAiOfferHidden } from './aiState';

/** Text buttons in a line of small text still give 44 px to a finger. */
const smallButton = { minHeight: { xs: 44, sm: 32 }, px: 1 } as const;

/**
 * V113 (FR-113-11 to FR-113-13): why AI cannot help here right now, once and small. Without consent it offers
 * Allow AI, which opens the consent card on the spot. Nothing shows while AI can be used.
 */
export function AiStateLine({ token, state, draftLimit, hideable = true }: Readonly<{
  token: string;
  state: Pick<AiState, 'status' | 'failed' | 'refresh' | 'setStatus'>;
  /** The draft's limit, once its requests are used up. */
  draftLimit?: number | null;
  /** False where the person asked for the assistant, so the offer always shows. */
  hideable?: boolean;
}>) {
  const [open, setOpen] = useState(false);
  const [allowedHere, setAllowedHere] = useState(false);
  const [hidden, hide] = useAiOfferHidden();
  const thanks = useRef<HTMLParagraphElement>(null);
  const text = aiStateText(state, draftLimit);
  const noConsent = state.status?.reason === 'NO_CONSENT';

  useEffect(() => {
    // The switch that had the focus is gone, so the focus goes to what it changed.
    if (allowedHere) thanks.current?.focus();
  }, [allowedHere]);

  function allowed(next: AiStatus) {
    state.setStatus(next);
    if (next.consentGiven) {
      setOpen(false);
      setAllowedHere(true);
    }
  }

  if (!text) {
    return allowedHere ? (
      <Typography ref={thanks} tabIndex={-1} role="status" variant="caption" color="text.secondary" component="p" sx={{ outline: 'none' }}>
        {tr('AI can suggest here now.')}
      </Typography>
    ) : null;
  }
  if (noConsent && hideable && hidden) return null;
  return (
    <Box data-testid="ai-state" sx={{ display: 'grid', gap: 1, justifyItems: 'start' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
        <Typography role="status" variant="caption" color="text.secondary" component="p">{text}</Typography>
        {noConsent && (
          <>
            <MuiButton size="small" sx={smallButton} aria-expanded={open} onClick={() => setOpen((current) => !current)}>{tr('Allow AI')}</MuiButton>
            {hideable && <MuiButton size="small" color="inherit" sx={smallButton} aria-label={tr('Hide this line about AI')} onClick={hide}>{tr('Hide')}</MuiButton>}
          </>
        )}
        {state.failed && <MuiButton size="small" sx={smallButton} onClick={() => void state.refresh()}>{tr('Try again')}</MuiButton>}
      </Box>
      {noConsent && open && <AiConsentCard token={token} onChange={allowed} />}
    </Box>
  );
}

/** FR-113-15: a request that failed, with the way to send it again. */
export function AiFailed({ message, onRetry, busy = false }: Readonly<{ message: string; onRetry?: () => void; busy?: boolean }>) {
  return (
    <Alert severity="error" action={onRetry && (
      <MuiButton color="inherit" size="small" disabled={busy} onClick={onRetry}>{tr('Try again')}</MuiButton>
    )}>
      {message}
    </Alert>
  );
}

/** FR-113-19: the requests left, the smaller number of the draft and the day; a press says both. */
export function AiLeftLine({ status, draft }: Readonly<{ status: AiStatus | null; draft?: { used: number; limit: number } | null }>) {
  const [both, setBoth] = useState(false);
  if (!status?.available) return null;
  const today = status.messagesLeftToday;
  const inDraft = draft ? Math.max(0, draft.limit - draft.used) : null;
  const text = tr('AI requests left: {count}', { count: inDraft === null ? today : Math.min(inDraft, today) });
  if (inDraft === null) {
    return <Typography variant="caption" color="text.secondary">{text}</Typography>;
  }
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
      <MuiButton size="small" color="inherit" aria-expanded={both} onClick={() => setBoth((current) => !current)}
        sx={{ ...smallButton, fontSize: 'var(--font-caption)', color: 'text.secondary', textDecoration: 'underline dotted' }}>
        {text}
      </MuiButton>
      <Typography role="status" variant="caption" color="text.secondary">
        {both ? tr('In this draft: {draft} of {limit}. Today: {today}.', { draft: inDraft, limit: draft?.limit ?? 0, today }) : ''}
      </Typography>
    </Box>
  );
}
