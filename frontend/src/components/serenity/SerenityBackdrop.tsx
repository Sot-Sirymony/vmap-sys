import './SerenityBackdrop.css';
import { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@mui/material/styles';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { brushFor } from '../../design/serenity/light';
import { drawScene, FOCUS, sceneGradient } from '../../design/serenity/scenes';
import { useDaylight } from '../../hooks/useDaylight';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useInterfaceStyle } from '../../hooks/useInterfaceStyle';
import { serenityPalettes } from '../../design/tokens';
import { DEFAULT_SERENITY } from '../../types/serenity';
import { clearGlass, showGlass } from '../../utils/serenityGlass';
import { glassFor, neededOpacity, over, toRgb, UNKNOWN, type Extremes, type Region } from '../../utils/serenitySurfaces';
import { frostOf, frostPicture } from './frost';
import { lookBehind, type View } from './lookBehind';
import { SceneMotion } from './SceneMotion';
import { svgUrl } from './svgUrl';

const NOTHING_KNOWN: Record<Region, Extremes> = { sidebar: UNKNOWN, nav: UNKNOWN, page: UNKNOWN };
/** Longer than the crossfade in the style sheet. */
const CROSSFADE_MS = 1100;
/** Text on the picture itself always has at least this much behind it. */
const LEAST_WASH = 45;
/** A cloud or mist that moves can come over any part, at most this strong (motion.ts). */
const MOVING_CLOUD = 55;

type Picture = { key: string; source: string; focus: number };

/** The window's size, once it has stopped changing. */
function useWindowSize() {
  const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setSize({ width: window.innerWidth, height: window.innerHeight }), 200);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return size;
}

/**
 * BRD V146: the scene, and the glass that fits it. The person's own Background
 * image takes the scene's place (FR-146-34); High contrast has neither.
 */
