import type { ReactNode } from 'react';
import Checkbox from '@mui/material/Checkbox';
import type { ListAddress } from '../../hooks/useListAddress';
import type { PhoneSelect } from '../../hooks/usePhoneSelect';
import { tr } from '../../i18n/translate';
import { formatDay } from '../../utils/formatDay';
import { Button } from './Button';
import { FilterPanel, type FilterChip } from './FilterPanel';
import { FilterSelect, type FilterOption } from './FilterSelect';
import { Input } from './Input';
import { SearchBar } from './SearchBar';
import { ShowArchivedToggle } from './ShowArchivedToggle';
import { HiddenNote, ShowHiddenToggle, type HiddenFilter } from './ShowHiddenToggle';

type Common<K extends string> = { key: K; label: string };

/** One filter of a list page: how it is chosen, and so how it reads as a chip. */
export type ListFilter<K extends string = string> =
  | (Common<K> & {
    kind: 'choice';
    options: FilterOption[];
    /** Filters that depend on this one and are cleared with it. */
    clears?: K[];
    /** Set only by a link, as the step on Tasks: it has a chip and no field. */
    linkOnly?: boolean;
    /** Replaces the way the choice is saved. */
    onChange?: (value: string) => void;
  })
  | (Common<K> & { kind: 'date' | 'flag' })
  | (Common<K> & { kind: 'text'; placeholder?: string });

type ListToolbarProps<K extends string> = {
  list: ListAddress<K>;
  /** Names what is listed, such as "goals". */
  entityLabel: string;
  filters: ListFilter<K>[];
  /** Left out where archived records are not offered. */
  archived?: { shown: boolean; toggle: () => void };
  /** V103 (FR-103-32): Select on a phone, on lists where several records can be changed. */
  select?: PhoneSelect;
  /** V102.1: left out where nothing can be hidden. */
  hidden?: HiddenFilter;
  /** The Board/List switch and other tools of the view, at the end of the line. */
  view?: ReactNode;
  /** How many records the search and filters leave, for a screen reader. */
  results?: number;
  /** V99 (FR-99-23): the list is empty and nothing filters it: the explanation of the page comes first, without a toolbar. */
  emptyList?: boolean;
};

/**
 * V98 (FR-98-01 to FR-98-03, BR-98-1, BR-98-2): the one toolbar of every list page. Search, then
 * Filters with the number in use, then the view, on one line; the filters in use as chips below.
 */
export function ListToolbar<K extends string>({ list, entityLabel, filters, archived, hidden, view, results, emptyList, select }: Readonly<ListToolbarProps<K>>) {
  const chips: FilterChip[] = filters.filter((filter) => list.filters[filter.key] !== '').map((filter) => ({
    key: filter.key,
    label: chipText(filter, list.filters[filter.key]),
    onRemove: () => choose(filter, ''),
  }));
  if (hidden?.shown) chips.push({ key: 'hidden', label: tr('Show hidden'), onRemove: hidden.toggle });
  if (archived?.shown) chips.push({ key: 'archived', label: tr('Show archived'), onRemove: archived.toggle });

  function choose(filter: ListFilter<K>, value: string) {
    if (filter.kind === 'choice' && filter.onChange) {
      filter.onChange(value);
      return;
    }
    const dependent = filter.kind === 'choice' ? filter.clears ?? [] : [];
    list.setFilters(Object.fromEntries([[filter.key, value], ...dependent.map((key) => [key, ''])]) as Partial<Record<K, string>>);
  }

  function clearAll() {
    list.clearFilters();
    // The list also remembers this one for the browser, so it is switched off there too.
    if (archived?.shown) archived.toggle();
    if (hidden?.shown) hidden.toggle();
  }

  function field(filter: ListFilter<K>) {
    const value = list.filters[filter.key];
    switch (filter.kind) {
      case 'choice':
        return filter.linkOnly || filter.options.length === 0 ? null
          : <FilterSelect key={filter.key} label={filter.label} value={value} onChange={(next) => choose(filter, next)} options={filter.options} />;
      case 'date':
        return (
          <label key={filter.key}>
            {filter.label}
            <Input type="date" value={value} onChange={(event) => choose(filter, event.target.value)} />
          </label>
        );
      case 'text':
        return (
          <label key={filter.key}>
            {filter.label}
            <Input value={value} placeholder={filter.placeholder} onBlur={list.settle}
              onChange={(event) => list.typeFilter(filter.key, event.target.value)} />
          </label>
        );
      default:
        return (
          <label className="checkbox-field" key={filter.key}>
            <Checkbox checked={value === 'true'} onChange={(event) => choose(filter, event.target.checked ? 'true' : '')} />
            {filter.label}
          </label>
        );
    }
  }

  return (
    <>
      <FilterPanel activeCount={chips.length} chips={chips} onClearAll={clearAll} emptyList={emptyList}
        lead={<SearchBar value={list.search} onChange={list.setSearch} onBlur={list.settle} entityLabel={entityLabel} />}
        tail={(view || select?.available) && (
          <div className="view-toggle-row">
            {select?.available && (
              <Button type="button" variant="secondary" aria-pressed={select.on} onClick={select.on ? select.done : select.start}>
                {select.on ? tr('Done') : tr('Select')}
              </Button>
            )}
            {view}
          </div>
        )}>
        {filters.map(field)}
        {archived && <ShowArchivedToggle checked={archived.shown} onToggle={archived.toggle} />}
        {hidden && <ShowHiddenToggle shown={hidden.shown} toggle={hidden.toggle} />}
      </FilterPanel>
      {hidden && <HiddenNote {...hidden} />}
      {results !== undefined && (
        <p className="sr-only" role="status" data-testid="list-results">
          {list.hasFilters ? tr(results === 1 ? '1 result' : '{count} results', { count: results }) : ''}
        </p>
      )}
    </>
  );
}

function chipText<K extends string>(filter: ListFilter<K>, value: string): string {
  if (filter.kind === 'flag') return filter.label;
  let text = value;
  if (filter.kind === 'date') text = formatDay(value);
  if (filter.kind === 'choice') text = filter.options.find((option) => option.value === value)?.label ?? `#${value}`;
  return `${filter.label}: ${text}`;
}
