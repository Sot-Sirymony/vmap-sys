import { adjustInPlace, extremesOf, type Extremes, type Region, type Rgb } from '../../utils/serenitySurfaces';

/** The sidebar and the top bar with the gap around them, in pixels; wide enough for every setting of the sidebar. */
const SIDEBAR = 300;
const TOP_BAR = 92;
const DESKTOP = 900;

export type View = {
  image: HTMLImageElement;
  width: number;
  height: number;
  blur: number;
  brightness: number;
  saturation: number;
  /** The part of the picture kept in view, in percent from the left. */
  focus: number;
  /** An own picture is under a layer of the page's colour and has its own contrast. */
  wash?: { colour: Rgb; percent: number; contrast: number };
};

/** BRD V155: the sizes of one picture that stay read: the text's and the panels', before and after a change. */
const KEPT = 4;
/** A picture never changes, so what was read from it stays true while it lives. */
const readings = new WeakMap<HTMLImageElement, Map<string, Uint8ClampedArray>>();

/** The picture as it lies in the window, before the sliders. Null when it cannot be read. */
function read({ image, width, height, focus }: View, columns: number, rows: number): Uint8ClampedArray | null {
  const key = `${width} ${height} ${focus} ${columns} ${rows}`;
  const known = readings.get(image) ?? new Map<string, Uint8ClampedArray>();
  const before = known.get(key);
  if (before) return before;
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  let pixels: Uint8ClampedArray;
  try {
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context || !image.naturalWidth) return null;
    context.imageSmoothingQuality = 'high';
    // The same cut as `object-fit: cover` with this focus.
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const [shownWidth, shownHeight] = [width / scale, height / scale];
    context.drawImage(image, (image.naturalWidth - shownWidth) * (focus / 100), (image.naturalHeight - shownHeight) / 2, shownWidth, shownHeight, 0, 0, columns, rows);
    pixels = context.getImageData(0, 0, columns, rows).data;
  } catch {
    return null;
  }
  if (known.size >= KEPT) known.delete(known.keys().next().value!);
  readings.set(image, known.set(key, pixels));
  return pixels;
}

/**
 * The picture as it is on screen, in `columns` by `rows` cells, with the sliders
 * and the panels' own saturate(1.2) in it (RGBA). Null when it cannot be read.
 */
export function seenThrough(view: View, columns: number, rows: number): Float32Array | null {
  const pixels = read(view, columns, rows);
  if (!pixels) return null;
  const { brightness, saturation, wash } = view;
  const share = wash ? wash.percent / 100 : 0;
  const contrast = wash ? wash.contrast / 100 : 1;
  const colour = new Float64Array(3);
  const seen = new Float32Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      let value = pixels[i + channel];
      if (wash) {
        // As global.css draws it: the layer first, then contrast() over both.
        value = wash.colour[channel] * share + value * (1 - share);
        value = Math.min(255, Math.max(0, (value - 127.5) * contrast + 127.5));
      }
      colour[channel] = value;
    }
    adjustInPlace(colour, brightness, saturation);
    // The panels' own saturate(1.2) comes on top of the person's.
    adjustInPlace(colour, 100, 120);
    seen[i] = colour[0];
    seen[i + 1] = colour[1];
    seen[i + 2] = colour[2];
  }
  return seen;
}

/**
 * What each part of the page lies over: the picture as it is on screen, made so
 * small that one cell is about as wide as the panels' blur. Null when the
 * browser does not let the picture be read; then the worst is assumed.
 */
export function lookBehind(view: View): Record<Region, Extremes> | null {
  const { width, height, blur } = view;
  const cell = Math.max(8, blur * 0.9);
  const [columns, rows] = [Math.max(4, Math.round(width / cell)), Math.max(4, Math.round(height / cell))];
  const seen = seenThrough(view, columns, rows);
  if (!seen) return null;
  const look = (left: number, top: number, right: number, bottom: number) => extremesOf(seen, columns, rows, {
    left: Math.floor(left / cell), top: Math.floor(top / cell), right: Math.min(columns, Math.ceil(right / cell)), bottom: Math.min(rows, Math.ceil(bottom / cell)),
  }, blur >= 8);
  const page = look(0, 0, width, height);
  if (width < DESKTOP) return { sidebar: page, nav: look(0, 0, width, TOP_BAR), page };
  return { sidebar: look(0, 0, SIDEBAR, height), nav: look(0, 0, width, TOP_BAR), page: look(80, 0, width, height) };
}
