import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

type ScaleButtonsProps = {
  /** The accessible name of the group, usually the question. */
  label: string;
  min: number;
  max: number;
  value: number | null | undefined;
  onChange: (value: number) => void;
  disabled?: boolean;
};

/** V66 (GS-NFR-04): a 1-5 or 1-10 scale as a labelled button group, usable by keyboard. */
export function ScaleButtons({ label, min, max, value, onChange, disabled }: ScaleButtonsProps) {
  const values = Array.from({ length: max - min + 1 }, (_, index) => min + index);
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      aria-label={label}
      value={value ?? null}
      disabled={disabled}
      onChange={(_, next: number | null) => {
        if (next !== null) onChange(next);
      }}
      sx={{ flexWrap: 'wrap' }}
    >
      {values.map((option) => (
        <ToggleButton key={option} value={option} aria-label={`${option}`} sx={{ minWidth: 36 }}>
          {option}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
