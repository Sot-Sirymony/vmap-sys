import type { SerenitySettings } from '../types/serenity';

/**
 * BRD V146 (FR-146-15, FR-146-16): how solid each panel is. The sliders say how
 * solid it should be; the picture behind it says how solid it must be for text
 * to stay readable. The higher of the two wins.
 */
export type Rgb = readonly [number, number, number];
/** The darkest and the lightest place a panel can lie over, as it looks through the panel's blur. */
export type Extremes = { dark: Rgb; light: Rgb };
export type Region = 'sidebar' | 'nav' | 'page';

export const BLACK: Rgb = [0, 0, 0];
export const WHITE: Rgb = [255, 255, 255];
/** What is not known is taken to be as bad as it can be. */
export const UNKNOWN: Extremes = { dark: BLACK, light: WHITE };

/** Section 7.1 of the specification: opacity in percent at the default sliders, and the part of the page each lies over. */
const PANELS = {
  sidebar: { base: 60, region: 'sidebar' },
  nav: { base: 55, region: 'nav' },
  card: { base: 65, region: 'page' },
  task: { base: 78, region: 'page' },
  panel: { base: 65, region: 'page' },
  input: { base: 75, region: 'page' },
} as const satisfies Record<string, { base: number; region: Region }>;

export type PanelName = keyof typeof PANELS;

/** A little above the rule, for rounding. */
const TEXT_RATIO = 4.6;

export function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function linear(channel: number): number {
  const share = channel / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

// BRD V155: the functions below run for every cell of a picture, so they make no lists of their own.
function luminanceOf(r: number, g: number, b: number): number {
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function luminance([r, g, b]: Rgb): number {
  return luminanceOf(r, g, b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** `opacity` percent of a surface over what is behind it. */
export function over(surface: Rgb, behind: Rgb, opacity: number): Rgb {
  const share = opacity / 100;
  return [0, 1, 2].map((i) => surface[i] * share + behind[i] * (1 - share)) as unknown as Rgb;
}

/** The lowest opacity at which every text colour is readable over both extremes. */
export function neededOpacity(surface: Rgb, texts: readonly Rgb[], { dark, light }: Extremes): number {
  const readable = (opacity: number) => [dark, light].every((behind) => {
    const ground = over(surface, behind, opacity);
    return texts.every((text) => contrast(text, ground) >= TEXT_RATIO);
  });
  let opacity = 100;
  while (opacity > 0 && readable(opacity - 1)) opacity -= 1;
  return opacity;
}

export type Glass = {
  /** Percent of each panel. */
  opacity: Record<PanelName, number>;
  /** Windows, menus and tooltips: never less than the specification says. */
  floating: number;
  /** Whether the picture made a panel more solid than the sliders asked for. */
  strengthened: boolean;
};

export function glassFor(
  settings: Pick<SerenitySettings, 'glassTransparency' | 'sidebarTransparency'>,
  surface: Rgb,
  texts: readonly Rgb[],
  behind: Record<Region, Extremes>,
): Glass {
  const more = 45 - settings.glassTransparency;
  const needed = {
    sidebar: neededOpacity(surface, texts, behind.sidebar),
    nav: neededOpacity(surface, texts, behind.nav),
    page: neededOpacity(surface, texts, behind.page),
  };
  let strengthened = false;
  const opacity = Object.fromEntries(Object.entries(PANELS).map(([name, { base, region }]) => {
    const wanted = Math.min(100, base + (name === 'sidebar' ? 40 - settings.sidebarTransparency : more));
    // A field lies on a panel that is already solid enough.
    if (name !== 'input' && needed[region] > wanted) strengthened = true;
    return [name, name === 'input' ? wanted : Math.max(wanted, needed[region])];
  })) as Record<PanelName, number>;
  return { opacity, floating: Math.min(100, 85 + Math.max(0, more)), strengthened };
}

/** What the background sliders do to a colour, as CSS brightness() and saturate() do it. Changes `colour` (red, green, blue). */
export function adjustInPlace(colour: Float64Array, brightness: number, saturation: number) {
  const light = brightness / 100;
  const r = Math.min(255, colour[0] * light);
  const g = Math.min(255, colour[1] * light);
  const b = Math.min(255, colour[2] * light);
  const s = saturation / 100;
  const grey = 0.213 * r + 0.715 * g + 0.072 * b;
  colour[0] = Math.min(255, Math.max(0, grey + (r - grey) * s));
  colour[1] = Math.min(255, Math.max(0, grey + (g - grey) * s));
  colour[2] = Math.min(255, Math.max(0, grey + (b - grey) * s));
}

export function adjust(colour: Rgb, brightness: number, saturation: number): Rgb {
  const changed = Float64Array.from(colour);
  adjustInPlace(changed, brightness, saturation);
  return [changed[0], changed[1], changed[2]];
}

/**
 * The darkest and lightest cell of a small picture (RGBA, `width` cells wide)
 * inside a part of it, after each cell has been mixed with its neighbours as
 * a blur does.
 */
export function extremesOf(pixels: ArrayLike<number>, width: number, height: number, part: { left: number; top: number; right: number; bottom: number }, soften: boolean): Extremes {
  const cell = new Float64Array(3);
  const indexOf = (x: number, y: number) => (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4;
  const look = (x: number, y: number) => {
    if (!soften) {
      const i = indexOf(x, y);
      cell[0] = pixels[i];
      cell[1] = pixels[i + 1];
      cell[2] = pixels[i + 2];
      return;
    }
    cell.fill(0);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const weight = (2 - Math.abs(dx)) * (2 - Math.abs(dy)) / 16;
        const i = indexOf(x + dx, y + dy);
        cell[0] += pixels[i] * weight;
        cell[1] += pixels[i + 1] * weight;
        cell[2] += pixels[i + 2] * weight;
      }
    }
  };
  let dark = WHITE;
  let light = BLACK;
  let darkest = luminance(dark);
  let lightest = luminance(light);
  for (let y = part.top; y < part.bottom; y += 1) {
    for (let x = part.left; x < part.right; x += 1) {
      look(x, y);
      const bright = luminanceOf(cell[0], cell[1], cell[2]);
      if (bright < darkest) {
        dark = [cell[0], cell[1], cell[2]];
        darkest = bright;
      }
      if (bright > lightest) {
        light = [cell[0], cell[1], cell[2]];
        lightest = bright;
      }
    }
  }
  return { dark, light };
}
