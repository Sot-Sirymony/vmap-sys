import './SerenitySettingsPanel.css';
import { lazy, Suspense, type CSSProperties } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Slider from '@mui/material/Slider';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { Check } from 'lucide-react';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { serenityPalettes } from '../../design/tokens';
import { ICON_SIZE } from '../../design/sizes';
import { useInterfaceStyle } from '../../hooks/useInterfaceStyle';
import { tr } from '../../i18n/translate';
import {
  DEFAULT_SERENITY, SERENITY_ACCENTS, SERENITY_INTENSITIES, SERENITY_LIGHTINGS, SERENITY_RANGES, SERENITY_SCENES, type SerenityRange, type SerenitySettings,
} from '../../types/serenity';
import { serenityAccentLabels, serenityIntensityLabels, serenityLightingLabels, serenitySceneLabels } from '../../utils/serenityLabels';
import { Button } from '../common/Button';
import { glassFallbackMessage } from '../common/InterfaceStylePicker';
import { useGlassStrengthened } from '../../utils/serenityGlass';
import { RadioTiles } from './RadioTiles';

// The drawings come only when the gallery is on screen.
const ScenePicture = lazy(() => import('./ScenePicture').then((module) => ({ default: module.ScenePicture })));

const SLIDERS: { name: SerenityRange; label: string; unit: '%' | ' px' }[] = [
  { name: 'glassTransparency', label: tr('Glass transparency'), unit: '%' },
  { name: 'sidebarTransparency', label: tr('Sidebar transparency'), unit: '%' },
  { name: 'blur', label: tr('Background blur'), unit: ' px' },
  { name: 'brightness', label: tr('Background brightness'), unit: '%' },
  { name: 'saturation', label: tr('Background saturation'), unit: '%' },
];
/** What Reduced transparency makes meaningless. */
const GLASS_ONLY: readonly SerenityRange[] = ['glassTransparency', 'sidebarTransparency', 'blur'];

/** BRD V146 (FR-146-04): every change shows on the whole app at once and joins the preview. */
export function SerenitySettingsPanel() {
  const { settings, resolvedMode, previewSerenity, backgroundImage } = useThemeSettings();
  const { glassFallback } = useInterfaceStyle();
  const strengthened = useGlassStrengthened();
  const serenity = settings.serenity ?? DEFAULT_SERENITY;
  const change = (part: Partial<SerenitySettings>) => previewSerenity(part);

  return (
    <div className="serenity-settings">
      <section>
        <Typography variant="h3" sx={{ mb: 1 }}>{tr('Scene')}</Typography>
        {(backgroundImage || settings.highContrast) && (
          <Alert severity="info" sx={{ mb: 1 }}>
            {settings.highContrast ? tr('High contrast is on, so the scene is hidden.') : tr('Your background image is shown in place of the scene. Remove it under Background image to see the scene.')}
          </Alert>
        )}
        <RadioTiles label={tr('Scene')} choices={SERENITY_SCENES} value={serenity.scene} onChange={(scene) => change({ scene })}
          className="serenity-scenes" tileClassName="serenity-scene">
          {(scene, chosen) => (
            <>
              <span className="serenity-scene__frame"><Suspense fallback={null}><ScenePicture scene={scene} lighting={serenity.lighting} /></Suspense></span>
              <span className="serenity-scene__name">{serenitySceneLabels[scene]}{chosen && <Check size={ICON_SIZE.control} aria-hidden />}</span>
            </>
          )}
        </RadioTiles>
      </section>

      <section>
        <Typography variant="h3" sx={{ mb: 1 }}>{tr('Scene lighting')}</Typography>
        <ToggleButtonGroup exclusive size="small" aria-label={tr('Scene lighting')} value={serenity.lighting} sx={{ flexWrap: 'wrap' }}
          onChange={(_, lighting: SerenitySettings['lighting'] | null) => lighting && change({ lighting })}>
          {SERENITY_LIGHTINGS.map((lighting) => <ToggleButton key={lighting} value={lighting}>{serenityLightingLabels[lighting]}</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          {tr('Auto follows the time of your day. The light never changes Light or Dark mode.')}
        </Typography>
      </section>

      <section>
        <Typography variant="h3" sx={{ mb: 1 }}>{tr('Accent colour')}</Typography>
        <RadioTiles label={tr('Accent colour')} choices={SERENITY_ACCENTS} value={serenity.accent} onChange={(accent) => change({ accent })}
          className="serenity-accents" tileClassName="serenity-accent"
          styleOf={(accent) => ({ '--serenity-dot': serenityPalettes[accent].brand[resolvedMode].main }) as CSSProperties}>
          {(accent, chosen) => (
            <>
              <span className="serenity-accent__dot" aria-hidden />
              {serenityAccentLabels[accent]}
              {chosen && <Check size={ICON_SIZE.control} aria-hidden />}
            </>
          )}
        </RadioTiles>
      </section>

      <section>
        <Typography variant="h3" sx={{ mb: 1 }}>{tr('Glass and background')}</Typography>
        <div className="serenity-sliders">
          {SLIDERS.map(({ name, label, unit }) => {
            const [min, max] = SERENITY_RANGES[name];
            return (
              <Box key={name}>
                <Typography variant="body2" id={`serenity-${name}`}>{tr('{setting}: {value}', { setting: label, value: `${serenity[name]}${unit}` })}</Typography>
                <Slider size="small" min={min} max={max} value={serenity[name]} disabled={glassFallback !== null && GLASS_ONLY.includes(name)}
                  marks={[{ value: DEFAULT_SERENITY[name] }]} aria-labelledby={`serenity-${name}`} getAriaValueText={(value) => `${value}${unit}`}
                  onChange={(_, value) => typeof value === 'number' && change({ [name]: value })} />
              </Box>
            );
          })}
        </div>
        <FormControlLabel
          control={<Switch checked={serenity.reducedTransparency} onChange={(event) => change({ reducedTransparency: event.target.checked })} />}
          label={tr('Reduced transparency')} />
        {glassFallback !== null && <Alert severity="info">{glassFallbackMessage(glassFallback)}</Alert>}
        {glassFallback === null && strengthened && (
          <Typography variant="body2" color="text.secondary" role="status">{tr('Panels are a little more solid here, so text stays readable.')}</Typography>
        )}
      </section>

      <section>
        <Typography variant="h3" sx={{ mb: 1 }}>{tr('Movement in the scene')}</Typography>
        <FormControlLabel
          control={<Switch checked={serenity.animationsEnabled} disabled={settings.reduceMotion} onChange={(event) => change({ animationsEnabled: event.target.checked })} />}
          label={tr('Clouds, water and leaves move slowly')} />
        <Box>
          <ToggleButtonGroup exclusive size="small" aria-label={tr('Amount of movement')} value={serenity.animationIntensity}
            disabled={!serenity.animationsEnabled || settings.reduceMotion}
            onChange={(_, animationIntensity: SerenitySettings['animationIntensity'] | null) => animationIntensity && change({ animationIntensity })}>
            {SERENITY_INTENSITIES.map((level) => <ToggleButton key={level} value={level}>{serenityIntensityLabels[level]}</ToggleButton>)}
          </ToggleButtonGroup>
        </Box>
        {settings.reduceMotion && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{tr('Reduce motion is on, so the scene stays still.')}</Typography>
        )}
      </section>

      <Box>
        <Button variant="secondary" onClick={() => previewSerenity({ ...DEFAULT_SERENITY, mode: 'system' })}>{tr('Reset to Serenity defaults')}</Button>
      </Box>
    </div>
  );
}
