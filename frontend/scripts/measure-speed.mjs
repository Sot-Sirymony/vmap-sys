// V130 (FR-130-01, FR-130-02): measures the daily pages and writes the figures of BRD V130 sections 2.2 and 2.3.
//
// Local, with its own test plan (the backend must run on localhost:8080):
//   VITE_API_BASE_URL=http://localhost:8080/api npm run build
//   npm run measure:speed
// Add --pg-log <file> to count database queries; PostgreSQL must write every statement there
// (log_statement = 'all').
//
// The live site, with a test account that already holds a plan. It only signs in and reads; no plan is made:
//   VMS_EMAIL=... VMS_PASSWORD=... node scripts/measure-speed.mjs --site https://... --api https://.../api
//
// The result goes to speed-report.json and speed-report.md. Nothing of the plan is written there.
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const option = (name) => {
  const at = process.argv.indexOf(name);
  return at > 0 ? process.argv[at + 1] : undefined;
};
const site = option('--site');
const API = (option('--api') ?? 'http://localhost:8080/api').replace(/\/$/, '');
const pgLog = option('--pg-log');
const live = Boolean(site);

if (!live && !['localhost', '127.0.0.1'].includes(new URL(API).hostname)) {
  console.error('A test plan is only made on this machine. For another server give --site and a test account.');
  process.exit(1);
}

/** The pages of BRD V130 section 2.3, and the three timed on the slow phone (2.2). */
const PAGES = ['/today', '/', '/vision-map', '/tasks', '/obstacles', '/partners'];
const PHONE_PAGES = ['/today', '/vision-map', '/tasks'];
/** BRD V130 section 2.1. */
const SIZE = { areas: 5, dreams: 10, goalsPerDream: 3, stepsPerGoal: 4, tasksPerStep: 5, people: 30 };

async function call(token, path, method = 'GET', body) {
  for (;;) {
    const response = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body && JSON.stringify(body),
    });
    if (response.status === 429) {
      await new Promise((done) => { setTimeout(done, 1000 * Number(response.headers.get('Retry-After') ?? 5)); });
      continue;
    }
    if (!response.ok) throw new Error(`${method} ${path} answered ${response.status}: ${await response.text()}`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
}

/** A new account with the test plan. The same plan each time, apart from the dates, which count from today. */
async function makePlan() {
  const account = { email: `speed-${Date.now()}@example.invalid`, password: 'Speed-Harbor-Lamp-42' };
  const { token } = await call(null, '/auth/register', 'POST', { fullName: 'Speed Test', ...account });
  await call(token, '/today-preferences', 'PUT', { hiddenBlocks: [], startOnToday: false });
  let seed = 1;
  const random = (below) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const day = () => new Date(Date.now() + (random(141) - 20) * 86_400_000).toISOString().slice(0, 10);
  const active = { priority: 'MEDIUM', status: 'ACTIVE' };
  const areas = [];
  for (let area = 0; area < SIZE.areas; area++) {
    areas.push((await call(token, '/vision-areas', 'POST', { name: `Area ${area}`, ...active })).id);
  }
  let firstDream;
  for (let dream = 0; dream < SIZE.dreams; dream++) {
    const { id: dreamId } = await call(token, '/dreams', 'POST', {
      visionAreaId: areas[dream % areas.length], title: `Dream ${dream}`, whyImportant: 'Why', successDefinition: 'Done',
      letterRank: 'A', dreamType: 'LONG_TERM', moonshot: false, scheduleMode: 'BOTTOM_UP', ...active,
    });
    firstDream ??= dreamId;
    for (let goal = 0; goal < SIZE.goalsPerDream; goal++) {
      const { id: goalId } = await call(token, '/goals', 'POST', {
        dreamId, title: `Goal ${dream}.${goal}`, priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
      });
      for (let step = 0; step < SIZE.stepsPerGoal; step++) {
        const { id: stepId } = await call(token, '/steps', 'POST', {
          goalId, title: `Step ${dream}.${goal}.${step}`, owner: 'Speed Test', sequenceNumber: step + 1, complex: false,
          priority: 'MEDIUM', targetDate: day(), status: 'NOT_STARTED',
        });
        for (let task = 0; task < SIZE.tasksPerStep; task++) {
          await call(token, '/tasks', 'POST', {
            stepId, title: `Task ${dream}.${goal}.${step}.${task}`, owner: 'Speed Test', priority: 'MEDIUM', dueDate: day(),
            status: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'][random(3)], progressPercent: 0,
          });
        }
        if (step === 0) {
          await call(token, '/obstacles', 'POST', {
            relatedStepId: stepId, title: `Obstacle ${dream}.${goal}`, obstacleType: 'MONEY', severity: 'HIGH', status: 'OPEN',
          });
        }
      }
    }
  }
  for (let person = 0; person < SIZE.people; person++) {
    await call(token, '/partners', 'POST', { name: `Person ${person}`, supportType: 'MENTOR', status: 'AGREED', relatedDreamId: firstDream });
  }
  return account;
}

