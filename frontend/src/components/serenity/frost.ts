import { over, type Rgb } from '../../utils/serenitySurfaces';
import { seenThrough, type View } from './lookBehind';

/** Below this blur a panel shows the drawing itself, which a small picture cannot. */
const LEAST_BLUR = 8;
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

/**
 * The frost as the address of a picture. With `tint` the panel's own colour is
 * already over it: a large panel then draws one thing over its whole area
 * instead of two, each time the browser draws it.
 */
export function frostPicture({ cells, columns, rows }: Frost, tint?: { colour: Rgb; percent: number }): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows * 2;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const picture = context.createImageData(columns, rows * 2);
  // Below it the same upside down, so it can repeat down a long page without a seam.
  const line = columns * 4;
  for (let row = 0; row < rows; row += 1) {
    const upsideDown = (rows * 2 - 1 - row) * line;
    for (let i = 0; i < line; i += 4) {
      const at = row * line + i;
      const seen: Rgb = [cells[at], cells[at + 1], cells[at + 2]];
      const shown = [...(tint ? over(tint.colour, seen, tint.percent) : seen), 255];
      picture.data.set(shown, at);
      picture.data.set(shown, upsideDown + i);
    }
  }
  context.putImageData(picture, 0, 0);
  return canvas.toDataURL();
}
