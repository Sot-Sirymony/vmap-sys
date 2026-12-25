import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VisibilityControl } from './VisibilityControl';
import { HiddenNote } from './ShowHiddenToggle';
import { setVisibility } from '../../api/visibilityApi';
import { isInView, offered, visibilityMessage } from '../../utils/visibility';

vi.mock('../../api/visibilityApi', () => ({ setVisibility: vi.fn() }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
const showToast = vi.fn();
vi.mock('../../context/ToastContext', () => ({ useOptionalToast: () => ({ showToast }) }));

const goal = { id: 4, title: 'Run 5 km', archived: false, hidden: false, hiddenBy: null };
const RESULT = { hidden: true, hiddenBy: null, dreams: 0, goals: 0, steps: 2, tasks: 6 };

describe('the eye of a record (V102.1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(setVisibility).mockResolvedValue(RESULT);
  });

  it('hides with one press, says how much went with it, and offers Undo', async () => {
    const onChanged = vi.fn();
    render(<VisibilityControl kind="GOAL" record={goal} onChanged={onChanged} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hide Run 5 km' }));

    await waitFor(() => expect(showToast).toHaveBeenCalled());
    expect(setVisibility).toHaveBeenCalledWith('token', 'GOAL', 4, true);
    expect(onChanged).toHaveBeenCalled();
    const [message, options] = showToast.mock.calls[0];
    expect(message).toBe('Hidden: 1 goal. 2 steps and 6 tasks under it are hidden too.');
    options.action.onClick();
    expect(setVisibility).toHaveBeenLastCalledWith('token', 'GOAL', 4, false);
  });

  it('keeps the state and says so when saving fails', async () => {
    vi.mocked(setVisibility).mockRejectedValue(new Error('no'));
    render(<VisibilityControl kind="GOAL" record={goal} onChanged={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Hide Run 5 km' }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Unable to change what is shown.', { kind: 'error' }));
    expect(screen.getByRole('button', { name: 'Hide Run 5 km' })).toBeEnabled();
  });

  it('shows a hidden record with a crossed eye and the word Hidden', () => {
    const by = { kind: 'GOAL' as const, id: 4, code: 'G-004', title: 'Run 5 km' };
    render(<VisibilityControl kind="GOAL" record={{ ...goal, hidden: true, hiddenBy: by }} onChanged={vi.fn()} />);

    expect(screen.getByText('Hidden')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show Run 5 km' })).toBeInTheDocument();
  });

  it('offers to show the parent that hides it', async () => {
    const by = { kind: 'GOAL' as const, id: 4, code: 'G-004', title: 'Run 5 km' };
    render(<VisibilityControl kind="STEP" record={{ id: 9, title: 'Buy shoes', hiddenBy: by }} onChanged={vi.fn()} />);

    expect(screen.getByText('Hidden with goal G-004')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show goal G-004' }));

    await waitFor(() => expect(setVisibility).toHaveBeenCalledWith('token', 'GOAL', 4, false));
  });

  it('has no eye on an archived record', () => {
    const { container } = render(<VisibilityControl kind="GOAL" record={{ ...goal, archived: true }} onChanged={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('says how many a list leaves out, and offers to show them', () => {
    const toggle = vi.fn();
    render(<HiddenNote shown={false} toggle={toggle} count={3} />);

    expect(screen.getByText('3 hidden.', { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(toggle).toHaveBeenCalled();
  });

  it('keeps a hidden record out of pickers unless it is already chosen', () => {
    const records = [{ id: 1 }, { id: 2, hidden: true }];

    expect(records.filter(isInView).map((r) => r.id)).toEqual([1]);
    expect(offered(records).map((r) => r.id)).toEqual([1]);
    expect(offered(records, '2').map((r) => r.id)).toEqual([1, 2]);
  });

  it('words what comes back when a record is shown', () => {
    expect(visibilityMessage('STEP', { ...RESULT, hidden: false, steps: 0, tasks: 1 }))
      .toBe('Shown: 1 step. 1 task under it is shown again.');
  });
});
