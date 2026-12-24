import { useId, useLayoutEffect, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { useFormErrorScope } from './formErrorScope';

/**
 * V48 (FR-48-05, FR-48-07, FR-48-09, NFR-48-02): a section that opens on
 * demand ("More details", "Make it stronger"). A real button with its
 * expanded state; the content is not rendered while closed.
 */
export function Disclosure({ label, open, onToggle, hint, children, className, fieldNames }: Readonly<{
  label: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  hint?: string;
  children: ReactNode;
  className?: string;
  /** V94 (FR-94-16): the form fields inside; a failed save that marks one of them opens the section. */
  fieldNames?: readonly string[];
}>) {
  const id = useId();
  const { failure } = useFormErrorScope();
  // Opened in the same step as the error appears, so the field is there when FormError moves the focus (FR-94-17).
  useLayoutEffect(() => {
    if (!open && fieldNames?.some((name) => failure?.fields[name])) {
      onToggle(true);
    }
    // Only a new failure opens it; the person may close it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failure]);
  return (
    <div className={`disclosure field-full${className ? ` ${className}` : ''}`}>
      <button type="button" className="disclosure__toggle" aria-expanded={open} aria-controls={id} onClick={() => onToggle(!open)}>
        {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden /> : <ChevronRight size={ICON_SIZE.control} aria-hidden />}
        <span>{label}</span>
        {hint && !open && <span className="disclosure__hint">{hint}</span>}
      </button>
      {open && <div className="disclosure__body form-grid" id={id}>{children}</div>}
    </div>
  );
}
