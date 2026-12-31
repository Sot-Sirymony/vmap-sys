import type { SerenityScene } from '../../types/serenity';
import { brushFor, mix, type Brush, type Daylight } from './light';
import {
  birds, circle, cloud, dice, ellipse, fade, fir, FIR, firs, flowers, glitter, HEIGHT, hill, mist, path, peak, ripples, rolling, sky, stars, sun, WIDTH,
} from './paint';

/**
 * BRD V146 (FR-146-09 to FR-146-11): the eight landscapes, drawn for VMS. Each
 * one is its own place, and the light only changes its colours, so it is the
 * same place at every hour. Everything is drawn from numbers, so a scene costs a
 * few kilobytes of code and nothing is downloaded from another site.
 */
type Roll = () => number;
type Draw = (brush: Brush, roll: Roll) => string;

/** Where the sun or the moon stands, and the part an upright phone shows, in percent from the left. */
export const FOCUS: Record<SerenityScene, { sun: number; phone: number }> = {
  ALPINE_MEADOW: { sun: 1090, phone: 72 },
  MISTY_FOREST: { sun: 1010, phone: 66 },
  OCEAN_BREEZE: { sun: 1060, phone: 72 },
  CHERRY_BLOSSOM: { sun: 940, phone: 74 },
  GOLDEN_HORIZON: { sun: 1050, phone: 68 },
  STARRY_NIGHT: { sun: 1080, phone: 70 },
  CLOUD_VALLEY: { sun: 1100, phone: 72 },
  KHMER_SERENITY: { sun: 830, phone: 70 },
};

/** The clouds behind everything; the moving ones are drawn apart (`motion.ts`). */
function farClouds(brush: Brush, roll: Roll, places: [number, number, number][], strength = 1): string {
  const seen = (brush.light === 'NIGHT' ? 0.3 : 0.72) * strength;
  return places.map(([x, y, size]) => cloud(roll, x, y, size, Math.round(seen * (0.7 + roll() * 0.3) * 100) / 100)).join('');
}

const windowGlow = (brush: Brush) => (brush.light === 'NIGHT' || brush.light === 'SUNSET' ? '#FFD98A' : brush.land('#F3E3BC'));

function cabin(brush: Brush, x: number, y: number, size: number): string {
  const wall = brush.land('#B77B5C');
  const side = brush.land('#96604A');
  const roof = brush.land('#5B4654');
  const glow = windowGlow(brush);
  return `<g transform="translate(${x} ${y}) scale(${size})">${[
    path('M0 0V-34L30-62L60-34V0Z', wall),
    path('M60 0V-34H128V0Z', side),
    path('M-9-31L30-69L104-69L137-31H67L30-60L-3-26Z', roof),
    path('M92-68V-86H106V-68Z', brush.land('#8A6A66')),
    path('M23 0V-24H37V0Z', brush.land('#5E3F3B')),
    path('M8-26H18V-15H8ZM42-26H52V-15H42ZM74-26H88V-13H74ZM98-26H112V-13H98Z', glow),
    circle(30, -44, 5, glow),
  ].join('')}</g>`;
}

const alpineMeadow: Draw = (brush, roll) => {
  const { land } = brush;
  const snow = mix(land('#FFFFFF'), brush.haze, 0.08);
  return [
    farClouds(brush, roll, [[250, 190, 120], [610, 128, 84], [1390, 168, 128]]),
    [[60, 330, 260], [330, 290, 300], [700, 345, 260], [1290, 300, 280], [1560, 330, 270]].map(([x, top, half]) => peak(roll, x, top, 600, half, land('#9DB6D8', 0.42), land('#7E9AC4', 0.42), snow, 0.3)).join(''),
    mist(470, 130, 0.7),
    [[180, 262, 300], [520, 372, 230], [980, 232, 330], [1430, 352, 280]].map(([x, top, half]) => peak(roll, x, top, 640, half, land('#7F9CC4', 0.16), land('#5C79A6', 0.14), snow, 0.38)).join(''),
    mist(520, 130, 0.75),
    rolling(roll, 596, 26, 5, land('#6FA08C', 0.24)),
    firs(roll, 150, (x) => 606 + Math.sin(x / 210) * 16, [0.24, 0.52], land('#6AA89B', 0.2)),
    rolling(roll, 632, 18, 4, land('#8CC495', 0.12)),
    // The lake in the valley.
    ellipse(820, 676, 420, 30, 'url(#water)'),
    ripples(roll, 655, 694, brush.recipe.sun, 0),
    glitterIn(brush, roll, 860, 656, 696),
    firs(roll, 46, () => 660, [0.4, 0.8], land('#5C9C8E', 0.1), [390, 1230]),
    hill([[-40, 706], [260, 664], [620, 716], [980, 726], [1320, 676], [1640, 640]], 'url(#field)'),
    cabin(brush, 1050, 722, 1.05), cabin(brush, 1262, 700, 0.72),
    firs(roll, 26, (x) => 716 - Math.abs(x - 800) * 0.05, [0.7, 1.25], land('#52927F'), [320, 1350]),
    hill([[-40, 780], [330, 800], [760, 762], [1180, 806], [1640, 752]], land('#6DAE7C')),
    flowers(roll, 150, 770, 890, [land('#FFF4C9'), land('#FFFFFF'), land('#F6C6D6'), land('#CFC3F2')]),
    [[60, 846, 2], [170, 872, 1.45], [1500, 850, 2.1], [1592, 880, 2.6], [1408, 872, 1.35]].map(([x, y, s]) => fir(x, y, s, land('#4A8A7C'))).join(''),
    birds(land('#4D6B8C'), 700, 250),
  ].join('');
};

