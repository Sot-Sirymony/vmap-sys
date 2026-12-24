import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isFlag, isText, oneOf } from '../utils/listFilters';
import { keepPageInList, serverSort, TYPING_PAUSE_MS, useListAddress, type ListAddress } from './useListAddress';

type Key = 'status' | 'owner' | 'overdue';
let list: ListAddress<Key>;
let go: NavigateFunction;
let visits: string[];

function List() {
  list = useListAddress<Key>({ status: oneOf(['OPEN', 'DONE']), owner: isText, overdue: isFlag });
  go = useNavigate();
  const { search } = useLocation();
  if (visits.at(-1) !== search) visits.push(search);
  return <input aria-label="Search" value={list.search} onChange={(event) => list.setSearch(event.target.value)} onBlur={list.settle} />;
}

function open(address: string) {
  visits = [];
  render(<StrictMode><MemoryRouter initialEntries={['/before', address]}><List /></MemoryRouter></StrictMode>);
}

const now = () => visits.at(-1);
const type = (value: string) => fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value } });
const pause = () => act(() => vi.advanceTimersByTime(TYPING_PAUSE_MS));

describe('useListAddress (FR-98-07 to FR-98-11)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
  });

  afterEach(() => vi.useRealTimers());

  it('reads the search, filters, sorting and page from the address', () => {
    open('/list?q=bank&status=OPEN&overdue=true&sort=title,desc&page=3');
    expect(list.search).toBe('bank');
    expect(list.filters).toEqual({ status: 'OPEN', owner: '', overdue: 'true' });
    expect(list.table).toMatchObject({ sortKey: 'title', sortDirection: 'desc', page: 2 });
    expect(list.hasFilters).toBe(true);
  });

  it.each(['?status=CLOSED&overdue=yes&page=0&sort=', '?page=-2', '?page=two'])('leaves out what it does not know: %s', (search) => {
    open(`/list${search}`);
    expect(list.filters).toEqual({ status: '', owner: '', overdue: '' });
    expect(list.table).toMatchObject({ sortKey: undefined, sortDirection: 'asc', page: 0 });
    expect(list.hasFilters).toBe(false);
  });

  it('shows typing at once and puts it in the address once, without a history step', () => {
    open('/list?page=2');
    for (const word of ['b', 'ba', 'ban', 'bank']) {
      type(word);
      expect(screen.getByRole('textbox', { name: 'Search' })).toHaveValue(word);
    }
    expect(now()).toBe('?page=2');
    expect(list.settledSearch).toBe('');
    pause();
    expect(visits).toEqual(['?page=2', '?q=bank']);
    act(() => void go(-1));
    expect(now()).toBe('');
    expect(list.search).toBe('');
  });

  it('puts a half-typed word in the address when the field is left', () => {
    open('/list');
    type('bank');
    fireEvent.blur(screen.getByRole('textbox', { name: 'Search' }));
    expect(now()).toBe('?q=bank');
    pause();
    expect(visits).toEqual(['', '?q=bank']);
  });

  it('starts again from the first page on a filter or sorting, and keeps other parameters', () => {
    open('/list?view=week&page=4');
    act(() => list.setFilters({ status: 'DONE' }));
    expect(now()).toBe('?view=week&status=DONE');
    act(() => list.table.onPage(2));
    expect(now()).toBe('?view=week&status=DONE&page=3');
    act(() => list.table.onSort('title', 'asc'));
    expect(now()).toBe('?view=week&status=DONE&sort=title%2Casc');
  });

  it('keeps two changes made in one go', () => {
    open('/list');
    act(() => {
      list.setFilters({ status: 'DONE' });
      list.toggleFilter('overdue');
    });
    expect(list.filters).toMatchObject({ status: 'DONE', overdue: 'true' });
    expect(now()).toBe('?status=DONE&overdue=true');
  });

  it('switches a chip filter on and off, types a filter, and clears', () => {
    open('/list?q=bank');
    act(() => list.toggleFilter('status', 'OPEN'));
    act(() => list.typeFilter('owner', 'Dara '));
    expect(list.filters.owner).toBe('Dara ');
    pause();
    expect(now()).toBe('?q=bank&status=OPEN&owner=Dara+');
    act(() => list.toggleFilter('status', 'OPEN'));
    expect(list.filters.status).toBe('');
    act(() => list.clearFilters());
    expect(now()).toBe('?q=bank');
    act(() => list.clearAll());
    expect(now()).toBe('');
  });

  it('forgets what was being typed when the menu opens the full list', () => {
    open('/list?q=bank');
    type('banks');
    act(() => void go('/list'));
    pause();
    expect(now()).toBe('');
    expect(list.search).toBe('');
  });
});

describe('server-paged lists (FR-98-11)', () => {
  const table = { sortKey: 'name', sortDirection: 'desc' as const, page: 5, onSort: vi.fn(), onPage: vi.fn() };

  it('sorts only by what the server knows', () => {
    expect(serverSort(table, ['name'])).toBe('name,desc');
    expect(serverSort(table, ['status'])).toBe('id,desc');
    expect(serverSort({ ...table, sortKey: undefined }, ['name'])).toBe('id,desc');
  });

  it('goes to the last page when the address names one past the end', () => {
    keepPageInList(table, 60, 10);
    expect(table.onPage).not.toHaveBeenCalled();
    keepPageInList(table, 21, 10);
    expect(table.onPage).toHaveBeenLastCalledWith(2);
    keepPageInList(table, 0, 10);
    expect(table.onPage).toHaveBeenLastCalledWith(0);
  });
});
