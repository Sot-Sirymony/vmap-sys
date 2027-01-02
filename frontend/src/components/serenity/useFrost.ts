import { useEffect, useRef } from 'react';
import { toRgb } from '../../utils/serenitySurfaces';
import { frostOf, frostPicture, LEAST_BLUR, type Frost } from './frost';
import type { View } from './lookBehind';

/** BRD V155 (FR-155-03): how long the sliders must rest before the frosted picture is made again. */
export const SETTLE_MS = 150;

type Shown = { view: View; surface: string };

/** Whether only a slider moved: the same picture, window and panel colour as on screen. */
function onlySliders(shown: Shown, view: View, surface: string): boolean {
  return shown.view.image === view.image && shown.view.width === view.width && shown.view.height === view.height && shown.surface === surface;
}

function takeAway() {
  const root = document.documentElement;
  delete root.dataset.frost;
  root.style.removeProperty('--sr-frost');
  root.style.removeProperty('--sr-frost-page');
}

/**
 * NFR-146-06: the panels show a picture that is blurred once (frost.ts,
 * serenity.css). It is the costliest thing Serenity makes, so while a slider
 * moves it is made only once the slider rests. `view` is null without glass.
 */
export function useFrost(view: View | null, surface: string, panelOpacity: number) {
  /** What the picture on screen was made from; null when there is none. */
  const shown = useRef<Shown | null>(null);
  /** The blurred cells, kept for a change of the panel's colour alone. */
  const made = useRef<{ view: View; frost: Frost | null } | null>(null);

  useEffect(() => {
    const draw = () => {
      if (view && made.current?.view !== view) made.current = { view, frost: frostOf(view) };
      const frost = view && made.current?.frost;
      const plain = frost && frostPicture(frost);
      const page = frost && frostPicture(frost, { colour: toRgb(surface), percent: panelOpacity });
      if (!view || !plain || !page) {
        shown.current = null;
        takeAway();
        return;
      }
      const root = document.documentElement;
      root.style.setProperty('--sr-frost', `url("${plain}")`);
      root.style.setProperty('--sr-frost-page', `url("${page}")`);
      root.dataset.frost = '';
      shown.current = { view, surface };
    };
    // A blur too small for a picture takes it away at once, which `draw` does (FR-155-05).
    if (!view || !shown.current || !onlySliders(shown.current, view, surface) || view.blur < LEAST_BLUR) {
      draw();
      return undefined;
    }
    const timer = setTimeout(draw, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [view, surface, panelOpacity]);

  useEffect(() => () => {
    shown.current = null;
    takeAway();
  }, []);
}
