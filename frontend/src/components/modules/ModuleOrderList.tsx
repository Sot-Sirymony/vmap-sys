import { useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { ModuleContent } from '../../types/vision';
import { Button } from '../common/Button';
import { SaveKind } from '../common/SaveKind';
import { usePointerReorder } from '../common/usePointerReorder';

type Props = {
  /** In the order to show: the saved one, or the one being made. */
  modules: ModuleContent[];
  language: string;
  selectedNumber: number | null;
  orderChanged: boolean;
  busy: boolean;
  onSelect: (number: number) => void;
  /** The numbers of the modules in their new order. */
  onOrder: (numbers: number[]) => void;
  onSave: () => void;
  onDiscard: () => void;
};

const TOUCH = { minWidth: 44, minHeight: 44 };

/** The button that opens a module, so that the way back from the form ends where it began. */
export const moduleButtonId = (number: number) => `module-${number}`;

/** V119 (FR-119-31 to FR-119-33): the modules in order. Dragging, the arrows and the place change a draft; Save order makes it live. */
export function ModuleOrderList({ modules, language, selectedNumber, orderChanged, busy, onSelect, onOrder, onSave, onDiscard }: Readonly<Props>) {
  const [moved, setMoved] = useState('');
  const numbers = modules.map((module) => module.number);

  function moveTo(number: number, place: number) {
    const next = numbers.filter((item) => item !== number);
    next.splice(place, 0, number);
    onOrder(next);
    const title = modules.find((module) => module.number === number)?.title ?? '';
    setMoved(tr('{title} is now in place {place}.', { title, place: place + 1 }));
  }

  /** At either end the pressed arrow is off, so the focus goes to the other one and stays on the module (NFR-119-04). */
  function step(number: number, place: number) {
    moveTo(number, place);
    if (place === 0) document.getElementById(`module-down-${number}`)?.focus();
    if (place === numbers.length - 1) document.getElementById(`module-up-${number}`)?.focus();
  }

  const drag = usePointerReorder({
    enabled: !busy && modules.length > 1,
    orderedIds: numbers,
    onReorder: (dragged, target) => moveTo(dragged, numbers.indexOf(target)),
    onStep: (number, delta) => {
      const place = numbers.indexOf(number) + delta;
      if (place >= 0 && place < numbers.length) moveTo(number, place);
    },
  });

  return (
    <Card component="section" aria-label={tr('Order')}>
      <CardHeader title={tr('Order')} subheader={tr('Modules unlock from top to bottom. Saved progress is kept.')} />
      <CardContent>
        <SaveKind />
        <Stack ref={drag.listRef} spacing={0.5} sx={{ mt: 1, '& .reorder-handle': { width: 44, mt: 0 } }}>
          {modules.map((module, index) => (
            <Box key={module.number} data-row-id={module.number} className={drag.cardClassName(module.number, 'table-card')}
              style={drag.cardStyle(module.number)}
              sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 0.5, borderBottom: 1, borderColor: 'divider', py: 0.5 }}>
              <Box sx={{ flex: '1 1 190px', minWidth: 0 }}>
                <ButtonBase id={moduleButtonId(module.number)} aria-current={module.number === selectedNumber ? 'true' : undefined}
                  onClick={() => onSelect(module.number)}
                  sx={{ minHeight: 44, width: '100%', justifyContent: 'flex-start', textAlign: 'left', typography: 'body2', pl: 1.25, fontWeight: module.number === selectedNumber ? 700 : 400 }}>
                  {index + 1}. {module.title}
                </ButtonBase>
                {!module.translated && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 1.5 }}>
                    {language === 'km' ? tr('No Khmer text yet') : tr('No English text yet')}
                  </Typography>
                )}
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', ml: 'auto' }}>
                {drag.handle(module.number)}
                <IconButton id={`module-up-${module.number}`} size="small" sx={TOUCH} disabled={busy || index === 0}
                  aria-label={tr('Move {title} up', { title: module.title })} onClick={() => step(module.number, index - 1)}>
                  <ArrowUp size={ICON_SIZE.inline} />
                </IconButton>
                <IconButton id={`module-down-${module.number}`} size="small" sx={TOUCH} disabled={busy || index === modules.length - 1}
                  aria-label={tr('Move {title} down', { title: module.title })} onClick={() => step(module.number, index + 1)}>
                  <ArrowDown size={ICON_SIZE.inline} />
                </IconButton>
                <Select size="small" value={index + 1} disabled={busy} onChange={(event) => moveTo(module.number, Number(event.target.value) - 1)}
                  sx={{ minHeight: 44 }} SelectDisplayProps={{ 'aria-label': tr('Place of {title}', { title: module.title }) }}>
                  {modules.map((item, place) => <MenuItem key={item.number} value={place + 1}>{place + 1}</MenuItem>)}
                </Select>
              </Box>
            </Box>
          ))}
        </Stack>
        <p className="sr-only" role="status">{moved}</p>
        {orderChanged && (
          <Paper elevation={3} role="region" aria-label={tr('Order changed, not saved')}
            sx={{ position: 'sticky', bottom: 'calc(var(--bottom-nav-height, 0px) + 8px)', zIndex: 2, p: 1.5, mt: 1, '& .MuiButton-root': { minHeight: 44 } }}>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{tr('Order changed, not saved')}</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Button variant="secondary" disabled={busy} onClick={onSave}>{busy ? tr('Saving…') : tr('Save order')}</Button>
              <Button variant="text" disabled={busy} onClick={onDiscard}>{tr('Discard')}</Button>
            </Stack>
          </Paper>
        )}
      </CardContent>
    </Card>
  );
}
