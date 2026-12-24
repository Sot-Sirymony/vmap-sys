import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/apiClient';
import { refusedFields } from '../../test/dialogErrors';
import { SLOW_AFTER_MS, useDialogAction } from '../../hooks/useDialogAction';
import { ConfirmDialog } from './ConfirmDialog';
import { CrudModalForm } from './CrudModalForm';
import { Disclosure } from './Disclosure';
import { Field } from './Field';
import { RowActionsMenu } from './RowActionsMenu';

/** A request the test answers itself. */
function pending() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

const blankTitle = refusedFields({ field: 'title', message: 'must not be blank', rule: 'NotBlank' });
const hiddenRank = refusedFields({ field: 'letterRank', message: 'Pick a rank.' });

function Page({ save }: { save: (title: string) => Promise<unknown> }) {
  const form = useDialogAction();
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [open, setOpen] = useState(false);
  return (
    <CrudModalForm editing={false} createLabel="Create goal" editTitle="Edit goal" form={form} onCancelEdit={vi.fn()}
      onSubmit={(event) => { event.preventDefault(); return form.run(() => save(title), 'Unable to save goals.'); }}>
      <Field name="title">Title<input aria-label="Title" value={title} onChange={(event) => setTitle(event.target.value)} data-autofocus /></Field>
      <Disclosure label="More" open={open} onToggle={setOpen} fieldNames={['owner']}>
        <Field name="owner">Owner<input aria-label="Owner" value={owner} onChange={(event) => setOwner(event.target.value)} /></Field>
      </Disclosure>
    </CrudModalForm>
  );
}

async function openAndSave() {
  await userEvent.click(screen.getByRole('button', { name: 'Create goal' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Title' }), 'My goal');
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create goal' }));
}

afterEach(() => vi.useRealTimers());

describe('CrudModalForm with a refused save (V94)', () => {
  it('stays open, keeps what was typed and says why above the buttons', async () => {
    render(<Page save={vi.fn().mockRejectedValue(new ApiError('The dream is archived.', 409))} />);
    await openAndSave();
    const dialog = screen.getByRole('dialog');
    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('The dream is archived.');
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('My goal');
    expect(alert.compareDocumentPosition(within(dialog).getByRole('button', { name: 'Create goal' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => expect(alert).toHaveFocus());
  });

  it('marks the field, focuses it, and clears the message once the field changes', async () => {
    render(<Page save={vi.fn().mockRejectedValue(blankTitle)} />);
    await openAndSave();
    const title = screen.getByRole('textbox', { name: 'Title' });
    await waitFor(() => expect(title).toHaveAttribute('aria-invalid', 'true'));
    expect(title).toHaveAccessibleDescription('Write a title.');
    expect(screen.getByRole('alert')).toHaveTextContent('Check the marked fields.');
    await waitFor(() => expect(title).toHaveFocus());
    await userEvent.type(title, '!');
    expect(screen.queryByText('Write a title.')).not.toBeInTheDocument();
    expect(title).toHaveAttribute('aria-invalid', 'false');
  });

  it('opens the closed section that holds a marked field', async () => {
    const error = refusedFields({ field: 'owner', message: 'must not be blank', rule: 'NotBlank' });
    render(<Page save={vi.fn().mockRejectedValue(error)} />);
    await openAndSave();
    expect(await screen.findByText('Fill in this field.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Owner' })).toHaveFocus());
  });

  it('has the section open before it moves the focus, however early that happens', async () => {
    const realSetTimeout = globalThis.setTimeout;
    // The worst order a busy browser can give: a timer of 0 runs before React's next task.
    const timers = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((run: () => void, wait?: number) => {
      if (wait === 0) {
        queueMicrotask(run);
        return 0;
      }
      return realSetTimeout(run, wait);
    }) as typeof setTimeout);
    const save = pending();
    render(<Page save={() => save.promise} />);
    fireEvent.click(screen.getByRole('button', { name: 'Create goal' }));
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Title' })).toHaveFocus());
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create goal' }));
    save.reject(refusedFields({ field: 'owner', message: 'must not be blank', rule: 'NotBlank' }));
    const owner = await screen.findByRole('textbox', { name: 'Owner' });
    await new Promise((done) => { realSetTimeout(done, 50); });
    timers.mockRestore();
    expect(owner).toHaveFocus();
  });

  it('names a field that is not in the form', async () => {
    render(<Page save={vi.fn().mockRejectedValue(hiddenRank)} />);
    await openAndSave();
    expect(await screen.findByRole('alert')).toHaveTextContent('Rank: Pick a rank.');
  });

  it('forgets the message when it is closed and opened again', async () => {
    render(<Page save={vi.fn().mockRejectedValue(new Error('No.'))} />);
    await openAndSave();
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Create goal' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('closes once the save works', async () => {
    render(<Page save={vi.fn().mockRejectedValueOnce(new Error('No.')).mockResolvedValue(undefined)} />);
    await openAndSave();
    await screen.findByRole('alert');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create goal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('ConfirmDialog with a request (V94)', () => {
  it('sends one request on a double press, waits, and closes on success', async () => {
    const request = pending();
    const onConfirm = vi.fn(() => request.promise);
    const onClose = vi.fn();
    render(<ConfirmDialog title="Archive" message="Archive it?" confirmLabel="Archive" busyLabel="Archiving..." onConfirm={onConfirm} onClose={onClose} />);
    const button = screen.getByRole('button', { name: 'Archive' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(await screen.findByRole('button', { name: 'Archiving...' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => request.resolve());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('shows a refusal and can be tried again', async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error('The goal has open steps.')).mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<ConfirmDialog title="Archive" message="Archive it?" confirmLabel="Archive" onConfirm={onConfirm} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The goal has open steps.');
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('can be closed after 30 seconds without an answer, and says to check the list', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<ConfirmDialog title="Archive" message="Archive it?" confirmLabel="Archive" onConfirm={() => new Promise(() => undefined)} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(SLOW_AFTER_MS));
    expect(screen.getByRole('alert')).toHaveTextContent('This is taking long. It may still be saved. Check the list before you try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('RowActionsMenu with a refused archive (V94)', () => {
  it('keeps the question open with the reason', async () => {
    render(<RowActionsMenu onEdit={vi.fn()} onArchive={vi.fn().mockRejectedValue(new Error('The area has open dreams.'))} />);
    await userEvent.click(screen.getByRole('button', { name: 'Row actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('The area has open dreams.');
  });
});
