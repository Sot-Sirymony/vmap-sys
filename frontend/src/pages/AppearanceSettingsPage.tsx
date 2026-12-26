import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Slider from '@mui/material/Slider';
import Switch from '@mui/material/Switch';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Children, useState, type ChangeEvent } from 'react';
import { fileToBackgroundDataUrl, MAX_BACKGROUND_DATA_URL_LENGTH } from '../utils/backgroundImage';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { FontPicker } from '../components/common/FontPicker';
import { styleTokens } from '../design/tokens';
import { PageSection } from './PageSection';
import { InterfaceStylePicker } from '../components/common/InterfaceStylePicker';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { accentOptions, backgroundTones, fontFamilies, interfaceStyles, themePresets, isThemeStyle, type AccentId, type ThemePresetDefinition } from '../theme';
import { orbitBrand, premiumBrand } from '../design/tokens';
import { glassFallbackMessage } from '../components/common/InterfaceStylePicker';
import { useInterfaceStyle } from '../hooks/useInterfaceStyle';
import { useThemeSettings, type FontSize, type ThemeMode, type ThemeSettings } from '../context/ThemeModeContext';
import type { Density } from '../theme';
import { tr } from '../i18n/translate';
import { useAuth } from '../context/AuthContext';
import { useHideWisdom } from '../hooks/useHideWisdom';
import { CustomiseSidebarDialog } from '../components/layout/CustomiseSidebarDialog';
import { ICON_SIZE } from '../design/sizes';
import { SettingsTopics, type SettingsTopic } from '../components/settings/SettingsTopics';

const MODE_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: tr('Light'), icon: Sun },
  { value: 'dark', label: tr('Dark'), icon: Moon },
  { value: 'system', label: tr('System'), icon: Monitor },
];

const DENSITY_OPTIONS: { value: Density; label: string }[] = [
  { value: 'comfortable', label: tr('Comfortable') },
  { value: 'compact', label: tr('Compact') },
];

const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: 'small', label: tr('Small') },
  { value: 'medium', label: tr('Medium') },
  { value: 'large', label: tr('Large') },
];

/** One labelled block of controls, so the page reads as a list of decisions. */
/**
 * The Tinted tone's swatch, mixed from the live accent (FR-40.3) — a fixed
 * blue stand-in would show every purple- or green-accented user the wrong
 * preview. Returns [canvas, card, sidebar]; the mix ratios mirror the
 * `[data-tone="tinted"]` blocks in global.css and must change with them.
 */
function tintedSwatch(accentMain: string, mode: 'light' | 'dark'): [string, string, string] {
  if (mode === 'dark') {
    return [
      `color-mix(in srgb, ${accentMain} 6%, #1b1a19)`,
      `color-mix(in srgb, ${accentMain} 8%, #252423)`,
      `color-mix(in srgb, ${accentMain} 8%, #252423)`,
    ];
  }
  return [
    `color-mix(in srgb, ${accentMain} 4%, #F9FAFB)`,
    '#ffffff',
    `color-mix(in srgb, ${accentMain} 8%, #f5f5f5)`,
  ];
}

const FIRST_ACCENTS = 8;
const FIRST_BACKGROUNDS = 4;

function SettingGroup({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <Box component="section" sx={{ mb: 3 }}>
      <Typography variant="h3" sx={{ mb: 0.25 }}>{title}</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>{hint}</Typography>
      {children}
    </Box>
  );
}

/**
 * FR-39.5 — the full Appearance surface.
 *
 * The reason this page exists alongside the header menu is the preview: a colour
 * choice is hard to judge from a swatch, and the components below are the actual
 * StatusBadge, PriorityBadge, and ProgressBar the app uses, not mock-ups of
 * them. What you see here is literally what every table and board will look
 * like, because it is rendered by the same components reading the same theme.
 */
