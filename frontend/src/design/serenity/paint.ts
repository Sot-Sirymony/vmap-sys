import type { Brush } from './light';

/** The size every scene is drawn in. */
export const WIDTH = 1600;
export const HEIGHT = 900;

/** The same numbers every time, so a scene never changes between two visits. */
export function dice(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const n = (value: number) => String(Math.round(value * 10) / 10);

export function path(d: string, fill: string, opacity = 1, more = ''): string {
  return `<path d="${d}" fill="${fill}"${opacity < 1 ? ` opacity="${Math.round(opacity * 100) / 100}"` : ''}${more}/>`;
}

export function circle(x: number, y: number, r: number, fill: string, opacity = 1): string {
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${opacity < 1 ? ` opacity="${Math.round(opacity * 100) / 100}"` : ''}/>`;
}

export function ellipse(x: number, y: number, rx: number, ry: number, fill: string, opacity = 1): string {
  return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${opacity < 1 ? ` opacity="${Math.round(opacity * 100) / 100}"` : ''}/>`;
}

/** Top to bottom; a stop may be a colour or a colour with an opacity. */
export function fade(id: string, stops: (string | [string, number])[]): string {
  return `<linearGradient id="${id}" x2="0" y2="1">${stops.map((stop, index) => {
    const [colour, opacity] = typeof stop === 'string' ? [stop, 1] : stop;
    return `<stop offset="${n(index / (stops.length - 1) * 100)}%" stop-color="${colour}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`;
  }).join('')}</linearGradient>`;
}

/** A soft line through points, closed at the bottom of the picture. */
export function hill(points: [number, number][], fill: string, opacity = 1, bottom = HEIGHT): string {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const middle = (x0 + x1) / 2;
    d += `C${n(middle)} ${n(y0)} ${n(middle)} ${n(y1)} ${n(x1)} ${n(y1)}`;
  }
  return path(`${d}V${bottom}H${n(points[0][0])}Z`, fill, opacity);
}

/** Rolling ground across the whole width. */
export function rolling(roll: () => number, y: number, height: number, bumps: number, fill: string, opacity = 1, bottom = HEIGHT): string {
  const points: [number, number][] = [];
  for (let i = 0; i <= bumps; i += 1) {
    points.push([-40 + ((WIDTH + 80) * i) / bumps, y + (i % 2 ? -1 : 1) * height * (0.35 + roll() * 0.65)]);
  }
  return hill(points, fill, opacity, bottom);
}

export function sky(brush: Brush): string {
  return `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#sky)"/>`;
}

export function stars(roll: () => number, amount: number, share: number): string {
  let out = '';
  for (let i = 0; i < amount * share; i += 1) {
    out += circle(roll() * WIDTH, roll() ** 1.4 * 460, 0.6 + roll() * 1.5, '#ffffff', 0.35 + roll() * 0.6);
  }
  return out;
}

/** The sun, or the moon with its craters at night; always round. */
export function sun(brush: Brush, x: number, size = 46, lift = 0): string {
  const y = brush.recipe.sunY - lift;
  const night = brush.light === 'NIGHT';
  const disc = night ? size * 0.82 : size;
  let out = `<circle cx="${x}" cy="${y}" r="${size * 7}" fill="url(#glow)"/>`;
  out += circle(x, y, disc, brush.recipe.sun);
  if (night) {
    for (const [dx, dy, r] of [[-12, -9, 8], [10, 6, 11], [-6, 16, 5], [15, -15, 4]]) out += circle(x + dx, y + dy, r, '#DCD6BE', 0.55);
  }
  return out;
}

/** A cloud: round puffs side by side along a low arch, on a flat, rounded base. */
export function cloud(roll: () => number, x: number, y: number, size: number, opacity: number): string {
  const arch: [number, number][] = [[-0.78, -0.16], [-0.42, -0.4], [0.08, -0.5], [0.5, -0.32], [0.8, -0.13]];
  const points = arch.map(([px, py]): [number, number] => [x + (px + (roll() - 0.5) * 0.12) * size, y + py * (0.85 + roll() * 0.35) * size]);
  let [cx, cy] = [x - size, y];
  let d = `M${n(cx)} ${n(cy)}`;
  for (const [px, py] of [...points, [x + size, y] as [number, number]]) {
    const r = Math.hypot(px - cx, py - cy) * (0.54 + roll() * 0.05);
    d += `A${n(r)} ${n(r)} 0 0 1 ${n(px)} ${n(py)}`;
    [cx, cy] = [px, py];
  }
  const foot = size * 0.09;
  d += `Q${n(x + size)} ${n(y + foot)} ${n(x + size - foot)} ${n(y + foot)}H${n(x - size + foot)}Q${n(x - size)} ${n(y + foot)} ${n(x - size)} ${n(y)}Z`;
  return `<path d="${d}" fill="url(#cloud)" opacity="${opacity}"/>`;
}

/**
 * One peak: a lit side, a side in shade and snow that follows the rock. The two
 * sides share a crooked ridge, so no two peaks look alike.
 */
