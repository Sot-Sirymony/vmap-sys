import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import MuiButton from '@mui/material/Button';
import { Trash2 } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerOutline' | 'text';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  /** Small icon shown to the left of the label (the "left icon" button). */
  startIcon?: ReactNode;
  /** V123: a small icon to the right of the label, such as the primary action's arrow. */
  endIcon?: ReactNode;
  /** V120 (FR-120-09): the action runs. A spinner shows beside the words, and it cannot be pressed again. */
  busy?: boolean;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
};

// Button design system (BRD V123):
//   primary   → FILLED  (royal blue or the chosen accent, white text)
//   secondary → OUTLINE (white fill, thin border, dark text)
//   danger    → FILLED in the error colour: only the last step of deleting for good
//   dangerOutline → red text with a trash icon, no border: the buttons that lead there
//   text      → TEXT    (no fill, accent text, tint on hover)
// The theme (MuiButton in theme.ts) draws the shape and the states.
const VARIANT_MAP: Record<ButtonVariant, { variant: 'contained' | 'outlined' | 'text'; color: 'primary' | 'secondary' | 'error' }> = {
  primary: { variant: 'contained', color: 'primary' },
  secondary: { variant: 'outlined', color: 'secondary' },
  danger: { variant: 'contained', color: 'error' },
  dangerOutline: { variant: 'text', color: 'error' },
  text: { variant: 'text', color: 'primary' },
};

export function Button({ variant = 'primary', children, type = 'button', color: _nativeColor, busy, ...props }: ButtonProps) {
  const { variant: muiVariant, color } = VARIANT_MAP[variant];
  const trash = variant === 'dangerOutline' ? <Trash2 size={ICON_SIZE.control} aria-hidden="true" /> : undefined;
  return (
    <MuiButton variant={muiVariant} color={color} type={type} size="small" {...props} startIcon={props.startIcon ?? trash}
      {...(busy === undefined ? {} : { loading: busy, loadingPosition: 'start' as const, 'aria-busy': busy || undefined })}>
      {children}
    </MuiButton>
  );
}
