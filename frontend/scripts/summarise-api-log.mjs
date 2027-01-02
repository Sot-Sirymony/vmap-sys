// V159 (FR-159-02): how often each route is called and how long it takes, from the server log. The server already
// writes "API GET /api/v1/tasks 200 18ms" (SLOW API over one second) with the route pattern only (FR-130-03), so
// the result holds no id, name or text.
//
//   node scripts/summarise-api-log.mjs render.log [more.log ...] > api-times.md
import { readFileSync } from 'node:fs';

const LINE = /\b(?:SLOW )?API (GET|HEAD|POST|PUT|PATCH|DELETE) (\S+) (\d{3}) (\d+)ms\b/g;

export function summarise(text) {
  const routes = new Map();
  for (const [, method, route, status, ms] of text.matchAll(LINE)) {
    const key = `${method} ${route}`;
    const seen = routes.get(key) ?? { times: [], failed: 0 };
    seen.times.push(Number(ms));
    if (Number(status) >= 500) seen.failed++;
    routes.set(key, seen);
  }
  return [...routes].map(([route, { times, failed }]) => {
    times.sort((a, b) => a - b);
    const at = (part) => times[Math.min(times.length - 1, Math.ceil(times.length * part) - 1)];
    return { route, calls: times.length, typical: at(0.5), p95: at(0.95), slowest: times[times.length - 1], failed };
  }).sort((a, b) => b.calls - a.calls);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Give one or more server log files.');
    process.exit(1);
  }
  const rows = summarise(files.map((file) => readFileSync(file, 'utf8')).join('\n'));
  console.log([
    '| Route | Calls | Typical ms | 95 of 100 within ms | Slowest ms | Server errors |',
    '|---|---|---|---|---|---|',
    ...rows.map((row) => `| ${row.route} | ${row.calls} | ${row.typical} | ${row.p95} | ${row.slowest} | ${row.failed} |`),
  ].join('\n'));
}
