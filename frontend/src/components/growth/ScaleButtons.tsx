import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

type ScaleButtonsProps = {
  /** The accessible name of the group, usually the question. */
  label: string;
  min: number;
  max: number;
  value: number | null | undefined;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** V107 (FR-107-22): what the two ends mean, beside the first and the last button. */
  low?: string;
  high?: string;
};

/** V66 (GS-NFR-04): a 1-5 or 1-10 scale as a labelled button group, usable by keyboard. */
export function ScaleButtons({ label, min, max, value, onChange, disabled, low, high }: ScaleButtonsProps) {
  const values = Array.from({ length: max - min + 1 }, (_, index) => min + index);
  const end = (text: string) => <Typography variant="body2" color="text.secondary" component="span">{text}</Typography>;
  const buttons = (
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
        <ToggleButton key={option} value={option} aria-label={`${option}`} sx={{ minWidth: 36, minHeight: { xs: 44, sm: 0 } }}>
          {option}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
  if (!low || !high) return buttons;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1.5, rowGap: 0.5 }}>
      {end(`${min} = ${low}`)}
      {buttons}
      {end(`${max} = ${high}`)}
    </Box>
  );
}
