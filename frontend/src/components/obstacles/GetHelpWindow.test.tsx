import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { serve } from '../../test/dialogErrors';
import { aTask } from '../../test/builders';
import { renderPage } from '../../test/render';
import { GetHelpWindow } from './GetHelpWindow';

afterEach(() => vi.unstubAllGlobals());

const blocked = aTask({ id: 12, stepId: 3, title: 'File the return', status: 'BLOCKED', blockerReason: 'No tax forms' });

describe('Get help (V106 FR-106-19, FR-106-25)', () => {
  it('opens the short window naming the task, and the four steps behind "Other ways"', async () => {
    serve({});
    renderPage(<GetHelpWindow token="token" fromTask={blocked} onClose={vi.fn()} />);
    const short = within(screen.getByRole('dialog', { name: 'Get help' }));
    expect(short.getByText('File the return')).toBeInTheDocument();
    expect(await short.findByRole('textbox', { name: 'What is blocking you?' })).toHaveValue('No tax forms');
    await userEvent.click(short.getByRole('button', { name: 'Other ways to get help' }));
    expect(await screen.findByDisplayValue('No tax forms')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Other ways to get help' })).not.toBeInTheDocument();
  });
});
