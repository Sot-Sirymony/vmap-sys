import type { KeyboardEvent } from 'react';
import RadioGroup, { type RadioGroupProps } from '@mui/material/RadioGroup';

const STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * V119 (FR-119-13): choices that are live at once. The arrow keys only move the focus from choice to choice; Space, Enter
 * or a press chooses. The browser's own radio buttons choose while moving, which would send each choice on the way.
 */
export function DeliberateRadioGroup(props: RadioGroupProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLInputElement;
    if (target.type !== 'radio') return;
    if (event.key === 'Enter') {
      event.preventDefault();
      target.click();
      return;
    }
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const choices = [...event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="radio"]:not(:disabled)')];
    choices[(choices.indexOf(target) + step + choices.length) % choices.length]?.focus();
  }
  return <RadioGroup {...props} onKeyDown={handleKeyDown} />;
}
