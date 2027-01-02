import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { useFormStore, type FormStore } from '../../hooks/useFormValues';
import { FormWithValues } from './FormWithValues';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 7 } }) }));

const pageDrawn = vi.fn();
let store: FormStore<{ title: string }>;

function Page() {
  store = useFormStore({ title: '' });
  pageDrawn();
  return (
    <FormWithValues store={store} draft={{ name: 'sample', id: null, open: true }}>
      {(values, draft) => (
        <>
          <input aria-label="Title" value={values.title} onChange={(event) => store.change({ title: event.target.value })} />
          {draft.offered && <button onClick={draft.restore}>Restore</button>}
        </>
      )}
    </FormWithValues>
  );
}

it('typing draws the form and not the page, and the text is kept and offered the next time', async () => {
  const { unmount } = render(<Page />);
  await userEvent.type(screen.getByLabelText('Title'), 'Call the bank');
  expect(screen.getByLabelText('Title')).toHaveValue('Call the bank');
  expect(store.get()).toEqual({ title: 'Call the bank' });
  expect(pageDrawn).toHaveBeenCalledTimes(1);
  act(() => store.replace({ title: 'Call Sokha' }));
  expect(screen.getByLabelText('Title')).toHaveValue('Call Sokha');
  unmount();

  render(<Page />);
  expect(screen.getByLabelText('Title')).toHaveValue('');
  await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
  expect(screen.getByLabelText('Title')).toHaveValue('Call Sokha');
});
