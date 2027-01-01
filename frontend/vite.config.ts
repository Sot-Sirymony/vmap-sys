import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin, Rolldown } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { khmerParts } from './khmerParts';

const { version } = JSON.parse(
  readFileSync(path.resolve(__dirname, './package.json'), 'utf-8'),
) as { version: string };

// Exposed to the app as import.meta.env.VITE_APP_VERSION. Set here rather than
// via `define` because define is only statically replaced at build time, so a
// bare global would be undefined in dev.
process.env.VITE_APP_VERSION = version;

/** The chunk of src/start.tsx and every chunk it needs to run. */
function startFiles(bundle: Rolldown.OutputBundle): string[] {
  const start = Object.values(bundle).find((file) => file.type === 'chunk' && file.moduleIds.some((id) => id.endsWith('/src/start.tsx')));
  const files = new Set<string>();
  const add = (name: string) => {
    const file = bundle[name];
    if (file?.type !== 'chunk' || files.has(name)) return;
    files.add(name);
    file.imports.forEach(add);
  };
  if (start) add(start.fileName);
  // The first file is already named by its own script tag.
  return [...files].filter((name) => !(bundle[name] as Rolldown.OutputChunk).isEntry);
}

/** The files of ours a start needs, by its entry: each is asked for once, however many modules use it. */
const needed = new Map<string, Set<string>>();

/** Every module that `entry` imports, directly or through another one. What it loads later with import() is not one of them. */
function neededBy(entry: string, modules: Pick<Rolldown.PluginContext, 'getModuleInfo'>): Set<string> {
  const known = needed.get(entry);
  if (known) return known;
  const found = new Set<string>();
  const waiting = [path.resolve(__dirname, entry).replaceAll('\\', '/')];
  for (let id = waiting.pop(); id; id = waiting.pop()) {
    if (found.has(id)) continue;
    found.add(id);
    waiting.push(...(modules.getModuleInfo(id)?.importedIds ?? []));
  }
  needed.set(entry, found);
  return found;
}

/**
 * V100 (FR-100-08): names each build after its files and writes that name into
 * index.html and /version.json. An open tab compares the two to notice a new
 * release. A build that changes no file keeps its name.
 */
function buildName(): Plugin {
  let build = '';
  return {
    name: 'vms-build-name',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const files = Object.keys(bundle ?? {}).filter((name) => name.startsWith('assets/')).sort();
        build = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12);
        return [
          { tag: 'meta', attrs: { name: 'vms-build', content: build }, injectTo: 'head' },
          // V100 (NFR-100-02): the first file asks for the app only once it runs. Named here, both arrive together.
          ...startFiles(bundle ?? {}).map((file) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `/${file}` }, injectTo: 'head' as const })),
        ];
      },
    },
    writeBundle: {
      order: 'post',
      handler({ dir }) {
        writeFileSync(path.join(dir ?? 'dist', 'version.json'), `${JSON.stringify({ version, build })}\n`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), khmerParts(path.resolve(__dirname, 'src')), buildName()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Three chunks of libraries, whose files change on our own release
          // cadence. The first group that matches takes a module, and with it
          // everything it needs that no group has taken yet.
          //
          // vendor: React, the router, Emotion and MUI's styling engine, which
          // every page needs.
          //
          // ui: the MUI parts that many pages share (buttons, layout, fields).
          // The rest of MUI is left to the pages that use it, so the sign-in
          // page does not load it: with all of MUI in vendor the page stood at
          // its 350 KB limit (NFR-100-01). A lower minShareCount puts more into
          // this chunk and onto the sign-in page; a much higher one splits it
          // into more files, which is slower on a slow connection
          // (`node scripts/check-sign-in-size.mjs --slow` shows both).
          // Chunks that use each other in a circle fail with "Cannot access 'X'
          // before initialization": after a change here, open the built app.
          //
          // charts: Recharts and the d3 packages under it, only on pages with
          // a chart. V100 (FR-100-15): vendor goes first. Before, the charts
          // chunk took React along, so the sign-in page had to load it.
          //
          // Ours. Left to itself, Rolldown gives every small shared module a file,
          // and a page loads 150 to 230 of them.
          //
          // first: what src/main.tsx needs, before the texts of the language.
          // app: what the sign-in page needs too. frame: the menu and top bar,
          // for everyone signed in. shared: what ten or more pages or windows
          // use; a lower number loads more that a page does not need.
          //
          // Everything else is left to Rolldown and the lazy routes of App.tsx.
          groups: [
            { name: 'vendor', priority: 3, test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-is|clsx|use-sync-external-store|@emotion)[\\/]|[\\/]node_modules[\\/]@mui[\\/](system|styled-engine|utils|private-theming)[\\/]/ },
            { name: 'ui', priority: 2, minShareCount: 70, test: /[\\/]node_modules[\\/]@mui[\\/]/ },
            { debugName: 'first', priority: 6, name: (id, context) => (neededBy('src/main.tsx', context).has(id) ? 'first' : null) },
            { debugName: 'app', priority: 1, name: (id, context) => (neededBy('src/start.tsx', context).has(id) ? 'app' : null) },
            { debugName: 'frame', priority: 1, name: (id, context) => (neededBy('src/components/layout/AppFrame.tsx', context).has(id) ? 'frame' : null) },
            { name: 'charts', priority: 1, test: /[\\/]node_modules[\\/](recharts|victory-vendor|d3-[a-z-]+)[\\/]/ },
            { name: 'shared', minShareCount: 10 },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // `npm run test:coverage` writes coverage/lcov.info for SonarQube Cloud.
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      // BRD 12 COV-FR-04: only these are left out, each for the reason given.
      // Anything else needs the engineering lead's approval, recorded in the BRD.
      exclude: [
        'src/**/*.test.{ts,tsx}', // the tests themselves
        'src/test/**', // test set-up and shared test helpers
        'src/**/*.d.ts', // type declarations: no code runs
        'src/types/**', // type-only files: no code runs
        'src/main.tsx', // entry file: mounts the app into the page, run by the browser only
      ],
      // BRD 12 COV-FR-02, COV-FR-05: CI fails below these. They start just under
      // the measured level and are raised at the end of each phase, never lowered
      // without the product owner's approval.
      // Phase 1 (7 Nov 2026) measured lines 41.5%, statements 41.5%, branches
      // 40.5%, functions 36.4%. Phase 2 (7 Nov 2026) measured lines 53.3%,
      // statements 53.0%, branches 49.5%, functions 50.5%. Phase 3 (7 Nov 2026)
      // measured lines 69.7%, statements 68.9%, branches 64.1%, functions 64.3%.
      // Phase 4 (7 Nov 2026) measured lines 82.0%, statements 80.9%, branches
      // 75.0%, functions 74.5%. Phase 5 (7 Nov 2026) measured lines 85.4%,
      // statements 84.2%, branches 78.3%, functions 78.2%.
      // CI runs the tests in parallel parts (--shard), each covering only some of
      // the code. VITEST_SHARD_PART=1 skips the check in a part; the merge of all
      // parts (vitest --merge-reports --coverage) runs without it and applies
      // these thresholds to the whole, so the gate is exactly as strict.
      thresholds: process.env.VITEST_SHARD_PART === '1' ? undefined : {
        lines: 85,
        statements: 84,
        branches: 78,
        functions: 78,
      },
    },
  },
});
