import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import type { Row } from './planFields';

/** V135 (FR-135-05): one folding card of the side column. */
export function RecordPanel({ title, count, startsOpen = false, children }: Readonly<{
  title: string;
  count?: number;
  startsOpen?: boolean;
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(startsOpen);
  const Icon = open ? ChevronDown : ChevronRight;
  return (
    <section className="record-panel">
      <h2>
        <button type="button" className="record-panel-toggle" aria-expanded={open} onClick={() => setOpen((now) => !now)}>
          <Icon size={ICON_SIZE.inline} aria-hidden /> {title}
          {count !== undefined && <span className="record-count">{count}</span>}
        </button>
      </h2>
      {open && children}
    </section>
  );
}

export function RecordRows({ rows }: Readonly<{ rows: Row[] }>) {
  return (
    <dl className="record-fields">
      {rows.map((row) => (
        <div key={row.label} className={`record-field${row.wide ? ' record-field--wide' : ''}`}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** V85 (FR-85-24): on a phone Details starts folded, so the title shows on the first screen. */
export const onPhone = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 599.95px)').matches);