/** Light on a small piece of water, in the colour of the sun. */
function glitterIn(brush: Brush, roll: Roll, x: number, top: number, bottom: number): string {
  return glitter(roll, x, top + 6, bottom - 4, brush.recipe.sun, 26);
}

const mistyForest: Draw = (brush, roll) => {
  const { land } = brush;
  const rays = [760, 880, 1010, 1130, 1250].map((x, i) => path(`M${1010 + i * 4 - 8} ${brush.recipe.sunY}L${x - 150 + i * 60} 900H${x - 40 + i * 70}Z`, brush.recipe.sun, brush.light === 'NIGHT' ? 0.04 : 0.1)).join('');
  const layer = (y: number, sway: number, count: number, size: [number, number], colour: string, distance: number) => [
    firs(roll, count, (x) => y + Math.sin(x / 260 + y) * sway, size, land(colour, distance)),
    rolling(roll, y + 6, sway * 0.6, 5, land(colour, distance)),
  ].join('');
  return [
    farClouds(brush, roll, [[260, 170, 110], [1330, 130, 120]], 0.6),
    rolling(roll, 440, 46, 4, land('#86B3A2', 0.6)),
    layer(500, 26, 130, [0.36, 0.72], '#98C6B7', 0.52),
    mist(440, 170, 0.85),
    layer(570, 22, 110, [0.6, 1.05], '#82BAA9', 0.36),
    mist(520, 170, 0.85),
    rays,
    layer(652, 20, 80, [0.95, 1.55], '#6BAA97', 0.2),
    mist(610, 170, 0.75),
    layer(752, 18, 44, [1.45, 2.3], '#569784', 0.07),
    mist(720, 150, 0.5),
    [[-10, 930, 3.7], [120, 950, 3], [1465, 940, 3.4], [1590, 960, 4.1], [250, 965, 2.3], [1350, 968, 2.4]].map(([x, y, s]) => fir(x, y, s, land('#458575'))).join(''),
    hill([[-40, 866], [400, 884], [900, 868], [1300, 886], [1640, 858]], land('#4A8A78')),
  ].join('');
};

/** A palm that leans over the water. */
function palm(x: number, y: number, size: number, lean: number, trunk: string, leaf: string): string {
  const top = `${lean * 60} -190`;
  const fronds = [[-96, -8], [-78, -48], [-30, -74], [34, -72], [80, -42], [94, 2], [-62, 34], [60, 38]]
    .map(([dx, dy]) => `M${lean * 60}-190q${dx * 0.55} ${dy - 34} ${dx} ${dy + 14}q${-dx * 0.42} ${-dy * 0.2 - 26} ${-dx}-${dy + 14 >= 0 ? dy + 14 : 0}Z`).join('');
  return `<g transform="translate(${x} ${y}) scale(${size})">${path(`M-7 0Q${lean * 10}-110 ${top}L${lean * 60 + 7}-188Q${lean * 16 + 12}-106 9 0Z`, trunk)}<path d="${fronds}" fill="${leaf}"/></g>`;
}

