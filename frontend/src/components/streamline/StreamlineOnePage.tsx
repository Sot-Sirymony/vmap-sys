import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { StreamlineBelief, StreamlineReview } from '../../types/streamline';
import { Button } from '../common/Button';
import { statusLabel } from '../common/StatusChip';
import { BASIS_LABELS, gapSentence, LIMIT_SOURCE_LABELS } from './groundLabels';
import { STAGE_NAMES } from './streamlineLabels';

/** FR-82-21: the checked limits; only checked facts may limit the plan. */
export function realLimits(review: StreamlineReview): StreamlineBelief[] {
  return (review.ground?.beliefs ?? []).filter((belief) => belief.limit && belief.basis === 'CHECKED');
}

function limitWords(belief: StreamlineBelief): string {
  const source = belief.limitSource ? LIMIT_SOURCE_LABELS()[belief.limitSource] : tr('Not sure');
  return belief.ownerName ? `${source} (${belief.ownerName})` : source;
}

/**
 * V82 (FR-82-21): in stages 2 to 5, the checked limits as a folded, read-only
 * list, so delete, simplify, speed up and automate are weighed against them.
 */
export function StreamlineRealLimits({ review }: { review: StreamlineReview }) {
  const [open, setOpen] = useState(false);
  const limits = realLimits(review);
  if (limits.length === 0) return null;
  return (
    <Box sx={{ ...surface('inset'), p: 1 }} data-testid="real-limits">
      <MuiButton size="small" variant="text" aria-expanded={open} aria-controls="streamline-real-limits" onClick={() => setOpen(!open)}>
        {open ? tr('Hide your real limits') : tr('Your real limits ({count})', { count: limits.length })}
      </MuiButton>
      <Box component="ul" id="streamline-real-limits" hidden={!open} sx={{ m: 0, pl: 2.5 }}>
        {limits.map((belief) => (
          <Typography component="li" variant="body2" key={belief.id}>{belief.text} · {limitWords(belief)}</Typography>
        ))}
      </Box>
    </Box>
  );
}

/** FR-82-22: the one-page summary as plain text, for Copy as text. */
export function onePageText(review: StreamlineReview): string {
  const ground = review.ground;
  const lines: string[] = [tr('Streamline: {title}', { title: review.anchorTitle }), `${review.code} · ${review.anchorCode}`, ''];
  if (ground) {
    lines.push(`${tr('The real goal')}: ${ground.realGoal ?? '—'}`, '', `${tr('What you believe')}:`);
    ground.beliefs.forEach((belief) => {
      const mark = belief.basis ? BASIS_LABELS()[belief.basis] : tr('No mark yet');
      lines.push(`- ${belief.text} (${mark}${belief.limit ? `; ${tr('limit')}: ${limitWords(belief)}` : ''})`);
    });
    if (ground.parts.length > 0) {
      lines.push('', `${tr('What it is made of')}:`);
      ground.parts.forEach((part) => lines.push(`- ${part.name}${part.cost !== null ? `: ${part.cost}` : ''}`));
      const gap = gapSentence(ground.partsTotal, ground.usualCost, ground.sharePercent);
      if (gap) lines.push(gap);
    }
    lines.push('', `${tr('New answers')}:`);
    ground.options.forEach((option) => lines.push(`- ${option.text}${option.testCode
      ? ` (${tr('Test {code}: {status}', { code: option.testCode, status: option.testStatus ? statusLabel(option.testStatus) : '' })})` : ''}`));
    lines.push('');
  }
  lines.push(...stageCounts(review));
  return lines.join('\n');
}

function stageCounts(review: StreamlineReview): string[] {
  const { summary } = review;
  const names = STAGE_NAMES();
  const simplified = review.items.filter((item) => item.simplified).length;
  const sped = review.items.filter((item) => item.speedLevers.length > 0).length;
  return [
    `${names[0]}: ${tr('{count} answered', { count: review.items.filter((item) => item.verdict !== null).length })}`,
    `${names[1]}: ${tr('{deleted} deleted · {merged} combined · {kept} kept', { deleted: summary.deleted, merged: summary.merged, kept: summary.kept })}`,
    `${names[2]}: ${tr('{count} simplified', { count: simplified })}`,
    `${names[3]}: ${tr('{count} sped up', { count: sped })}`,
    `${names[4]}: ${tr('{repeat} repeating · {remind} reminders · {delegate} delegated', { repeat: summary.repeating, remind: summary.reminders, delegate: summary.delegated })}`,
  ];
}