/** The built app, compressed as in production. */
async function serveBuild() {
  const dist = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
  if (!existsSync(join(dist, 'index.html'))) {
    console.error('No build found. Build first, with VITE_API_BASE_URL set to the local server.');
    process.exit(1);
  }
  const types = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
  };
  const server = createServer((request, response) => {
    const asked = join(dist, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    const file = asked.startsWith(dist + sep) && existsSync(asked) && statSync(asked).isFile() ? asked : join(dist, 'index.html');
    const type = extname(file);
    const packed = !['.png', '.woff2'].includes(type);
    const bytes = readFileSync(file);
    response.writeHead(200, { 'Content-Type': types[type] ?? 'application/octet-stream', ...(packed ? { 'Content-Encoding': 'gzip' } : {}) });
    response.end(packed ? gzipSync(bytes) : bytes);
  });
  // The port the local server's CORS setting allows.
  await new Promise((ready) => { server.listen(5173, ready); });
  return { server, origin: 'http://localhost:5173' };
}

const queries = () => (pgLog ? readFileSync(pgLog, 'utf8').split('LOG:  execute').length - 1 : undefined);
const pause = (milliseconds) => new Promise((done) => { setTimeout(done, milliseconds); });
const middle = (numbers) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

async function signedIn(browser, origin, account, viewport) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.goto(`${origin}/login`);
  await page.locator('input[type=email]').first().fill(account.email);
  await page.locator('input[type=password]').first().fill(account.password);
  await page.keyboard.press('Enter');
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });
  await pause(1500);
  return { context, page };
}

// The first request: on the live site after a quiet hour this shows what a sleeping server or database costs.
const started = Date.now();
await fetch(`${API}/health`);
const firstRequestMs = Date.now() - started;

const served = live ? undefined : await serveBuild();
const origin = site?.replace(/\/$/, '') ?? served.origin;
const account = live ? { email: process.env.VMS_EMAIL, password: process.env.VMS_PASSWORD } : await makePlan();
if (!account.email || !account.password) {
  console.error('Set VMS_EMAIL and VMS_PASSWORD to a test account.');
  process.exit(1);
}
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const report = { date: new Date().toISOString(), site: origin, firstRequestMs, pages: {}, phone: {} };

const computer = await signedIn(browser, origin, account, { width: 1280, height: 800 });
for (const path of PAGES) {
  const calls = [];
  const seen = (response) => {
    if (!response.url().startsWith(API) || response.request().method() !== 'GET') return;
    calls.push(response.body().then((body) => ({
      route: new URL(response.url()).pathname.replace(/\/\d+(?=\/|$)/g, '/{id}'),
      bytes: body.length,
    }), () => ({ route: 'unreadable', bytes: 0 })));
  };
  computer.page.on('response', seen);
  const before = queries();
  await computer.page.goto(origin + path);
  await computer.page.waitForLoadState('networkidle');
  await pause(1000);
  computer.page.off('response', seen);
  const answers = await Promise.all(calls);
  const routes = {};
  for (const { route, bytes } of answers) routes[route] = (routes[route] ?? 0) + bytes;
  report.pages[path] = {
    requests: answers.length,
    dataKB: Math.round(answers.reduce((sum, answer) => sum + answer.bytes, 0) / 1024),
    queries: before === undefined ? undefined : queries() - before,
    largest: Object.entries(routes).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([route, bytes]) => `${route} ${Math.round(bytes / 1024)} KB`),
  };
}
await computer.context.close();

