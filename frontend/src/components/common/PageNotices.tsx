import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

export type PageNotice = {
  key: string;
  text: ReactNode;
  /** An outline or text button that acts on the notice. */
  action?: ReactNode;
  /** Shown as a small close button when the notice can be dismissed. */
  onClose?: () => void;
};

/**
 * V78 (FR-78-05, FR-78-06): a page's standing notices in one area of short lines,
 * above the content, with no coloured stripe (DESIGN.md). Errors stay next to the
 * action that caused them. Nothing shows when no notice applies.
 */
export function PageNotices({ notices }: Readonly<{ notices: ReadonlyArray<PageNotice | false | null | undefined> }>) {
  const shown = notices.filter((notice): notice is PageNotice => Boolean(notice));
  if (shown.length === 0) {
    return null;
  }
  return (
    <Box component="section" className="page-notices" aria-label={tr('Needs your attention')}>
      {shown.map((notice) => (
        <div className="page-notices__line" role="status" key={notice.key}>
          <span>{notice.text}</span>
          {(notice.action || notice.onClose) && (
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
              {notice.action}
              {notice.onClose && (
                <IconButton size="small" aria-label={tr('Dismiss')} onClick={notice.onClose}>
                  <X size={ICON_SIZE.control} aria-hidden="true" />
                </IconButton>
              )}
            </Box>
          )}
        </div>
      ))}
    </Box>
  );
}
