import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';
import { InPlaceContext } from './InPlaceContext';
import { PlaceLink } from './PlaceLink';
import { inPlaceTarget } from './target';
import { useRecordStack } from './useRecordStack';

describe('inPlaceTarget (BR-121-2)', () => {
  it.each([
    ['/tasks/12', 'task', 12],
    ['/steps?open=7', 'step', 7],
    ['/obstacles/4', 'obstacle', 4],
    ['/partners/9', 'partner', 9],
    ['/communication/3', 'message', 3],
    ['/dreams/2?edit=task-8', 'task', 8],
    ['/dreams?open=2', 'dream', 2],
    ['/vision-areas?open=1&openKind=area', 'area', 1],
  ])('reads %s as one record', (to, kind, id) => {
    expect(inPlaceTarget(to)).toEqual({ type: 'record', kind, id });
  });

  it.each([
    ['/tasks?create=task&parent=4', 'task'],
    ['/steps?create=step', 'step'],
    ['/obstacles?act=3', 'obstacle'],
    ['/partners?edit=9', 'partner'],
    ['/communication?create=message&goalId=2', 'message'],
    ['/dreams/2?edit=dream', 'dream'],
    ['/vision-areas?edit=1', 'area'],
    ['/partners/9?log=1', 'contact'],
  ])('reads %s as a form', (to, form) => {
    expect(inPlaceTarget(to)).toMatchObject({ type: 'form', form });
  });

  it.each(['/tasks', '/tasks?stepId=3', '/dreams/2', '/vision-map', '/obstacles?goalId=1'])(
    'follows %s as a page', (to) => {
      expect(inPlaceTarget(to)).toBeNull();
    });
});

function Probe() {
  const stack = useRecordStack('task');
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <InPlaceContext.Provider value={{ show: (kind, id, from) => stack.open(kind, id, { from }), openForm: () => {} }}>
      <p data-testid="address">{location.pathname + location.search}</p>
      <p data-testid="trail">{stack.trail.join(',')}</p>
      <button type="button" onClick={() => stack.open('task', 1)}>Open row</button>
      <PlaceLink from="T-001" to="/steps/2">The step</PlaceLink>
      <PlaceLink from="S-002" to="/goals/3">The goal</PlaceLink>
      <button type="button" onClick={stack.back}>Back</button>
      <button type="button" onClick={stack.close}>Close</button>
      <button type="button" onClick={() => void navigate(-1)}>Browser back</button>
    </InPlaceContext.Provider>
  );
}

function show(...entries: string[]) {
  render(<MemoryRouter initialEntries={entries}><Probe /></MemoryRouter>);
  const user = userEvent.setup();
  const press = (name: string) => user.click(screen.getByRole(name.startsWith('The') ? 'link' : 'button', { name }));
  const address = () => screen.getByTestId('address').textContent;
  return { press, address };
}

describe('the record drawer in the address (FR-121-02 to FR-121-05)', () => {
  it('shows linked records on the same page, steps back through them, and closes them all at once', async () => {
    const { press, address } = show('/vision-areas', '/tasks?status=BLOCKED');
    await press('Open row');
    await press('The step');
    await press('The goal');
    expect(address()).toBe('/tasks?status=BLOCKED&open=3&openKind=goal');
    expect(screen.getByTestId('trail')).toHaveTextContent('T-001,S-002');

    await press('Back');
    expect(address()).toBe('/tasks?status=BLOCKED&open=2&openKind=step');

    await press('Close');
    expect(address()).toBe('/tasks?status=BLOCKED');
    // Back afterwards leaves the page; it does not open the drawer again.
    await press('Browser back');
    expect(address()).toBe('/vision-areas');
  });

  it('closes a drawer that an old link opened, also after visiting another record', async () => {
    const { press, address } = show('/tasks?open=1');
    await press('The step');
    expect(address()).toBe('/tasks?open=2&openKind=step');
    await press('Close');
    expect(address()).toBe('/tasks');
  });
});
