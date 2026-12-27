import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';

/** V109 (D-109-3): a board shows every record that matches, up to what one request answers. */
export const BOARD_SIZE = 200;

/** V109 (FR-109-02, BR-109-2): a board that leaves records out says so. */
export function BoardCapNote({ shown, total }: Readonly<{ shown: number; total: number }>) {
  if (total <= BOARD_SIZE) {
    return null;
  }
  return (
    <Typography variant="body2" role="status" sx={{ mb: 1 }}>
      {tr('Showing {shown} of {total}. Filter to see the rest.', { shown, total })}
    </Typography>
  );
}
