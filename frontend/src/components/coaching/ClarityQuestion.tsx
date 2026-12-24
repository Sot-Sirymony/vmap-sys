import type { ReactNode } from 'react';
import { tr } from '../../i18n/translate';

/**
 * V99 (FR-99-08, NFR-99-02): one question that makes a dream clearer, below the
 * field that answers it. It ticks itself off, and says so in words too.
 */
export function ClarityQuestion({ question, answered, className, children }: Readonly<{
  question: string;
  answered: boolean;
  className?: string;
  /** The field that answers the question. */
  children: ReactNode;
}>) {
  return (
    <div className={['field-slot', className].filter(Boolean).join(' ')}>
      {children}
      <p className={`clarity-question${answered ? ' clarity-question--answered' : ''}`}>
        <span aria-hidden="true">{answered ? '✓' : '○'}</span> {question}
        <span className="sr-only"> {answered ? tr('Answered') : tr('Not answered yet')}</span>
      </p>
    </div>
  );
}