export function AppearanceSettingsPage() {
  const { settings, resolvedMode, preset, update, applyPreset, reset, saveError, backgroundImage, backgroundWash, backgroundContrast, setBackgroundImage, setBackgroundWash, setBackgroundContrast } = useThemeSettings();
  const [imageError, setImageError] = useState('');
  const [showAll, setShowAll] = useState({ accent: false, background: false });
  const [beforeReset, setBeforeReset] = useState<ThemeSettings | null>(null);
  const { token } = useAuth();
  const { hidden } = useHideWisdom(token);

  // FR-105-25: Undo brings every choice back.
  function resetAll() {
    setBeforeReset(settings);
    reset();
  }

  const { glassFallback: fallbackReason } = useInterfaceStyle();

  // FR-102.2-05, FR-102.3-04: leaving a theme's own style by picking another theme can be undone.
  const [beforeLeavingOrbit, setBeforeLeavingOrbit] = useState<ThemeSettings | null>(null);
  function choosePreset(option: ThemePresetDefinition) {
    setBeforeLeavingOrbit(isThemeStyle(settings.interfaceStyle) && !option.style ? settings : null);
    applyPreset(option);
  }

  function undoLeavingOrbit() {
    if (beforeLeavingOrbit) update(beforeLeavingOrbit);
    setBeforeLeavingOrbit(null);
  }

  function undoReset() {
    if (beforeReset) update(beforeReset);
    setBeforeReset(null);
  }

  async function onPickBackgroundImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still fires a change event.
    event.target.value = '';
    if (!file) {
      return;
    }
    setImageError('');
    try {
      const dataUrl = await fileToBackgroundDataUrl(file);
      if (dataUrl.length > MAX_BACKGROUND_DATA_URL_LENGTH) {
        setImageError(tr('That image is too large even after compression — try a smaller one.'));
        return;
      }
      setBackgroundImage(dataUrl);
    } catch {
      setImageError(tr('Could not read that file as an image.'));
    }
  }

  // BRD 43 (FC-FR-03): the font cards load their own face when they scroll
  // into view (FontPicker), so this page no longer loads every font up front.

  const neutralSet = styleTokens[settings.interfaceStyle][resolvedMode].neutralSet;
  const ownColours = neutralSet === 'orbit' || neutralSet === 'premium';
  const activePresetLabel = preset === 'CUSTOM'
    ? tr('Custom')
    : themePresets.find((option) => option.stored === preset)?.label ?? tr('Custom');

  const groups = (...children: React.ReactNode[]) => <Box>{Children.toArray(children)}</Box>;
  const modeLabel = MODE_OPTIONS.find((option) => option.value === settings.mode)?.label ?? '';
  const sizeLabel = FONT_SIZE_OPTIONS.find((option) => option.value === settings.fontSize)?.label ?? '';

  const previewPanel = (
    <Box>
          <Typography variant="h3" sx={{ mb: 0.25 }}>{tr('Preview')}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {tr('Real components, not mock-ups — this is how your data will look.')}
          </Typography>
          <Card>
            <CardContent sx={{ display: 'grid', gap: 2 }}>
              <Box>
                <Typography variant="h2">{tr('Prepare one concept note')}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {tr('Goal under Career Development · target 30 Sep')}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                <StatusBadge status="IN_PROGRESS" />
                <StatusBadge status="BLOCKED" />
                <StatusBadge status="COMPLETED" />
                <StatusBadge status="WAITING" />
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                <PriorityBadge priority="LOW" />
                <PriorityBadge priority="MEDIUM" />
                <PriorityBadge priority="HIGH" />
                <PriorityBadge priority="CRITICAL" />
              </Box>

              <ProgressBar value={62} />

              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button variant="contained" size="small">{tr('Primary action')}</Button>
                <Button variant="outlined" size="small">{tr('Secondary')}</Button>
                <Button size="small" color="error">{tr('Delete')}</Button>
              </Box>

              <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-body-sm)' }}>
                <Box component="thead">
                  <Box component="tr" sx={{ textAlign: 'left', color: 'text.secondary' }}>
                    <Box component="th" sx={{ p: 'var(--cell-pad-y) var(--cell-pad-x)', borderBottom: 1, borderColor: 'divider' }}>{tr('Task')}</Box>
                    <Box component="th" sx={{ p: 'var(--cell-pad-y) var(--cell-pad-x)', borderBottom: 1, borderColor: 'divider' }}>{tr('Due')}</Box>
                  </Box>
                </Box>
                <Box component="tbody">
                  {[
                    { task: 'Search PubMed', due: '12 Aug' },
                    { task: 'Summarize key findings', due: '19 Aug' },
                  ].map((row) => (
                    <Box component="tr" key={row.task}>
                      <Box component="td" sx={{ p: 'var(--cell-pad-y) var(--cell-pad-x)', borderBottom: 1, borderColor: 'divider' }}>{row.task}</Box>
                      <Box component="td" sx={{ p: 'var(--cell-pad-y) var(--cell-pad-x)', borderBottom: 1, borderColor: 'divider' }}>{row.due}</Box>
                    </Box>
                  ))}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                <Chip size="small" label={tr('Focus mode')} color="primary" />
                <Typography variant="caption" sx={{ color: 'var(--text-faint)' }}>{tr('G-001 · updated just now')}</Typography>
              </Box>
            </CardContent>
          </Card>
    </Box>
  );

  const phonePreview = (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      <StatusBadge status="IN_PROGRESS" />
      <PriorityBadge priority="HIGH" />
      <Button variant="contained" size="small">{tr('Primary action')}</Button>
      <Box sx={{ flexBasis: '100%' }}><ProgressBar value={62} /></Box>
    </Box>
  );

  const topics: SettingsTopic[] = [
    {
      id: 'reading', label: tr('Reading'), present: tr('Text size: {size}', { size: sizeLabel }), preview: true,
      content: groups(
          <SettingGroup title={tr('Text size')} hint={tr('Scales all text proportionally, unlike browser zoom.')}>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={settings.fontSize}
              onChange={(_, value: FontSize | null) => value && update({ fontSize: value })}
            >
              {FONT_SIZE_OPTIONS.map(({ value, label }) => (
                <ToggleButton key={value} value={value}>{label}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </SettingGroup>,
          <SettingGroup title={tr('Accessibility')} hint={tr('These work with any theme above — they don\'t replace your choice.')}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.highContrast}
                  onChange={(event) => update({ highContrast: event.target.checked })}
                />
              }
              label={
                <Box>
                  <Typography variant="body2">{tr('High contrast')}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {tr('Stronger text, borders, and focus rings.')}
                  </Typography>
                </Box>
              }
              sx={{ display: 'flex', mb: 1 }}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={settings.reduceMotion}
                  onChange={(event) => update({ reduceMotion: event.target.checked })}
                />
              }
              label={
                <Box>
                  <Typography variant="body2">{tr('Reduce motion')}</Typography>
                  {/* Honest about the one-way rule: this can only ask for less
                      motion, so switching it off doesn't override the OS. */}
                  <Typography variant="caption" color="text.secondary">
                    {tr('Turns off animations. If your device already asks for reduced motion, that still applies.')}
                  </Typography>
                </Box>
              }
              sx={{ display: 'flex' }}
            />
          </SettingGroup>,
          <SettingGroup title={tr('Density')} hint={tr('Compact fits more rows on screen without hiding anything.')}>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={settings.density}
              onChange={(_, value: Density | null) => value && update({ density: value })}
            >
              {DENSITY_OPTIONS.map(({ value, label }) => (
                <ToggleButton key={value} value={value}>{label}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </SettingGroup>,
      ),
    },
    {
      id: 'theme', label: tr('Theme and mode'), present: `${activePresetLabel} · ${modeLabel}`, preview: true,
      content: groups(
          <SettingGroup
            title={tr('Theme')}
            hint={tr('A preset sets the mode and accent together. Currently: {preset}.', { preset: activePresetLabel })}
          >
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1 }}>
              {themePresets.map((option) => {
                const selected = preset === option.stored;
                return (
                  <Card
                    key={option.id}
                    component="button"
                    type="button"
                    onClick={() => choosePreset(option)}
                    aria-pressed={selected}
                    sx={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      p: 1.25,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      borderColor: selected ? 'primary.main' : 'divider',
                      borderWidth: selected ? 2 : 1,
                    }}
                  >
                    {/* The dot shows the accent in the mode the preset picks, not
                        the mode currently on screen — otherwise a dark preset's
                        swatch would lie while you're in light mode. */}
                    <Box
                      sx={{
                        width: 18,
                        height: 18,
                        borderRadius: '50%',
                        flexShrink: 0,
                        bgcolor: option.accent
                          ? accentOptions[option.accent][option.mode === 'system' ? resolvedMode : option.mode].main
                          : option.style === 'premium' ? premiumBrand.light.main : orbitBrand.light.main,
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" noWrap>{option.label}</Typography>
                      <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                        {option.description}
                      </Typography>
                    </Box>
                    {selected && <Check size={ICON_SIZE.control} style={{ marginLeft: 'auto', flexShrink: 0 }} />}
                  </Card>
                );
              })}
            </Box>
            {preset === 'CUSTOM' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                {tr('Your settings don\'t match a preset, so they\'re shown as Custom. Pick a preset above to go back to one.')}
              </Typography>
            )}
          </SettingGroup>,
          <SettingGroup title={tr('Mode')} hint={tr('System follows your device setting and updates when it changes.')}>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={settings.mode}
              onChange={(_, value: ThemeMode | null) => value && update({ mode: value })}
            >
              {MODE_OPTIONS.map(({ value, label, icon: Icon }) => (
                <ToggleButton key={value} value={value} sx={{ gap: 0.75 }}>
                  <Icon size={ICON_SIZE.control} />
                  {label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </SettingGroup>,
      ),
    },
    {
      id: 'colours', label: tr('Colours'), preview: true,
      present: `${accentOptions[settings.accent].label} · ${backgroundTones.find((tone) => tone.id === settings.backgroundTone)?.label ?? ''}`,
      content: groups(
          ownColours && (
            <Alert severity="info" sx={{ mb: 2 }}>
              {neutralSet === 'premium'
                ? tr('Liquid Glass — Premium uses its own blue and surfaces. Your accent and background are kept for the other styles.')
                : tr('The Orbit style uses its own blue and surfaces. Your accent and background are kept for the other styles.')}
            </Alert>
          ),
          <SettingGroup title={tr('Accent')} hint={tr('Every accent is checked for readable contrast in both light and dark.')}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
              {firstAndChosen(Object.keys(accentOptions) as AccentId[], settings.accent, showAll.accent ? Infinity : FIRST_ACCENTS).map((accentId) => {
                const selected = settings.accent === accentId;
                return (
                  <Tooltip key={accentId} title={accentOptions[accentId].label}>
                    <Box
                      component="button"
                      type="button"
                      disabled={ownColours}
                      onClick={() => update({ accent: accentId })}
                      aria-label={tr('{color} accent', { color: accentOptions[accentId].label })}
                      aria-pressed={selected}
                      sx={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        cursor: ownColours ? 'not-allowed' : 'pointer',
                        opacity: ownColours ? 0.45 : 1,
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: accentOptions[accentId][resolvedMode].main,
                        // The check is the primary signal; the ring backs it up
                        // for anyone who reads shape before colour.
                        color: accentOptions[accentId][resolvedMode].contrastText,
                        border: '2px solid',
                        borderColor: selected ? 'text.primary' : 'transparent',
                        outlineOffset: 2,
                      }}
                    >
                      {selected && <Check size={ICON_SIZE.control} aria-hidden />}
                    </Box>
                  </Tooltip>
                );
              })}
              <ShowAll shown={showAll.accent} onToggle={() => setShowAll((current) => ({ ...current, accent: !current.accent }))} />
            </Box>
          </SettingGroup>,
          <SettingGroup
            title={tr('Background')}
            hint={
              settings.highContrast
                ? tr('Unavailable while high contrast is on — it uses pure white or black surfaces.')
                : tr('Changes the page, cards, and sidebar together.')
            }
          >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {firstAndChosen(backgroundTones.map((item) => item.id), settings.backgroundTone, showAll.background ? Infinity : FIRST_BACKGROUNDS)
                .map((id) => backgroundTones.find((item) => item.id === id)!).map((tone) => {
                const selected = settings.backgroundTone === tone.id;
                const [canvas, card, sidebar] =
                  tone.id === 'tinted'
                    ? tintedSwatch(accentOptions[settings.accent][resolvedMode].main, resolvedMode)
                    : tone.preview[resolvedMode];
                return (
                  <Box
                    key={tone.id}
                    component="button"
                    type="button"
                    disabled={settings.highContrast || ownColours}
                    onClick={() => update({ backgroundTone: tone.id })}
                    aria-pressed={selected}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      gap: 0.5,
                      width: 126,
                      p: 0.75,
                      borderRadius: 'var(--style-radius-control)',
                      textAlign: 'left',
                      cursor: settings.highContrast || ownColours ? 'not-allowed' : 'pointer',
                      opacity: settings.highContrast || ownColours ? 0.5 : 1,
                      bgcolor: 'transparent',
                      border: '2px solid',
                      borderColor: selected ? 'primary.main' : 'divider',
                    }}
                  >
                    {/* A miniature of the real app — sidebar rail, canvas, and a
                        card on it — because the tone paints all three. Flat's
                        missing canvas step is visible up front. */}
                    <Box sx={{ display: 'flex', height: 44, borderRadius: '4px', overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                      <Box sx={{ width: 18, flexShrink: 0, bgcolor: sidebar, borderRight: '1px solid', borderColor: 'divider' }} />
                      <Box sx={{ flex: 1, bgcolor: canvas, p: 0.5 }}>
                        <Box sx={{ height: '100%', borderRadius: '2px', bgcolor: card, border: '1px solid', borderColor: 'divider' }} />
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5 }}>
                      <Typography variant="caption" sx={{ fontWeight: 600 }} noWrap>{tone.label}</Typography>
                      {selected && <Check size={ICON_SIZE.inline} aria-hidden />}
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
                      {tone.description}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
            <ShowAll shown={showAll.background} onToggle={() => setShowAll((current) => ({ ...current, background: !current.background }))} />
          </SettingGroup>,
          <SettingGroup
            title={tr('Background image')}
            hint={
              settings.highContrast
                ? tr('Paused while high contrast is on — the image is removed so text stays maximally legible. It comes back when high contrast is switched off.')
                : tr('Your own picture behind the app — stored on this device only, never uploaded. A wash of the page colour keeps text readable.')
            }
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, alignItems: 'flex-start' }}>
              {backgroundImage && (
                <Box
                  component="img"
                  src={backgroundImage}
                  alt={tr('Current background image')}
                  sx={{
                    width: 240,
                    height: 135,
                    objectFit: 'cover',
                    borderRadius: 'var(--style-radius-control)',
                    border: '1px solid',
                    borderColor: 'divider',
                    opacity: settings.highContrast ? 0.5 : 1,
                  }}
                />
              )}
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button variant="outlined" size="small" component="label" disabled={settings.highContrast} sx={{ color: 'primary.dark' }}>
                  {backgroundImage ? tr('Replace image') : tr('Browse image')}
                  <input hidden type="file" accept="image/*" onChange={onPickBackgroundImage} />
                </Button>
                {backgroundImage && (
                  <Button size="small" color="error" onClick={() => setBackgroundImage(null)}>
                    {tr('Remove')}
                  </Button>
                )}
              </Box>
              {backgroundImage && !settings.highContrast && (
                <Box sx={{ width: 260, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Typography variant="caption" color="text.secondary" id="bg-image-strength-label">
                    {tr('Image visibility — {percent}%', { percent: 100 - backgroundWash })}
                  </Typography>
                  {/* The slider shows how visible the image is; the stored value
                      is the scrim's opacity, so the two run in opposite
                      directions (visibility 5–100 ↔ wash 95–0). 100% means no
                      wash at all — the user's explicit call. */}
                  <Slider
                    size="small"
                    min={5}
                    max={100}
                    step={5}
                    value={100 - backgroundWash}
                    onChange={(_, value) => typeof value === 'number' && setBackgroundWash(100 - value)}
                    valueLabelDisplay="auto"
                    valueLabelFormat={(value) => `${value}%`}
                    aria-labelledby="bg-image-strength-label"
                  />
                  {100 - backgroundWash > 60 && (
                    <Typography variant="caption" color="text.secondary">
                      {tr('At high visibility, text sitting directly on the page canvas may be harder to read over busy parts of the picture. Cards stay solid either way.')}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" id="bg-image-contrast-label">
                    {tr('Image contrast — {percent}%', { percent: backgroundContrast })} {backgroundContrast === 100 ? tr('(as shot)') : ''}
                  </Typography>
                  {/* CSS contrast() on the image layer only — 100% is the photo
                      as shot, below softens it further, above makes it punchier.
                      The app's own text is never touched by this filter. */}
                  <Slider
                    size="small"
                    min={50}
                    max={150}
                    step={5}
                    value={backgroundContrast}
                    onChange={(_, value) => typeof value === 'number' && setBackgroundContrast(value)}
                    valueLabelDisplay="auto"
                    valueLabelFormat={(value) => `${value}%`}
                    marks={[{ value: 100 }]}
                    aria-labelledby="bg-image-contrast-label"
                  />
                </Box>
              )}
              {imageError && <Typography variant="caption" color="error">{imageError}</Typography>}
            </Box>
          </SettingGroup>,
      ),
    },
    {
      id: 'font', label: tr('Font'), present: fontFamilies.find((font) => font.id === settings.fontFamily)?.label, preview: true,
      content: groups(
          <SettingGroup
            title={tr('Font')}
            hint={tr('The default is Nunito Sans. System default is your device\'s own font. The others come with the app and download once, the first time you pick them.')}
          >
            {/* BRD 41 TF-07: a style with its own suggested stack says so here,
                and never changes the user's font by itself. */}
            {styleTokens[settings.interfaceStyle][resolvedMode].fontSans !== null && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }} data-testid="tracker-font-hint">
                {tr('Tracker looks best with Inter or System default. With System default, Tracker uses Inter.')}
              </Typography>
            )}
            <FontPicker value={settings.fontFamily} onChange={(font) => update({ fontFamily: font })} />
          </SettingGroup>,
      ),
    },
    {
      id: 'style', label: tr('Interface style'), present: interfaceStyles.find((item) => item.id === settings.interfaceStyle)?.label, preview: true,
      content: groups(
          <SettingGroup
            title={tr('Interface style')}
            hint={tr('Changes the shape of the app — corners, shadows, and navigation — not its colours. Works with every theme above.')}
          >
            <InterfaceStylePicker />
          </SettingGroup>,
          settings.interfaceStyle === 'premium' && (
            <SettingGroup key="transparency" title={tr('Transparency')} hint={tr('Solid removes the glass effect and the gradient, which makes text easier to read.')}>
              <ToggleButtonGroup
                exclusive
                size="small"
                aria-label={tr('Transparency')}
                value={settings.solidSurfaces ? 'solid' : 'glass'}
                onChange={(_, value: 'glass' | 'solid' | null) => value && update({ solidSurfaces: value === 'solid' })}
              >
                <ToggleButton value="glass">{tr('Glass')}</ToggleButton>
                <ToggleButton value="solid">{tr('Solid')}</ToggleButton>
              </ToggleButtonGroup>
              {fallbackReason !== null && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                  {glassFallbackMessage(fallbackReason)}
                </Typography>
              )}
            </SettingGroup>
          ),
      ),
    },
    {
      id: 'menu', label: tr('Menu and tools'), present: token ? (hidden ? tr('Wisdom tools hidden') : tr('Wisdom tools shown')) : undefined,
      content: groups(<SidebarSetting key="sidebar" />, <HideWisdomSetting key="wisdom" />),
    },
  ];

  return (
    <PageSection
      title={tr('Appearance')}
      subtitle={tr('Choose how the app looks. Changes apply immediately and are saved to your account.')}
      actions={<Button onClick={resetAll} size="small" variant="outlined" sx={{ color: 'primary.dark' }}>{tr('Reset to defaults')}</Button>}
    >
      {/* BR-33: a failed save never blocks the choice — it applies locally and
          is retried. Saying so is better than pretending it saved. */}
      {saveError && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {tr('Your choice is applied on this device, but could not be saved to your account: {error}', { error: saveError })}
        </Alert>
      )}
      {beforeLeavingOrbit && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setBeforeLeavingOrbit(null)}
          action={<Button size="small" variant="outlined" onClick={undoLeavingOrbit}>{tr('Undo')}</Button>}>
          {beforeLeavingOrbit.interfaceStyle === 'premium'
            ? tr('Liquid Glass — Premium is off. The interface style is now Modern.')
            : tr('Orbit is off. The interface style is now Modern.')}
        </Alert>
      )}
      {beforeReset && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setBeforeReset(null)}
          action={<Button size="small" variant="outlined" onClick={undoReset}>{tr('Undo')}</Button>}>
          {tr('Theme, colours, font, text size, density, interface style, contrast and motion are back to their defaults. Your background picture and sidebar are unchanged.')}
        </Alert>
      )}
      <SettingsTopics label={tr('Appearance settings')} topics={topics} preview={previewPanel} phonePreview={phonePreview} />
    </PageSection>
  );
}