export function peak(roll: () => number, x: number, top: number, base: number, half: number, lit: string, shade: string, snow: string | null, snowDepth = 0.34): string {
  const tall = base - top;
  const side = (direction: 1 | -1): [number, number][] => {
    const points: [number, number][] = [];
    for (let i = 1; i <= 6; i += 1) {
      const down = i / 6;
      points.push([x + direction * half * (down ** 1.12) + (roll() - 0.5) * half * 0.07, top + tall * down - (i < 6 ? roll() * tall * 0.05 : 0)]);
    }
    return points;
  };
  const left = side(-1);
  const right = side(1);
  const ridge: [number, number][] = [1, 2, 3, 4, 5].map((i) => [x + (i % 2 ? 1 : -0.5) * half * 0.07 * (1 + i * 0.4), top + (tall * i) / 5]);
  const line = (points: [number, number][]) => points.map(([px, py]) => `L${n(px)} ${n(py)}`).join('');
  let out = path(`M${n(x)} ${n(top)}${line(left)}L${n(right[5][0])} ${n(base)}${line([...right].reverse())}Z`, lit);
  out += path(`M${n(x)} ${n(top)}${line(right)}${line([...ridge].reverse())}Z`, shade, 0.85);
  if (snow) {
    const at = (points: [number, number][], share: number): [number, number] => {
      const place = share * 6;
      const index = Math.min(5, Math.floor(place));
      const [x0, y0] = index === 0 ? [x, top] : points[index - 1];
      const [x1, y1] = points[index];
      return [x0 + (x1 - x0) * (place - index), y0 + (y1 - y0) * (place - index)];
    };
    const [lx, ly] = at(left, snowDepth);
    const [rx, ry] = at(right, snowDepth * 0.9);
    let d = `M${n(x)} ${n(top)}${line(left.filter(([, py]) => py < ly))}L${n(lx)} ${n(ly)}`;
    const teeth = 6;
    for (let i = 1; i < teeth; i += 1) {
      const across = i / teeth;
      d += `L${n(lx + (rx - lx) * across)} ${n(ly + (ry - ly) * across + (i % 2 ? -1 : 0.55) * tall * snowDepth * (0.2 + roll() * 0.16))}`;
    }
    d += `L${n(rx)} ${n(ry)}${line([...right].reverse().filter(([, py]) => py < ry))}Z`;
    out += path(d, snow, 0.95);
    out += path(`M${n(x)} ${n(top)}${line(right.filter(([, py]) => py < ry))}L${n(rx)} ${n(ry)}L${n(ridge[1][0])} ${n(top + tall * snowDepth * 0.55)}L${n(ridge[0][0])} ${n(ridge[0][1])}Z`, shade, 0.22);
  }
  return out;
}

export const FIR = '<path id="fir" fill="currentColor" d="M0-118C-5-104-12-90-19-79L-9-82C-15-67-23-55-31-46L-14-51C-20-35-31-21-42-11Q-22-15-4-13L-4 0H4L4-13Q22-15 42-11C31-21 20-35 14-51L31-46C23-55 15-67 9-82L19-79C12-90 5-104 0-118Z"/>';

export function fir(x: number, y: number, size: number, colour: string, opacity = 1): string {
  return `<use href="#fir" transform="translate(${n(x)} ${n(y)}) scale(${Math.round(size * 100) / 100})" color="${colour}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}

/** A wood along a line; `gap` keeps part of it open. */
export function firs(roll: () => number, count: number, y: (x: number) => number, size: [number, number], colour: string, gap?: [number, number]): string {
  const trees: [number, number, number][] = [];
  for (let i = 0; i < count; i += 1) {
    const x = roll() * (WIDTH + 60) - 30;
    const [low, high] = size;
    const scale = low + roll() * (high - low);
    if (gap && x > gap[0] && x < gap[1]) continue;
    trees.push([x, y(x) + roll() * 14, scale]);
  }
  return trees.sort((a, b) => a[1] - b[1]).map(([x, base, scale]) => fir(x, base, scale, colour)).join('');
}

/** Light on water: short strokes, closer together under the sun. */
export function glitter(roll: () => number, x: number, top: number, bottom: number, colour: string, count = 60): string {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const down = roll();
    const y = top + (bottom - top) * down;
    const spread = 40 + down * 190;
    const wide = 14 + roll() * (30 + down * 90);
    const middle = x + (roll() + roll() - 1) * spread;
    out += ellipse(middle, y, wide, 0.9 + down * 1.5, colour, 0.18 + roll() * 0.42);
  }
  return out;
}

export function ripples(roll: () => number, top: number, bottom: number, colour: string, count = 70): string {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const down = roll();
    out += ellipse(roll() * WIDTH, top + (bottom - top) * down, 18 + down * 70, 0.8 + down * 1.1, colour, 0.08 + roll() * 0.2);
  }
  return out;
}

export function mist(y: number, height: number, opacity: number): string {
  return `<rect y="${y}" width="${WIDTH}" height="${height}" fill="url(#mist)" opacity="${opacity}"/>`;
}

export function flowers(roll: () => number, count: number, top: number, bottom: number, colours: string[]): string {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const down = roll() ** 0.7;
    out += circle(roll() * WIDTH, top + (bottom - top) * down, 1.2 + down * 3, colours[Math.floor(roll() * colours.length)], 0.85);
  }
  return out;
}

export function birds(colour: string, x: number, y: number): string {
  let d = '';
  for (const [dx, dy, s] of [[0, 0, 1], [34, -13, 0.8], [58, 9, 0.7], [92, -6, 0.62]]) {
    d += `M${n(x + dx)} ${n(y + dy)}q${n(5 * s)} ${n(-7 * s)} ${n(12 * s)} 0q${n(7 * s)} ${n(-7 * s)} ${n(12 * s)} 0`;
  }
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>`;
}
