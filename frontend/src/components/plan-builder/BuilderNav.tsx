import { formatTime } from '../../i18n/formatDate';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import MuiButton from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { X } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { type BuilderStage, STAGES } from './draftModel';
import type { Problem, StageMark } from './problems';
import { ICON_SIZE } from '../../design/sizes';

function markText(mark: StageMark) {
  if (mark.state === 'fix') {
    return tr('{count} to fix', { count: mark.count });
  }
  if (mark.skipped) {
    return tr('Skipped');
  }
  if (mark.state === 'done') {
    return mark.nothingNeeded ? tr('Nothing needed') : mark.plannedAnyway ? tr('Done (planned anyway)') : tr('Done');
  }
  return tr('To do');
}

// V76 (NFR-76-02): the words carry the status; green and orange text were too pale to read on a light page.
const markColor = (mark: StageMark) => (mark.state === 'fix' ? 'text.primary' : 'text.secondary');

/** The stage you are on: the primary tint and a thicker blue line. */
const PRESENT_STAGE = { bgcolor: 'var(--accent)', borderColor: 'primary.main', borderWidth: 2, fontWeight: 700 } as const;

/**
 * V53 (FR-53-02, FR-53-03, NFR-53-02): the six stages as a list, the current
 * one marked, each with Done, To do or "{n} to fix". Below 600 px it shows
 * numbered dots and the current stage's name, with no sideways scroll.
 */
export function BuilderStepper({ stage, marks, onChoose }: {
  stage: BuilderStage;
  marks: Record<BuilderStage, StageMark>;
  onChoose: (stage: BuilderStage) => void;
}) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const index = STAGES.findIndex((item) => item.id === stage);
  return (
    <Box component="nav" aria-label={tr('Stages')} sx={{ minWidth: 0 }}>
      {/* V86 (FR-86-16): seven 44 px dots on one line; at 320 px the line scrolls inside itself. */}
      <Box component="ol" className={phone ? 'builder-dots' : undefined}
        sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', gap: phone ? 0.25 : 1, flexWrap: phone ? 'nowrap' : 'wrap', alignItems: 'stretch', overflowX: phone ? 'auto' : undefined }}>
        {STAGES.map((item, position) => {
          const current = item.id === stage;
          const mark = marks[item.id];
          const label = `${position + 1}. ${tr(item.label)} · ${markText(mark)}`;
          return (
            <Box component="li" key={item.id} sx={{ flex: phone ? '0 0 auto' : '1 1 120px', minWidth: 0 }}>
              {phone ? (
                <MuiButton aria-current={current ? 'step' : undefined} aria-label={label} onClick={() => onChoose(item.id)}
                  variant="outlined" size="small"
                  sx={{ minWidth: 44, width: 44, height: 44, borderRadius: '50%', p: 0, borderColor: markColor(mark), ...(current ? PRESENT_STAGE : null) }}>
                  {mark.state === 'done' && !current ? '✓' : position + 1}
                </MuiButton>
              ) : (
                <MuiButton aria-current={current ? 'step' : undefined} onClick={() => onChoose(item.id)} fullWidth
                  variant="outlined" size="small"
                  sx={{ flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left', py: 0.5, height: '100%', ...(current ? PRESENT_STAGE : null) }}>
                  <Box component="span" sx={{ fontWeight: 600 }}>{`${position + 1}. ${tr(item.label)}`}</Box>
                  <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: markColor(mark) }}>{markText(mark)}</Box>
                </MuiButton>
              )}
            </Box>
          );
        })}
      </Box>
      {phone && (
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
          {tr(STAGES[index].label)} · <Box component="span" sx={{ color: markColor(marks[stage]), fontWeight: 400 }}>{markText(marks[stage])}</Box>
        </Typography>
      )}
    </Box>
  );
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/**
 * V53 (FR-53-04, FR-53-17): "Stage {n} of 6 · {name} · {n} to fix", the save
 * state with Try again, and the AI suggestions left in this draft.
 */
