import { useId, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import { ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';

type TopicFoldProps = {
  label: string;
  /** The topic's most important figure, read on the closed line. */
  answer?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** V102 (FR-102-18, NFR-102-05): one topic of the Dashboard, one line until it is opened. */
export function TopicFold({ label, answer, open, onToggle, children }: Readonly<TopicFoldProps>) {
  const id = useId();
  return (
    <Box component="section" aria-labelledby={`${id}-label`} className="dash-topic">
      <h2>
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle}>
          <ChevronRight size={ICON_SIZE.nav} aria-hidden="true" />
          <span className="dash-topic-label" id={`${id}-label`}>{label}</span>
          {answer && <span className="dash-topic-answer">{answer}</span>}
        </button>
      </h2>
      {open && <Box id={id} className="dash-zone" sx={{ display: 'grid', gap: 2, pt: 1, pb: 2 }}>{children}</Box>}
    </Box>
  );
}