// The slow phone of BRD V130 section 2.1: median of three first loads with an empty browser cache.
for (const path of PHONE_PAGES) {
  const runs = [];
  for (let run = 0; run < 3; run++) {
    const { context, page } = await signedIn(browser, origin, account, { width: 390, height: 844 });
    const device = await context.newCDPSession(page);
    await device.send('Network.enable');
    await device.send('Network.clearBrowserCache');
    await device.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 800_000, uploadThroughput: 375_000 });
    await device.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.__blocked = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.__blocked += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true });
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.__content = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    const start = Date.now();
    await page.goto(origin + path, { timeout: 90_000 });
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    const loadedMs = Date.now() - start - 500;
    await pause(1500);
    runs.push({
      loadedMs,
      ...(await page.evaluate(() => ({
        contentMs: Math.round(window.__content),
        blockedMs: Math.round(window.__blocked),
        appKB: Math.round(performance.getEntriesByType('resource').reduce((sum, e) => sum + e.encodedBodySize, 0) / 1024),
      }))),
    });
    await context.close();
  }
  report.phone[path] = Object.fromEntries(Object.keys(runs[0]).map((key) => [key, middle(runs.map((r) => r[key]))]));
}
// V158 (FR-158-01): typing in a list's search box on the slow processor, median of 5 runs. The network is not slowed.
const TYPED = 'Task 3.1';
const typing = {};
for (const path of ['/tasks', '/steps']) {
  const runs = [];
  for (let run = 0; run < 5; run++) {
    const { context, page } = await signedIn(browser, origin, account, { width: 390, height: 844 });
    const device = await context.newCDPSession(page);
    await device.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(origin + path, { timeout: 90_000 });
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    await pause(2000);
    await page.evaluate(() => {
      window.__events = [];
      window.__blocked = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((e) => window.__events.push(e.duration))).observe({ type: 'event', durationThreshold: 16 });
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.__blocked += Math.max(0, e.duration - 50); })).observe({ type: 'longtask' });
    });
    await page.locator('input[type=search], input[placeholder*="Search" i], input[aria-label*="Search" i]').first().pressSequentially(TYPED, { delay: 250 });
    await pause(1500);
    runs.push(await page.evaluate(() => ({ slowestMs: Math.round(Math.max(0, ...window.__events)), blockedMs: Math.round(window.__blocked) })));
    await context.close();
  }
  typing[path] = { slowestMs: middle(runs.map((r) => r.slowestMs)), blockedMs: middle(runs.map((r) => r.blockedMs)) };
}
report.typing = typing;

// V158 (FR-158-01): the longest pause when moving between pages inside the app, processor slowed, median of 3 runs.
const moves = {};
for (const [device, viewport] of [['phone', { width: 390, height: 844 }], ['computer', { width: 1440, height: 900 }]]) {
  const runs = {};
  for (let run = 0; run < 3; run++) {
    const { context, page } = await signedIn(browser, origin, account, viewport);
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(`${origin}/today`, { timeout: 90_000 });
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    await pause(1500);
    for (const path of ['/vision-map', '/tasks', '/obstacles']) {
      (runs[path] ??= []).push(await page.evaluate(async (to) => {
        let longest = 0;
        const tasks = new PerformanceObserver((list) => list.getEntries().forEach((e) => { longest = Math.max(longest, e.duration); }));
        tasks.observe({ type: 'longtask' });
        const from = performance.now();
        let last = from;
        const changes = new MutationObserver(() => { last = performance.now(); });
        changes.observe(document.body, { subtree: true, childList: true });
        history.pushState({}, '', to);
        dispatchEvent(new PopStateEvent('popstate'));
        await new Promise((done) => {
          const timer = setInterval(() => { if (performance.now() - last > 800) { clearInterval(timer); done(); } }, 100);
        });
        tasks.disconnect();
        changes.disconnect();
        return { settledMs: Math.round(last - from), longestMs: Math.round(longest) };
      }, path));
    }
    await context.close();
  }
  for (const [path, list] of Object.entries(runs)) {
    moves[`${device} ${path}`] = { settledMs: middle(list.map((r) => r.settledMs)), longestMs: middle(list.map((r) => r.longestMs)) };
  }
}
report.moves = moves;

