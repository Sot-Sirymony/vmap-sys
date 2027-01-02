import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { listSharedByMe, revokePlanShare } from '../api/planShareApi';
import { revokeReportShare, unshareReportWithCoach } from '../api/savedReportApi';
import { shareSituation } from '../api/situationApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useOptionalToast } from '../context/ToastContext';
import { formatDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import type { SharedItem } from '../types/vision';
import { openedWords } from '../utils/sharedItems';
import { PageSection } from './PageSection';

const KIND: Record<SharedItem['kind'], string> = { PLAN: tr('Plan'), REPORT: tr('Report'), COACH: tr('Report for your coach'),
  SITUATION: tr('Your situation, strengths and gaps') };

const day = (iso: string) => formatDate(new Date(iso), { year: true });
const pathOf = (item: SharedItem) => (item.kind === 'SITUATION' ? '/my-situation' : item.kind === 'PLAN' ? `/dreams/${item.recordId}` : `/vision-map/reports/${item.recordId}`);

/** The name of the page is ours, so it is in the person's language; the other titles are theirs. */
const titleOf = (item: SharedItem) => (item.kind === 'SITUATION' ? tr('My situation') : item.title);

function stateOf(item: SharedItem) {
  if (!item.open) return item.revokedAt ? tr('Stopped') : tr('Ended');
  return item.paused ? tr('Paused') : tr('Open');
}

function stop(token: string, item: SharedItem) {
  if (item.kind === 'SITUATION') return shareSituation(token, false);
  if (item.kind === 'PLAN') return revokePlanShare(token, item.id);
  return item.kind === 'REPORT' ? revokeReportShare(token, item.recordId, item.id) : unshareReportWithCoach(token, item.recordId);
}

function SharedRow({ item, onStop }: Readonly<{ item: SharedItem; onStop: () => void }>) {
  const times = [
    tr('Shared since {date}', { date: day(item.createdAt) }),
    item.revokedAt ? tr('Stopped on {date}', { date: day(item.revokedAt) })
      : item.expiresAt && (item.open ? tr('Works until {date}', { date: day(item.expiresAt) }) : tr('Ended on {date}', { date: day(item.expiresAt) })),
    item.viewCount != null && openedWords(item.viewCount),
    item.lastViewedAt && tr('last on {date}', { date: day(item.lastViewedAt) }),
  ].filter(Boolean).join(' · ');
  return (
    <Box component="li" sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap', borderTop: 1, borderColor: 'divider', py: 1.5,
      '&:first-of-type': { borderTop: 0 } }}>
      <Box sx={{ flex: '1 1 240px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link component={RouterLink} to={pathOf(item)}>{titleOf(item)}</Link>
          <Chip size="small" label={stateOf(item)} />
        </Box>
        <Typography variant="body2">
          {KIND[item.kind]}{item.sharedFor ? ` · ${tr('For {name}', { name: item.sharedFor })}` : ''}
        </Typography>
        <Typography variant="body2" color="text.secondary">{times}</Typography>
        {item.paused && (
          <Typography variant="body2" color="text.secondary">
            {item.kind === 'PLAN' ? tr('It opens nothing while the dream is archived or hidden.') : tr('It opens nothing while the report is archived.')}
          </Typography>
        )}
      </Box>
      {item.open && (
        <Button variant="secondary" onClick={onStop} aria-label={tr('Stop: {title}', { title: titleOf(item) })}>{tr('Stop')}</Button>
      )}
    </Box>
  );
}

/**
 * V108 (FR-108-16 to FR-108-18): every link and report the person shares, in
 * one place. A new link is still made on the dream or the report.
 */
export function SharedByMePage() {
  const { token } = useAuth();
  const toast = useOptionalToast();
  const [items, setItems] = useState<SharedItem[] | null>(null);
  const [error, setError] = useState('');
  const [showEnded, setShowEnded] = useState(false);
  const [stopping, setStopping] = useState<SharedItem | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      setItems(await listSharedByMe(token));
    } catch (loadError) {
      setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load what you share.'));
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const open = items?.filter((item) => item.open) ?? [];
  const ended = items?.filter((item) => !item.open) ?? [];
  const list = (shown: SharedItem[], label: string) => (
    <Box component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {shown.map((item) => <SharedRow key={`${item.kind}-${item.id}`} item={item} onStop={() => setStopping(item)} />)}
    </Box>
  );

  return (
    <PageSection title={tr('Shared by me')}
      subtitle={tr('Every plan and report others can open now. Make a new link on the page of the dream or the report.')}>
      {error && (
        <Box sx={{ display: 'grid', gap: 1.5, justifyItems: 'start' }}>
          <ErrorMessage message={error} />
          <Button onClick={() => void load()}>{tr('Try again')}</Button>
        </Box>
      )}
      {items === null && !error && <Loading />}
      {items && (
        <Card>
          <CardContent sx={{ display: 'grid', gap: 1.5 }}>
            {open.length > 0 ? list(open, tr('Shared now')) : <Typography variant="body1">{tr('Nothing is shared by a link now.')}</Typography>}
            {ended.length > 0 && (
              <Box>
                <Button variant="text" aria-expanded={showEnded} onClick={() => setShowEnded((shown) => !shown)}>
                  {showEnded ? tr('Hide ended') : tr('Show ended ({count})', { count: ended.length })}
                </Button>
              </Box>
            )}
            {showEnded && ended.length > 0 && list(ended, tr('Ended and stopped'))}
          </CardContent>
        </Card>
      )}
      {stopping && (
        <ConfirmDialog
          title={tr('Stop sharing "{title}"?', { title: titleOf(stopping) })}
          message={stopping.kind === 'SITUATION' ? tr('Your coach can no longer read your situation, strengths and gaps.') : stopping.kind === 'COACH' ? tr('Your coach can no longer open this report.')
            : tr('People who have it lose access at once. A new link has another address.')}
          confirmLabel={tr('Stop sharing')}
          danger
          onConfirm={async () => {
            await stop(token ?? '', stopping);
            toast?.showToast(tr('Sharing stopped.'));
            await load();
          }}
          onClose={() => setStopping(null)}
        />
      )}
    </PageSection>
  );
}