export function ProgressLine({ stage, fixCount, onOpenFixes, saveState, savedAt, onRetry, ai }: {
  stage: BuilderStage;
  fixCount: number;
  onOpenFixes: () => void;
  saveState: SaveState;
  savedAt: Date | null;
  onRetry: () => void;
  ai: { left: number; limit: number } | null;
}) {
  const index = STAGES.findIndex((item) => item.id === stage);
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      <Typography variant="body2">
        {tr('Stage {number} of {total}', { number: index + 1, total: STAGES.length })} · {tr(STAGES[index].label)} ·{' '}
      </Typography>
      {fixCount > 0 ? (
        <MuiButton size="small" color="warning" variant="outlined" onClick={onOpenFixes} aria-haspopup="dialog">
          {tr('{count} to fix', { count: fixCount })}
        </MuiButton>
      ) : (
        <Typography variant="body2" color="text.secondary">{tr('Nothing to fix')}</Typography>
      )}
      <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {saveState === 'saving' && <Typography variant="caption" color="text.secondary">{tr('Saving…')}</Typography>}
        {saveState === 'saved' && (
          <Typography variant="caption" color="text.secondary">
            {savedAt ? tr('Saved {time}', { time: formatTime(savedAt) }) : tr('Saved')}
          </Typography>
        )}
        {saveState === 'error' && (
          <>
            <Typography variant="caption" color="error">{tr('Not saved.')}</Typography>
            <Button variant="text" onClick={onRetry}>{tr('Try again')}</Button>
          </>
        )}
      </Box>
      {ai && (
        <Tooltip title={tr('Each Suggest, Another option or Fix with AI uses one. When none are left, keep building with the questions; adding the plan starts a new draft.')}>
          <Typography variant="caption" color="text.secondary" tabIndex={0} sx={{ textDecoration: 'underline dotted', cursor: 'help' }}>
            {tr('AI suggestions left in this draft: {left} of {limit}', ai)}
          </Typography>
        </Tooltip>
      )}
    </Box>
  );
}

/**
 * V53 (FR-53-05, FR-53-21): every problem in words, grouped by stage, errors
 * first, each with Show me. Full screen on a phone. It updates as problems
 * are fixed, because it is worked out from the draft each time.
 */
export function ThingsToFix({ open, problems, onClose, onShowMe }: {
  open: boolean;
  problems: Problem[];
  onClose: () => void;
  onShowMe: (problem: Problem) => void;
}) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const shown = problems.filter((problem) => problem.level !== 'info');
  return (
    <Drawer anchor="right" open={open} onClose={onClose}
      slotProps={{ paper: { sx: { width: phone ? '100%' : 420, p: 2 }, role: 'dialog', 'aria-labelledby': 'pb-fix-title' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Typography id="pb-fix-title" variant="h6" component="h2" sx={{ flex: 1 }}>{tr('Things to fix')}</Typography>
        <IconButton aria-label={tr('Close')} onClick={onClose}><X size={ICON_SIZE.nav} /></IconButton>
      </Box>
      {shown.length === 0 && <Typography variant="body2">{tr('Nothing to fix')}</Typography>}
      {STAGES.map((stage) => {
        const items = shown.filter((problem) => problem.stage === stage.id);
        if (items.length === 0) {
          return null;
        }
        return (
          <Box component="section" key={stage.id} aria-label={tr(stage.label)} sx={{ mb: 2 }}>
            <Typography variant="subtitle2" component="h3" sx={{ mb: 0.5 }}>{tr(stage.label)}</Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>
              {items.map((problem) => (
                <Box component="li" key={problem.id}
                  sx={{ borderTop: 1, borderColor: 'divider', pt: 1, display: 'grid', gap: 0.5 }}>
                  <Typography variant="body2">
                    {problem.title ? <strong>{`${problem.title}: `}</strong> : null}{tr(problem.message, problem.values)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {problem.level === 'error' ? tr('Needs fixing') : tr('Your call')}
                  </Typography>
                  {problem.stage !== 'REVIEW' && (
                    <Box><Button variant="secondary" onClick={() => onShowMe(problem)}>{tr('Show me')}</Button></Box>
                  )}
                </Box>
              ))}
            </Box>
          </Box>
        );
      })}
    </Drawer>
  );
}
