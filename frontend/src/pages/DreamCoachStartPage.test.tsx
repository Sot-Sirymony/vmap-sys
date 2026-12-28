import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../api/aiApi';
import { dreamIntake, suggestVisionStatement } from '../api/aiPlanApi';
import { createDream } from '../api/dreamApi';
import { createVisionArea, listVisionAreas, updateVisionArea } from '../api/visionAreaApi';
import type { AiStatus, Dream, VisionArea } from '../types/vision';
import { DreamCoachStartPage } from './DreamCoachStartPage';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ token: 'token', user: { id: 3, fullName: 'Ana' } }) }));
vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({ dreamIntake: vi.fn(), suggestVisionStatement: vi.fn(), ratePlanAnswer: vi.fn() }));
vi.mock('../api/dreamApi', () => ({ createDream: vi.fn() }));
vi.mock('../api/visionAreaApi', () => ({ listVisionAreas: vi.fn(), createVisionArea: vi.fn(), updateVisionArea: vi.fn() }));

const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 10, messagesLeftToday: 10 };
const career = { id: 3, name: 'Career', visionStatement: '', priority: 'HIGH', status: 'ACTIVE', archived: false } as unknown as VisionArea;

function Landing() {
  const location = useLocation();
  return <p>{`Builder ${location.pathname} ${JSON.stringify(location.state)}`}</p>;
}

function Elsewhere() {
  const location = useLocation();
  return <p>{`Elsewhere ${location.pathname}${location.search}`}</p>;
}

