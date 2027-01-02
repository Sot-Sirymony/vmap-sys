import { startTransition, useRef, useState } from 'react';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { Search, X } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  /** Names what is being searched, e.g. "dreams". Used for the label and placeholder. */
  entityLabel: string;
  onBlur?: () => void;
};

/**
 * The box's own text. V158 (FR-158-03): a letter shows at once; the list behind it follows as work React may
 * interrupt for the next letter. A value this box did not send, such as "Clear all", replaces what is typed.
 */
function useTypedText(value: string, onChange: (value: string) => void) {
  const [typed, setTyped] = useState(value);
  const [seen, setSeen] = useState(value);
  // What was sent on and has not come back yet: an older word arriving late must not replace a newer one.
  const sent = useRef<string[]>([]);
  if (value !== seen) {
    setSeen(value);
    const own = sent.current.indexOf(value);
    if (own === -1) {
      sent.current = [];
      setTyped(value);
    } else {
      sent.current = sent.current.slice(own + 1);
    }
  }
  return [typed, (next: string) => {
    setTyped(next);
    sent.current.push(next);
    startTransition(() => onChange(next));
  }] as const;
}

/** Free-text search box for a list page. */
export function SearchBar({ value, onChange, entityLabel, onBlur }: SearchBarProps) {
  const [typed, type] = useTypedText(value, onChange);
  return (
    <TextField
      className="search-bar"
      variant="outlined"
      size="small"
      type="search"
      value={typed}
      onChange={(event) => type(event.target.value)}
      onBlur={onBlur}
      placeholder={tr('Search {items}...', { items: tr(entityLabel) })}
      slotProps={{
        // On the search box itself: on TextField it would land on the outer
        // wrapper and leave the box unnamed for screen readers.
        htmlInput: { 'aria-label': tr('Search {items}', { items: tr(entityLabel) }) },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search size={ICON_SIZE.control} />
            </InputAdornment>
          ),
          // V158 (FR-158-03): always there and only hidden, so the first letter does not have to build it.
          endAdornment: (
            <InputAdornment position="end" sx={{ visibility: typed ? 'visible' : 'hidden' }}>
              <IconButton size="small" aria-label={tr('Clear search')} onClick={() => type('')}>
                <X size={ICON_SIZE.control} />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
