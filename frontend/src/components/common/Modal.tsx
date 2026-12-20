import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

type ModalProps = {
  title: string;
  children: ReactNode;
  onClose: () => void;
  /**
   * V71 (FR-71-20): the sheet's buttons, kept in a bar under the scrolling
   * content so the main button never scrolls out of reach.
   */
  footer?: ReactNode;
  /** V71 (FR-71-20): on a phone (up to 599 px) the sheet fills the screen. */
  fullScreenOnPhone?: boolean;
};

/** V71 (FR-71-20): the widths where a sheet fills the screen. */
export const PHONE_QUERY = '(max-width:599.95px)';

export function Modal({ title, children, onClose, footer, fullScreenOnPhone = false }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const phone = useMediaQuery(PHONE_QUERY);

  // FR-22.3: MUI's focus trap focuses the dialog paper on open, overriding
  // React's autoFocus. Once the trap has settled, hand focus to the field
  // marked data-autofocus (set by Input/Textarea autoFocus) so typing can
  // start immediately.
  useEffect(() => {
    const timer = setTimeout(() => {
      contentRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreenOnPhone && phone}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        {title}
        <IconButton aria-label={tr('Close')} onClick={onClose} size="small" sx={{ minWidth: 44, minHeight: 44 }}>
          <X size={ICON_SIZE.nav} />
        </IconButton>
      </DialogTitle>
      <DialogContent ref={contentRef}>{children}</DialogContent>
      {footer && (
        <DialogActions data-testid="modal-footer"
          sx={{
            borderTop: 1, borderColor: 'divider', flexWrap: 'wrap', gap: 1, px: 2, pt: 1,
            pb: 'calc(8px + env(safe-area-inset-bottom, 0px))',
            '& .MuiButton-root': { minHeight: 44, minWidth: 44 },
          }}>
          {footer}
        </DialogActions>
      )}
    </Dialog>
  );
}
