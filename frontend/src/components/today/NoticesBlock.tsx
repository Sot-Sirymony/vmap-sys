import { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';

export type Notice = {
  id: string;
  text: string;
  actionLabel: string;
  onAction: () => void;
  /** V71 (FR-71-13): Catch up's action is the page's one primary button while it shows. */
  primary?: boolean;
  /** V71 (FR-71-10): "Not now" instead of "Hide for today". It still hides until tomorrow, on this device (Q-71-03). */
  hideLabel?: string;
  /** V104 (FR-104-10): stays until what it says is dealt with; it has no Hide. */
  keep?: boolean;
};

/** FR-52-03: at most three show; the rest wait behind "{n} more". */
export const NOTICES_SHOWN = 3;

/**
 * V52 (FR-52-03): one line per notice, most important first, each with its
 * own action and Hide for today. Nothing shows when there is nothing to say.
 */
export function NoticesBlock({ notices, onHide, title, testId = 'today-notices' }: Readonly<{
  notices: Notice[]; onHide: (id: string) => void;
  /** BRD 131 (FR-131-20): the practice column's card is headed "Reminders". */
  title?: string;
  testId?: string;
}>) {
  const [all, setAll] = useState(false);
  if (notices.length === 0) return null;
  const shown = all ? notices : notices.slice(0, NOTICES_SHOWN);
  const more = notices.length - shown.length;
  return (
    <Card component="section" aria-label={title ?? tr('Notices')} data-testid={testId} variant="outlined">
      <CardContent sx={{ py: 1, '&:last-child': { pb: 1 } }}>
        {title && <Typography variant="subtitle2" component="h2" sx={{ py: 0.5 }}>{title}</Typography>}
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {shown.map((notice) => (
            <Box component="li" key={notice.id}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', py: 0.5, borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
              <Typography variant="body2" sx={{ flex: '1 1 14rem' }}>{notice.text}</Typography>
              <Button variant={notice.primary ? 'primary' : 'secondary'} onClick={notice.onAction}>{notice.actionLabel}</Button>
              {!notice.keep && (
                <Button variant="text" onClick={() => onHide(notice.id)}
                  aria-label={`${notice.hideLabel ?? tr('Hide for today')}: ${notice.text}`}>
                  {notice.hideLabel ?? tr('Hide for today')}
                </Button>
              )}
            </Box>
          ))}
        </Box>
        {more > 0 && <Button variant="text" onClick={() => setAll(true)}>{tr('{count} more', { count: more })}</Button>}
      </CardContent>
    </Card>
  );
}
