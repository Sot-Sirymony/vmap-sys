import { CheckCircle2, ChevronDown, ChevronUp, Circle, MinusCircle } from 'lucide-react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';
import type { PlanStatusStage } from '../../types/vision';
import { builderPath, OLD_PAGE, rowAction, stagePath } from './checklistActions';
import { missingTotal, NOTHING_NEEDED_ROWS, ROW_NAMES, rowDetail, stateOf } from './checklistText';
import { ICON_SIZE } from '../../design/sizes';

type Props = {
  stage: PlanStatusStage;
  dreamId: number;
  /** FR-54-05: the first open core row: its action is the main button, Do this next. */
  primary: boolean;
  expanded: boolean;
  onToggle: () => void;
  /** FR-54-07: a missing goal or step opens the record drawer. */
  onOpenItem: (kind: 'goal' | 'step', id: number) => void;
  onNothingNeeded: () => void;
  onChange: () => void;
  onFocusRow: () => void;
  error?: string;
};

const STATE_WORD = { DONE: 'Done', TODO: 'To do', NOTHING_NEEDED: 'Nothing needed' } as const;

/**
 * V54 (FR-54-05 to 09): one Plan checklist row. The state is an icon and a
 * word, the detail is written in the user's language, and every row has its
 * own action. An open core row with missing items expands to name them.
 */
export function ChecklistRow({ stage, dreamId, primary, expanded, onToggle, onOpenItem, onNothingNeeded, onChange, onFocusRow, error }: Props) {
  const navigate = useNavigate();
  const state = stateOf(stage);
  const name = tr(ROW_NAMES[stage.key] ?? stage.label);
  const action = rowAction(stage, dreamId);
  const missing = stage.missing ?? [];
  const total = missingTotal(stage);
  const canExpand = state === 'TODO' && missing.length > 0;
  const listId = `checklist-missing-${stage.key}`;
  const Icon = state === 'DONE' ? CheckCircle2 : state === 'NOTHING_NEEDED' ? MinusCircle : Circle;

  return (
    <Box component="li" onFocusCapture={onFocusRow}
      sx={{ listStyle: 'none', py: 1.25, borderTop: 1, borderColor: 'divider', '&:first-of-type': { borderTop: 0 } }}>
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', flexDirection: { xs: 'column', sm: 'row' } }}>
        <Box sx={{ display: 'flex', gap: 1.5, flex: 1, minWidth: 0 }}>
          <Box sx={{ mt: 0.25, flexShrink: 0, color: state === 'TODO' ? 'text.secondary' : 'success.main' }} aria-hidden>
            <Icon size={ICON_SIZE.nav} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {name}{' '}
              <Typography component="span" variant="caption" color="text.secondary">· {tr(STATE_WORD[state])}</Typography>
            </Typography>
            <Typography variant="body2" color="text.secondary">{rowDetail(stage)}</Typography>
            {state === 'NOTHING_NEEDED' && stage.nothingNeededNote && (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>{stage.nothingNeededNote}</Typography>
            )}
            {canExpand && (
              <MuiButton size="small" variant="text" aria-expanded={expanded} aria-controls={listId} onClick={onToggle}
                endIcon={expanded ? <ChevronUp size={ICON_SIZE.inline} /> : <ChevronDown size={ICON_SIZE.inline} />} sx={{ px: 0, mt: 0.5 }}>
                {expanded ? tr('Hide what is missing') : tr('Show what is missing')}
              </MuiButton>
            )}
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gap: 0.5, justifyItems: { xs: 'stretch', sm: 'end' }, width: { xs: '100%', sm: 'auto' } }}>
          {state === 'NOTHING_NEEDED' ? (
            <Button variant="secondary" onClick={onChange} aria-label={tr('Change {row}', { row: name })}>{tr('Change')}</Button>
          ) : (
            <Button variant={primary ? 'primary' : 'secondary'} onClick={() => navigate(action.path)}
              aria-label={primary ? tr('Do this next: {action}', { action: tr(action.label) }) : `${tr(action.label)} · ${name}`}>
              {primary ? tr('Do this next') : tr(action.label)}
            </Button>
          )}
          {state === 'TODO' && NOTHING_NEEDED_ROWS.has(stage.key) && (
            <MuiButton size="small" variant="text" onClick={onNothingNeeded}>{tr('Nothing needed for now')}</MuiButton>
          )}
          {state === 'TODO' && action.builder && OLD_PAGE[stage.key] && (
            // D-35-4: the page this was done on before stays one click away.
            <Link component={RouterLink} to={stagePath(stage.key, dreamId)} variant="caption">
              {tr('or open the {page} page', { page: tr(OLD_PAGE[stage.key]) })}
            </Link>
          )}
        </Box>
      </Box>
      {error && <Typography role="alert" variant="body2" color="error" sx={{ mt: 0.5 }}>{error}</Typography>}
      {canExpand && expanded && (
        <Box id={listId} sx={{ mt: 1, ml: { xs: 0, sm: 4 } }}>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {missing.map((item) => (
              <li key={item.id}>
                <Link component="button" type="button" variant="body2" onClick={() => onOpenItem(stage.key === 'STEPS' ? 'goal' : 'step', item.id)}>
                  {item.code ? `${item.code} · ${item.title}` : item.title}
                </Link>
              </li>
            ))}
          </Box>
          {total > missing.length && (
            <Typography variant="body2" color="text.secondary">{tr('and {count} more', { count: total - missing.length })}</Typography>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 1 }}>
            <Button variant="secondary" onClick={() => navigate(builderPath(stage.key, dreamId, missing[0]?.goalId) ?? stagePath(stage.key, dreamId))}>
              {tr('Fix in Build my plan')}
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}