const oceanBreeze: Draw = (brush, roll) => {
  const { land } = brush;
  const island = (x: number, y: number, wide: number, tall: number, distance: number) => path(
    `M${x - wide} ${y}C${x - wide * 0.7} ${y - tall * 0.5} ${x - wide * 0.42} ${y - tall} ${x - wide * 0.14} ${y - tall * 0.92}S${x + wide * 0.3} ${y - tall * 0.34} ${x + wide * 0.52} ${y - tall * 0.42}S${x + wide * 0.9} ${y - 4} ${x + wide} ${y}Z`,
    land('#5E9C97', distance),
  );
  const wave = (y: number, height: number, bumps: number, colour: string, opacity: number) => rolling(roll, y, height, bumps, colour, opacity);
  const boat = `<g transform="translate(1235 566)">${path('M-26 0H28L20 11H-18Z', land('#7A5A55', 0.1))}${path('M0-4V-66L30-6Z', land('#FFFFFF', 0.06))}${path('M-4-6V-54L-22-8Z', land('#F6DCD0', 0.08))}</g>`;
  return [
    farClouds(brush, roll, [[190, 250, 130], [520, 170, 92], [1420, 210, 140], [1270, 330, 80]]),
    `<rect y="520" width="${WIDTH}" height="${HEIGHT - 520}" fill="url(#water)"/>`,
    island(300, 522, 250, 62, 0.55), island(1450, 522, 230, 92, 0.42), island(740, 521, 120, 26, 0.66), island(1180, 521, 96, 34, 0.6),
    mist(470, 60, 0.7),
    glitter(roll, FOCUS.OCEAN_BREEZE.sun, 530, 800, brush.recipe.sun, 120),
    ripples(roll, 530, 800, land('#FFFFFF'), 90),
    boat,
    wave(700, 9, 9, land('#3FA3B4'), 0.4),
    wave(752, 11, 7, land('#2F93A8'), 0.5),
    wave(806, 12, 6, land('#D9F3F1'), 0.75),
    wave(818, 12, 6, land('#F6E6C6'), 1),
    rolling(roll, 850, 10, 5, land('#EDD6AC'), 0.8),
    flowers(roll, 40, 846, 894, [land('#FFFFFF'), land('#E0B990'), land('#F8CDBF')]),
    hill([[-60, 742], [90, 762], [240, 842], [330, 900]], land('#4B8F74')),
    palm(86, 800, 1.55, 1.1, land('#7C5F50'), land('#4C9A85')), palm(196, 850, 1.1, -0.8, land('#6E5448'), land('#458F7B')),
    birds(land('#4A7187'), 560, 330),
  ].join('');
};

/** A cherry tree: crooked boughs under round clouds of blossom. */
function cherry(brush: Brush, roll: Roll, x: number, y: number, size: number, facing: 1 | -1): string {
  const bark = brush.land('#6B4A55');
  const pinks = ['#F7B9CF', '#FBD3DF', '#F19DBB', '#FFE6EC'].map((colour) => brush.land(colour));
  let blossom = '';
  const heads: [number, number, number][] = [[-20, -300, 92], [90, -330, 104], [-130, -250, 82], [180, -250, 86], [30, -230, 96], [-70, -190, 62], [260, -180, 58], [-190, -170, 52], [150, -170, 60]];
  heads.forEach(([hx, hy, r], index) => {
    blossom += circle(hx, hy, r, pinks[index % 2 ? 2 : 0], 0.9);
    for (let i = 0; i < 12; i += 1) {
      const angle = roll() * Math.PI * 2;
      const far = r * (0.35 + roll() * 0.7);
      blossom += circle(hx + Math.cos(angle) * far, hy + Math.sin(angle) * far * 0.85, r * (0.14 + roll() * 0.24), pinks[Math.floor(roll() * 4)], 0.92);
    }
  });
  const wood = path('M-22 0C-10-70-22-120-34-160C-60-200-110-220-150-240L-146-250C-96-236-50-214-26-184C-20-220-10-260 4-300L16-298C8-250 6-210 14-176C50-204 110-216 176-250L182-240C130-206 64-180 34-134C20-96 22-50 34 0Z', bark);
  return `<g transform="translate(${x} ${y}) scale(${size * facing} ${size})">${wood}${blossom}</g>`;
}

