import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { keepPlaces } from './keepPlace';

/** V116 (WP2): where the focus goes when what had it goes away. */
function List({ start = ['One', 'Two', 'Three'], whole = false, scoped = false }: Readonly<{ start?: string[]; whole?: boolean; scoped?: boolean }>) {
  const [rows, setRows] = useState(start);
  const [busy, setBusy] = useState('');
  useEffect(keepPlaces, []);
  const body = rows.map((name) => (
    <li key={name} data-keep-row={name} {...(whole ? { tabIndex: -1 } : {})}>
      <input type="checkbox" aria-label={`Tick ${name}`} />
      <button type="button" disabled={busy === name} onClick={() => setRows((now) => now.filter((row) => row !== name))}>{`Remove ${name}`}</button>
      <button type="button" disabled={busy === name} onClick={() => { setBusy(name); setTimeout(() => act(() => setBusy('')), 50); }}>{`Save ${name}`}</button>
    </li>
  ));
  return (
    <main>
      <h1 tabIndex={-1}>Things</h1>
      <section data-keep-list="things">
        <h2>All</h2>
        <ul {...(scoped ? { 'data-keep-scope': 'a' } : {})}>{body}</ul>
      </section>
      <button type="button" onClick={() => setRows(start)}>Bring back</button>
      <p>Words</p>
    </main>
  );
}

const remove = (name: string) => userEvent.click(screen.getByRole('button', { name: `Remove ${name}` }));
const button = (name: string) => screen.getByRole('button', { name });
/** What a message does: it changes the list without taking the focus. */
const bringBack = () => act(() => button('Bring back').click());

describe('keepPlaces', () => {
  it('leaves the focus alone while it is on its way to another control, as with Tab in Chrome', async () => {
    render(<List />);
    const from = button('Remove One');
    from.focus();
    // Chrome: the focus is nowhere until it arrives, and the button changes the page in between.
    from.blur();
    from.dispatchEvent(new FocusEvent('blur', { relatedTarget: button('Save One') }));
    from.append(document.createElement('span'));
    await Promise.resolve();
    expect(document.body).toHaveFocus();
    button('Save One').focus();
    from.append(document.createElement('span'));
    await Promise.resolve();
    expect(button('Save One')).toHaveFocus();
  });

  it('still keeps the place when the focus never arrives', async () => {
    render(<List />);
    const from = button('Remove One');
    from.focus();
    from.blur();
    from.dispatchEvent(new FocusEvent('blur', { relatedTarget: button('Save One') }));
    await waitFor(() => expect(from).toHaveFocus());
  });

  it('goes to the same button of the next row (FR-116-07)', async () => {
    render(<List />);
    await remove('One');
    await waitFor(() => expect(button('Remove Two')).toHaveFocus());
  });

  it('goes to the row itself where a row can take the focus, and before the last one', async () => {
    render(<List whole />);
    await remove('Three');
    await waitFor(() => expect(button('Remove Two').closest('li')).toHaveFocus());
  });

  it('goes to the heading after the only row, and back when it returns (FR-116-08)', async () => {
    render(<List start={['One']} />);
    await remove('One');
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Things' })).toHaveFocus());
    bringBack();
    await waitFor(() => expect(document.activeElement?.closest('li')).toHaveAttribute('data-keep-row', 'One'));
  });

  it('comes back to a row in the middle', async () => {
    render(<List whole scoped />);
    await remove('Two');
    await waitFor(() => expect(button('Remove Three').closest('li')).toHaveFocus());
    bringBack();
    await waitFor(() => expect(button('Remove Two').closest('li')).toHaveFocus());
  });

  it('waits for a button that is working', async () => {
    render(<List />);
    await userEvent.click(button('Save Two'));
    await waitFor(() => expect(button('Save Two')).toHaveFocus());
  });

  it('leaves the focus alone where the person has gone on', async () => {
    render(<List />);
    await remove('One');
    await waitFor(() => expect(button('Remove Two')).toHaveFocus());
    await userEvent.click(screen.getByLabelText('Tick Three'));
    bringBack();
    await waitFor(() => expect(button('Remove One')).toBeInTheDocument());
    expect(screen.getByLabelText('Tick Three')).toHaveFocus();
  });

  it('forgets the place after a press beside every control', async () => {
    render(<List />);
    screen.getByLabelText('Tick One').focus();
    await userEvent.click(screen.getByText('Words'));
    act(() => button('Remove One').click());
    await waitFor(() => expect(screen.queryByText('Remove One')).not.toBeInTheDocument());
    expect(document.body).toHaveFocus();
  });
});
