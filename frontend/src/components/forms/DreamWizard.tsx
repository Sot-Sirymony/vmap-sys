import { Sentence } from '../common/Sentence';
import { FormEvent, useEffect, useState } from 'react';
import { offered } from '../../utils/visibility';
import { useNavigate } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import { DreamsIcon, GoalsIcon } from '../common/concept-icons';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { createDream } from '../../api/dreamApi';
import { createGoal } from '../../api/goalApi';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import type { Dream, DreamType, Priority, VisionArea } from '../../types/vision';
import { useFormDraft } from '../../hooks/useFormDraft';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { useSaveNumber } from '../../hooks/useSaveNumber';
import { ClearableDate } from '../common/ClearableDate';

type DreamWizardProps = {
  token: string;
  visionAreas: VisionArea[];
  /** Pre-selected area when arriving from a vision area's "Add dream" shortcut. */
  initialVisionAreaId?: string;
  onClose: () => void;
  /** "Skip the guide" — the page opens its flat create form instead. Without it (the Vision Map), the button is hidden. */
  onSkip?: () => void;
  /** Fired after the dream (and any first goals) are saved, so the page reloads. */
  onCreated: (dream: Dream) => void;
};

/**
 * FR-21.3 dream coaching wizard: the method's clarifying questions as a
 * guided flow — What exactly? Why does it matter / what does success look
 * like? When, and how important? — then first goals inline, so a dream and
 * its first goal exist without leaving the page. Only title and area are
 * required (the backend's rules); the rest is coaching, not validation
 * (FR-21.4).
 */
