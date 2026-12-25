import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * BRD 26 D-26-2 / IS-NFR-02 / ISC-04 — no component sets a radius, shadow,
 * surface, blur or border colour of its own. They use the --style-* tokens or
 * the shared surface() helper, so every surface follows the interface style.
 *
 * Scans src/components and src/pages (tests excluded). Allowed:
 *   - token references (`var(--…)`), `0`, `none`, `inherit`, `50%` (circles)
 *   - radii of 4px or less: texture, not shape (swatches, heat cells, ticks)
 *   - shadows that are 1px rings drawn from a variable (`0 0 0 1px var(--…)`)
 */
const ROOTS = ['src/components', 'src/pages'].map((dir) => resolve(process.cwd(), dir));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const FILES = ROOTS.flatMap(sourceFiles).map((path) => ({ path: relative(process.cwd(), path), text: readFileSync(path, 'utf8') }));

type Rule = { name: string; pattern: RegExp; allowed?: (value: string) => boolean };

const tinyRadius = (value: string) => /^'[0-4](\.\d+)?px'$/.test(value) || value === "'50%'" || value === "'inherit'" || value === '0' || value === "'0'";

const RULES: Rule[] = [
  {
    // MUI multiplies a number by the theme's base radius, so `borderRadius: 2`
    // means 8px in one style and 24px in another.
    name: 'numeric MUI borderRadius',
    pattern: /borderRadius:\s*([0-9.]+)\b(?!px)/g,
    allowed: (value) => value === '0',
  },
  {
    name: 'literal borderRadius',
    pattern: /borderRadius:\s*('[^']*'|`[^`]*`)/g,
    allowed: (value) => value.includes('var(--') || tinyRadius(value) || value.includes('${'),
  },
  {
    name: 'literal or numeric boxShadow',
    pattern: /boxShadow:\s*('[^']*'|`[^`]*`|\d+)/g,
    allowed: (value) => /^'(none|0 0 0 \d+px var\(--[a-z0-9-]+\)|var\(--[^']*)'$/.test(value) || (value.includes('var(--') && !/rgba?\(|#[0-9a-f]{3,8}/i.test(value)),
  },
  {
    name: 'literal backdropFilter',
    pattern: /(?:backdropFilter|WebkitBackdropFilter):\s*('[^']*'|`[^`]*`)/g,
    allowed: (value) => value === "'none'" || value.startsWith("'var(--"),
  },
  {
    // The surface colours belong to the style tokens (--style-card-bg,
    // --style-floating-bg, --style-inset-bg) or the surface() helper.
    name: 'own surface colour',
    pattern: /(?:bgcolor|backgroundColor|background):\s*'(background\.paper|var\(--card\)|var\(--surface\)|var\(--surface-raised\)|var\(--popover\))'/g,
  },
  {
    name: 'literal border colour',
    pattern: /border(?:Color|Top|Bottom|Left|Right)?:\s*'[^']*(?:rgba?\(|#[0-9a-f]{3,8}\b)[^']*'/gi,
  },
];

function offenders(rule: Rule, files = FILES): string[] {
  const found: string[] = [];
  for (const file of files) {
    const lines = file.text.split('\n');
    lines.forEach((line, index) => {
      for (const match of line.matchAll(rule.pattern)) {
        const value = match[1] ?? match[0];
        if (!rule.allowed || !rule.allowed(value)) {
          found.push(`${file.path}:${index + 1}: ${match[0]}`);
        }
      }
    });
  }
  return found;
}

describe('no hard-coded style values in components (D-26-2)', () => {
  for (const rule of RULES) {
    it(`has no ${rule.name}`, () => {
      const found = offenders(rule);
      expect(found, `${rule.name}:\n${found.join('\n')}`).toEqual([]);
    });
  }

  it('fails when a literal radius, shadow or surface is added (ISC-04)', () => {
    const planted = [{ path: 'planted.tsx', text: "sx={{ borderRadius: 2, boxShadow: '0 2px 4px rgba(0,0,0,.2)', bgcolor: 'background.paper', borderRadius: '12px' }}" }];
    const hits = RULES.flatMap((rule) => offenders(rule, planted));
    expect(hits.length).toBeGreaterThanOrEqual(4);
  });
});

