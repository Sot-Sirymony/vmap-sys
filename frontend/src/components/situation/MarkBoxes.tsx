import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import { useI18n } from '../../i18n/I18nContext';

type Marks = { noAi: boolean; keepPrivate: boolean };

/** V134 (FR-134-05, FR-134-35): what must not go to AI, and what a coach never sees. */
export function MarkBoxes({ noAi, keepPrivate, onChange }: Readonly<Marks & { onChange: (marks: Partial<Marks>) => void }>) {
  const { t } = useI18n();
  return (
    <FormGroup row>
      <FormControlLabel label={t("Don't send to AI")}
        control={<Checkbox checked={noAi} onChange={(event) => onChange({ noAi: event.target.checked })} />} />
      <FormControlLabel label={t('Keep private from my coach')}
        control={<Checkbox checked={keepPrivate} onChange={(event) => onChange({ keepPrivate: event.target.checked })} />} />
    </FormGroup>
  );
}
