import { useEffect, useRef, useState } from 'react';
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

const release = (pictures: readonly (string | null)[]) => pictures.forEach((picture) => picture && URL.revokeObjectURL(picture));

/** Reads a picture before it is put on the page, so a panel is never drawn without one. */
function loaded(address: string): Promise<void> {
  const image = new Image();
  image.src = address;
  return image.decode().catch(() => undefined);
}

/**
 * NFR-146-06: the panels show a picture that is blurred once (frost.ts,
 * serenity.css). It is the costliest thing Serenity makes, so while a slider
 * moves it is made only once the slider rests. `view` is null without glass.
 */
export function useFrost(view: View | null, surface: string, panelOpacity: number) {
  /** What the picture on screen, or the one being made, is made from; null when there is none. */
  const asked = useRef<Shown | null>(null);
  /** The blurred cells, kept for a change of the panel's colour alone. */
  const made = useRef<{ view: View; frost: Frost | null } | null>(null);
  /** The addresses on screen, given back when others take their place. */
  const held = useRef<string[]>([]);
  /** Counts the pictures asked for; one that arrives after a newer one was asked for is dropped. */
  const latest = useRef(0);
  const [clear] = useState(() => () => {
    latest.current += 1;
    asked.current = null;
    takeAway();
    release(held.current);
    held.current = [];
  });

  useEffect(() => {
    const draw = async () => {
      if (view && made.current?.view !== view) made.current = { view, frost: frostOf(view) };
      const frost = view && made.current?.frost;
      if (!view || !frost) {
        clear();
        return;
      }
      // FR-155-04: a picture with the other mode's colour goes at once; the panels blur by themselves until the new one.
      if (asked.current && asked.current.surface !== surface) takeAway();
      asked.current = { view, surface };
      const mine = ++latest.current;
      const pictures = await Promise.all([frostPicture(frost), frostPicture(frost, { colour: toRgb(surface), percent: panelOpacity })]);
      const [plain, page] = pictures;
      if (plain && page) await Promise.all([loaded(plain), loaded(page)]);
      if (mine !== latest.current) {
        release(pictures);
        return;
      }
      if (!plain || !page) {
        release(pictures);
        clear();
        return;
      }
      const root = document.documentElement;
      root.style.setProperty('--sr-frost', `url("${plain}")`);
      root.style.setProperty('--sr-frost-page', `url("${page}")`);
      root.dataset.frost = '';
      release(held.current);
      held.current = [plain, page];
    };
    // A blur too small for a picture takes it away at once, which `draw` does (FR-155-05).
    if (!view || !asked.current || !onlySliders(asked.current, view, surface) || view.blur < LEAST_BLUR) {
      void draw();
      return undefined;
    }
    const timer = setTimeout(draw, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [view, surface, panelOpacity, clear]);

  useEffect(() => clear, [clear]);
}
