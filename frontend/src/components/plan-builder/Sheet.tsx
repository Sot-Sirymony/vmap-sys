import { type ReactNode, useId } from 'react';
import { X } from 'lucide-react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';

/**
 * V76 (FR-76-54): a dialog, or a bottom sheet on a phone. Both keep focus
 * inside, close with Escape and give focus back (NFR-76-02).
 */
export function Sheet({ title, onClose, locked = false, children }: Readonly<{
  title: string;
  onClose: () => void;
  /** V94 (FR-94-32): a request is running, so nothing closes the sheet. */
  locked?: boolean;
  children: ReactNode;
}>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const titleId = useId();
  const header = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography id={titleId} variant="h6" component="h2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{title}</Typography>
      <IconButton aria-label={tr('Close')} onClick={onClose} disabled={locked}><X size={ICON_SIZE.nav} /></IconButton>
    </Box>
  );
  if (phone) {
    return (
      <Drawer anchor="bottom" open onClose={locked ? undefined : onClose}
        slotProps={{ paper: { sx: { p: 2, pb: 0, maxHeight: '90vh' }, role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId } }}>
        {header}
        {children}
      </Drawer>
    );
  }
  return (
    <Dialog open onClose={locked ? undefined : onClose} maxWidth="sm" fullWidth aria-labelledby={titleId}>
      <DialogTitle component="div">{header}</DialogTitle>
      <DialogContent sx={{ pb: 0 }}>{children}</DialogContent>
    </Dialog>
  );
}
