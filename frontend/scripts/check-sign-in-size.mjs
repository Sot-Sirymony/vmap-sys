// V100 (NFR-100-01): opens the built sign-in page in Chrome, in English and as
// a first visit, and fails when it downloads more than 350 KB. Everything the
// app itself serves counts, compressed as in production: the page, scripts,
// styles, fonts and icons. Answers of the API do not.
// Usage, after `npm run build`: node scripts/check-sign-in-size.mjs [--slow]
// --slow also reports how long the page takes on the slow connection of BRD
// V100 section 2.2 (1.6 Mbit/s, 300 ms delay); for information, never a failure.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const LIMIT = 350_000;
const DIST = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};
/** Already compressed by their own format. */
const PACKED = new Set(['.png', '.woff2']);

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('No build found. Run "npm run build" first.');
  process.exit(1);
}

const server = createServer((request, response) => {
  const asked = join(DIST, decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
  const file = asked.startsWith(DIST + sep) && existsSync(asked) && statSync(asked).isFile() ? asked : join(DIST, 'index.html');
  const type = extname(file);
  const bytes = readFileSync(file);
  response.writeHead(200, { 'Content-Type': TYPES[type] ?? 'application/octet-stream', ...(PACKED.has(type) ? {} : { 'Content-Encoding': 'gzip' }) });
  response.end(PACKED.has(type) ? bytes : gzipSync(bytes));
});
await new Promise((ready) => { server.listen(0, '127.0.0.1', ready); });
const origin = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: 'chrome' });

async function visit(slow) {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  const network = await context.newCDPSession(page);
  await network.send('Network.enable');
  if (slow) {
    await network.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  }
  const addresses = new Map();
  const files = [];
  network.on('Network.responseReceived', ({ requestId, response }) => addresses.set(requestId, response.url));
  network.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    const address = addresses.get(requestId) ?? '';
    if (address.startsWith(origin)) files.push({ name: new URL(address).pathname, size: encodedDataLength });
  });
  const start = Date.now();
  await page.goto(`${origin}/login`, { waitUntil: 'commit' });
  await page.locator('button[type=submit]').first().waitFor();
  const ready = Date.now() - start;
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await context.close();
  return { files: files.sort((a, b) => b.size - a.size), ready };
}

try {
  const { files } = await visit(false);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  for (const { name, size } of files.slice(0, 10)) console.log(`${(size / 1000).toFixed(1).padStart(8)} KB  ${name}`);
  console.log(`${(total / 1000).toFixed(1).padStart(8)} KB  in ${files.length} files; the limit is ${LIMIT / 1000} KB`);
  if (process.argv.includes('--slow')) {
    console.log(`Ready after ${(await visit(true)).ready} ms on the slow connection`);
  }
  if (total > LIMIT) {
    console.error('The sign-in page downloads too much. Load what it does not need with lazyPart() or import().');
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
