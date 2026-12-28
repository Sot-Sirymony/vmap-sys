import { Sentence } from '../common/Sentence';
import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import { DreamsIcon, VisionAreasIcon } from '../common/concept-icons';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { createVisionArea } from '../../api/visionAreaApi';
import { createDream } from '../../api/dreamApi';
import { DraftRestoreBar } from '../common/DraftRestoreBar';
import { FormError } from '../common/FormError';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import type { Priority, VisionArea } from '../../types/vision';
import { useFormDraft } from '../../hooks/useFormDraft';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { useSaveNumber } from '../../hooks/useSaveNumber';

// FR-58.1: this product's own already-established category vocabulary
// (CLAUDE.md's own Vision Area examples), reused here as starter
// suggestions rather than inventing a second, book-derived list.
export const STARTER_AREA_SUGGESTIONS = [
  'Career', 'Health', 'Family', 'Finance', 'Education', 'Business', 'Spiritual', 'Relationship', 'Research', 'Leadership',
];

type VisionAreaWizardProps = {
  token: string;
  onClose: () => void;
  /** "Skip the guide" — the page opens its flat create form instead. */
  onSkip: () => void;
  /** Fired after the area (and any first dream) are saved, so the page reloads. */
  onCreated: (area: VisionArea) => void;
  /**
   * FR-58.3: names of the user's existing, non-archived Vision Areas — used
   * only to mark a suggestion as already-added; never disables clicking it.
   */
  existingNames?: string[];
};

/**
 * FR-33 vision area setup wizard: mirrors the FR-21.3 Dream Coaching Wizard
 * one level up — a short guided flow that asks for the area's name and, as
 * an optional coaching prompt, its written vision statement ("what does this
 * look like when it's going well?") before offering to break it into a
 * first Dream inline. Only name is required (the backend's rule); the vision
 * statement is coaching, never a save gate (FR-33.3).
 */