export function SerenityBackdrop() {
  const { settings, backgroundImage, backgroundWash, backgroundContrast } = useThemeSettings();
  const serenity = settings.serenity ?? DEFAULT_SERENITY;
  const { scene, brightness, saturation, blur, glassTransparency, sidebarTransparency } = serenity;
  const light = useDaylight(serenity.lighting);
  const { palette } = useTheme();
  const { width, height } = useWindowSize();
  const own = backgroundImage !== null;
  const hidden = settings.highContrast;
  const { glassFallback } = useInterfaceStyle();
  const still = useReducedMotion();
  const moves = serenity.animationsEnabled && !still && !own && !hidden;

  const wanted = useMemo<Picture | null>(() => (own || hidden ? null : {
    key: `${scene}-${light}`, source: svgUrl(drawScene(scene, light)), focus: FOCUS[scene].phone,
  }), [own, hidden, scene, light]);
  /** The pictures on screen: the one that is leaving, under the one that has arrived. */
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [ready, setReady] = useState<HTMLImageElement | null>(null);

  // A picture shows only when it can be drawn at once, so it never arrives in pieces.
  useEffect(() => {
    if (!wanted) {
      setPictures([]);
      return undefined;
    }
    let current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const image = new Image();
    image.src = wanted.source;
    const arrive = () => {
      if (!current) return;
      setPictures((shown) => [...shown.filter((picture) => picture.key !== wanted.key).slice(-1), wanted]);
      setReady(image);
      timer = setTimeout(() => setPictures((shown) => shown.filter((picture) => picture.key === wanted.key)), CROSSFADE_MS);
    };
    // A picture that fails leaves the gradient (FR-146-14).
    image.decode().then(arrive).catch(() => { if (current) setPictures([]); });
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [wanted]);

  const [ownImage, setOwnImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setOwnImage(null);
    if (!backgroundImage) return undefined;
    let current = true;
    const image = new Image();
    image.src = backgroundImage;
    image.decode().then(() => { if (current) setOwnImage(image); }).catch(() => undefined);
    return () => { current = false; };
  }, [backgroundImage]);

  const page = palette.background.default;
  const surface = palette.background.paper;
  const { primary: text, secondary: quietText } = palette.text;
  // Links on glass have the deep shade of the accent (serenity.css), which needs less behind it than the accent itself.
  const accent = serenityPalettes[serenity.accent].brand[palette.mode].tintForeground;
  const behindImage = own ? ownImage : ready;
  const view = useMemo<View | null>(() => behindImage && {
    image: behindImage, width, height, blur, brightness, saturation,
    focus: own ? 50 : FOCUS[scene].phone,
    wash: own ? { colour: toRgb(page), percent: backgroundWash, contrast: backgroundContrast } : undefined,
  }, [behindImage, width, height, blur, brightness, saturation, own, scene, page, backgroundWash, backgroundContrast]);
  const stillBehind = useMemo(() => (view && lookBehind(view)) || NOTHING_KNOWN, [view]);

  const { glass, wash } = useMemo(() => {
    const passing = toRgb(brushFor(scene, light).recipe.cloud);
    const withClouds = ({ dark, light: bright }: Extremes): Extremes => ({ dark, light: moves ? over(passing, bright, light === 'NIGHT' ? 30 : MOVING_CLOUD) : bright });
    const behind = { sidebar: withClouds(stillBehind.sidebar), nav: withClouds(stillBehind.nav), page: withClouds(stillBehind.page) };
    const texts = [text, quietText, accent].map(toRgb);
    return {
      glass: glassFor({ glassTransparency, sidebarTransparency }, toRgb(surface), texts, behind),
      wash: Math.max(LEAST_WASH, neededOpacity(toRgb(surface), texts, behind.page)),
    };
  }, [glassTransparency, sidebarTransparency, surface, text, quietText, accent, stillBehind, moves, scene, light]);
  useEffect(() => showGlass(glass, blur, wash), [glass, blur, wash]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sr-gradient', sceneGradient(scene, light));
  }, [scene, light]);
  useEffect(() => clearGlass, []);
  const filter = `brightness(${brightness / 100}) saturate(${saturation / 100})`;
  const filtered = brightness !== 100 || saturation !== 100;
  useEffect(() => {
    document.documentElement.style.setProperty('--sr-own-filter', filter);
  }, [filter]);
  const isGlass = glassFallback === null;
  useEffect(() => {
    if (!isGlass) return undefined;
    document.documentElement.dataset.glass = '';
    return () => { delete document.documentElement.dataset.glass; };
  }, [isGlass]);
  // NFR-146-06: the panels show a picture that is blurred once (frost.ts, serenity.css).
  const frost = useMemo(() => (isGlass && view ? frostOf(view) : null), [isGlass, view]);
  const panelOpacity = glass.opacity.panel;
  useEffect(() => {
    const plain = frost && frostPicture(frost);
    const page = frost && frostPicture(frost, { colour: toRgb(surface), percent: panelOpacity });
    if (!plain || !page) return undefined;
    const root = document.documentElement;
    root.style.setProperty('--sr-frost', `url("${plain}")`);
    root.style.setProperty('--sr-frost-page', `url("${page}")`);
    root.dataset.frost = '';
    return () => {
      delete root.dataset.frost;
      root.style.removeProperty('--sr-frost');
      root.style.removeProperty('--sr-frost-page');
    };
  }, [frost, surface, panelOpacity]);

  if (!wanted) return null;
  return (
    <div className="serenity-backdrop" aria-hidden="true" style={filtered ? { filter } : undefined} data-scene={scene} data-light={light}>
      {pictures.map((picture) => (
        <img key={picture.key} alt="" className={`serenity-backdrop__picture${pictures.length > 1 && picture.key === wanted.key ? ' serenity-backdrop__picture--arriving' : ''}`}
          src={picture.source} style={{ objectPosition: `${picture.focus}% 50%` }} />
      ))}
      {moves && pictures.length > 0 && <SceneMotion scene={scene} light={light} intensity={serenity.animationIntensity} />}
    </div>
  );
}
