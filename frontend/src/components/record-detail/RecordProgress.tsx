import { clearGoalCustomProgress } from '../../api/goalApi';
import { clearStepCustomProgress } from '../../api/stepApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import type { Goal, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { ProgressBar } from '../common/ProgressBar';
import { explainProgress, type ProgressPlan } from '../progress/progressParts';
import { ProgressSlider } from './ProgressSlider';
import { typedText, WorkedOutButton, workedOutLabel } from '../progress/WorkedOut';

/** V115 (FR-115-25, FR-115-28): the progress of a goal or step on its record: where it comes from, and both numbers when it was typed.
 * V135 (FR-135-07): with nothing under it the number is the person's own, set with the slider. */
export function RecordProgress({ token, kind, record, plan, locked, onChange, onChanged }: Readonly<{
  token: string;
  kind: 'goal' | 'step';
  record: Goal | VisionStep;
  plan: ProgressPlan;
  locked: boolean;
  onChange: (percent: number) => void;
  onChanged: () => Promise<void>;
}>) {
  const action = useDialogAction({ keepsText: false });
  const explain = () => explainProgress(kind, record, plan);
  const explained = explain();
  const value = Number(record.progressPercent);
  const percent = `${Math.round(value)}%`;

  if (!explained) return <ProgressSlider value={value} disabled={locked} onChange={onChange} />;

  async function followChildren() {
    await (kind === 'goal' ? clearGoalCustomProgress : clearStepCustomProgress)(token, record.id);
    await onChanged();
  }

  return (
    <span className="record-progress">
      <WorkedOutButton token={token} explain={explain} onUse={locked ? undefined : followChildren} text={percent} />
      <ProgressBar value={value} />
      {explained.typed && (
        <span className="record-progress-typed">
          {typedText(explained)}
          {!locked && (
            <Button type="button" variant="text" busy={action.running} onClick={() => void action.run(followChildren, tr('Unable to save the progress.'))}>
              {workedOutLabel(explained)}
            </Button>
          )}
          <FormError failure={action.failure} />
        </span>
      )}
    </span>
  );
}
