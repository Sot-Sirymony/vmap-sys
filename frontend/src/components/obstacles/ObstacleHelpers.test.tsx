import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { recordPageOutcome } from '../../api/aiPageApi';
import { createHelper, getHelperMatches } from '../../api/helperApi';
import { getBlockedWithoutObstacle, getObstaclePriority, obstacleHelp } from '../../api/obstacleHelpApi';
import type { AiStatus, Helper, ObstacleHelperLink, ObstacleType } from '../../types/vision';
import { ObstacleHelperPicker, linkFor } from './ObstacleHelperPicker';
import { ObstacleHelpers } from './ObstacleHelpers';
import { ObstacleNotices, ObstaclePriorityCard } from './ObstacleListHelpers';

vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../../api/aiPageApi', () => ({ recordPageOutcome: vi.fn() }));
vi.mock('../../api/aiPlanApi', () => ({ ratePlanAnswer: vi.fn() }));
vi.mock('../../api/helperApi', () => ({ getHelperMatches: vi.fn(), createHelper: vi.fn() }));
vi.mock('../../api/obstacleHelpApi', () => ({
  obstacleHelp: vi.fn(),
  getObstaclePriority: vi.fn(),
  getBlockedWithoutObstacle: vi.fn(),
}));

const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 20, messagesLeftToday: 5 };
const off: AiStatus = { ...ready, available: false, reason: 'OFF' };

function helper(overrides: Partial<Helper> = {}): Helper {
  return {
    id: 3, code: 'H-003', category: 'KNOWLEDGE', kind: 'PERSON', name: 'Dr Lina', partnerId: null, partnerArchived: false,
    archived: false, openObstacles: 0, toAsk: 0, asked: 0, helping: 0, done: 0, ...overrides,
  };
}

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname}{location.search}</p>;
}

