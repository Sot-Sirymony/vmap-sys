import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Sparkles } from 'lucide-react';
import { getAiStatus } from '../../api/aiApi';
import { assistGetHelp, recordGetHelpOutcome } from '../../api/getHelpAssistantApi';
import { currentLanguage, tr } from '../../i18n/translate';
import type { GetHelpAnswer, GetHelpAssistRequest, GetHelpMode, GetHelpOutcome, GetHelpRuleResult } from '../../types/vision';
import { aiOnFor } from '../ai/aiFocus';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';

type AskMode = Exclude<GetHelpMode, 'CHECK'>;

/** A random key for one run of the dialog, for the call limit before the obstacle is saved (GA-NFR-02). */
function newFlowKey() {
  return `gh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * V40 (BRD 40): the Get help assistant's state for one dialog run. aiOn is
 * false when AI is off, not consented, out of budget or switched off for Get
 * help (D-40-4); then nothing here is shown and the dialog works as in BRD 39.
 */
export function useGetHelpAssistant(token: string) {
  const flowKey = useMemo(newFlowKey, []);
  const [aiOn, setAiOn] = useState(false);
  const [busy, setBusy] = useState<GetHelpMode | null>(null);
  const [error, setError] = useState('');
  const [crisis, setCrisis] = useState('');

  useEffect(() => {
    getAiStatus(token).then((status) => setAiOn(aiOnFor(status, 'GET_HELP'))).catch(() => setAiOn(false));
  }, [token]);

  /** One call. A crisis reply is kept apart, so it shows instead of any suggestion (D-40-10). */
  async function ask(request: Omit<GetHelpAssistRequest, 'flowKey'>): Promise<GetHelpAnswer | null> {
    setBusy(request.mode);
    setError('');
    try {
      const answer = await assistGetHelp(token, currentLanguage(), { ...request, flowKey });
      if (answer.mode === 'CRISIS') {
        setCrisis(answer.note);
        return null;
      }
      return answer;
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr('AI help is temporarily unavailable.'));
      return null;
    } finally {
      setBusy(null);
    }
  }

  /** The rule check (no AI). A failure to check never blocks the participant. */
  async function check(request: Omit<GetHelpAssistRequest, 'flowKey' | 'mode'>): Promise<GetHelpRuleResult[]> {
    try {
      const answer = await assistGetHelp(token, currentLanguage(), { ...request, mode: 'CHECK', flowKey });
      return answer.rules;
    } catch {
      return [];
    }
  }

  function outcome(mode: AskMode, value: GetHelpOutcome) {
    recordGetHelpOutcome(token, mode, value, flowKey).catch(() => undefined);
  }

  return { aiOn, flowKey, busy, error, setError, crisis, ask, check, outcome };
}

export type GetHelpAssistant = ReturnType<typeof useGetHelpAssistant>;

/** The failed rules, Must first, translated. */
export function failedRules(rules: GetHelpRuleResult[]) {
  return rules.filter((rule) => !rule.passed).sort((a, b) => Number(b.level === 'MUST') - Number(a.level === 'MUST'));
}

export function hasMustFailure(rules: GetHelpRuleResult[]) {
  return rules.some((rule) => !rule.passed && rule.level === 'MUST');
}

/** GA-FR-09: the failed rules as a list. Must rules block; Should rules warn. */
export function RuleList({ rules, label }: Readonly<{ rules: GetHelpRuleResult[]; label?: string }>) {
  const failed = failedRules(rules);
  if (failed.length === 0) {
    return null;
  }
  const blocking = failed.some((rule) => rule.level === 'MUST');
  return (
    <Alert severity={blocking ? 'error' : 'warning'} aria-label={label ?? tr('Check before you continue')}>
      <Box component="ul" sx={{ m: 0, pl: 2 }}>
        {failed.map((rule, index) => (
          <li key={`${rule.rule}-${index}`}>
            {tr(rule.message, rule.params)}
            {rule.level === 'SHOULD' && <Typography component="span" variant="caption" color="text.secondary">{' '}{tr('(suggestion)')}</Typography>}
          </li>
        ))}
      </Box>
    </Alert>
  );
}

/** A button that asks the assistant; hidden when AI is off (D-40-4). */
export function SuggestButton({ assistant, mode, label, onClick, disabled = false }: Readonly<{
  assistant: GetHelpAssistant; mode: AskMode; label: string; onClick: () => void; disabled?: boolean;
}>) {
  if (!assistant.aiOn) {
    return null;
  }
  const thinking = assistant.busy === mode;
  return (
    <Box>
      <Button variant="secondary" disabled={disabled || assistant.busy !== null} onClick={onClick}>
        <Sparkles size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 6 }} />
        {thinking ? tr('The Dream Coach is thinking…') : label}
      </Button>
    </Box>
  );
}

/**
 * GA-FR-10: one suggestion, with Use, Edit and Dismiss. Use fills the fields;
 * Edit fills them and puts the cursor in the first one; Dismiss closes the card.
 */
export function SuggestionCard({ title, children, onUse, onEdit, onDismiss, useLabel }: Readonly<{
  title: string; children: ReactNode; onUse: () => void; onEdit?: () => void; onDismiss: () => void; useLabel?: string;
}>) {
  return (
    <Paper variant="outlined" role="region" aria-label={title} aria-live="polite" sx={{ p: 1.5, display: 'grid', gap: 1 }}>
      <Typography variant="subtitle2" component="h3" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        <Sparkles size={ICON_SIZE.control} aria-hidden="true" />{title}
      </Typography>
      {children}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button onClick={onUse}>{useLabel ?? tr('Use')}</Button>
        {onEdit && <Button variant="secondary" onClick={onEdit}>{tr('Edit')}</Button>}
        <Button variant="secondary" onClick={onDismiss}>{tr('Dismiss')}</Button>
      </Box>
    </Paper>
  );
}

/** D-40-7: the assistant's questions, answered in place, then Suggest again. */
export function QuestionsCard({ questions, onAsk, onDismiss, busy }: Readonly<{
  questions: string[]; onAsk: (answers: { question: string; answer: string }[]) => void; onDismiss: () => void; busy: boolean;
}>) {
  const [answers, setAnswers] = useState<string[]>(questions.map(() => ''));
  useEffect(() => setAnswers(questions.map(() => '')), [questions]);
  const ready = answers.some((answer) => answer.trim());
  return (
    <Paper variant="outlined" role="region" aria-label={tr('A few questions first')} aria-live="polite" sx={{ p: 1.5, display: 'grid', gap: 1 }}>
      <Typography variant="subtitle2" component="h3">{tr('A few questions first, so the suggestion fits')}</Typography>
      {questions.map((question, index) => (
        <TextField key={question} size="small" label={tr(question)} value={answers[index] ?? ''} multiline
          onChange={(event) => setAnswers((current) => current.map((value, at) => (at === index ? event.target.value : value)))}
          slotProps={{ htmlInput: { maxLength: 2000 } }} />
      ))}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button disabled={!ready || busy}
          onClick={() => onAsk(questions.map((question, index) => ({ question, answer: answers[index] ?? '' }))
            .filter((item) => item.answer.trim()))}>
          {busy ? tr('The Dream Coach is thinking…') : tr('Suggest again')}
        </Button>
        <Button variant="secondary" onClick={onDismiss}>{tr('Dismiss')}</Button>
      </Box>
    </Paper>
  );
}

/** A labelled line in a suggestion card: the value, and why. */
export function Suggested({ label, value, reason }: Readonly<{ label: string; value: ReactNode; reason?: string }>) {
  return (
    <Box>
      <Typography variant="body2"><strong>{label}:</strong> {value}</Typography>
      {reason && <Typography variant="caption" color="text.secondary">{reason}</Typography>}
    </Box>
  );
}
