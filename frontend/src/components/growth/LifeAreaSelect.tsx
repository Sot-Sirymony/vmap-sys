import { useState } from 'react';
import Alert from '@mui/material/Alert';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { createVisionArea } from '../../api/visionAreaApi';
import { tr } from '../../i18n/translate';
import type { VisionArea } from '../../types/vision';
import { ConfirmDialog } from '../common/ConfirmDialog';

/** V67 (D-67-3): the Wisdom BRD's five life areas, offered, never forced. */
export const WISDOM_AREAS = ['Work', 'Money', 'Relationships', 'Character', 'Faith'];

const ADD_WISDOM = '__add_wisdom_areas__';

/** The five areas the user does not have yet, matched by name with case ignored. */
export function missingWisdomAreas(areas: Pick<VisionArea, 'name'>[]): string[] {
  const have = new Set(areas.map((area) => area.name.trim().toLowerCase()));
  return WISDOM_AREAS.filter((name) => !have.has(name.toLowerCase()));
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${tr('and')} ${names[names.length - 1]}`;
}

type Props = {
  token: string | null;
  areas: VisionArea[];
  value: string;
  onChange: (value: string) => void;
  /** Called with the areas just created, so the page can add them to its list. */
  onAreasAdded: (added: VisionArea[]) => void;
  label?: string;
  /** Shows "All life areas" instead of "None" for the empty choice (a filter rather than a field). */
  emptyLabel?: string;
};

/**
 * V67 (GW-FR-04, D-67-3): a life area picker whose last item is
 * "+ Add the five wisdom life areas" while the user lacks any of them. It asks
 * first, naming exactly what it will add, and renames nothing.
 */
export function LifeAreaSelect({ token, areas, value, onChange, onAreasAdded, label, emptyLabel }: Readonly<Props>) {
  const missing = missingWisdomAreas(areas);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const have = WISDOM_AREAS.filter((name) => !missing.includes(name));

  async function add() {
    if (!token) return;
    setConfirming(false);
    setError('');
    try {
      const added: VisionArea[] = [];
      for (const name of missing) {
        added.push(await createVisionArea(token, { name, priority: 'MEDIUM', status: 'ACTIVE' }));
      }
      onAreasAdded(added);
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr('Unable to add the life areas.'));
    }
  }

  return (
    <>
      <TextField size="small" select label={label ?? tr('Life area')} value={value}
        onChange={(event) => (event.target.value === ADD_WISDOM ? setConfirming(true) : onChange(event.target.value))}>
        <MenuItem value="">{emptyLabel ?? tr('None')}</MenuItem>
        {areas.map((area) => <MenuItem key={area.id} value={String(area.id)}>{area.name}</MenuItem>)}
        {missing.length > 0 && (
          <MenuItem value={ADD_WISDOM} sx={{ fontStyle: 'italic' }}>{tr('+ Add the five wisdom life areas')}</MenuItem>
        )}
      </TextField>
      {error && <Alert severity="error">{error}</Alert>}
      {confirming && (
        <ConfirmDialog
          title={tr('Add the five wisdom life areas')}
          message={have.length > 0
            ? tr('Add {missing} as life areas? You already have {have}.', { missing: listNames(missing), have: listNames(have) })
            : tr('Add {missing} as life areas?', { missing: listNames(missing) })}
          confirmLabel={tr('Add')}
          cancelLabel={tr('Cancel')}
          onConfirm={() => void add()}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
