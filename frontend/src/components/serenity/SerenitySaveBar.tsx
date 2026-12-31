import './SerenitySettingsPanel.css';
import Typography from '@mui/material/Typography';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';

/** BRD V146 (D-146-2, FR-146-02, FR-146-06): what is not saved yet, and the two ways out of it. */
export function SerenitySaveBar() {
  const { previewing, previewSaving, previewError, savePreview, cancelPreview } = useThemeSettings();
  if (!previewing) return null;
  return (
    <section className="serenity-save-bar" aria-label={tr('Serenity preview')}>
      <div className="serenity-save-bar__text" role={previewError ? 'alert' : 'status'}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {previewError ? tr('Serenity could not be saved: {error}', { error: previewError }) : tr('You are trying the Serenity look')}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {previewError ? tr('Your choices are still here.') : tr('Nothing is saved until you choose Save changes.')}
        </Typography>
      </div>
      <div className="serenity-save-bar__buttons">
        <Button variant="secondary" disabled={previewSaving} onClick={cancelPreview}>{tr('Cancel')}</Button>
        <Button disabled={previewSaving} onClick={() => void savePreview()}>
          {previewSaving ? tr('Saving...') : previewError ? tr('Try again') : tr('Save changes')}
        </Button>
      </div>
    </section>
  );
}