/**
 * V82 (FR-82-22, D-82-8): On one page. The real goal; beliefs (checked kept,
 * inherited struck through, with the word); parts and the gap; new answers
 * and their tests, with the test's status in words; then the five stages'
 * counts. Copy as text and Print are text buttons.
 */
export function StreamlineOnePage({ review }: { review: StreamlineReview }) {
  const { showToast } = useToast();
  const ground = review.ground;
  if (!ground || (ground.state === 'NOT_NEEDED' && ground.beliefs.length === 0 && ground.options.length === 0 && !ground.realGoal)) return null;
  const gap = gapSentence(ground.partsTotal, ground.usualCost, ground.sharePercent);

  async function copy() {
    try {
      await navigator.clipboard.writeText(onePageText(review));
      showToast(tr('Copied.'));
    } catch {
      showToast(tr('Could not copy. Select the text and copy it instead.'));
    }
  }

  return (
    <Box component="section" aria-labelledby="one-page-title" sx={{ ...surface('card'), display: 'grid', gap: 1.5 }} data-testid="one-page">
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography id="one-page-title" variant="h2">{tr('On one page')}</Typography>
        <Box sx={{ display: 'flex', gap: 0.5 }} className="no-print">
          <Button variant="text" onClick={() => void copy()}>{tr('Copy as text')}</Button>
          <Button variant="text" onClick={() => window.print()}>{tr('Print')}</Button>
        </Box>
      </Box>
      <Typography variant="body1"><strong>{tr('The real goal')}:</strong> {ground.realGoal ?? '—'}</Typography>
      <Box>
        <Typography variant="subtitle2" component="h3">{tr('What you believe')}</Typography>
        {ground.beliefs.length === 0 ? <Typography variant="body2">—</Typography> : (
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {ground.beliefs.map((belief) => (
              <Typography component="li" variant="body2" key={belief.id}>
                <Box component="span" sx={belief.basis === 'INHERITED' ? { textDecoration: 'line-through', color: 'var(--text-secondary)' } : undefined}>
                  {belief.text}
                </Box>
                {' · '}<strong>{belief.basis ? BASIS_LABELS()[belief.basis] : tr('No mark yet')}</strong>
                {belief.limit && ` · ${tr('Limit: {source}', { source: limitWords(belief) })}`}
              </Typography>
            ))}
          </Box>
        )}
      </Box>
      {ground.parts.length > 0 && (
        <Box>
          <Typography variant="subtitle2" component="h3">{tr('What it is made of')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {ground.parts.map((part) => <Typography component="li" variant="body2" key={part.id}>{part.name}{part.cost !== null && `: ${part.cost}`}</Typography>)}
          </Box>
          {gap && <Typography variant="body2" sx={{ fontWeight: 600 }}>{gap}</Typography>}
        </Box>
      )}
      <Box>
        <Typography variant="subtitle2" component="h3">{tr('New answers')}</Typography>
        {ground.options.length === 0 ? <Typography variant="body2">—</Typography> : (
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {ground.options.map((option) => (
              <Typography component="li" variant="body2" key={option.id}>
                {option.text}
                {option.testCode && ` · ${tr('Test {code}: {status}', { code: option.testCode, status: option.testStatus ? statusLabel(option.testStatus) : '' })}`}
              </Typography>
            ))}
          </Box>
        )}
      </Box>
      <Box>
        <Typography variant="subtitle2" component="h3">{tr('The five stages')}</Typography>
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {stageCounts(review).map((line) => <Typography component="li" variant="body2" key={line}>{line}</Typography>)}
        </Box>
      </Box>
    </Box>
  );
}
