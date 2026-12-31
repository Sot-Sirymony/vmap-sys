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

export function luminance([r, g, b]: Rgb): number {
  const [x, y, z] = [r, g, b].map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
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

/** What the background sliders do to a colour, as CSS brightness() and saturate() do it. */
export function adjust(colour: Rgb, brightness: number, saturation: number): Rgb {
  const [r, g, b] = colour.map((channel) => Math.min(255, channel * (brightness / 100)));
  const s = saturation / 100;
  const grey = 0.213 * r + 0.715 * g + 0.072 * b;
  return [r, g, b].map((channel) => Math.min(255, Math.max(0, grey + (channel - grey) * s))) as unknown as Rgb;
}

/**
 * The darkest and lightest cell of a small picture (RGBA, `width` cells wide)
 * inside a part of it, after each cell has been mixed with its neighbours as
 * a blur does.
 */
export function extremesOf(pixels: ArrayLike<number>, width: number, height: number, part: { left: number; top: number; right: number; bottom: number }, soften: boolean): Extremes {
  const at = (x: number, y: number): Rgb => {
    const i = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4;
    return [pixels[i], pixels[i + 1], pixels[i + 2]];
  };
  const soft = (x: number, y: number): Rgb => {
    if (!soften) return at(x, y);
    const sum = [0, 0, 0];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const weight = (2 - Math.abs(dx)) * (2 - Math.abs(dy)) / 16;
        at(x + dx, y + dy).forEach((channel, i) => { sum[i] += channel * weight; });
      }
    }
    return sum as unknown as Rgb;
  };
  let dark = WHITE;
  let light = BLACK;
  for (let y = part.top; y < part.bottom; y += 1) {
    for (let x = part.left; x < part.right; x += 1) {
      const cell = soft(x, y);
      if (luminance(cell) < luminance(dark)) dark = cell;
      if (luminance(cell) > luminance(light)) light = cell;
    }
  }
  return { dark, light };
}
