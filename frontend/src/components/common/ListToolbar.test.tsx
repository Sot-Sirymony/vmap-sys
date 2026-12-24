import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useListAddress } from '../../hooks/useListAddress';
import { currentLocation, renderPage } from '../../test/render';
import { idOf, isDate, isFlag, isText, oneOf } from '../../utils/listFilters';
import { ListToolbar } from './ListToolbar';

const toggleArchived = vi.fn();

function Page({ archived = false, results = 3 }: { archived?: boolean; results?: number }) {
  const list = useListAddress({ areaId: idOf([]), dreamId: idOf([]), stepId: idOf([]), status: oneOf(['OPEN', 'DONE']), owner: isText, from: isDate, overdue: isFlag, rank: isText });
  return (
    <ListToolbar list={list} entityLabel="tasks" results={results} archived={{ shown: archived, toggle: toggleArchived }} view={<button type="button">Board</button>}
      filters={[
        { key: 'areaId', label: 'Area', kind: 'choice', options: [{ value: '1', label: 'Career' }, { value: '2', label: 'Health' }], clears: ['dreamId'] },
        { key: 'dreamId', label: 'Dream', kind: 'choice', options: [{ value: '5', label: 'Own a home' }] },
        { key: 'stepId', label: 'Step', kind: 'choice', options: [{ value: '9', label: 'Compare loans' }], linkOnly: true },
        { key: 'status', label: 'Status', kind: 'choice', options: [{ value: 'OPEN', label: 'Open' }] },
        { key: 'owner', label: 'Owner', kind: 'text', placeholder: 'Any owner' },
        { key: 'from', label: 'Due from', kind: 'date' },
        { key: 'overdue', label: 'Overdue only', kind: 'flag' },
        { key: 'rank', label: 'Rank', kind: 'choice', options: [] },
      ]} />
  );
}

const chips = () => within(screen.getByRole('list', { name: 'Filters in use' })).getAllByRole('listitem').map((item) => item.textContent);

describe('ListToolbar (FR-98-01 to FR-98-03)', () => {
  it('shows no filter line, and no count to a screen reader, when nothing is narrowed', () => {
    renderPage(<Page />, { route: '/tasks' });
    expect(screen.queryByRole('list', { name: 'Filters in use' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
    expect(screen.getByTestId('list-results')).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveAttribute('aria-expanded', 'false');
    // A filter with nothing to choose, and one set only by links, have no field.
    expect(screen.queryByRole('combobox', { name: 'Rank' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Step' })).not.toBeInTheDocument();
  });

  it('names every filter in use, and removes them one by one or together', async () => {
    renderPage(<Page archived results={1} />, { route: '/tasks?q=bank&areaId=1&dreamId=5&stepId=9&status=DONE&from=2027-04-30&overdue=true' });
    expect(chips()).toEqual(['Area: Career', 'Dream: Own a home', 'Step: Compare loans', 'Status: #DONE', 'Due from: 30 Apr 2027', 'Overdue only', 'Show archived']);
    expect(screen.getByRole('button', { name: 'Filters 7' })).toBeInTheDocument();
    expect(screen.getByTestId('list-results')).toHaveTextContent('1 result');

    await userEvent.click(screen.getByRole('button', { name: 'Remove filter Area: Career' }));
    expect(chips()).not.toContain('Dream: Own a home');
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Remove filter Show archived' }));
    expect(toggleArchived).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(currentLocation()).toBe('/tasks?q=bank');
    expect(toggleArchived).toHaveBeenCalledTimes(2);
  });

  it('sets each kind of filter', async () => {
    renderPage(<Page />, { route: '/tasks' });
    await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Area' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Health' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Overdue only' }));
    fireEvent.change(screen.getByLabelText(/^Due from/), { target: { value: '2027-04-30' } });
    await userEvent.type(screen.getByPlaceholderText('Any owner'), 'Dara');
    await userEvent.tab();
    expect(currentLocation()).toBe('/tasks?areaId=2&overdue=true&from=2027-04-30&owner=Dara');
    expect(screen.getByTestId('list-results')).toHaveTextContent('3 results');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Overdue only' }));
    expect(currentLocation()).toBe('/tasks?areaId=2&from=2027-04-30&owner=Dara');
  });
});
