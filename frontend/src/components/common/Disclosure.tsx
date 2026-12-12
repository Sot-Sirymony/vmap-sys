import { useId, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

/**
 * V48 (FR-48-05, FR-48-07, FR-48-09, NFR-48-02): a section that opens on
 * demand ("More details", "Make it stronger"). A real button with its
 * expanded state; the content is not rendered while closed.
 */
export function Disclosure({ label, open, onToggle, hint, children, className }: Readonly<{
  label: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  hint?: string;
  children: ReactNode;
  className?: string;
}>) {
  const id = useId();
  return (
    <div className={`disclosure field-full${className ? ` ${className}` : ''}`}>
      <button type="button" className="disclosure__toggle" aria-expanded={open} aria-controls={id} onClick={() => onToggle(!open)}>
        {open ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
        <span>{label}</span>
        {hint && !open && <span className="disclosure__hint">{hint}</span>}
      </button>
      {open && <div className="disclosure__body form-grid" id={id}>{children}</div>}
    </div>
  );
}
