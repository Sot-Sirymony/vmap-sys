import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** One choice among a few tiles, with the keys of a radio group: arrows move and choose, Tab leaves. */
export function RadioTiles<T extends string>({ label, choices, value, onChange, className, tileClassName, children, styleOf }: Readonly<{
  label: string;
  choices: readonly T[];
  value: T;
  onChange: (next: T) => void;
  className: string;
  tileClassName: string;
  children: (choice: T, chosen: boolean) => ReactNode;
  styleOf?: (choice: T) => CSSProperties;
}>) {
  const tiles = useRef(new Map<T, HTMLButtonElement>());
  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const next = choices[(index + step + choices.length) % choices.length];
    onChange(next);
    tiles.current.get(next)?.focus();
  }
  return (
    <div role="radiogroup" aria-label={label} className={className}>
      {choices.map((choice, index) => {
        const chosen = choice === value;
        return (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={chosen}
            tabIndex={chosen ? 0 : -1}
            className={tileClassName}
            style={styleOf?.(choice)}
            ref={(node) => {
              if (node) tiles.current.set(choice, node);
              else tiles.current.delete(choice);
            }}
            onClick={() => onChange(choice)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {children(choice, chosen)}
          </button>
        );
      })}
    </div>
  );
}
