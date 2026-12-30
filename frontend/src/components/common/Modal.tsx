import type { SetURLSearchParams } from 'react-router';
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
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
import './Modal.css';

/**
 * V121: a list page shown only for its window. It reads its parameters from here and not from the address,
 * and draws nothing but what it opens.
 *
 * It lives with the dialog that reads it, so that the sign-in page loads no file of its own for it (NFR-100-01).
 */
export type FormLayer = {
  params: URLSearchParams;
  setParams: SetURLSearchParams;
  /** A window of this layer is on the screen; the answer is called when it goes. */
  opened: () => () => void;
  /** The record the window's form has just added. */
  created: (id: number) => void;
  /** D-121-4: the way to the page of the record being edited, shown inside the window. */
  link?: ReactNode;
  /** V107 (FR-107-12, FR-107-13): the form was opened from a private entry. */
  fromEntry?: FromEntry;
};

/** V107: what a form needs to know about the entry it was opened from. `key` names the entry for unsaved text. */
export type FromEntry = { key: string; goalId?: number | null; hasCoach: boolean };

export const FormLayerContext = createContext<FormLayer | null>(null);

export const useFormLayer = () => useContext(FormLayerContext);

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
  /** V135 (FR-135-15): the two-column window of a record, with the icon of its kind and its own look. */
  record?: RecordFrame;
  /** V141 (FR-141-12): the way to the page of what is edited, unless the layer this window is in has its own. */
  link?: ReactNode;
};

export type RecordFrame = { icon: ReactNode; className?: string; style?: CSSProperties };

/** V71 (FR-71-20): the widths where a sheet fills the screen. */
export const PHONE_QUERY = '(max-width:599.95px)';

/** V116 (FR-116-14): above an open keyboard the title and the buttons stay in view only when this much is left for the fields. */
const ROOM_FOR_FIELDS = 160;

export function Modal({ title, children, onClose, footer, fullScreenOnPhone = false, locked = false, record, link }: ModalProps) {
  // State, not a ref: the dialog's content is put on the page after the first effects have run.
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const phone = useMediaQuery(PHONE_QUERY);
  const [scrolls, setScrolls] = useState(false);
  const keyboardInset = useKeyboardInset();
  const [low, setLow] = useState(false);
  useEffect(() => {
    const paper = content?.parentElement;
    if (!keyboardInset || !content || !paper) {
      setLow(false);
      return;
    }
    const bars = [...paper.children].reduce((height, part) => (part === content ? height : height + (part as HTMLElement).offsetHeight), 0);
    setLow(window.innerHeight - keyboardInset - bars < ROOM_FOR_FIELDS);
  }, [keyboardInset, content]);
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
    <Dialog open onClose={locked ? undefined : onClose} maxWidth={record ? false : 'sm'} fullWidth fullScreen={fullScreenOnPhone && phone}
      slotProps={record && { paper: { className: `record-form-window ${record.className ?? ''}`, style: record.style } }}
      className={low ? 'dialog--low' : undefined}
      sx={keyboardInset > 0 ? { bottom: `${keyboardInset}px` } : undefined}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        {record ? <span className="record-form-title"><span className="record-kind-icon">{record.icon}</span>{title}</span> : title}
        <IconButton aria-label={tr('Close')} onClick={onClose} disabled={locked} size="small" sx={{ minWidth: 44, minHeight: 44 }}>
          <X size={ICON_SIZE.nav} />
        </IconButton>
      </DialogTitle>
      {/* A long sheet with no field inside still scrolls from the keyboard. */}
      <DialogContent ref={setContent} tabIndex={scrolls ? 0 : undefined}><PartErrorBoundary>
        {layer?.link ?? (link && <p className="form-window-link">{link}</p>)}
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