const cherryBlossom: Draw = (brush, roll) => {
  const { land } = brush;
  const bridge = `<g transform="translate(700 700)">${path('M-150 14Q0-66 150 14L150 28Q0-50-150 28Z', land('#C4675F', 0.08))}${path('M-136-10Q0-84 136-10L136-4Q0-78-136-4Z', land('#A9534F', 0.08))}${[-120, -72, -24, 24, 72, 120].map((x) => path(`M${x - 2.5} ${-14 - (1 - (x / 150) ** 2) * 34}h5v${26}h-5Z`, land('#A9534F', 0.08))).join('')}</g>`;
  return [
    farClouds(brush, roll, [[320, 170, 110], [700, 230, 80], [1240, 130, 104]]),
    // One wide, quiet mountain, unlike the Alps of the meadow.
    path('M330 620C560 520 690 350 790 306Q830 292 872 306C980 352 1120 520 1370 620Z', land('#A9A3D3', 0.4)),
    path('M690 400C730 352 760 320 790 306Q830 292 872 306C905 322 938 354 972 396Q948 386 930 404Q902 372 872 400Q838 372 806 404Q772 372 744 402Q716 384 690 400Z', land('#FFFFFF', 0.1), 0.92),
    mist(500, 130, 0.8),
    rolling(roll, 598, 22, 6, land('#B7A9D3', 0.36)),
    rolling(roll, 624, 18, 7, land('#9FB99A', 0.26)),
    Array.from({ length: 34 }, () => circle(roll() * WIDTH, 618 + roll() * 16, 12 + roll() * 20, land(['#F3BBD0', '#F8D3DF', '#E9A6C2'][Math.floor(roll() * 3)], 0.26), 0.9)).join(''),
    `<path d="M0 668Q420 640 800 660T1600 650V770Q1180 742 800 764T0 772Z" fill="url(#water)"/>`,
    glitter(roll, FOCUS.CHERRY_BLOSSOM.sun, 668, 752, brush.recipe.sun, 60),
    bridge,
    hill([[-40, 752], [300, 776], [700, 768], [1100, 780], [1640, 736]], 'url(#field)'),
    flowers(roll, 210, 780, 896, [land('#FBD3DF'), land('#FFFFFF'), land('#F19DBB')]),
    cherry(brush, roll, 1330, 842, 1.18, -1), cherry(brush, roll, 90, 850, 1.05, 1), cherry(brush, roll, 1580, 800, 0.8, 1),
  ].join('');
};

