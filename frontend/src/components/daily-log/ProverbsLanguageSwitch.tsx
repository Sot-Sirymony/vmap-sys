import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { KHMER_TEXT } from '../../design/khmerText';
import { useI18n } from '../../i18n/I18nContext';
import type { ProverbsLanguage } from './proverbsLanguage';

/** V137 (FR-137-01, NFR-137-03): each language is named in its own words, in both app languages. */
export function ProverbsLanguageSwitch({ language, onChange }: Readonly<{
  language: ProverbsLanguage;
  onChange: (language: ProverbsLanguage) => void;
}>) {
  const { t } = useI18n();
  return (
    <ToggleButtonGroup exclusive size="small" value={language} aria-label={t('Language of the Proverbs')} sx={{ mb: 1 }}
      // A second press on the chosen language keeps it: one of the two is always on.
      onChange={(_, next: ProverbsLanguage | null) => next && onChange(next)}>
      <ToggleButton value="en" lang="en" sx={{ minHeight: 44, px: 2, textTransform: 'none' }}>English</ToggleButton>
      <ToggleButton value="km" lang="km" sx={{ ...KHMER_TEXT, minHeight: 44, px: 2, textTransform: 'none' }}>ខ្មែរ</ToggleButton>
    </ToggleButtonGroup>
  );
}

/** V137 (FR-137-08): in the words the rights holder gave. */
export function KhmerNotice({ notice }: Readonly<{ notice: string }>) {
  return <Typography lang="km" color="text.secondary" sx={{ ...KHMER_TEXT, fontSize: 'var(--font-meta)', mb: 1 }}>{notice}</Typography>;
}