/** An obstacle form with the fields the helpers fill, like the Obstacles page. */
function Form({ type = 'KNOWLEDGE' }: { type?: ObstacleType }) {
  const [obstacleType, setObstacleType] = useState<ObstacleType>(type);
  const [rootCause, setRootCause] = useState('');
  const [chosen, setChosen] = useState<number[]>([]);
  return (
    <MemoryRouter initialEntries={['/obstacles']}>
      <Routes>
        <Route path="*" element={(
          <>
            <ObstacleHelpers token="token" obstacleId={7} obstacleType={obstacleType}
              read={() => ({ title: 'No library access', obstacleType, rootCause })}
              apply={(field, value) => (field === 'obstacleType' ? setObstacleType(value as ObstacleType) : setRootCause(value))}
              chosenHelperIds={chosen} helpersFull={false} onHelperCreated={vi.fn()}
              onAddHelper={(added) => setChosen((current) => [...current, added.id])} />
            <p>Type: {obstacleType}</p>
            <p>Root cause: {rootCause}</p>
            <p>Chosen: {chosen.join(',')}</p>
            <Where />
          </>
        )} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Obstacle helpers (V15 Phase 2, V38)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(recordPageOutcome).mockResolvedValue(undefined);
  });

  it('shows who could help and matches the participant\'s own helpers without AI (D-38-6, D-38-10)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off);
    vi.mocked(getHelperMatches).mockResolvedValue({
      obstacleType: 'KNOWLEDGE',
      helpers: [{ id: 3, code: 'H-003', name: 'Dr Lina', kind: 'PERSON', category: 'KNOWLEDGE', sameCategory: true, openObstacles: 2, named: false, matchedOn: [] }],
      partners: [],
    });
    render(<Form />);
    expect(screen.getByText('Who could help: Mentor / Expert / Book / Course')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Match my helpers' }));
    expect(getHelperMatches).toHaveBeenCalledWith('token', 'KNOWLEDGE', 7, 'No library access');
    expect(await screen.findByText(/helping 2 open/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add to this obstacle' }));
    expect(screen.getByText('Chosen: 3')).toBeInTheDocument();
    // AI helpers are hidden while AI is off.
    expect(screen.queryByRole('button', { name: 'Suggest type and severity' })).not.toBeInTheDocument();
    expect(obstacleHelp).not.toHaveBeenCalled();
  });

  it('gives Partner, System and Other a who could help label too (D-38-6)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off);
    render(<Form type="SYSTEM" />);
    expect(screen.getByText('Who could help: Tool / Process / Rule / Access')).toBeInTheDocument();
  });

  it('adds a fitting partner who is not a helper yet as one, in the obstacle\'s category (D-38-10)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off);
    vi.mocked(getHelperMatches).mockResolvedValue({
      obstacleType: 'MONEY', helpers: [],
      partners: [{ id: 9, name: 'Mr Vanna', role: 'Sponsor', supportType: 'FINANCIAL', status: 'ACTIVE' }],
    });
    vi.mocked(createHelper).mockResolvedValue(helper({ id: 21, name: 'Mr Vanna', category: 'MONEY', partnerId: 9 }));
    render(<Form type="MONEY" />);
    await userEvent.click(screen.getByRole('button', { name: 'Match my helpers' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Add as helper' }));
    expect(createHelper).toHaveBeenCalledWith('token', { category: 'MONEY', kind: 'PERSON', name: 'Mr Vanna', partnerId: 9 });
    expect(screen.getByText('Chosen: 21')).toBeInTheDocument();
  });

  it('says so when no helper fits yet', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off);
    vi.mocked(getHelperMatches).mockResolvedValue({ obstacleType: 'TIME', helpers: [], partners: [] });
    render(<Form type="TIME" />);
    await userEvent.click(screen.getByRole('button', { name: 'Match my helpers' }));
    expect(await screen.findByText('None of your helpers fits this yet. Use Add a new helper below.')).toBeInTheDocument();
  });

  it('classify cards fill the form and are counted (AH-FR-31)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(obstacleHelp).mockResolvedValue({
      requestId: 9, mode: 'CLASSIFY', note: '', question: null, task: null, ranking: [], sources: [],
      changes: [{ field: 'obstacleType', value: 'TIME', reason: 'It is about hours.' }],
    });
    render(<Form />);
    await userEvent.click(await screen.findByRole('button', { name: 'Suggest type and severity' }));
    expect(obstacleHelp).toHaveBeenCalledWith('token', 'en', expect.objectContaining({ mode: 'CLASSIFY', obstacleId: 7 }));
    const card = await screen.findByRole('region', { name: 'Suggestion for Type' });
    await userEvent.click(within(card).getByRole('button', { name: 'Apply to the form' }));
    expect(screen.getByText('Type: TIME')).toBeInTheDocument();
    expect(recordPageOutcome).toHaveBeenCalledWith('token', 9, 1, 0);
  });

  it('asks why questions one at a time, answered in place, then proposes the root cause (AH-FR-32)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(obstacleHelp)
      .mockResolvedValueOnce({ requestId: 1, mode: 'ROOT_CAUSE', note: '', question: 'Why did it expire?', task: null, ranking: [], sources: [], changes: [] })
      .mockResolvedValueOnce({
        requestId: 2, mode: 'ROOT_CAUSE', note: '', question: null, task: null, ranking: [], sources: [],
        changes: [{ field: 'rootCause', value: 'Nobody reminds me to renew.', reason: '' }],
      });
    render(<Form />);
    await userEvent.click(await screen.findByRole('button', { name: 'Find the root cause' }));
    expect(await screen.findByText('Question 1 of 3')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Why did it expire?' }), 'I forgot the date');
    await userEvent.click(screen.getByRole('button', { name: 'Answer' }));
    expect(obstacleHelp).toHaveBeenLastCalledWith('token', 'en', expect.objectContaining({
      mode: 'ROOT_CAUSE', answers: [{ question: 'Why did it expire?', answer: 'I forgot the date' }],
    }));
    const card = await screen.findByRole('region', { name: 'Suggestion for Root cause' });
    await userEvent.click(within(card).getByRole('button', { name: 'Apply to the form' }));
    expect(screen.getByText('Root cause: Nobody reminds me to renew.')).toBeInTheDocument();
  });

  it('turns the obstacle into a task by opening the normal task form, filled (AH-FR-37)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(obstacleHelp).mockResolvedValue({
      requestId: 4, mode: 'NEXT_TASK', note: 'Unblocks the search.', question: null, ranking: [], sources: [], changes: [],
      task: { title: 'Email the librarian', description: 'Ask to renew.', owner: 'Me', dueDate: '2026-11-20', priority: 'HIGH',
        stepId: 5, stepTitle: 'Search literature', latestDate: '2026-12-09' },
    });
    render(<Form />);
    await userEvent.click(await screen.findByRole('button', { name: 'Turn this into a task' }));
    const card = await screen.findByRole('region', { name: 'Suggested task' });
    expect(within(card).getByText('Under step: Search literature')).toBeInTheDocument();
    expect(within(card).getByRole('textbox', { name: 'Owner' })).toHaveValue('Me');
    await userEvent.click(within(card).getByRole('button', { name: 'Open the task form' }));
    const where = decodeURIComponent((screen.getByTestId('where').textContent ?? '').replace(/\+/g, ' '));
    expect(where).toContain('/tasks?create=task&title=Email the librarian&owner=Me&priority=HIGH&parent=5&dueDate=2026-11-20');
    expect(recordPageOutcome).toHaveBeenCalledWith('token', 4, 1, 0);
  });
});

