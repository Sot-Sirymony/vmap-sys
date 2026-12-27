import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import type { KeptAnswers } from '../../hooks/useKeptAnswers';
import { useI18n } from '../../i18n/I18nContext';
import { Button } from '../common/Button';

/** How many missing statements are named before the rest is only counted. */
const NAMED = 5;

/** V107: a statement's place on the page, so that the line of what is missing can lead there. */
export const questionId = (check: string, index: number) => `${check}-question-${index + 1}`;

/** Puts the person at a statement: in the middle of the screen, on its first answer. */
function goToQuestion(check: string, index: number) {
  const question = document.getElementById(questionId(check, index));
  question?.scrollIntoView?.({ block: 'center' });
  question?.querySelector<HTMLButtonElement>('[role="group"] button')?.focus({ preventScroll: true });
}

/** FR-107-21: the way back into a check that was not finished. */
export function ResumeCheck({ check, kept, count }: Readonly<{ check: string; kept: KeptAnswers; count: number }>) {
  const { t } = useI18n();

  function goOn() {
    kept.goOn();
    // The statements are on the page after this change.
    if (kept.missing.length > 0) setTimeout(() => goToQuestion(check, kept.missing[0]));
  }

  return (
    <Alert severity="info" role="status" data-testid="check-resume" action={(
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
        <Button variant="text" onClick={goOn}>{t('Go on')}</Button>
        <Button variant="text" onClick={kept.forget}>{t('Start again')}</Button>
      </Box>
    )}>
      {t('You answered {answered} of {count}.', { answered: kept.answered, count })}
    </Alert>
  );
}

/**
 * FR-107-22: the end of a check, which stays in view while its statements are answered: the button, how many are
 * answered, and which are missing with the way to the first of them.
 */
export function CheckFooter({ check, kept, count, names, status, children }: Readonly<{
  check: string;
  kept: KeptAnswers;
  count: number;
  /** What the statements are called; their numbers when left out. */
  names?: readonly string[];
  /** In place of "7 of 18 answered". */
  status?: string;
  /** The buttons. */
  children: ReactNode;
}>) {
  const { t } = useI18n();
  const { missing, answered } = kept;
  const list = missing.slice(0, NAMED).map((index) => names?.[index] ?? index + 1).join(', ');

  return (
    <Box className="check-footer" data-testid="check-footer">
      {children}
      <Typography variant="body2" color="text.secondary" role="status">
        {status ?? t('{answered} of {count} answered', { answered, count })}
      </Typography>
      {answered > 0 && missing.length > 0 && (
        <Button variant="text" onClick={() => goToQuestion(check, missing[0])}>
          {missing.length > NAMED
            ? t('Still missing: {list} and {count} more', { list, count: missing.length - NAMED })
            : t('Still missing: {list}', { list })}
        </Button>
      )}
    </Box>
  );
}

/** FR-107-26: one calm line below the checks and the plans made from them. */
export function NotTherapyLine() {
  const { t } = useI18n();
  return <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>{t('This is a planning tool, not therapy.')}</Typography>;
}

/** FR-107-27: the one way on from a result. It is the solid button right after the check was taken. */
export function WayOn({ to, justTaken, children }: Readonly<{ to: string; justTaken: boolean; children: ReactNode }>) {
  const navigate = useNavigate();
  return (
    <Box sx={{ mt: 1 }}>
      <Button onClick={() => navigate(to)} variant={justTaken ? 'primary' : 'secondary'}>{children}</Button>
    </Box>
  );
}
