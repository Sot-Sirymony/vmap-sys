import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { PartErrorBoundary } from './PartErrorBoundary';

type BottomSheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * V85 (FR-85-09, FR-85-12): a sheet that slides up from the bottom of a phone
 * screen, with its title and a Close button. Focus stays inside it while it is
 * open, and Back, Escape or a tap outside closes it.
 */
export function BottomSheet({ open, title, onClose, children }: Readonly<BottomSheetProps>) {
  const titleId = useId();
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { className: 'bottom-sheet', role: 'dialog', 'aria-labelledby': titleId } }}
    >
      <div className="bottom-sheet-head">
        <h2 id={titleId} className="bottom-sheet-title">{title}</h2>
        <IconButton aria-label={tr('Close')} onClick={onClose} className="bottom-sheet-close">
          <X size={ICON_SIZE.control} />
        </IconButton>
      </div>
      <div className="bottom-sheet-body"><PartErrorBoundary>{children}</PartErrorBoundary></div>
    </Drawer>
  );
}