describe('Obstacle list helpers (V15 Phase 2)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists Blocked tasks without an obstacle on request and makes one into an obstacle (AH-FR-39, FR-78-05)', async () => {
    vi.mocked(getBlockedWithoutObstacle).mockResolvedValue([
      { id: 11, code: 'T-011', title: 'Get the survey data', blockerReason: 'Waiting for the ministry', stepId: 5, stepTitle: 'Collect data', goalId: 2, dreamId: 1 },
    ]);
    const onMake = vi.fn();
    render(<ObstacleNotices token="token" reloadKey={0} unplacedCount={0} showUnplacedLine onShowUnplaced={vi.fn()} onMakeObstacle={onMake} />);
    expect(await screen.findByText(/1 blocked task has no obstacle yet/)).toBeInTheDocument();
    expect(screen.queryByText(/Waiting for the ministry/)).not.toBeInTheDocument();
    const show = screen.getByRole('button', { name: 'Show tasks' });
    expect(show).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(show);
    expect(screen.getByRole('button', { name: 'Hide tasks' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Waiting for the ministry/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Make this an obstacle' }));
    expect(onMake).toHaveBeenCalledWith(expect.objectContaining({ id: 11, stepId: 5 }));
  });

  it('puts the blockers not on a step in the same notice area, with a way to show them (FR-78-05)', async () => {
    vi.mocked(getBlockedWithoutObstacle).mockResolvedValue([]);
    const onShow = vi.fn();
    render(<ObstacleNotices token="token" reloadKey={0} unplacedCount={2} showUnplacedLine onShowUnplaced={onShow} onMakeObstacle={vi.fn()} />);
    const area = await screen.findByRole('region', { name: 'Needs your attention' });
    expect(area).toHaveTextContent('2 blockers are not on a step yet.');
    await userEvent.click(screen.getByRole('button', { name: 'Show them' }));
    expect(onShow).toHaveBeenCalled();
  });

  it('shows nothing when every Blocked task has an obstacle and every blocker is on a step', async () => {
    vi.mocked(getBlockedWithoutObstacle).mockResolvedValue([]);
    const { container } = render(<ObstacleNotices token="token" reloadKey={0} unplacedCount={0} showUnplacedLine onShowUnplaced={vi.fn()} onMakeObstacle={vi.fn()} />);
    await vi.waitFor(() => expect(getBlockedWithoutObstacle).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('sorts by the rule without AI (AH-FR-41)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(off);
    vi.mocked(getObstaclePriority).mockResolvedValue([
      { id: 1, title: 'Ethics approval', severity: 'CRITICAL', blockedTasks: 2, daysOpen: 10, reason: null },
    ]);
    render(<ObstaclePriorityCard token="token" />);
    await vi.waitFor(() => expect(getAiStatus).toHaveBeenCalled());
    await userEvent.click(screen.getByRole('button', { name: 'Which obstacle should I tackle first?' }));
    expect(await screen.findByText('Ethics approval')).toBeInTheDocument();
    expect(screen.getByText('Sorted by severity, then blocked tasks held up, then how long each has been open.')).toBeInTheDocument();
    expect(obstacleHelp).not.toHaveBeenCalled();
  });

  it('adds AI reasons to the top obstacles when AI is on', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(obstacleHelp).mockResolvedValue({
      requestId: 3, mode: 'PRIORITISE', note: '', question: null, task: null, changes: [], sources: [],
      ranking: [{ id: 1, title: 'Ethics approval', severity: 'CRITICAL', blockedTasks: 2, daysOpen: 10, reason: 'Nothing else can start.' }],
    });
    render(<ObstaclePriorityCard token="token" />);
    await vi.waitFor(() => expect(getAiStatus).toHaveBeenCalled());
    await userEvent.click(await screen.findByRole('button', { name: 'Which obstacle should I tackle first?' }));
    expect(await screen.findByText('Nothing else can start.')).toBeInTheDocument();
    expect(getObstaclePriority).not.toHaveBeenCalled();
  });
});

/** The picker inside a form that keeps its value, like the Obstacles page. */
function Picker({ start = [], helpers }: { start?: ObstacleHelperLink[]; helpers: Helper[] }) {
  const [value, setValue] = useState<ObstacleHelperLink[]>(start);
  const [list, setList] = useState(helpers);
  return (
    <MemoryRouter initialEntries={['/obstacles']}>
      <Routes>
        <Route path="*" element={(
          <>
            <ObstacleHelperPicker token="token" obstacleType="KNOWLEDGE" value={value} onChange={setValue} helpers={list}
              onHelperCreated={(created) => setList((current) => [...current, created])}
              title="No library access" description="My access expired" solution="Renew it" />
            <p data-testid="value">{value.map((link) => `${link.helperId}:${link.helpStatus}`).join(',')}</p>
            <Where />
          </>
        )} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Obstacle helper picker (V38)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lists the obstacle\'s own category first, still offers the others, and keeps a status per helper (D-38-3, D-38-4)', async () => {
    render(<Picker helpers={[helper({ id: 1, name: 'Stats book', kind: 'BOOK' }), helper({ id: 2, name: 'Lab login', kind: 'ACCESS', category: 'SYSTEM' })]} />);
    expect(screen.getByText('0 of 10')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Add a helper' }));
    const list = screen.getByRole('listbox');
    expect(within(list).getByText('Suggested for Mentor / Expert / Book / Course')).toBeInTheDocument();
    expect(within(list).getByText('Other helpers')).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('option', { name: /Lab login/ }));
    expect(screen.getByTestId('value')).toHaveTextContent('2:TO_ASK');

    await userEvent.click(screen.getByRole('combobox', { name: 'Help status for Lab login' }));
    await userEvent.click(screen.getByRole('option', { name: 'Helping' }));
    expect(screen.getByTestId('value')).toHaveTextContent('2:HELPING');
    await userEvent.click(screen.getByRole('button', { name: 'Remove Lab login' }));
    expect(screen.getByTestId('value')).toHaveTextContent('');
  });

  it('adds a new helper without leaving the form, in the obstacle\'s category (OHC-03)', async () => {
    vi.mocked(createHelper).mockResolvedValue(helper({ id: 30, name: 'Statistics course', kind: 'COURSE' }));
    render(<Picker helpers={[]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add a new helper' }));
    expect(screen.getByText('Category: Mentor / Expert / Book / Course')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Helper name' }), 'Statistics course');
    await userEvent.click(screen.getByRole('button', { name: 'Save helper' }));
    // V38.12: a new person is added as a partner too unless the box is cleared.
    expect(createHelper).toHaveBeenCalledWith('token', {
      category: 'KNOWLEDGE', kind: 'PERSON', name: 'Statistics course', partnerId: null, alsoAddAsPartner: true,
    }, expect.any(String));
    expect(await screen.findByTestId('value')).toHaveTextContent('30:TO_ASK');
  });

  it('marks an archived helper and writes a message to a helper who is a partner (BR-38-4, D-38-2)', async () => {
    const mentor = { ...linkFor(helper({ id: 5, name: 'Dr Lina', partnerId: 3 })), helpStatus: 'ASKED' as const };
    const old = linkFor(helper({ id: 6, name: 'Old guide', kind: 'BOOK', archived: true }));
    render(<Picker start={[mentor, old]} helpers={[]} />);
    expect(screen.getByText('Old guide (archived)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Write a message' }));
    const where = decodeURIComponent((screen.getByTestId('where').textContent ?? '').replace(/\+/g, ' '));
    expect(where).toContain('/communication?create=message&partnerId=3');
    expect(where).toContain('audience=Dr Lina');
    expect(where).toContain('problem=My access expired');
  });

  it('stops at ten helpers (BR-38-1)', () => {
    const ten = Array.from({ length: 10 }, (_, index) => linkFor(helper({ id: 100 + index, name: `Helper ${index}` })));
    render(<Picker start={ten} helpers={[helper({ id: 1, name: 'One more' })]} />);
    expect(screen.getByText('An obstacle can have at most 10 helpers.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a new helper' })).toBeDisabled();
  });
});
