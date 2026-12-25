import { Link } from 'react-router';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { CircleCheck } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { AttentionLine } from './planFindings';
import { cardSurface } from './surface';

const oneLine = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** V102 (FR-102-16, FR-102-17): what is wrong, on the first screen: at most three lines, each with one way on. V102.1: hidden says how much more is on hidden items. */
export function NeedsAttention({ loading, lines, hidden = null }: Readonly<{ loading: boolean; lines: AttentionLine[]; hidden?: string | null }>) {
  return (
    <Box component="section" aria-labelledby="needs-attention" aria-busy={loading || undefined} sx={cardSurface}>
      <Box component="h3" id="needs-attention" sx={{ m: 0, mb: 0.5, fontSize: 'var(--font-body)', lineHeight: 1.5, fontWeight: 600 }}>{tr('Needs attention')}</Box>
      {loading && <Box aria-hidden="true" sx={{ display: 'grid', gap: 1, pt: 1 }}><Skeleton variant="rounded" height={36} /><Skeleton variant="rounded" height={36} /></Box>}
      {!loading && lines.length === 0 && !hidden && (
        <Box component="p" sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 1, minHeight: 44, color: 'var(--text-secondary)' }}>
          <Box component="span" sx={{ display: 'inline-flex', color: 'var(--st-done-fg)' }}><CircleCheck size={ICON_SIZE.control} aria-hidden="true" /></Box>
          {tr('Nothing is blocked, late or missing in your plan.')}
        </Box>
      )}
      {!loading && lines.length > 0 && (
        <Box component="ul" aria-labelledby="needs-attention" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {lines.map((line, index) => (
            <Box component="li" key={line.key} sx={{ borderTop: index > 0 ? '1px solid var(--divider)' : undefined }}>
              <Box component={Link} to={line.to} className="attention-line">
                <Box component="span" sx={{ display: 'inline-flex', color: 'var(--text-secondary)' }}><line.icon size={ICON_SIZE.control} aria-hidden="true" /></Box>
                <Box component="span" sx={{ minWidth: 0, display: 'grid' }}>
                  <Box component="span" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{line.text}</Box>
                  {line.detail && <Box component="span" title={line.detail} sx={{ ...oneLine, fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>{line.detail}</Box>}
                </Box>
                <b>{line.action}</b>
              </Box>
            </Box>
          ))}
        </Box>
      )}
      {!loading && hidden && <Box component="p" sx={{ m: 0, pt: 1, color: 'var(--text-secondary)' }}>{hidden}</Box>}
    </Box>
  );
}