export function DreamWizard({ token, visionAreas, initialVisionAreaId, onClose, onSkip, onCreated }: DreamWizardProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<FormFailure | string>('');
  const [saving, setSaving] = useState(false);
  const [visionAreaId, setVisionAreaId] = useState(initialVisionAreaId ?? String(visionAreas[0]?.id ?? ''));
  const [title, setTitle] = useState('');
  const [dreamType, setDreamType] = useState<DreamType>('LONG_TERM');
  const [whyImportant, setWhyImportant] = useState('');
  const [successDefinition, setSuccessDefinition] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [createdDream, setCreatedDream] = useState<Dream | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [addedGoals, setAddedGoals] = useState<string[]>([]);
  const [addingGoal, setAddingGoal] = useState(false);

  // The wizard can mount (via ?create=dream) before the page's area list has
  // loaded — default the selection once areas arrive so Continue isn't stuck.
  useEffect(() => {
    if (!visionAreaId && visionAreas.length > 0) {
      setVisionAreaId(String(visionAreas[0].id));
    }
  }, [visionAreas, visionAreaId]);

  const draft = useFormDraft({
    name: 'dream-guide', id: null, open: createdDream === null,
    values: { visionAreaId, title, dreamType, whyImportant, successDefinition, targetDate, priority },
    onRestore: (kept) => {
      setVisionAreaId(kept.visionAreaId);
      setTitle(kept.title);
      setDreamType(kept.dreamType);
      setWhyImportant(kept.whyImportant);
      setSuccessDefinition(kept.successDefinition);
      setTargetDate(kept.targetDate);
      setPriority(kept.priority);
    },
    counts: ({ visionAreaId: _filledIn, ...typed }) => typed,
  });

  const saveNumber = useSaveNumber();

  async function handleCreateDream() {
    setSaving(true);
    setError('');
    const forgetDraft = draft.saving();
    try {
      const dream = await createDream(token, {
        visionAreaId: Number(visionAreaId),
        title: title.trim(),
        whyImportant: whyImportant.trim() || undefined,
        successDefinition: successDefinition.trim() || undefined,
        dreamType,
        priority,
        startDate: null,
        targetDate: targetDate || undefined,
        status: 'ACTIVE',
        moonshot: false,
        scheduleMode: 'BOTTOM_UP',
      }, saveNumber.of('dream'));
      forgetDraft();
      setCreatedDream(dream);
      setStep(3);
    } catch (saveError) {
      setError(toFailure(saveError, tr('Unable to create the dream.')));
    } finally {
      setSaving(false);
    }
  }

  function handleStepSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    void handleCreateDream();
  }

  async function handleAddGoal(event: FormEvent) {
    event.preventDefault();
    if (!createdDream || !goalTitle.trim()) {
      return;
    }
    setAddingGoal(true);
    setError('');
    try {
      await createGoal(token, {
        dreamId: createdDream.id,
        title: goalTitle.trim(),
        startDate: null,
        priority: 'MEDIUM',
        status: 'NOT_STARTED',
        moonshot: false,
        scheduleMode: 'BOTTOM_UP',
      }, saveNumber.of('goal'));
      saveNumber.renew('goal');
      setAddedGoals((goals) => [...goals, goalTitle.trim()]);
      setGoalTitle('');
    } catch (goalError) {
      setError(toFailure(goalError, tr('Unable to add the goal.')));
    } finally {
      setAddingGoal(false);
    }
  }

  function finish() {
    if (createdDream) {
      onCreated(createdDream);
    }
    onClose();
  }

  // Closing after the dream exists must still report it, or the list misses it.
  const handleClose = createdDream ? finish : onClose;

  const stepTitles = ['New dream — the what', 'New dream — the why', 'New dream — the when', 'Break it into goals'];

  return (
    <Modal title={tr(stepTitles[step])} onClose={handleClose}>
      {draft.offered && <DraftRestoreBar onRestore={draft.restore} onDiscard={draft.discard} />}
      {step < 3 && <p className="wizard-progress">{tr('Step {number} of {total}', { number: step + 1, total: 3 })}</p>}

      {step === 0 && (
        <form className="form-grid" onSubmit={handleStepSubmit}>
          <label className="field-full">
            {tr('What exactly do you want to achieve?')}
            <Input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus placeholder={tr('e.g. Become a confident public speaker')} />
            <span className="field-hint">{tr('One sentence, specific enough that a stranger would know what done looks like.')}</span>
          </label>
          <label>
            {tr('Which area of life or work does this belong to?')}
            <FormControl fullWidth size="small" required>
              <Select SelectDisplayProps={{ 'aria-label': tr('Which area of life or work does this belong to?') }} displayEmpty value={visionAreaId} onChange={(event) => setVisionAreaId(event.target.value)}>
                <MenuItem value="" disabled><em>{tr('Select a vision area')}</em></MenuItem>
                {offered(visionAreas, visionAreaId).map((area) => <MenuItem value={String(area.id)} key={area.id}>{area.name}</MenuItem>)}
              </Select>
            </FormControl>
          </label>
          <label>
            {tr('How far out does it reach?')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('How far out does it reach?') }} value={dreamType} onChange={(event) => setDreamType(event.target.value as DreamType)}>
                <MenuItem value="SHORT_TERM">{tr('Short Term')}</MenuItem>
                <MenuItem value="LONG_TERM">{tr('Long Term')}</MenuItem>
                <MenuItem value="LIFETIME">{tr('Lifetime')}</MenuItem>
              </Select>
            </FormControl>
          </label>
          <div className="field-full row-actions dialog-actions">
            <Button type="submit" disabled={!title.trim() || !visionAreaId}>{tr('Continue')}</Button>
            {onSkip && <Button type="button" variant="secondary" onClick={onSkip}>{tr('Skip the guide')}</Button>}
          </div>
        </form>
      )}

      {step === 1 && (
        <form className="form-grid" onSubmit={handleStepSubmit}>
          <label className="field-full">
            {tr('Why does this matter to you?')}
            <Textarea value={whyImportant} onChange={(event) => setWhyImportant(event.target.value)} autoFocus />
            <span className="field-hint">{tr('The reason you\'ll come back to on hard days. A dream without a why gets abandoned first.')}</span>
          </label>
          <label className="field-full">
            {tr('What will success look like?')}
            <Textarea value={successDefinition} onChange={(event) => setSuccessDefinition(event.target.value)} />
            <span className="field-hint">{tr('Describe the finish line so clearly you could recognize the day you cross it.')}</span>
          </label>
          <div className="field-full row-actions dialog-actions">
            <Button type="submit">{tr('Continue')}</Button>
            <Button type="button" variant="secondary" onClick={() => setStep(0)}>{tr('Back')}</Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form className="form-grid" onSubmit={handleStepSubmit}>
          <label>
            {tr('When do you want to achieve it?')}
            <ClearableDate label={tr('Target date')} value={targetDate} onClear={() => setTargetDate('')}>
              <Input type="date" aria-label={tr('Target date')} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} autoFocus />
            </ClearableDate>
            <span className="field-hint">{tr('A date turns a wish into a plan. You can revise it any time.')}</span>
          </label>
          <label>
            {tr('How important is it right now?')}
            <FormControl fullWidth size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('How important is it right now?') }} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                <MenuItem value="LOW">{tr('Low')}</MenuItem>
                <MenuItem value="MEDIUM">{tr('Medium')}</MenuItem>
                <MenuItem value="HIGH">{tr('High')}</MenuItem>
                <MenuItem value="CRITICAL">{tr('Critical')}</MenuItem>
              </Select>
            </FormControl>
          </label>
          <FormError failure={error} />
          <div className="field-full row-actions dialog-actions">
            <Button type="submit" disabled={saving}>{saving ? tr('Creating...') : tr('Create dream')}</Button>
            <Button type="button" variant="secondary" onClick={() => setStep(1)}>{tr('Back')}</Button>
          </div>
        </form>
      )}

      {step === 3 && createdDream && (
        <div className="form-grid">
          <p className="field-full wizard-created">
            <DreamsIcon size={ICON_SIZE.control} /> <Sentence text="{title} is on the map. What major results would make it real?" parts={{ title: <strong>{createdDream.title}</strong> }} />
          </p>
          {addedGoals.length > 0 && (
            <ul className="field-full wizard-goal-list">
              {addedGoals.map((goal) => (
                <li key={goal}><CheckCircle2 size={ICON_SIZE.inline} /> {goal}</li>
              ))}
            </ul>
          )}
          <form className="field-full quick-add" onSubmit={(event) => void handleAddGoal(event)}>
            <Input
              value={goalTitle}
              onChange={(event) => setGoalTitle(event.target.value)}
              placeholder={tr('e.g. Deliver three talks at local meetups')}
              autoFocus
            />
            <Button type="submit" variant="secondary" disabled={addingGoal || !goalTitle.trim()}>
              {addingGoal ? tr('Adding...') : tr('Add goal')}
            </Button>
          </form>
          <span className="field-full field-hint"><GoalsIcon size={ICON_SIZE.inline} /> {tr('Aim for 2–4 goals; each one becomes steps and tasks on the Vision Map.')}</span>
          <FormError failure={error} />
          <div className="field-full row-actions dialog-actions">
            <Button type="button" onClick={() => { finish(); navigate(`/dreams/${createdDream.id}`); }}>{tr('Open the Vision Map')}</Button>
            <Button type="button" variant="secondary" onClick={finish}>{tr('Done')}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
