import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUnsavedChangesPrompt } from './useUnsavedChangesPrompt';

function Form({ onDone = () => undefined }: { onDone?: () => void }) {
  const [text, setText] = useState('');
  const navigate = useNavigate();
  const { ask, askToLeave, question } = useUnsavedChangesPrompt(text ? 'The form is not saved.' : null);
  return (
    <>
      <input aria-label="Text" value={text} onChange={(event) => setText(event.target.value)} />
      <Link to="/tasks">Tasks</Link>
      <Link to="/form?tab=2">Second tab</Link>
      <button type="button" onClick={() => ask(onDone)}>Close</button>
      <button type="button" onClick={() => askToLeave(() => { onDone(); void navigate('/tasks'); })}>Copy</button>
      {question}
    </>
  );
}

function open(onDone?: () => void) {
  render(
    <BrowserRouter>
      <Routes>
        <Route path="/form" element={<Form onDone={onDone} />} />
        <Route path="*" element={<Link to="/form">Open the form</Link>} />
      </Routes>
    </BrowserRouter>,
  );
}

const question = () => screen.queryByRole('dialog', { name: 'The form is not saved.' });
const goBack = async () => {
  await act(async () => {
    window.history.back();
    // The browser moves a moment later, and so does the way back to the page.
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
};

/** V119 (FR-119-01): every way out asks, in the app's own router. */
describe('useUnsavedChangesPrompt', () => {
  beforeEach(async () => {
    window.history.pushState({ idx: 0 }, '', '/start');
  });
  afterEach(() => vi.restoreAllMocks());

  async function typed(onDone?: () => void) {
    open(onDone);
    await userEvent.click(screen.getByRole('link', { name: 'Open the form' }));
    await userEvent.type(screen.getByLabelText('Text'), 'My words');
  }

  it('AC-119-01: a link asks; Stay keeps every letter, Leave goes on', async () => {
    await typed();
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    expect(question()).toBeInTheDocument();
    expect(window.location.pathname).toBe('/form');
    await userEvent.click(screen.getByRole('button', { name: 'Stay on this page' }));
    await waitFor(() => expect(question()).not.toBeInTheDocument());
    expect(screen.getByLabelText('Text')).toHaveValue('My words');
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(window.location.pathname).toBe('/tasks');
    expect(screen.queryByLabelText('Text')).not.toBeInTheDocument();
  });

  it('AC-119-02: Back asks too; Stay keeps the page and the address, Leave goes back', async () => {
    await typed();
    await goBack();
    await waitFor(() => expect(question()).toBeInTheDocument());
    await waitFor(() => expect(window.location.pathname).toBe('/form'));
    expect(screen.getByLabelText('Text')).toHaveValue('My words');
    await userEvent.click(screen.getByRole('button', { name: 'Stay on this page' }));
    await waitFor(() => expect(question()).not.toBeInTheDocument());

    await goBack();
    await waitFor(() => expect(question()).toBeInTheDocument());
    await waitFor(() => expect(window.location.pathname).toBe('/form'));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    await waitFor(() => expect(window.location.pathname).toBe('/start'));
    expect(await screen.findByRole('link', { name: 'Open the form' })).toBeInTheDocument();
  });

  it('AC-119-02: closing the tab asks only while something is not saved', async () => {
    await typed();
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closing()).toBe(true);
    await userEvent.clear(screen.getByLabelText('Text'));
    expect(closing()).toBe(false);
  });

  it('does not ask for a change of the address on the same page, nor when nothing was typed', async () => {
    await typed();
    await userEvent.click(screen.getByRole('link', { name: 'Second tab' }));
    expect(window.location.search).toBe('?tab=2');
    expect(question()).not.toBeInTheDocument();
    await goBack();
    expect(question()).not.toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Text'));
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    expect(window.location.pathname).toBe('/tasks');
  });

  it('asks before something the page does itself, and once when that ends on another page', async () => {
    const done = vi.fn();
    await typed(done);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(done).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(done).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(done).toHaveBeenCalledTimes(2);
    expect(window.location.pathname).toBe('/tasks');
  });
});