/** The first `count` choices, with the present one always among them. */
function firstAndChosen<T>(all: T[], chosen: T, count: number): T[] {
  const first = all.slice(0, count);
  return first.includes(chosen) ? first : [...first.slice(0, -1), chosen];
}

function ShowAll({ shown, onToggle }: Readonly<{ shown: boolean; onToggle: () => void }>) {
  return (
    <Button size="small" onClick={onToggle} aria-expanded={shown}>{shown ? tr('Show fewer') : tr('Show all')}</Button>
  );
}

/** V77 (FR-77-07): Customise sidebar is also reachable from Appearance. */
function SidebarSetting() {
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  if (!token) return null;
  return (
    <SettingGroup title={tr('Sidebar')} hint={tr('Hide groups or links, pin up to 5 pages, and turn signals off.')}>
      <Box>
        <Button variant="outlined" onClick={() => setOpen(true)}>{tr('Customise sidebar')}</Button>
      </Box>
      {open && <CustomiseSidebarDialog onClose={() => setOpen(false)} />}
    </SettingGroup>
  );
}

/**
 * V67 (GW-FR-15): Hide the wisdom tools, off by default. Hides the sidebar's
 * Wisdom-based management group, the Daily Log card on Today, the Wisdom panel
 * and Routine chart on the Dashboard and the weekly summary's Wisdom group.
 * Data is kept and the pages still open by address.
 */
function HideWisdomSetting() {
  const { token } = useAuth();
  const { hidden, setHidden } = useHideWisdom(token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function change(next: boolean) {
    setBusy(true);
    setError('');
    try {
      await setHidden(next);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : tr('Unable to save.'));
    } finally {
      setBusy(false);
    }
  }

  if (!token) return null;
  return (
    <SettingGroup title={tr('Growth tools')} hint={tr('Show or hide whole groups of tools.')}>
      <FormControlLabel
        control={<Switch checked={hidden} disabled={busy} onChange={(event) => void change(event.target.checked)} />}
        label={(
          <Box>
            <Typography variant="body2">{tr('Hide the wisdom tools')}</Typography>
            <Typography variant="caption" color="text.secondary">
              {tr('Hides the Daily Log, verses and wisdom logs from the menu, Today and the Dashboard. Your entries are kept.')}
            </Typography>
          </Box>
        )}
        sx={{ display: 'flex' }}
      />
      {error && <Alert severity="error">{error}</Alert>}
    </SettingGroup>
  );
}
