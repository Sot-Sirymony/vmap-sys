import { memo, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr, type Language } from '../../i18n/translate';
import type { InterfaceTextLine } from './interfaceTexts';

type Props = {
  line: InterfaceTextLine;
  language: Language;
  open: boolean;
  onPress: (source: string) => void;
  /** The open text with its box, or the message of the last save. */
  children?: ReactNode;
};

/** The button of a line, so that the focus can go back to it after a save (NFR-119-04). */
export const lineButtonId = (source: string) => `text-${encodeURIComponent(source)}`;

/** V119 (FR-119-25): one text in one line: the English, the text of now, and whether it was changed. */
export const InterfaceTextRow = memo(function InterfaceTextRow({ line, language, open, onPress, children }: Readonly<Props>) {
  const { source, shown, change } = line;
  return (
    <Card variant="outlined" component="li" sx={{ overflow: 'visible' }}>
      <ButtonBase id={lineButtonId(source)} aria-expanded={open} onClick={() => onPress(source)}
        sx={{ width: '100%', minHeight: 44, px: 2, py: 1, gap: 1, justifyContent: 'flex-start', textAlign: 'left' }}>
        {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden /> : <ChevronRight size={ICON_SIZE.control} aria-hidden />}
        <Box component="span" sx={{ flex: 1, minWidth: 0, display: 'grid', columnGap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
          <Typography component="span" variant="body2" color="text.secondary" lang="en" sx={{ overflowWrap: 'anywhere' }}>{source}</Typography>
          <Typography component="span" variant="body2" lang={language} sx={{ overflowWrap: 'anywhere' }}>{shown}</Typography>
        </Box>
        {change && <Chip component="span" size="small" variant="outlined" label={tr('Changed')} />}
      </ButtonBase>
      {children}
    </Card>
  );
});