function renderPage(path = '/plan/new') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/plan/new" element={<DreamCoachStartPage />} />
        <Route path="/dreams/:dreamId/build" element={<Landing />} />
        <Route path="*" element={<Elsewhere />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('DreamCoachStartPage (V31 v1 step 1)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.mocked(createDream).mockResolvedValue({ id: 9 } as Dream);
  });

  it('words the vision statement, asks about the dream, restates it and saves it only when confirmed', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(listVisionAreas).mockResolvedValue([career]);
    vi.mocked(suggestVisionStatement).mockResolvedValue({ statement: 'My research changes how clinics use data.', requestId: 4 });
    vi.mocked(updateVisionArea).mockResolvedValue(career);
    vi.mocked(dreamIntake)
      .mockResolvedValueOnce({ done: false, question: 'By when would you like that?', field: 'TARGET_DATE', requestId: 5 })
      .mockResolvedValueOnce({ done: true, title: 'Become an AI-assisted researcher', whyImportant: null,
        successDefinition: 'My mentor accepts my concept note', targetDate: '2027-06-30', requestId: 6 });
    renderPage('/plan/new?areaId=3');

    expect(await screen.findByRole('combobox', { name: 'Vision area' })).toHaveTextContent('Career');
    await userEvent.type(screen.getByRole('textbox', { name: /In one sentence/ }), 'I want my research to change how clinics use data');
    await userEvent.click(screen.getByRole('button', { name: 'Word it for me' }));
    expect(await screen.findByDisplayValue('My research changes how clinics use data.')).toBeInTheDocument();
    expect(suggestVisionStatement).toHaveBeenCalledWith('token', 'en',
      { areaName: 'Career', sentence: 'I want my research to change how clinics use data' });
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await userEvent.type(screen.getByRole('textbox', { name: /Your dream, in your own words/ }), 'Get better at research with AI');
    await userEvent.click(screen.getByRole('button', { name: 'Help me make it clear' }));
    expect(await screen.findByText('By when would you like that?')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Your answer'), '2027-06-30');
    await userEvent.click(screen.getByRole('button', { name: 'Answer' }));

    expect(await screen.findByDisplayValue('Become an AI-assisted researcher')).toBeInTheDocument();
    expect(dreamIntake).toHaveBeenLastCalledWith('token', 'en', { areaName: 'Career', words: 'Get better at research with AI',
      answers: [{ question: 'By when would you like that?', answer: '2027-06-30', field: 'TARGET_DATE' }], suggestAnyway: false });
    // Nothing is saved before the participant confirms.
    expect(createDream).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Why it matters' }), 'Better care');
    await userEvent.click(screen.getByRole('button', { name: 'This is right, save it and plan' }));

    expect(await screen.findByText('Builder /dreams/9/build {"fromCoach":true}')).toBeInTheDocument();
    expect(updateVisionArea).toHaveBeenCalledWith('token', 3, expect.objectContaining({
      name: 'Career', visionStatement: 'My research changes how clinics use data.' }));
    expect(createDream).toHaveBeenCalledWith('token', expect.objectContaining({
      visionAreaId: 3, title: 'Become an AI-assisted researcher', description: 'Get better at research with AI', whyImportant: 'Better care',
      successDefinition: 'My mentor accepts my concept note', targetDate: '2027-06-30', status: 'IDEA', priority: 'MEDIUM' }), expect.any(String));
  });

  it('works without AI: a starter area, the details filled in by hand, and the new area saved first', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(listVisionAreas).mockResolvedValue([]);
    vi.mocked(createVisionArea).mockResolvedValue({ ...career, id: 7, name: 'Health' });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Health' }));
    // V99 (FR-99-18): nothing about AI where it would not help.
    expect(screen.queryByText(/AI suggestions are off/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Word it for me' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    // V99 (FR-99-17): the fields at once, and one button that saves.
    expect(screen.getAllByText('AI can suggest here if you allow it.')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Help me make it clear' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /in your own words/ })).not.toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Save my dream and plan' });
    expect(document.querySelectorAll('.MuiButton-contained.MuiButton-colorPrimary')).toHaveLength(1);
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Dream' }), 'Run a half marathon');
    await userEvent.click(save);

    expect(await screen.findByText(/Builder \/dreams\/9\/build/)).toBeInTheDocument();
    expect(createVisionArea).toHaveBeenCalledWith('token', { name: 'Health', visionStatement: undefined, priority: 'MEDIUM', status: 'ACTIVE' }, expect.any(String));
    expect(createDream).toHaveBeenCalledWith('token', expect.objectContaining({ visionAreaId: 7, title: 'Run a half marathon', status: 'IDEA' }), expect.any(String));
  });

  it('keeps the area made by a failed attempt, so trying again makes no second one', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'NO_CONSENT' });
    vi.mocked(listVisionAreas).mockResolvedValue([]);
    vi.mocked(createVisionArea).mockResolvedValue({ ...career, id: 7, name: 'Health' });
    vi.mocked(createDream).mockRejectedValueOnce(new Error('Title is required.')).mockResolvedValueOnce({ id: 9 } as Dream);
    renderPage();

    await userEvent.type(await screen.findByRole('textbox', { name: 'Name' }), 'Health');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Dream' }), 'Sleep eight hours');
    await userEvent.click(screen.getByRole('button', { name: 'Save my dream and plan' }));
    expect(await screen.findByText('Title is required.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save my dream and plan' }));

    expect(await screen.findByText(/Builder \/dreams\/9\/build/)).toBeInTheDocument();
    expect(createVisionArea).toHaveBeenCalledTimes(1);
  });

  it('lets the person write the dream without the questions, and comes back to the form that waited (V99 FR-99-22)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(listVisionAreas).mockResolvedValue([career]);
    renderPage('/plan/new?areaId=3&then=goal,step');
    await screen.findByRole('combobox', { name: 'Vision area' });
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByRole('textbox', { name: /in your own words/ }), 'Teach a class');
    await userEvent.click(screen.getByRole('button', { name: 'Fill in the details myself' }));
    expect(screen.getByText('After that, the form you wanted opens.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save my dream and plan' }));
    expect(await screen.findByText('Elsewhere /goals?create=goal&then=step')).toBeInTheDocument();
  });

  it('keeps the plain form one press away (V99 FR-99-16), and works when the AI status cannot be read', async () => {
    vi.mocked(getAiStatus).mockRejectedValue(new Error('Offline'));
    vi.mocked(listVisionAreas).mockResolvedValue([career]);
    renderPage('/plan/new?areaId=3');
    await screen.findByRole('combobox', { name: 'Vision area' });
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Use the form instead' }));
    expect(await screen.findByText('Elsewhere /dreams?create=dream&form=1&parent=3')).toBeInTheDocument();
  });

  it('keeps what was typed when the page is left, and offers it again (V113 FR-113-08)', async () => {
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false, reason: 'OFF' });
    vi.mocked(listVisionAreas).mockResolvedValue([career]);
    const first = renderPage('/plan/new?areaId=3');
    await screen.findByRole('combobox', { name: 'Vision area' });
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Dream' }), 'Run a half marathon');
    await vi.waitFor(() => expect(JSON.stringify({ ...localStorage, ...sessionStorage })).toContain('half marathon'), { timeout: 2500 });
    first.unmount();

    renderPage('/plan/new');
    await userEvent.click(await screen.findByRole('button', { name: /Restore/ }));
    expect(await screen.findByDisplayValue('Run a half marathon')).toBeInTheDocument();
    expect(createDream).not.toHaveBeenCalled();
  });
});
