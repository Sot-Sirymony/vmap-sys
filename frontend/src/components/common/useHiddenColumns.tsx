import { isValidElement, type ReactNode } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useStoredState } from '../../hooks/useStoredState';
import { ColumnsChooser, type ViewChoice } from './ColumnsChooser';
import type { DataTableColumn } from './DataTable';

/**
 * V103 (FR-103-33): Columns on a list that shows every column at first. What a
 * person hides is kept on this device. The title and the actions always show.
 */
export function useHiddenColumns<T>(storageKey: string, columns: DataTableColumn<T>[], choice?: ViewChoice): { hidden: string[]; chooser: ReactNode } {
  const [hidden, setHidden] = useStoredState<string[]>(`vms-hidden-columns-${storageKey}`, []);
  const phone = useMediaQuery('(max-width:599.95px)');
  const options = columns
    .filter((column) => !['title', 'name', 'actions'].includes(column.key) && !isValidElement(column.label))
    .map((column) => ({ key: column.key, label: String(column.label) }));
  const chooser = phone ? null : (
    <ColumnsChooser options={options} shown={options.map((option) => option.key).filter((key) => !hidden.includes(key))} count={false} choice={choice}
      onChange={(shown) => setHidden(options.map((option) => option.key).filter((key) => !shown.includes(key)))} />
  );
  return { hidden, chooser };
}
