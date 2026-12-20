import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { Check } from 'lucide-react';
import { FONT_CATEGORIES, HEADING_ONLY_CATEGORIES, type FontCategory } from '../../design/fontCatalog';
import { loadFont } from '../../fonts';
import { tr } from '../../i18n/translate';
import { fontCategoryLabel, fontFamilies, previewFontStack, type FontFamilyDefinition, type FontFamilyId } from '../../theme';
import { Input } from './Input';
import { Button } from './Button';
import { ICON_SIZE } from '../../design/sizes';

type Filter = 'ALL' | FontCategory;

/** How many cards show before "Show all" (the selected font counts as one). */
const FIRST_CARDS = 12;

/**
 * One font card. Its face loads only when the card scrolls into view
 * (FC-FR-03, FC-NFR-05), so opening Appearance downloads no font by itself.
 */
const FontCard = memo(function FontCard({ font, index, selected, onPick, onKeyDown, cardRef }: {
  font: FontFamilyDefinition;
  index: number;
  selected: boolean;
  onPick: (id: FontFamilyId) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  cardRef: (node: HTMLButtonElement | null, index: number) => void;
}) {
  const own = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const node = own.current;
    if (!node || font.id === 'system') {
      return undefined;
    }
    if (typeof IntersectionObserver === 'undefined') {
      // No way to know what is in view (very old browsers, tests): load
      // nothing rather than all 100 fonts; the card shows the fallback face.
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void loadFont(font.id);
        observer.disconnect();
      }
    }, { rootMargin: '120px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [font.id]);

  return (
    <Card
      component="button"
      type="button"
      ref={(node: HTMLButtonElement | null) => {
        own.current = node;
        cardRef(node, index);
      }}
      onClick={() => onPick(font.id)}
      onKeyDown={(event) => onKeyDown(event, index)}
      aria-pressed={selected}
      data-font-id={font.id}
      sx={{
        textAlign: 'left',
        cursor: 'pointer',
        p: 1.25,
        borderColor: selected ? 'primary.main' : 'divider',
        borderWidth: selected ? 2 : 1,
        display: 'grid',
        gap: 0.25,
      }}
    >
      {/* Set in the font itself, so the sample is the decision rather than a description of it. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Typography component="span" sx={{ fontFamily: previewFontStack(font.id), fontSize: 'var(--font-body)', fontWeight: 600, lineHeight: 1.3 }}>
          {font.label}
        </Typography>
        {selected && <Check size={ICON_SIZE.inline} style={{ marginLeft: 'auto', flexShrink: 0 }} aria-hidden />}
      </Box>
      <Typography component="span" sx={{ fontSize: 'var(--font-meta)' }} color="text.secondary">
        {font.description}
      </Typography>
    </Card>
  );
});

/**
 * BRD 43 (D-43-5) — the font picker for System default plus 100 fonts: a search
 * box, category chips, the selected font first, and previews that load only
 * when in view. Arrow keys move between cards; Enter or Space chooses.
 */
export function FontPicker({ value, onChange }: { value: FontFamilyId; onChange: (font: FontFamilyId) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  // FC-NFR-05: the full list of 101 only on request; a search or a category
  // always shows every match.
  const [showAll, setShowAll] = useState(false);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matches = fontFamilies.filter((font) => (filter === 'ALL' || font.category === filter)
      && (!needle || font.label.toLowerCase().includes(needle)));
    const selected = matches.find((font) => font.id === value);
    return selected ? [selected, ...matches.filter((font) => font.id !== value)] : matches;
  }, [query, filter, value]);

  const counts = useMemo(() => {
    const result = new Map<Filter, number>([['ALL', fontFamilies.length]]);
    for (const category of FONT_CATEGORIES) {
      result.set(category, fontFamilies.filter((font) => font.category === category).length);
    }
    return result;
  }, []);

  // Stable handlers, so a settings change elsewhere on the page does not
  // re-render all 101 cards (FC-NFR-05).
  const shownCount = useRef(0);
  shownCount.current = shown.length;
  const onKeyDown = useCallback((event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = Math.min(shownCount.current - 1, Math.max(0, index + step));
    cards.current[next]?.focus();
  }, []);
  const latestOnChange = useRef(onChange);
  latestOnChange.current = onChange;
  const onPick = useCallback((id: FontFamilyId) => latestOnChange.current(id), []);
  const cardRef = useCallback((node: HTMLButtonElement | null, index: number) => {
    cards.current[index] = node;
  }, []);

  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Input
        type="search"
        aria-label={tr('Search fonts')}
        placeholder={tr('Search 100 fonts')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <Box role="group" aria-label={tr('Font category')} sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        {(['ALL', ...FONT_CATEGORIES] as Filter[]).map((option) => (
          <Chip
            key={option}
            label={`${option === 'ALL' ? tr('All') : fontCategoryLabel(option)} (${counts.get(option) ?? 0})`}
            color={filter === option ? 'primary' : 'default'}
            variant={filter === option ? 'filled' : 'outlined'}
            onClick={() => setFilter(option)}
            aria-pressed={filter === option}
          />
        ))}
      </Box>
      {filter !== 'ALL' && HEADING_ONLY_CATEGORIES.has(filter) && (
        <Typography variant="caption" color="text.secondary" data-testid="heading-only-note">
          {tr('These fonts style headings only. Body text, tables and forms stay in your device\'s font, so they are always easy to read.')}
        </Typography>
      )}
      {shown.length === 0 ? (
        <Typography variant="body2" color="text.secondary">{tr('No font matches "{query}".', { query })}</Typography>
      ) : (
        <Box
          role="list"
          aria-label={tr('Fonts')}
          sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1, maxHeight: 440, overflowY: 'auto', p: 0.25 }}
        >
          {(showAll || filter !== 'ALL' || query.trim() ? shown : shown.slice(0, FIRST_CARDS)).map((font, index) => (
            <Box role="listitem" key={font.id} sx={{ display: 'grid' }}>
              <FontCard
                font={font}
                index={index}
                selected={font.id === value}
                onPick={onPick}
                onKeyDown={onKeyDown}
                cardRef={cardRef}
              />
            </Box>
          ))}
        </Box>
      )}
      {!showAll && filter === 'ALL' && !query.trim() && shown.length > FIRST_CARDS && (
        <Box>
          <Button type="button" variant="secondary" onClick={() => setShowAll(true)}>
            {tr('Show all {count} fonts', { count: shown.length })}
          </Button>
        </Box>
      )}
    </Box>
  );
}
