import type { Rgb } from '../../utils/serenitySurfaces';
import { seenThrough, type View } from './lookBehind';

/** Below this blur a panel shows the drawing itself, which a small picture cannot. */
export const LEAST_BLUR = 8;
/** Cells across the window: fine enough for the smallest blur, small enough to make in a few milliseconds. */
const MOST_COLUMNS = 240;
const SMALLEST_CELL = 6;

/** One pass of a box blur along the rows (`step` 4) or the columns (`step` one row); the edge goes on outside. */
function blurLines(from: Float32Array, to: Float32Array, length: number, lines: number, step: number, nextLine: number, radius: number) {
  const size = radius * 2 + 1;
  for (let line = 0; line < lines; line += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const start = line * nextLine + channel;
      const at = (i: number) => from[start + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -radius; i <= radius; i += 1) sum += at(i);
      for (let i = 0; i < length; i += 1) {
        to[start + i * step] = sum / size;
        sum += at(i + radius + 1) - at(i - radius);
      }
    }
  }
}

/** Three box blurs each way, which the eye cannot tell from CSS blur(). Changes `cells` (RGBA). */
export function blurCells(cells: Float32Array, columns: number, rows: number, radius: number) {
  const spare = new Float32Array(cells.length);
  for (let pass = 0; pass < 3; pass += 1) {
    blurLines(cells, spare, columns, rows, 4, columns * 4, radius);
    blurLines(spare, cells, rows, columns, columns * 4, 4, radius);
  }
}

export type Frost = { cells: Float32Array; columns: number; rows: number };

/**
 * What a frosted panel shows, blurred once as a small picture of the whole
 * window. With `backdrop-filter` the browser blurs everything behind each panel
 * again for every frame that scrolls or moves, which made Serenity several times
 * slower than the other styles (NFR-146-06). Null when it cannot be made; then
 * the panels keep `backdrop-filter`.
 */
export function frostOf(view: View): Frost | null {
  const { width, height, blur } = view;
  if (blur < LEAST_BLUR) return null;
  const cell = Math.max(SMALLEST_CELL, width / MOST_COLUMNS);
  const [columns, rows] = [Math.max(4, Math.round(width / cell)), Math.max(4, Math.round(height / cell))];
  const cells = seenThrough(view, columns, rows);
  if (!cells) return null;
  blurCells(cells, columns, rows, Math.max(1, Math.round((blur * 0.94) / cell)));
  return { cells, columns, rows };
}

/** The two headers of a BMP file, in bytes. */
const FILE_HEADER = 14;
const HEADERS = FILE_HEADER + 40;

/**
 * BRD V157: the pixels (RGBA) as a BMP file, which needs no packing. A canvas
 * packs a PNG only when the page has a moment to spare, and on a first visit
 * that was after the page was already drawn.
 */
export function bitmap(pixels: Uint8ClampedArray, columns: number, rows: number): Uint8Array<ArrayBuffer> {
  const file = new Uint8Array(HEADERS + pixels.length);
  const header = new DataView(file.buffer);
  header.setUint16(0, 0x424d); // "BM"
  header.setUint32(2, file.length, true);
  header.setUint32(10, HEADERS, true);
  header.setUint32(14, HEADERS - FILE_HEADER, true);
  header.setInt32(18, columns, true);
  header.setInt32(22, -rows, true); // Negative: the first row is the top one.
  header.setUint16(26, 1, true);
  header.setUint16(28, 32, true);
  header.setUint32(34, pixels.length, true);
  for (let from = 0, to = HEADERS; from < pixels.length; from += 4, to += 4) {
    file[to] = pixels[from + 2];
    file[to + 1] = pixels[from + 1];
    file[to + 2] = pixels[from];
    file[to + 3] = pixels[from + 3];
  }
  return file;
}

/**
 * The frost as the address of a picture. With `tint` the panel's own colour is
 * already over it: a large panel then draws one thing over its whole area
 * instead of two, each time the browser draws it.
 *
 * BRD V156: a short `blob:` address. The pictures were 100 KB of text each on
 * <html>, which every element inherits, and that slowed each full restyle of the
 * page. The caller gives the address back with `URL.revokeObjectURL`.
 */
export function frostPicture({ cells, columns, rows }: Frost, tint?: { colour: Rgb; percent: number }): string {
  const line = columns * 4;
  const pixels = new Uint8ClampedArray(rows * 2 * line);
  const share = tint ? tint.percent / 100 : 0;
  for (let at = 0; at < rows * line; at += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const seen = cells[at + channel];
      // As `over` mixes them, without a list for every cell.
      pixels[at + channel] = tint ? tint.colour[channel] * share + seen * (1 - share) : seen;
    }
    pixels[at + 3] = 255;
  }
  // Below it the same upside down, so it can repeat down a long page without a seam.
  for (let row = 0; row < rows; row += 1) pixels.copyWithin((rows * 2 - 1 - row) * line, row * line, (row + 1) * line);
  return URL.createObjectURL(new Blob([bitmap(pixels, columns, rows * 2)], { type: 'image/bmp' }));
}
