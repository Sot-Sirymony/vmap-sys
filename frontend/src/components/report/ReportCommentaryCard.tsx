import { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { ChevronDown } from 'lucide-react';
import type { SavedReportCommentary } from '../../types/vision';
import { Button } from '../common/Button';
import { Select } from '../common/Select';
import { Textarea } from '../common/Textarea';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

export type CommentarySection = 'highlights' | 'risks' | 'decisionsNeeded' | 'nextFocus';
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
export type SuggestMode = 'RULES' | 'AI';

/** V51 FR-51-09: the sections in reading order. */
export const SECTION_LABELS: Record<CommentarySection, string> = {
  highlights: 'Highlights',
  risks: 'Risks and issues',
  decisionsNeeded: 'Decisions and support needed',
  nextFocus: 'Focus for next period',
};

/** V51 FR-51-09: one line that says what each section is for. */
export const SECTION_PROMPTS: Record<CommentarySection, string> = {
  highlights: 'What went well this period? Name what was finished or moved forward.',
  risks: 'What is late or at risk, and why?',
  decisionsNeeded: 'What do you need from your reader: a decision, help or resources?',
  nextFocus: 'What will you work on next period?',
};

const SECTIONS = Object.keys(SECTION_LABELS) as CommentarySection[];
export const MAX_SECTION = 2000;
export const MAX_GOAL_NOTE = 500;
/** V51 FR-51-09: the character count shows from this many characters. */
export const COUNT_FROM = 1600;

/** A goal in scope; why names the reason it is offered a note first (V51 FR-51-10), or is empty. */
export type CommentaryGoal = { goalId: number; goalTitle: string; why?: string };

/**
 * V19 RM-FR-26 to RM-FR-31: the participant's own words on a report. Editable
 * on a report in progress (saved as they type, RM-FR-27), read-only on a
 * final report. Lines a suggestion filled in are marked "Suggested" until edited.
 * V51: one column in reading order with a prompt per section (FR-51-09); goal
 * notes only for goals that need one, plus any already written (FR-51-10);
 * one Suggest text menu and Replace with a suggestion (FR-51-11); a save state
 * that says the time, or Not saved with Try again (FR-51-12).
 */
export function ReportCommentaryCard({
  commentary, goals, editable, onChange, onBlur, onSuggest, aiOn, onReplace, suggested, saveState, savedAt, onRetry, suggesting,
}: Readonly<{
  commentary: SavedReportCommentary;
  goals: CommentaryGoal[];
  editable: boolean;
  onChange?: (next: SavedReportCommentary, edited?: CommentarySection) => void;
  /** Save at once when a field loses focus (RM-FR-27). */
  onBlur?: () => void;
  onSuggest?: (mode: SuggestMode) => void;
  /** RM-FR-29: whether "With AI" is offered. */
  aiOn?: boolean;
  /** FR-51-11: put a suggestion in a section that already has text. */
  onReplace?: (section: CommentarySection) => void;
  suggested?: Set<CommentarySection>;
  saveState?: SaveState;
  /** "12:04", shown after a save. */
  savedAt?: string;
  onRetry?: () => void;
  suggesting?: boolean;
}>) {
  const notes = commentary.goalNotes ?? {};
  const [added, setAdded] = useState<number[]>([]);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [another, setAnother] = useState('');

  if (!editable) {
    const filled = SECTIONS.filter((section) => commentary[section]?.trim() || (section === 'decisionsNeeded' && commentary.nothingNeeded));
    const goalNotes = goals.filter((goal) => notes[String(goal.goalId)]);
    return (
      <Card component="section" aria-label={tr('Commentary')}>
        <CardHeader title={tr('Commentary')} titleTypographyProps={{ variant: 'subtitle1', component: 'h3', fontWeight: 600 }} />
        <CardContent sx={{ pt: 0, display: 'grid', gap: 1.5 }}>
          {filled.length === 0 && goalNotes.length === 0 && <Typography variant="body2">{tr('No commentary was written for this report.')}</Typography>}
          {filled.map((section) => (
            <Box key={section}>
              <Typography variant="subtitle2" component="h4">{tr(SECTION_LABELS[section])}</Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                {section === 'decisionsNeeded' && commentary.nothingNeeded ? tr('Nothing needed this period.') : commentary[section]}
              </Typography>
            </Box>
          ))}
          {goalNotes.map((goal) => (
            <Typography variant="body2" key={goal.goalId}><strong>{goal.goalTitle}:</strong> {notes[String(goal.goalId)]}</Typography>
          ))}
        </CardContent>
      </Card>
    );
  }

  function setSection(section: CommentarySection, value: string) {
    onChange?.({ ...commentary, [section]: value }, section);
  }

  function suggest(mode: SuggestMode) {
    setMenu(null);
    onSuggest?.(mode);
  }

  // FR-51-10: goals that need a note, any with a note written, and those the user added.
  const shown = goals.filter((goal) => goal.why || notes[String(goal.goalId)]?.trim() || added.includes(goal.goalId));
  const rest = goals.filter((goal) => !shown.includes(goal));

  return (
    <Card component="section" aria-label={tr('Commentary')}>
      <CardHeader
        title={tr('Commentary')}
        titleTypographyProps={{ variant: 'subtitle1', component: 'h3', fontWeight: 600 }}
        subheader={tr('Your own words for the reader. Use "- " at the start of a line for a bullet.')}
        action={(
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <SaveStatus state={saveState ?? 'idle'} savedAt={savedAt} onRetry={onRetry} />
            <Button variant="secondary" onClick={(event) => setMenu(event.currentTarget)} disabled={suggesting}
              aria-haspopup="menu" aria-expanded={Boolean(menu)}>
              {suggesting ? tr('Preparing…') : tr('Suggest text')}
              <ChevronDown size={ICON_SIZE.control} aria-hidden="true" style={{ marginLeft: 4 }} />
            </Button>
            <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
              <MenuItem onClick={() => suggest('RULES')}>{tr('From your plan (no AI)')}</MenuItem>
              {aiOn && <MenuItem onClick={() => suggest('AI')}>{tr('With AI (uses your AI allowance)')}</MenuItem>}
            </Menu>
          </Box>
        )}
      />
      <CardContent sx={{ pt: 0, display: 'grid', gap: 2.5 }}>
        <Typography variant="caption" color="text.secondary">{tr('Suggestions fill empty sections only. You can edit every word.')}</Typography>
        {SECTIONS.map((section) => {
          const text = commentary[section] ?? '';
          const locked = section === 'decisionsNeeded' && commentary.nothingNeeded;
          return (
            <Box key={section} sx={{ display: 'grid', gap: 0.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography component="label" htmlFor={`commentary-${section}`} variant="subtitle2">{tr(SECTION_LABELS[section])}</Typography>
                {suggested?.has(section) && <Chip size="small" label={tr('Suggested')} />}
                {onReplace && text.trim() && !suggested?.has(section) && !locked && (
                  <Box sx={{ ml: 'auto' }}>
                    <Button variant="text" onClick={() => onReplace(section)} disabled={suggesting}
                      aria-label={tr('Replace {section} with a suggestion', { section: tr(SECTION_LABELS[section]) })}>
                      {tr('Replace with a suggestion')}
                    </Button>
                  </Box>
                )}
              </Box>
              <Typography id={`commentary-${section}-prompt`} variant="body2" color="text.secondary">{tr(SECTION_PROMPTS[section])}</Typography>
              {section === 'decisionsNeeded' && (
                <label className="checkbox-field">
                  <Checkbox checked={commentary.nothingNeeded} onChange={(event) => onChange?.({ ...commentary, nothingNeeded: event.target.checked })} />
                  {tr('Nothing needed this period')}
                </label>
              )}
              <Textarea id={`commentary-${section}`} rows={4} value={text} maxLength={MAX_SECTION} disabled={locked}
                aria-describedby={`commentary-${section}-prompt`}
                onChange={(event) => setSection(section, event.target.value)} onBlur={onBlur} />
              {text.length >= COUNT_FROM && (
                <Typography variant="caption" color={text.length >= MAX_SECTION ? 'error' : 'text.secondary'} sx={{ justifySelf: 'end' }}>
                  {tr('{count} of {max} characters', { count: text.length.toLocaleString('en-US'), max: MAX_SECTION.toLocaleString('en-US') })}
                </Typography>
              )}
            </Box>
          );
        })}
        {goals.length > 0 && (
          <Box component="section" aria-labelledby="goal-notes-title" sx={{ display: 'grid', gap: 1 }}>
            <Typography id="goal-notes-title" variant="subtitle2" component="h4">{tr('Goal notes (optional)')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {shown.length ? tr('Goals that are off track, at risk or changed since the last report.') : tr('No goal needs a note this time.')}
            </Typography>
            {shown.map((goal) => (
              <Box key={goal.goalId} sx={{ display: 'grid', gap: 0.5 }}>
                <Typography component="label" htmlFor={`goal-note-${goal.goalId}`} variant="body2">
                  {goal.goalTitle}{goal.why ? ` · ${goal.why}` : ''}
                </Typography>
                <Textarea id={`goal-note-${goal.goalId}`} rows={2} maxLength={MAX_GOAL_NOTE} value={notes[String(goal.goalId)] ?? ''}
                  onChange={(event) => onChange?.({ ...commentary, goalNotes: { ...notes, [String(goal.goalId)]: event.target.value } })}
                  onBlur={onBlur} />
              </Box>
            ))}
            {rest.length > 0 && (
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <label style={{ flex: '1 1 220px', maxWidth: 420 }}>
                  {tr('Add a note for another goal')}
                  <Select value={another} onChange={(event) => setAnother(event.target.value)}>
                    <option value="">{tr('Choose a goal')}</option>
                    {rest.map((goal) => <option key={goal.goalId} value={goal.goalId}>{goal.goalTitle}</option>)}
                  </Select>
                </label>
                <Button variant="secondary" disabled={!another} onClick={() => {
                  const goalId = Number(another);
                  setAdded([...added, goalId]);
                  setAnother('');
                  // Focus the new box once it is on the page.
                  setTimeout(() => document.getElementById(`goal-note-${goalId}`)?.focus(), 0);
                }}>{tr('Add note')}</Button>
              </Box>
            )}
          </Box>
        )}
      </CardContent>
    </Card>
  );
}

/** V51 FR-51-12, NFR-51-02: the save state, announced; a failed save offers Try again. */
export function SaveStatus({ state, savedAt, onRetry }: Readonly<{ state: SaveState; savedAt?: string; onRetry?: () => void }>) {
  return (
    <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      {state === 'saving' && <Typography variant="caption" color="text.secondary">{tr('Saving…')}</Typography>}
      {state === 'saved' && (
        <Typography variant="caption" color="text.secondary">{savedAt ? tr('Saved {time}', { time: savedAt }) : tr('Saved')}</Typography>
      )}
      {state === 'error' && (
        <>
          <Typography variant="caption" color="error">{tr('Not saved.')}</Typography>
          {onRetry && <Button variant="text" onClick={onRetry}>{tr('Try again')}</Button>}
        </>
      )}
    </Box>
  );
}
