// V159 (FR-159-01): measures the read calls of the API and writes the figures of BRD V159 sections 2.3 and 2.4.
//
// Local only: it makes a test account with the test plan. The backend must run on localhost:8080 with the local
// profile (so /v3/api-docs answers).
//   npm run measure:api
// Add --pg-log <file> to count statements; PostgreSQL must write every statement there (log_statement = 'all').
// Add --redis-flush <command> (for example "redis-cli flushall") to measure with the cache empty and full.
// Without --pg-log the server is quieter, so measure the load figures without it.
//
// The result goes to api-speed-report.md. Nothing of the plan is written there.
import { execSync } from 'node:child_process';
import { closeSync, openSync, readSync, statSync, writeFileSync } from 'node:fs';
import { call, makePlan } from './test-plan.mjs';

const option = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const ORIGIN = 'http://localhost:8080';
const API = `${ORIGIN}/api`;
const pgLog = option('--pg-log');
const flush = option('--redis-flush');
const pause = (milliseconds) => new Promise((done) => { setTimeout(done, milliseconds); });
const middle = (numbers) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

const account = await makePlan(API);
const { token } = await call(API, null, '/auth/login', 'POST', account);
const headers = { Authorization: `Bearer ${token}` };
const get = (path) => fetch(ORIGIN + path, { headers, redirect: 'manual' });

/** Statements PostgreSQL has run since the log was this long, ends of transactions included. */
function statementsSince(from) {
  const size = statSync(pgLog).size - from;
  const bytes = Buffer.alloc(size);
  const file = openSync(pgLog);
  readSync(file, bytes, 0, size, from);
  closeSync(file);
  return (bytes.toString().match(/LOG: {2}execute/g) ?? []).length;
}

async function once(path) {
  const from = pgLog ? statSync(pgLog).size : 0;
  const started = performance.now();
  const response = await get(path);
  const body = await response.arrayBuffer();
  const ms = performance.now() - started;
  if (pgLog) await pause(60);
  return { status: response.status, ms, bytes: body.byteLength, statements: pgLog ? statementsSince(from) : undefined };
}

const today = new Date().toISOString().slice(0, 10);
const spec = await (await get('/v3/api-docs')).json();
const paths = Object.entries(spec.paths)
  .filter(([path, methods]) => methods.get && path.startsWith('/api/v1/') && !path.includes('{')
    && !(methods.get.parameters ?? []).some((parameter) => parameter.required && parameter.in === 'query'))
  .map(([path]) => path)
  .concat(`/api/v1/daily-plan?date=${today}&compact=true`, '/api/v1/tasks?page=0&size=200');

for (const path of paths) await (await get(path)).arrayBuffer(); // warm up

const calls = [];
for (const path of paths) {
  const empty = [];
  const full = [];
  for (let run = 0; run < 5; run++) {
    if (flush) execSync(flush, { stdio: 'ignore' });
    empty.push(await once(path));
    full.push(await once(path));
  }
  if (empty[0].status !== 200) continue;
  calls.push({
    path,
    kb: Math.round(empty[0].bytes / 1024),
    statements: pgLog ? `${empty[4].statements} / ${full[4].statements}` : '-',
    emptyMs: Math.round(middle(empty.map((each) => each.ms))),
    fullMs: Math.round(middle(full.map((each) => each.ms))),
  });
}
calls.sort((a, b) => b.emptyMs - a.emptyMs);

const COMMON = [`/api/v1/daily-plan?date=${today}&compact=true`, '/api/v1/growth/dashboard', '/api/v1/nav/attention',
  '/api/v1/tasks?page=0&size=200', '/api/v1/steps', '/api/v1/goals', '/api/v1/dreams', '/api/v1/page-start',
  '/api/v1/plan-status', '/api/v1/preferences/appearance'];
const load = [];
for (const users of [1, 5, 10, 25, 50]) {
  const times = [];
  let errors = 0;
  const started = Date.now();
  await Promise.all(Array.from({ length: users }, async (_, user) => {
    for (let next = user; Date.now() < started + 20_000; next++) {
      const result = await loadOnce(COMMON[next % COMMON.length]);
      if (result.ok) times.push(result.ms);
      else errors++;
    }
  }));
  times.sort((a, b) => a - b);
  load.push({ users, perSecond: Math.round(times.length / ((Date.now() - started) / 1000)),
    p95: Math.round(times[Math.floor(times.length * 0.95)] ?? 0), errors });
}

async function loadOnce(path) {
  const started = performance.now();
  const response = await get(path);
  await response.arrayBuffer();
  return { ok: response.ok, ms: performance.now() - started };
}

writeFileSync('api-speed-report.md', [
  `# API speed, ${new Date().toISOString()}`,
  '',
  '| Call | KB | Statements, cache empty / full | ms, empty | ms, full |',
  '|---|---|---|---|---|',
  ...calls.map((each) => `| \`${each.path}\` | ${each.kb} | ${each.statements} | ${each.emptyMs} | ${each.fullMs} |`),
  '',
  '| Users | Answers per second | 95 of 100 within | Errors |',
  '|---|---|---|---|',
  ...load.map((each) => `| ${each.users} | ${each.perSecond} | ${each.p95} ms | ${each.errors} |`),
  '',
].join('\n'));
console.log('Written to api-speed-report.md');
