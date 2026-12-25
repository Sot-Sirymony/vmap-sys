import { Link } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { semanticTints } from '../../theme';
import type { DashboardAttention, DashboardSignals } from '../../types/vision';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { planFindings } from './planFindings';
import { hiddenText, hiddenTrouble } from './planSignals';

/**
 * The method's own rules, checked against the user's records: every place to
 * fix, with its count. V102 (FR-102-17, FR-102-18): the first screen shows the
 * three most serious ones (NeedsAttention); this full list is in Plan quality.
 */
export function AttentionPanel({ attention, signals, visionAreaId }: Readonly<{ attention: DashboardAttention | undefined; signals?: DashboardSignals; visionAreaId?: string }>) {
  if (!attention) {
    return null;
  }

  const findings = planFindings(attention, signals, visionAreaId);
  // V102.1 (BRD 6.4): hidden trouble is counted, not named, and the map is not called clear over it.
  const hidden = hiddenTrouble(attention, signals);
  const hiddenLine = hidden > 0 && (
    <Typography variant="body2" color="text.secondary" sx={{ pt: 1.5 }}>
      {hiddenText(hidden)}
    </Typography>
  );

  if (findings.length === 0 && hidden > 0) {
    return <Card><CardContent>{hiddenLine}</CardContent></Card>;
  }

  if (findings.length === 0) {
    return (
      <Card>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 2.5 }}>
          <Box sx={{ color: semanticTints.positive.fg, display: 'flex' }}>
            <CheckCircle2 size={ICON_SIZE.nav} />
          </Box>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Your map holds together')}</Typography>
            <Typography variant="caption" color="text.secondary">
              {tr('Every dream has goals, every goal has steps, every complex step has tasks, and nothing is blocked without someone to unblock it.')}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        avatar={
          <Box sx={{ color: semanticTints.warning.fg, display: 'flex' }}>
            <CircleAlert size={ICON_SIZE.bar} />
          </Box>
        }
        title={tr('Everything to fix in the plan')}
        slotProps={{ title: { component: 'h3' } }}
        subheader={tr('Places where the map has a dead end — nothing below can move until these are fixed')}
      />
      <CardContent sx={{ pt: 0 }}>
        <Stack divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>
          {findings.map((finding) => (
            <Stack
              key={finding.key}
              component={Link}
              to={finding.to}
              direction="row"
              sx={{
                alignItems: 'center',
                gap: 2,
                py: 2,
                textDecoration: 'none',
                color: 'inherit',
                '&:hover .attention-action': { textDecoration: 'underline' },
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 'var(--radius-md)',
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: semanticTints.warning.bg,
                  color: semanticTints.warning.fg,
                }}
              >
                <finding.icon size={ICON_SIZE.bar} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{finding.title}</Typography>
                  <Chip
                    size="small"
                    label={tr(finding.count === 1 ? tr('1 issue') : '{count} issues', { count: finding.count })}
                    sx={{ height: 20, fontWeight: 700, fontSize: 'var(--font-caption)' }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary">{finding.why}</Typography>
              </Box>
              <Typography
                className="attention-action"
                variant="body2"
                sx={{ color: 'primary.main', fontWeight: 600, flexShrink: 0 }}
              >
                {finding.action}
              </Typography>
            </Stack>
          ))}
        </Stack>
        {hiddenLine}
      </CardContent>
    </Card>
  );
}