/** D-26-4 / ISC-05 — glass is only placed on the floating layers of §5. */
describe('glass placement (D-26-3, D-26-4)', () => {
  const blurUsers = FILES.filter((file) => file.text.includes("'var(--style-blur)'") || file.text.includes("surface('floating'"));

  it('uses the floating material only in the layers §5 allows', () => {
    const allowed = new Set([
      'src/components/layout/Header.tsx',
      'src/components/layout/Sidebar.tsx',
      'src/components/common/InterfaceStylePicker.tsx',
      'src/components/dashboard/OverallProgress.tsx',
    ]);
    expect(blurUsers.map((file) => file.path).filter((path) => !allowed.has(path))).toEqual([]);
  });

  it('no longer gives kanban columns, metric cards or empty states the glass treatment', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    expect(css).not.toMatch(/data-style="(?:glass|liquidGlass)"[^{]*\.(?:kanban-column|metric-card|empty-state|auth-card)/);
  });
});

/**
 * V77.1 (FR-77.1-22, FR-77.1-23, BR-77.1-03): text and icon sizes come from
 * tokens only — the seven --font-* sizes and ICON_SIZE — and each concept of
 * the method has one icon, from concept-icons.tsx.
 */
const ICON_IMPORT = /import \{([^}]*)\} from '(?:lucide-react|[./]*(?:components\/)?(?:common\/)?concept-icons)';/g;

function iconNames(text: string): Set<string> {
  const names = new Set<string>();
  for (const match of text.matchAll(ICON_IMPORT)) {
    for (const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop()?.replace(/^type\s+/, '');
      if (name && !part.trim().startsWith('type ')) names.add(name);
    }
  }
  return names;
}

function fontSizeOffenders(files: { path: string; text: string }[]): string[] {
  const found: string[] = [];
  for (const file of files) {
    // Recharts' SVG tick labels need a number; that one file is the exception.
    if (file.path.endsWith('charts/chartTheme.tsx')) continue;
    file.text.split('\n').forEach((line, index) => {
      for (const match of line.matchAll(/fontSize:\s*('[^']*'|`[^`]*`|[0-9.]+)/g)) {
        const value = match[1];
        // Allowed: a token, inherit, or em (relative to its own text, e.g. a % sign).
        if (value.includes('var(--') || value === "'inherit'" || /^'[0-9.]+em'$/.test(value)) continue;
        found.push(`${file.path}:${index + 1}: ${match[0]}`);
      }
    });
  }
  return found;
}

function iconSizeOffenders(files: { path: string; text: string }[]): string[] {
  const found: string[] = [];
  for (const file of files) {
    const names = iconNames(file.text);
    file.text.split('\n').forEach((line, index) => {
      for (const match of line.matchAll(/<([A-Za-z][\w.]*)\b[^<>]*?\bsize=\{(\d+)\}/g)) {
        const tag = match[1];
        if (names.has(tag) || /(?:^|\.)(?:icon|Icon)$/.test(tag) || /Icon$/.test(tag)) {
          found.push(`${file.path}:${index + 1}: <${tag} size={${match[2]}}>`);
        }
      }
    });
  }
  return found;
}

/** D-77.1-3: lucide icons that stood for a concept, now drawn once in concept-icons.tsx. */
const REPLACED_CONCEPT_ICONS = ['Target', 'MoonStar', 'Footprints', 'Compass', 'TrafficCone', 'OctagonAlert', 'LifeBuoy', 'Handshake', 'Bot', 'CalendarCheck', 'CheckSquare', 'LayoutDashboard', 'Network'];

function conceptIconOffenders(files: { path: string; text: string }[]): string[] {
  const found: string[] = [];
  for (const file of files) {
    for (const match of file.text.matchAll(/import \{([^}]*)\} from 'lucide-react';/g)) {
      for (const part of match[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0];
        if (REPLACED_CONCEPT_ICONS.includes(name)) found.push(`${file.path}: imports ${name} from lucide-react`);
      }
    }
  }
  return found;
}

