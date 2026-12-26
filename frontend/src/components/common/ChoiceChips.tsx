import './StateChip.css';
import type { CSSProperties, ReactNode } from 'react';

export type Choice<T extends string> = { value: T; label: string; icon: ReactNode; style: CSSProperties };

/** V122 (FR-122-09): one choice among status or priority chips, with a clear selected state. */
export function ChoiceChips<T extends string>({ legend, choices, value, onChange }: Readonly<{
  legend: string;
  choices: Choice<T>[];
  value: T;
  onChange: (next: T) => void;
}>) {
  return (
    <fieldset className="choice-chips">
      <legend>{legend}</legend>
      <div>
        {choices.map((choice) => (
          <button key={choice.value} type="button" className="state-chip" style={choice.style}
            aria-pressed={choice.value === value} onClick={() => onChange(choice.value)}>
            {choice.icon}
            {choice.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
