import { useId, useState } from 'react';
import { tr } from '../../i18n/translate';
import { Field } from './Field';
import { Input } from './Input';

/** V99 (FR-99-07): the letter rank with a hint of one line; the full text stands behind "What is this?". */
export function RankField({ label, value, onChange, explanation }: Readonly<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  explanation: string;
}>) {
  const id = useId();
  const [explained, setExplained] = useState(false);
  return (
    <div className="field-slot">
      <Field name="letterRank">
        {label}
        <Input value={value} placeholder={tr('e.g. A')} maxLength={1}
          onChange={(event) => onChange(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))} />
      </Field>
      <p className="field-hint">
        {tr('Optional. A comes first.')}{' '}
        <button type="button" className="link-button" aria-expanded={explained} aria-controls={id} onClick={() => setExplained(!explained)}>
          {tr('What is this?')}
        </button>
      </p>
      <p className="field-hint" id={id} hidden={!explained}>{explanation}</p>
    </div>
  );
}
