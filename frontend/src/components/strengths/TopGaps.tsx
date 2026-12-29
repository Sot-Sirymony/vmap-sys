import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useI18n } from '../../i18n/I18nContext';
import { formatDate } from '../../i18n/formatDate';
import type { SelfAssessmentItem } from '../../types/vision';
import { gapCoverMethodLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';

export const MAX_TOP_GAPS = 3;

type TopGapsProps = {
  items: SelfAssessmentItem[];
  onAct: (item: SelfAssessmentItem) => void;
  onCover: (item: SelfAssessmentItem) => void;
  onLeave: (item: SelfAssessmentItem) => void;
};

/** V134 (FR-134-21, FR-134-22): the at most three gaps to work on first, each with its next action and who or what helps. */
export function TopGaps({ items, onAct, onCover, onLeave }: Readonly<TopGapsProps>) {
  const { t } = useI18n();
  return (
    <Box component="section" aria-label={t('My top 3 gaps')} sx={{ pt: 2, borderTop: '1px solid var(--border-soft)', display: 'grid', gap: 1.5 }}>
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>{t('My top 3 gaps')}</Typography>
      <Typography variant="body2" color="text.secondary">
        {items.length === 0 ? t('Choose at most three gaps below to work on first.')
          : t('Each needs a next action with a date, and somebody or something that helps, or a reason to accept it.')}
      </Typography>
      {items.map((item) => <TopGap key={item.id} item={item} onAct={onAct} onCover={onCover} onLeave={onLeave} />)}
    </Box>
  );
}

function TopGap({ item, onAct, onCover, onLeave }: Readonly<Omit<TopGapsProps, 'items'> & { item: SelfAssessmentItem }>) {
  const { t } = useI18n();
  const name = item.description;
  const next = item.nextAction;
  const accepted = item.coverMethod === 'ACCEPT';
  const obstacle = next ? `/obstacles?${new URLSearchParams({ create: 'obstacle', stepId: String(next.stepId), title: name })}` : null;
  return (
    <Box role="group" aria-label={name} sx={{ display: 'grid', gap: 0.5 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{name}</Typography>
      {!accepted && (
        <Typography variant="body2">
          {!next && t('No next action yet.')}
          {next && (
            <>
              {t('Next action:')}{' '}
              <Link component={RouterLink} to={`/steps/${next.stepId}`}>{next.title}</Link>
              {' · '}{next.dueOn ? formatDate(new Date(`${next.dueOn}T00:00`)) : t('It has no date yet. Open it to add one.')}
            </>
          )}
        </Typography>
      )}
      <Typography variant="body2">
        {item.coverMethod
          ? t('Covered: {method}: {note}', { method: t(gapCoverMethodLabels[item.coverMethod]), note: item.coverNote ?? '…' })
          : t('Nobody and nothing helps with this yet.')}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        {!accepted && (
          <Button variant={next ? 'text' : 'secondary'} aria-label={next ? t('Change the action: {name}', { name }) : t('Choose the next action: {name}', { name })} onClick={() => onAct(item)}>
            {next ? t('Change the action') : t('Choose the next action')}
          </Button>
        )}
        {!item.coverMethod && <Button variant="secondary" aria-label={t('Find help for {name}', { name })} onClick={() => onCover(item)}>{t('Find help')}</Button>}
        {/* D-17-1: an obstacle always stands on a step. */}
        {obstacle && !accepted && <Link component={RouterLink} to={obstacle} variant="body2" className="touch-link">{t('Make it an obstacle on this step')}</Link>}
        <Button variant="text" aria-label={t('Take out: {name}', { name })} onClick={() => onLeave(item)}>{t('Take out')}</Button>
      </Box>
    </Box>
  );
}
