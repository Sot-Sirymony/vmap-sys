import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { CircleCheck, Circle } from 'lucide-react';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { ReportFormat } from '../../api/reportApi';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';

/** V50 FR-50-09: what is done in each of the four steps. */
export type PrepareSteps = { covers: boolean; words: boolean; checked: boolean; sent: boolean };

export function stepsDone(steps: PrepareSteps) {
  return [steps.covers, steps.words, steps.checked, steps.sent].filter(Boolean).length;
}

function Step({ number, title, done, children }: Readonly<{ number: number; title: string; done: boolean; children: ReactNode }>) {
  const Icon = done ? CircleCheck : Circle;
  return (
    <Box component="li" sx={{ display: 'grid', gap: 1, py: 1.5, borderBottom: '1px solid var(--divider)', '&:last-of-type': { borderBottom: 0 } }}
      aria-label={tr('Step {number}: {title}, {state}', { number, title, state: done ? tr('done') : tr('to do') })}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Icon size={ICON_SIZE.nav} aria-hidden="true" color={done ? 'var(--st-done)' : 'var(--text-secondary)'} />
        <Typography component="h3" sx={{ fontWeight: 600, fontSize: 'var(--font-body)', flex: 1 }}>{number}. {title}</Typography>
        <Typography component="span" sx={{ fontSize: 'var(--font-caption)', color: done ? 'var(--st-done-fg)' : 'var(--text-secondary)', fontWeight: 600 }}>
          {done ? tr('Done') : tr('To do')}
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gap: 1, pl: 3.25 }}>{children}</Box>
    </Box>
  );
}

const FORMATS: { format: ReportFormat; label: string }[] = [
  { format: 'pdf', label: 'PDF' },
  { format: 'pptx', label: 'PowerPoint' },
  { format: 'xlsx', label: 'Excel' },
  { format: 'html', label: 'HTML' },
];

/**
 * V50 FR-50-09: Prepare a report, in four steps: 1 What it covers, 2 Your
 * words, 3 Check (Preview as reader), 4 Send. Each step says done or to do
 * in words (NFR-50-02). Steps go in any order, except that sending a file or
 * a link needs the report finalised first, as before (RM-FR-46).
 */
export function PrepareReportPanel({
  steps, coversText, isDraft, archived, busy, downloading, canShare, suggesting, onCoversConfirmed, onWrite, onSuggest, onPreview,
  onFinalise, onDownload, onShareLink, onShareCoach, onHide,
}: Readonly<{
  steps: PrepareSteps;
  coversText: string;
  isDraft: boolean;
  archived: boolean;
  busy: boolean;
  downloading: ReportFormat | null;
  /** False with the reason as text when links and coach sharing cannot be made. */
  canShare: true | string;
  suggesting: boolean;
  onCoversConfirmed: () => void;
  onWrite: () => void;
  onSuggest?: () => void;
  onPreview: () => void;
  onFinalise: () => void;
  onDownload: (format: ReportFormat) => void;
  onShareLink: () => void;
  onShareCoach: () => void;
  onHide?: () => void;
}>) {
  const done = stepsDone(steps);
  return (
    <Box component="aside" aria-labelledby="prepare-report-title" className="prepare-panel"
      sx={{ ...surface('card'), display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
        <Typography id="prepare-report-title" component="h2" sx={{ fontWeight: 600, fontSize: 'var(--font-body)', flex: 1 }}>
          {tr('Prepare a report')}
        </Typography>
        {onHide && <Button variant="text" onClick={onHide}>{tr('Hide steps')}</Button>}
      </Box>
      <Typography variant="body2" color="text.secondary" role="status">{tr('{done} of 4 steps done', { done })}</Typography>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        <Step number={1} title={tr('What it covers')} done={steps.covers}>
          <Typography variant="body2">{coversText}</Typography>
          {!steps.covers && isDraft && (
            <Box><Button variant="secondary" onClick={onCoversConfirmed}>{tr('This is right')}</Button></Box>
          )}
          {isDraft && <Typography variant="caption" color="text.secondary">{tr('To change it, use Change above the report.')}</Typography>}
        </Step>
        <Step number={2} title={tr('Your words')} done={steps.words}>
          <Typography variant="body2">{tr('Say what went well, what is at risk and what you need. A short note is enough.')}</Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={onWrite}>{isDraft ? tr('Write your words') : tr('Read your words')}</Button>
            {isDraft && onSuggest && (
              <Button variant="text" onClick={onSuggest} disabled={suggesting}>{suggesting ? tr('Suggesting…') : tr('Suggest a draft')}</Button>
            )}
          </Box>
        </Step>
        <Step number={3} title={tr('Check')} done={steps.checked}>
          <Typography variant="body2">{tr('See the report exactly as your reader will.')}</Typography>
          <Box><Button variant="secondary" onClick={onPreview}>{tr('Preview as reader')}</Button></Box>
        </Step>
        <Step number={4} title={tr('Send')} done={steps.sent}>
          {isDraft && (
            <>
              <Typography variant="body2">{tr('Finalise first: the figures are then fixed, so your reader sees what you checked.')}</Typography>
              <Box><Button onClick={onFinalise} disabled={busy || archived}>{tr('Finalise and fix the figures')}</Button></Box>
            </>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }} role="group" aria-label={tr('Download a file')}>
            {FORMATS.map(({ format, label }) => (
              <Button key={format} variant="secondary" disabled={busy || archived || downloading !== null} onClick={() => onDownload(format)}>
                {downloading === format ? tr('Preparing…') : label}
              </Button>
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" disabled={canShare !== true} onClick={onShareLink}>{tr('Share link')}</Button>
            <Button variant="secondary" disabled={canShare !== true} onClick={onShareCoach}>{tr('Share with my coach')}</Button>
          </Box>
          {canShare !== true && <Typography variant="caption" color="text.secondary">{canShare}</Typography>}
        </Step>
      </Box>
    </Box>
  );
}