const goldenHorizon: Draw = (brush, roll) => {
  const { land } = brush;
  const poplar = (x: number, y: number, size: number, distance: number) => path(`M${x} ${y}c${-9 * size}-${14 * size} ${-9 * size}-${50 * size} 0-${72 * size}c${9 * size} ${22 * size} ${9 * size} ${58 * size} 0 ${72 * size}Z`, land('#6E7B4A', distance));
  const rows = (y: number, colour: string) => Array.from({ length: 15 }, (_, i) => `M${800 + (i - 7) * 26} ${y}Q${800 + (i - 7) * 90} ${y + 60} ${800 + (i - 7) * 190} 910`).map((d) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="5" opacity=".45"/>`).join('');
  return [
    farClouds(brush, roll, [[240, 214, 150], [660, 150, 96], [1360, 250, 160], [1130, 120, 76]]),
    rolling(roll, 520, 30, 4, land('#C99AA0', 0.56)),
    rolling(roll, 560, 34, 5, land('#D39A7C', 0.42)),
    mist(500, 120, 0.7),
    rolling(roll, 606, 34, 4, land('#DDA867', 0.28)),
    [300, 326, 350, 1240, 1262, 1290, 1312].map((x, i) => poplar(x, 604 - (i % 3) * 4, 0.72, 0.26)).join(''),
    hill([[-40, 660], [300, 610], [700, 672], [1120, 622], [1640, 676]], land('#D9A450', 0.14)),
    // A road that leads the eye to the sun.
        [[214, 652, 1.2], [246, 660, 1.45], [282, 656, 1.1], [1416, 660, 1.35], [1450, 668, 1.6], [1490, 672, 1.2]].map(([x, y, s]) => poplar(x, y, s, 0.1)).join(''),
    cabin(brush, 1290, 664, 0.62),
    hill([[-40, 742], [380, 700], [860, 762], [1000, 768]], land('#C98F3E'), 1),
    hill([[1060, 790], [1300, 730], [1640, 742]], land('#BF8638'), 1),
    path('M1046 634C1010 660 1070 684 1030 716C960 768 990 800 890 910H1130C1110 820 1080 780 1106 730C1128 690 1050 662 1056 634Z', land('#F6DDAE', 0.06), 0.9),
    `<g clip-path="url(#left)">${rows(724, land('#A8742F'))}</g>`,
    hill([[-40, 830], [330, 806], [700, 862], [830, 900]], land('#8F7A3E')),
    hill([[1120, 900], [1330, 836], [1640, 806]], land('#85713A')),
    flowers(roll, 120, 820, 896, [land('#FFE3A0'), land('#F7B77D'), land('#FFF3D2')]),
    birds(land('#8A5F62'), 640, 330),
  ].join('');
};

const starryNight: Draw = (brush, roll) => {
  const { land } = brush;
  const jagged = (y: number, rough: number, step: number, colour: string) => {
    let d = 'M-40 900';
    let up = 0;
    for (let x = -40; x <= WIDTH + 40; x += step) {
      up = up * 0.55 + (roll() - 0.5) * rough;
      d += `L${x} ${Math.round(y + up + Math.sin(x / 190 + y) * rough * 0.5)}`;
    }
    return path(`${d}V900Z`, colour);
  };
  const milky = `<g transform="rotate(-24 800 200)" opacity="${brush.light === 'NIGHT' ? 0.5 : 0.22}"><ellipse cx="560" cy="170" rx="860" ry="92" fill="url(#mist)"/><ellipse cx="620" cy="176" rx="620" ry="44" fill="url(#mist)"/></g>`;
  return [
    milky,
    // Stars belong to this scene: a few are still there at sunrise and already at sunset.
    stars(roll, 240, { SUNRISE: 0.3, MORNING: 0.08, AFTERNOON: 0, SUNSET: 0.4, NIGHT: 1 }[brush.light]),
    jagged(500, 120, 44, land('#A5A1D4', 0.4)),
    mist(480, 130, 0.5),
    jagged(560, 130, 38, land('#8A89C6', 0.24)),
    mist(560, 120, 0.4),
    jagged(626, 76, 30, land('#7178B8', 0.12)),
    `<rect y="668" width="${WIDTH}" height="150" fill="url(#water)"/>`,
    firs(roll, 170, () => 676, [0.18, 0.42], land('#6671AC', 0.08)),
    glitter(roll, FOCUS.STARRY_NIGHT.sun, 684, 800, brush.recipe.sun, 90),
    hill([[-40, 790], [360, 822], [820, 806], [1230, 826], [1640, 776]], land('#5C67A2')),
    firs(roll, 60, (x) => 822 - Math.abs(x - 800) * 0.03, [0.6, 1.2], land('#56619B'), [420, 1180]),
    // A tent with a light in it.
    `<g transform="translate(985 836)">${path('M-46 0L0-58L46 0Z', land('#8A6FA8'))}${path('M-16 0L0-50L16 0Z', brush.light === 'AFTERNOON' || brush.light === 'MORNING' ? land('#C7B2DB') : '#FFD98A', 0.92)}</g>`,
    [[40, 930, 2.7], [150, 948, 2], [1490, 936, 2.5], [1590, 950, 3.2]].map(([x, y, s]) => fir(x, y, s, land('#4C578E'))).join(''),
    rolling(roll, 880, 8, 6, land('#525D95')),
  ].join('');
};

const cloudValley: Draw = (brush, roll) => {
  const { land } = brush;
  const snow = land('#FFFFFF', 0.05);
  const sea = (y: number, size: number, count: number, opacity: number) => Array.from({ length: count }, (_, i) => cloud(roll, (i + roll() * 0.7) * (WIDTH / (count - 1)) - 40, y + roll() * 34, size * (0.8 + roll() * 0.5), opacity)).join('');
  // Tall, narrow towers of rock with trees on top, standing in the clouds.
  const tower = (x: number, top: number, half: number, distance: number) => [
    path(`M${x - half} 760C${x - half * 0.86} ${top + 190} ${x - half * 0.94} ${top + 80} ${x - half * 0.5} ${top + 24}Q${x - 4} ${top - 22} ${x + half * 0.46} ${top + 18}C${x + half} ${top + 92} ${x + half * 0.8} ${top + 210} ${x + half * 1.05} 760Z`, land('#8FB2CF', distance)),
    path(`M${x + half * 0.08} ${top}Q${x + half * 0.3} ${top + 2} ${x + half * 0.46} ${top + 18}C${x + half} ${top + 92} ${x + half * 0.8} ${top + 210} ${x + half * 1.05} 760H${x + half * 0.3}C${x + half * 0.42} ${top + 220} ${x + half * 0.12} ${top + 110} ${x + half * 0.08} ${top}Z`, land('#6C93B8', distance), 0.75),
    [-0.42, -0.2, 0.04, 0.26, 0.44].map((at, i) => fir(x + half * at, top + 26 - (i % 2) * 10, half / 150, land('#4E8C84', distance))).join(''),
  ].join('');
  return [
    farClouds(brush, roll, [[300, 200, 160], [820, 130, 110], [1400, 180, 170]]),
    [[260, 330, 230], [620, 380, 210], [1420, 310, 260]].map(([x, top, half]) => peak(roll, x, top, 680, half, land('#B4CCE4', 0.5), land('#9CB9D8', 0.5), snow, 0.42)).join(''),
    sea(560, 150, 8, 0.75),
    tower(1000, 350, 74, 0.34), tower(420, 420, 62, 0.36),
    sea(620, 170, 8, 0.85),
    tower(1230, 300, 104, 0.18), tower(150, 380, 92, 0.2), tower(720, 470, 58, 0.22),
    sea(700, 190, 8, 0.92),
    tower(1500, 430, 120, 0.06),
    sea(780, 210, 7, 0.96),
    `<rect y="790" width="${WIDTH}" height="110" fill="url(#cloudfloor)"/>`,
    sea(856, 230, 7, 1),
    birds(land('#5B7C9C'), 800, 290),
  ].join('');
};

/** A sugar palm: a straight trunk under a round head of fans. */
function sugarPalm(brush: Brush, x: number, y: number, size: number, distance: number): string {
  const leaf = brush.land('#4F8A54', distance);
  const dark = brush.land('#3B7348', distance);
  let head = '';
  for (let i = 0; i < 17; i += 1) {
    const angle = (i / 17) * Math.PI * 2;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const tip = (turn: number, far: number) => `${Math.round((cos * Math.cos(turn) - sin * Math.sin(turn)) * far)} ${Math.round((sin * Math.cos(turn) + cos * Math.sin(turn)) * far)}`;
    head += `<path d="M0 0L${tip(-0.17, 40)}L${tip(-0.12, 47)}L${tip(-0.05, 45)}L${tip(0, 52)}L${tip(0.06, 45)}L${tip(0.12, 47)}L${tip(0.18, 39)}Z" fill="${i % 2 ? leaf : dark}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${size})">${path('M-5 0C-3-60-4-110-3-168H4C4-110 5-60 7 0Z', brush.land('#7B6655', distance))}<g transform="translate(0 -182) scale(1 .88)">${head}</g></g>`;
}

/** An open pavilion on posts with a stepped roof, after Khmer wooden halls. */
function pavilion(brush: Brush, x: number, y: number, size: number): string {
  const roof = brush.land('#B8693E');
  const under = brush.land('#8E4C32');
  const gold = brush.land('#E9BE62');
  const wood = brush.land('#7A4F3A');
  const cream = brush.land('#F5E7C8');
  // Each roof sweeps up at its ends and carries a gold edge.
  const tier = (wide: number, top: number, bottom: number) => [
    path(`M${-wide} ${bottom}Q${-wide * 0.74} ${bottom - 10} ${-wide * 0.56} ${top}H${wide * 0.56}Q${wide * 0.74} ${bottom - 10} ${wide} ${bottom}L${wide + 9} ${bottom - 13}L${wide + 3} ${bottom + 5}H${-wide - 3}L${-wide - 9} ${bottom - 13}Z`, roof),
    path(`M${-wide - 3} ${bottom + 5}H${wide + 3}V${bottom}H${-wide - 3}Z`, gold),
  ].join('');
  const post = (at: number) => path(`M${at - 3.5}-62h7V-12h-7Z`, wood) + path(`M${at - 5}-62h10v5h-10Z`, gold);
  return `<g transform="translate(${x} ${y}) scale(${size})">${[
    path('M-104 0H104L96-12H-96Z', brush.land('#B9A78C')), path('M-112 9H112V0H-112Z', brush.land('#9C8A72')),
    path('M-84-60H84V-12H-84Z', under, 0.35),
    [-84, -50, -17, 17, 50, 84].map(post).join(''),
    path('M-84-26H-17V-22H-84ZM17-26H84V-22H17Z', cream),
    tier(108, -88, -62), tier(78, -112, -86),
    // The front gable, with its flame-shaped finials.
    path('M-34-84L0-142L34-84Z', under), path('M-25-86L0-129L25-86Z', gold, 0.8), path('M-13-87L0-112L13-87Z', under),
    path('M-34-84L0-142L34-84L40-90L4-150Q0-172-2-150L-40-90Z', gold),
    path('M-2.5-148Q-1-190 0-204Q1-190 2.5-148Z', gold),
  ].join('')}</g>`;
}

function lotus(brush: Brush, x: number, y: number, size: number, bud = false): string {
  const light = brush.land('#FBD5E2');
  const pink = brush.land('#F1A0BE');
  const deep = brush.land('#DB7BA2');
  const stem = path('M-1.6 0Q-3 16 0 34H3Q1 16 1.6 0Z', brush.land('#4E8A5B'));
  const petal = (turn: number, colour: string, tall = 34) => `<path transform="rotate(${turn})" d="M0 0C-10-${Math.round(tall * 0.4)}-8-${Math.round(tall * 0.8)} 0-${tall}C8-${Math.round(tall * 0.8)} 10-${Math.round(tall * 0.4)} 0 0Z" fill="${colour}"/>`;
  const petals = bud
    ? petal(-9, pink) + petal(9, pink) + petal(0, light, 37)
    : petal(-72, deep, 29) + petal(72, deep, 29) + petal(-50, pink) + petal(50, pink) + petal(-26, light, 36) + petal(26, light, 36) + petal(0, pink, 38) + petal(-13, light, 30) + petal(13, light, 30) + ellipse(0, -5, 6, 4, brush.land('#F6D675'));
  return `<g transform="translate(${x} ${y}) scale(${size})">${stem}${petals}</g>`;
}

const khmerSerenity: Draw = (brush, roll) => {
  const { land } = brush;
  const rice = (points: [number, number][], colour: string, distance: number) => hill(points, land(colour, distance));
  const pads = Array.from({ length: 54 }, () => {
    const down = roll();
    const y = 772 + down * 118;
    const wide = 20 + down * 40;
    const x = roll() * WIDTH;
    return { x, y, wide };
  }).filter(({ x, y }) => !(x > 560 && x < 900 && y < 840)).sort((a, b) => a.y - b.y).map(({ x, y, wide }) => {
    const colour = land(roll() > 0.5 ? '#5FA06A' : '#74B07A');
    return `${ellipse(x, y + 2, wide, wide * 0.28, land('#5A9581'), 0.35)}${path(`M${Math.round(x)} ${Math.round(y)}L${Math.round(x + wide * 0.96)} ${Math.round(y - wide * 0.09)}A${Math.round(wide)} ${Math.round(wide * 0.29)} 0 1 0 ${Math.round(x + wide * 0.8)} ${Math.round(y + wide * 0.17)}Z`, colour)}`;
  }).join('');
  // Rows of young rice between low banks.
  const shoots = (top: number, bottom: number, colour: string) => Array.from({ length: 7 }, (_, row) => {
    const y = top + ((bottom - top) * row) / 6;
    let d = '';
    for (let x = -10 + (row % 2) * 9; x < WIDTH; x += 19 + row * 2) d += `M${x} ${Math.round(y)}l${2 + (row % 3)}-${8 + row}M${x} ${Math.round(y)}l-4-${6 + row}`;
    return `<path d="${d}" stroke="${colour}" stroke-width="1.8" fill="none" opacity=".55"/>`;
  }).join('');
  return [
    farClouds(brush, roll, [[250, 180, 130], [640, 250, 90], [1160, 140, 110], [1450, 240, 120]]),
    // The low, long hills of the plain.
    rolling(roll, 548, 22, 4, land('#8FB3A3', 0.6)),
    rolling(roll, 570, 14, 6, land('#7FA98A', 0.46)),
    mist(500, 100, 0.8),
    [120, 210, 236, 470, 505, 1350, 1392, 1500].map((x, i) => sugarPalm(brush, x, 596, 0.42 + (i % 3) * 0.06, 0.34)).join(''),
    Array.from({ length: 60 }, () => circle(roll() * WIDTH, 588 + roll() * 10, 9 + roll() * 15, land('#5D9670', 0.32))).join(''),
    rice([[-40, 600], [500, 592], [1100, 602], [1640, 592]], '#CFCF72', 0.2),
    rice([[-40, 622], [400, 630], [1000, 618], [1640, 632]], '#A9C468', 0.14),
    `<path d="M-10 624Q800 614 1610 630M-10 652Q700 662 1610 646" stroke="${land('#8A9A58', 0.1)}" stroke-width="3" fill="none" opacity=".7"/>`,
    shoots(642, 704, land('#6E9E45', 0.06)),
    rice([[-40, 706], [420, 716], [900, 704], [1640, 718]], '#7FAE5B', 0.04),
    sugarPalm(brush, 1010, 716, 1.24, 0.08), sugarPalm(brush, 1390, 722, 1.55, 0.05), sugarPalm(brush, 1462, 716, 1.2, 0.08), sugarPalm(brush, 214, 724, 1.4, 0.05),
    pavilion(brush, 1200, 736, 1.18),
    `<path d="M0 752Q420 734 800 748T1600 742V900H0Z" fill="url(#water)"/>`,
    glitter(roll, FOCUS.KHMER_SERENITY.sun, 756, 884, brush.recipe.sun, 60),
    // The pavilion in the water.
    `<g opacity=".2" transform="translate(0 1494) scale(1 -1)">${pavilion(brush, 1200, 736, 1.18)}</g>`,
    pads,
    [[1000, 812, 0.9], [1120, 846, 1.2], [1376, 826, 1.1], [1510, 862, 1.6], [90, 850, 1.5], [240, 812, 1], [420, 868, 1.4], [1262, 880, 1.5]].map(([x, y, s]) => lotus(brush, x, y, s)).join(''),
    [[1066, 800, 0.8], [1450, 816, 1], [330, 838, 1.1], [160, 806, 0.9], [1580, 836, 1.2]].map(([x, y, s]) => lotus(brush, x, y, s, true)).join(''),
    birds(land('#5D6F62'), 560, 330),
  ].join('');
};

const DRAWINGS: Record<SerenityScene, { draw: Draw; seed: number; water: [string, string]; field: [string, string] }> = {
  ALPINE_MEADOW: { draw: alpineMeadow, seed: 4711, water: ['#BFE0EC', '#6FB0C6'], field: ['#A9D69C', '#6DAE7C'] },
  MISTY_FOREST: { draw: mistyForest, seed: 1789, water: ['#B7D8CC', '#5F9C8C'], field: ['#8FBF9C', '#82BAA9'] },
  OCEAN_BREEZE: { draw: oceanBreeze, seed: 2718, water: ['#9ADBE2', '#2F9DB2'], field: ['#A9D69C', '#6DAE7C'] },
  CHERRY_BLOSSOM: { draw: cherryBlossom, seed: 3301, water: ['#D9DDF6', '#9FB4DE'], field: ['#B9D8A6', '#86B98A'] },
  GOLDEN_HORIZON: { draw: goldenHorizon, seed: 6151, water: ['#FFE2B4', '#E6A969'], field: ['#E9BD6A', '#C98F3E'] },
  STARRY_NIGHT: { draw: starryNight, seed: 7919, water: ['#B3B2E2', '#7F86C4'], field: ['#7C86BE', '#5C67A2'] },
  CLOUD_VALLEY: { draw: cloudValley, seed: 5077, water: ['#D6E9F5', '#A9CBE6'], field: ['#CFE3F1', '#A9CBE6'] },
  KHMER_SERENITY: { draw: khmerSerenity, seed: 9241, water: ['#CFE3CF', '#6FA99B'], field: ['#D6D67E', '#8FB65B'] },
};

/** The picture as SVG text. */
export function drawScene(scene: SerenityScene, light: Daylight): string {
  const { draw, seed, water, field } = DRAWINGS[scene];
  const brush = brushFor(scene, light);
  const roll = dice(seed);
  const { recipe } = brush;
  const defs = [
    fade('sky', [brush.sky[0], brush.sky[1], brush.sky[2], brush.haze]),
    // Water takes the sky with it.
    fade('water', [mix(brush.land(water[0]), brush.sky[2], 0.35), brush.land(water[1])]),
    fade('field', [brush.land(field[0], 0.06), brush.land(field[1])]),
    fade('mist', [[brush.haze, 0], [brush.haze, 0.9], [brush.haze, 0]]),
    fade('cloud', [recipe.cloud, mix(recipe.cloud, brush.sky[1], 0.45)]),
    fade('cloudfloor', [[recipe.cloud, 0], [mix(recipe.cloud, brush.sky[1], 0.3), 1]]),
    `<radialGradient id="glow"><stop stop-color="${recipe.sun}" stop-opacity="${light === 'NIGHT' ? 0.34 : 0.8}"/><stop offset=".25" stop-color="${recipe.sun}" stop-opacity="${light === 'NIGHT' ? 0.15 : 0.3}"/><stop offset=".55" stop-color="${recipe.sun}" stop-opacity=".06"/><stop offset="1" stop-color="${recipe.sun}" stop-opacity="0"/></radialGradient>`,
    '<clipPath id="left"><path d="M-40 742C170 742 170 700 380 700C620 700 620 762 860 762V900H-40Z"/></clipPath>',
    FIR,
  ].join('');
  const starry = scene === 'STARRY_NIGHT' ? '' : stars(dice(seed + 7), 150, recipe.stars);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs>${defs}</defs>${sky(brush)}${starry}${sun(brush, FOCUS[scene].sun)}${draw(brush, roll)}</svg>`;
}

/** A soft gradient like the picture, for while it is drawn and for when it cannot be (FR-146-14). */
export function sceneGradient(scene: SerenityScene, light: Daylight): string {
  const brush = brushFor(scene, light);
  const { field } = DRAWINGS[scene];
  return `linear-gradient(180deg, ${brush.sky[0]} 0%, ${brush.sky[1]} 34%, ${brush.haze} 62%, ${brush.land(field[1], 0.25)} 100%)`;
}