// V158 (FR-158-01): the first visit of Today in Khmer beside English. Last, because the account keeps the language.
const languages = {};
for (const language of ['en', 'km']) {
  const runs = [];
  for (let run = 0; run < 3; run++) {
    const { context, page } = await signedIn(browser, origin, account, { width: 390, height: 844 });
    // The account's language wins over the browser's, so the choice is saved to the account before the timed visit.
    await page.evaluate((chosen) => {
      localStorage.setItem('vms.language', chosen);
      localStorage.setItem('vms.languagePending', '1');
    }, language);
    await page.goto(`${origin}/today`, { timeout: 90_000 });
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    const device = await context.newCDPSession(page);
    await device.send('Network.enable');
    await device.send('Network.clearBrowserCache');
    await device.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 800_000, uploadThroughput: 375_000 });
    await device.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      new PerformanceObserver((list) => list.getEntries().forEach((e) => { window.__content = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(`${origin}/today`, { timeout: 90_000 });
    await page.waitForLoadState('networkidle', { timeout: 90_000 });
    await pause(3500);
    runs.push(await page.evaluate(() => ({
      contentMs: Math.round(window.__content),
      appKB: Math.round(performance.getEntriesByType('resource').reduce((sum, e) => sum + e.encodedBodySize, 0) / 1024),
      // The Khmer texts and font: what the language itself costs (BO-158-3).
      khmerKB: Math.round(performance.getEntriesByType('resource').filter((e) => /km-|khmer/.test(e.name)).reduce((sum, e) => sum + e.encodedBodySize, 0) / 1024),
    })));
    await context.close();
  }
  languages[language] = { contentMs: middle(runs.map((r) => r.contentMs)), appKB: middle(runs.map((r) => r.appKB)), khmerKB: middle(runs.map((r) => r.khmerKB)) };
}
report.languages = languages;

await browser.close();
served?.server.close();

const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.join(' | ')} |`)].join('\n');
const markdown = [
  `# Speed report, ${report.date}`,
  `Site: ${origin}. First request: ${firstRequestMs} ms.`,
  '## Slow phone',
  table(['Page', 'Loading finished ms', 'Largest content ms', 'Blocked ms', 'App files KB'],
    Object.entries(report.phone).map(([path, p]) => [path, p.loadedMs, p.contentMs, p.blockedMs, p.appKB])),
  '## Data a page asks for',
  table(['Page', 'Requests', 'Data KB', 'Queries', 'Largest'],
    Object.entries(report.pages).map(([path, p]) => [path, p.requests, p.dataKB, p.queries ?? '–', p.largest.join('; ')])),
  '## Typing in the search box (processor slowed)',
  table(['Page', 'Slowest response ms', 'Blocked ms'], Object.entries(typing).map(([path, p]) => [path, p.slowestMs, p.blockedMs])),
  '## Moving between pages (processor slowed)',
  table(['Move', 'Settled ms', 'Longest pause ms'], Object.entries(moves).map(([move, p]) => [move, p.settledMs, p.longestMs])),
  '## Today, first visit by language',
  table(['Language', 'Largest content ms', 'App files KB', 'Khmer text and font KB'], Object.entries(languages).map(([name, p]) => [name, p.contentMs, p.appKB, p.khmerKB])),
].join('\n\n');
writeFileSync('speed-report.json', JSON.stringify(report, null, 2));
writeFileSync('speed-report.md', `${markdown}\n`);
console.log(markdown);