describe('type and icon sizes come from tokens (V77.1)', () => {
  it('has no literal font size in components', () => {
    const found = fontSizeOffenders(FILES);
    expect(found, `literal fontSize:\n${found.join('\n')}`).toEqual([]);
  });

  it('has no font size in global.css outside the type tokens and the Text size setting', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const found = css.split('\n').map((line, index) => ({ line, index }))
      .filter(({ line }) => /^\s*font-size:(?!\s*var\(--)/.test(line))
      .filter(({ index, line }) => !(/^\s*font-size:\s*1[47]\.5px;/.test(line) && css.split('\n').slice(Math.max(0, index - 3), index).join('\n').includes('data-fontsize')))
      .map(({ line, index }) => `global.css:${index + 1}: ${line.trim()}`);
    expect(found).toEqual([]);
  });

  it('never sets text under 12px in the type tokens', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    for (const match of css.matchAll(/--font-[a-z-]+:\s*(?:max\()?([0-9.]+)rem/g)) {
      expect(Number(match[1]) * 16).toBeGreaterThanOrEqual(12);
    }
  });

  it('sizes every icon with ICON_SIZE', () => {
    const found = iconSizeOffenders(FILES);
    expect(found, `literal icon size:\n${found.join('\n')}`).toEqual([]);
  });

  it('uses the concept icon, not a lucide stand-in, for each idea of the method', () => {
    const found = conceptIconOffenders(FILES);
    expect(found, found.join('\n')).toEqual([]);
  });

  it('fails when a literal font size, icon size or replaced icon is added (AC-77.1-10)', () => {
    const planted = [{
      path: 'planted.tsx',
      text: "import { Target } from 'lucide-react';\nconst a = <Box sx={{ fontSize: 11 }} />;\nconst b = <Target size={15} />;",
    }];
    expect(fontSizeOffenders(planted)).toHaveLength(1);
    expect(iconSizeOffenders(planted)).toHaveLength(1);
    expect(conceptIconOffenders(planted)).toHaveLength(1);
  });
});

/** BRD 105 (FR-105-09, FR-105-12): no coloured stripe at the side, and no capitals by style. */
function stripeOffenders(files: { path: string; text: string }[]): string[] {
  return files.flatMap((file) => [...file.text.matchAll(/border(?:Left|InlineStart)(?:Width|Color)?:\s*(?:[2-9]|'[^']*(?:[2-9]px|var\(--style-nav-bar\)|\.main)[^']*'|`[^`]*`)|left: 0, top: 0, bottom: 0, width: \d/g)]
    .map((match) => `${file.path}: ${match[0]}`));
}

/** Neutral rules that are not stripes: the Today marker of the Timeline is a line on a time axis. */
const AXIS_LINES = /\.vm-timeline/;

function cssStripeOffenders(css: string): string[] {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...bare.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector, body]) => {
    if (AXIS_LINES.test(selector)) return [];
    return [...body.matchAll(/border-(?:left|inline-start): [2-9]px solid (?!var\(--border\))[^;]+|box-shadow: inset [2-9]px 0 [^;]+/g)]
      .map((match) => `${selector.trim()}: ${match[0]}`);
  });
}

const CAPITALS = /textTransform:\s*'(?:uppercase|capitalize)'|text-transform:\s*(?:uppercase|capitalize)|className="[^"]*\buppercase\b/g;

describe('one look (V105)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

  it('draws no stripe at the side of a card, box or message', () => {
    const found = [...stripeOffenders(FILES), ...cssStripeOffenders(css)];
    expect(found, found.join('\n')).toEqual([]);
  });

  it('writes no word in capitals by style', () => {
    const found = [...FILES, { path: 'global.css', text: css }].flatMap((file) => [...file.text.matchAll(CAPITALS)].map((match) => `${file.path}: ${match[0]}`));
    expect(found, found.join('\n')).toEqual([]);
  });

  it('fails when a stripe or capitals are added', () => {
    expect(stripeOffenders([{ path: 'p.tsx', text: "sx={{ borderLeft: 3, borderColor: 'divider' }} sx={{ borderLeft: '4px solid var(--primary)' }}" }])).toHaveLength(2);
    expect(cssStripeOffenders('.toast { border-left: 3px solid var(--st-done); }')).toHaveLength(1);
    expect('text-transform: uppercase'.match(CAPITALS)).toHaveLength(1);
  });
});
