import { useState, type ComponentProps } from 'react';
import type { Obstacle } from '../../types/vision';
import { AskForHelpDialog } from './AskForHelpDialog';
import { GetHelpDialog } from './GetHelpDialog';

/**
 * V106 (FR-106-19, FR-106-25, D-106-2): "Get help" opens the short window everywhere; the four steps stand behind
 * "Other ways to get help", with everything known filled in.
 */
export function GetHelpWindow(props: Readonly<ComponentProps<typeof GetHelpDialog>>) {
  const { token, obstacle = null, fromTask = null, fromStep = null, defaultOwner = '', onClose, onChanged } = props;
  const [other, setOther] = useState<{ obstacle: Obstacle | null } | null>(null);

  if (other) {
    // With an obstacle the four steps start at "who can help"; the task or step is already on it.
    return (
      <GetHelpDialog {...props} obstacle={other.obstacle} fromTask={other.obstacle ? null : fromTask}
        fromStep={other.obstacle ? null : fromStep} />
    );
  }
  return (
    <AskForHelpDialog token={token} obstacle={obstacle} task={fromTask} step={fromStep} mode="ASK" userName={defaultOwner}
      stepTitle={fromStep?.title} onClose={onClose} onOtherWays={(found) => setOther({ obstacle: found })}
      onDone={() => { onChanged?.(); onClose(); }} />
  );
}