export function VisionAreaWizard({ token, onClose, onSkip, onCreated, existingNames = [] }: VisionAreaWizardProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<FormFailure | string>('');
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [visionStatement, setVisionStatement] = useState('');
  const [createdArea, setCreatedArea] = useState<VisionArea | null>(null);
  const [dreamTitle, setDreamTitle] = useState('');
  const [addedDreams, setAddedDreams] = useState<string[]>([]);
  const [addingDream, setAddingDream] = useState(false);

  const draft = useFormDraft({
    name: 'vision-area-guide', id: null, open: createdArea === null, values: { name, priority, visionStatement },
    onRestore: (kept) => {
      setName(kept.name);
      setPriority(kept.priority);
      setVisionStatement(kept.visionStatement);
    },
  });

  const saveNumber = useSaveNumber();

  async function handleCreateArea() {
    setSaving(true);
    setError('');
    const forgetDraft = draft.saving();
    try {
      const area = await createVisionArea(token, {
        name: name.trim(),
        visionStatement: visionStatement.trim() || undefined,
        priority,
        status: 'ACTIVE',
      }, saveNumber.of('area'));
      forgetDraft();
      setCreatedArea(area);
      setStep(2);
    } catch (saveError) {
      setError(toFailure(saveError, tr('Unable to create the vision area.')));
    } finally {
      setSaving(false);
    }
  }

  function handleStepSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (step < 1) {
      setStep(step + 1);
      return;
    }
    void handleCreateArea();
  }

  async function handleAddDream(event: FormEvent) {
    event.preventDefault();
    if (!createdArea || !dreamTitle.trim()) {
      return;
    }
    setAddingDream(true);
    setError('');
    try {
      await createDream(token, {
        visionAreaId: createdArea.id,
        title: dreamTitle.trim(),
        startDate: null,
        dreamType: 'LONG_TERM',
        priority: 'MEDIUM',
        status: 'IDEA',
        moonshot: false,
        scheduleMode: 'BOTTOM_UP',
      }, saveNumber.of('dream'));
      saveNumber.renew('dream');
      setAddedDreams((dreams) => [...dreams, dreamTitle.trim()]);
      setDreamTitle('');
    } catch (dreamError) {
      setError(toFailure(dreamError, tr('Unable to add the dream.')));
    } finally {
      setAddingDream(false);
    }
  }

  function finish() {
    if (createdArea) {
      onCreated(createdArea);
    }
    onClose();
  }

  // Closing after the area exists must still report it, or the list misses it.
  const handleClose = createdArea ? finish : onClose;

  const stepTitles = ['New vision area — the what', 'New vision area — the vision', 'Break it into dreams'];

  return (
    <Modal title={tr(stepTitles[step])} onClose={handleClose}>
      {draft.offered && <DraftRestoreBar onRestore={draft.restore} onDiscard={draft.discard} />}
      {step < 2 && <p className="wizard-progress">{tr('Step {number} of {total}', { number: step + 1, total: 2 })}</p>}

      {step === 0 && (
        <form className="form-grid" onSubmit={handleStepSubmit}>
          <label className="field-full">
            {tr('What area of life or work is this?')}
            <Input value={name} onChange={(event) => setName(event.target.value)} required autoFocus placeholder={tr('e.g. Career, Health, Family')} />
            <span className="field-hint">{tr('A major, ongoing part of your life or work — everything else builds under it.')}</span>
          </label>
          <div className="field-full wizard-suggestions">
            <span className="field-hint">
              {tr('Common starting points — a balanced first plan usually covers more than one:')}
            </span>
            <div className="inline-meta">
              {STARTER_AREA_SUGGESTIONS.map((suggestion) => {
                const alreadyAdded = existingNames.some(
                  (existing) => existing.toLowerCase() === suggestion.toLowerCase(),
                );
                return (
                  <Chip
                    key={suggestion}
                    size="small"
                    variant={alreadyAdded ? 'filled' : 'outlined'}
                    label={alreadyAdded ? `${suggestion} ✓` : suggestion}
                    onClick={() => setName(suggestion)}
                  />
                );
              })}
            </div>
          </div>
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
          <div className="field-full row-actions dialog-actions">
            <Button type="submit" disabled={!name.trim()}>{tr('Continue')}</Button>
            <Button type="button" variant="secondary" onClick={onSkip}>{tr('Skip the guide')}</Button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form className="form-grid" onSubmit={handleStepSubmit}>
          <label className="field-full">
            {tr('What does this area look like when it\'s going well?')}
            <Textarea value={visionStatement} onChange={(event) => setVisionStatement(event.target.value)} autoFocus />
            <span className="field-hint">
              {tr('Optional, but writing this down first makes every dream you add underneath easier to judge — does it actually move you toward this, or not?')}
            </span>
          </label>
          <FormError failure={error} />
          <div className="field-full row-actions dialog-actions">
            <Button type="submit" disabled={saving}>{saving ? tr('Creating...') : tr('Create vision area')}</Button>
            <Button type="button" variant="secondary" onClick={() => setStep(0)}>{tr('Back')}</Button>
          </div>
        </form>
      )}

      {step === 2 && createdArea && (
        <div className="form-grid">
          <p className="field-full wizard-created">
            <VisionAreasIcon size={ICON_SIZE.control} /> <Sentence text="{title} is on the map. What dreams belong under it?" parts={{ title: <strong>{createdArea.name}</strong> }} />
          </p>
          {addedDreams.length > 0 && (
            <ul className="field-full wizard-goal-list">
              {addedDreams.map((dream) => (
                <li key={dream}><CheckCircle2 size={ICON_SIZE.inline} /> {dream}</li>
              ))}
            </ul>
          )}
          <form className="field-full quick-add" onSubmit={(event) => void handleAddDream(event)}>
            <Input
              value={dreamTitle}
              onChange={(event) => setDreamTitle(event.target.value)}
              placeholder={tr('e.g. Become a confident public speaker')}
              autoFocus
            />
            <Button type="submit" variant="secondary" disabled={addingDream || !dreamTitle.trim()}>
              {addingDream ? tr('Adding...') : tr('Add dream')}
            </Button>
          </form>
          <span className="field-full field-hint"><DreamsIcon size={ICON_SIZE.inline} /> {tr('A dream added here can be fleshed out with its own why and success definition any time.')}</span>
          <FormError failure={error} />
          <div className="field-full row-actions dialog-actions">
            <Button type="button" onClick={() => { finish(); navigate('/dreams'); }}>{tr('View Dreams')}</Button>
            <Button type="button" variant="secondary" onClick={finish}>{tr('Done')}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
