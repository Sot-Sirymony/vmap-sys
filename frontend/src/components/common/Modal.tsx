import { Link } from 'react-router';
import { useFormLayer } from '../in-place/formLayer';
import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { PartErrorBoundary } from './PartErrorBoundary';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';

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
  /** V94 (FR-94-32): a request is running, so Escape, a tap outside and Close do nothing. */
  locked?: boolean;
};

/** V71 (FR-71-20): the widths where a sheet fills the screen. */
export const PHONE_QUERY = '(max-width:599.95px)';

export function Modal({ title, children, onClose, footer, fullScreenOnPhone = false, locked = false }: ModalProps) {
  // State, not a ref: the dialog's content is put on the page after the first effects have run.
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const phone = useMediaQuery(PHONE_QUERY);
  const [scrolls, setScrolls] = useState(false);
  const keyboardInset = useKeyboardInset();
  // V121: a window of a page that is shown only for its windows.
  const layer = useFormLayer();
  const opened = layer?.opened;
  useEffect(() => opened?.(), [opened]);

  useEffect(() => {
    if (!content || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => setScrolls(content.scrollHeight > content.clientHeight
      && !content.querySelector('a[href], button, input, select, textarea, [tabindex]')));
    observer.observe(content);
    return () => observer.disconnect();
  }, [content]);

  // FR-22.3: MUI's focus trap focuses the dialog paper on open, overriding
  // React's autoFocus. Once the trap has settled, hand focus to the field
  // marked data-autofocus (set by Input/Textarea autoFocus) so typing can
  // start immediately.
  useEffect(() => {
    const timer = setTimeout(() => {
      // Not when the person, or a message of a refused save (V94), is already somewhere in the content.
      if (!content?.contains(document.activeElement)) {
        content?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [content]);

  return (
    <Dialog open onClose={locked ? undefined : onClose} maxWidth="sm" fullWidth fullScreen={fullScreenOnPhone && phone}
      sx={keyboardInset > 0 ? { bottom: `${keyboardInset}px` } : undefined}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        {title}
        <IconButton aria-label={tr('Close')} onClick={onClose} disabled={locked} size="small" sx={{ minWidth: 44, minHeight: 44 }}>
          <X size={ICON_SIZE.nav} />
        </IconButton>
      </DialogTitle>
      {/* A long sheet with no field inside still scrolls from the keyboard. */}
      <DialogContent ref={setContent} tabIndex={scrolls ? 0 : undefined}><PartErrorBoundary>
        {layer?.link && <p className="form-window-link"><Link to={layer.link.to}>{layer.link.label}</Link></p>}
        {children}
      </PartErrorBoundary></DialogContent>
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
