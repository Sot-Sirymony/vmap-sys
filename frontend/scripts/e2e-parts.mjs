// Shares the browser test files out so that every part takes about as long.
//
//   node scripts/e2e-parts.mjs 3 8              prints the files of part 3 of 8
//   node scripts/e2e-parts.mjs --update r.json  renews e2e/times.json from a Playwright JSON report
//
// The files are read from e2e/ each time, so a new test file is always in
// exactly one part. Until its time is known it counts as an average file.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../e2e');
const timesFile = path.join(folder, 'times.json');

/** The longest files first, each to the part with the least work so far. */
export function shareOut(files, times, count) {
  const known = files.map((file) => times[file]).filter((time) => time !== undefined);
  const average = known.length ? known.reduce((sum, time) => sum + time, 0) / known.length : 1;
  const parts = Array.from({ length: count }, () => ({ seconds: 0, files: [] }));
  const work = files.map((file) => ({ file, seconds: times[file] ?? average }));
  work.sort((a, b) => b.seconds - a.seconds || a.file.localeCompare(b.file));
  for (const { file, seconds } of work) {
    const part = parts.reduce((least, next) => (next.seconds < least.seconds ? next : least));
    part.files.push(file);
    part.seconds += seconds;
  }
  return parts;
}

/** Seconds per file: every try of every test, as the runner waits for them all. */
export function secondsPerFile(report) {
  const times = {};
  const add = (suite) => {
    for (const spec of suite.specs ?? []) {
      const file = path.basename(spec.file);
      for (const result of spec.tests.flatMap((test) => test.results)) times[file] = (times[file] ?? 0) + result.duration / 1000;
    }
    (suite.suites ?? []).forEach(add);
  };
  report.suites.forEach(add);
  return Object.fromEntries(Object.entries(times).sort().map(([file, seconds]) => [file, Math.max(1, Math.round(seconds))]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [first, second] = process.argv.slice(2);
  if (first === '--update') {
    writeFileSync(timesFile, `${JSON.stringify(secondsPerFile(JSON.parse(readFileSync(second, 'utf-8'))), null, 2)}\n`);
  } else {
    const [part, count] = [Number(first), Number(second)];
    if (!Number.isInteger(part) || !Number.isInteger(count) || part < 1 || part > count) throw new Error('Use: e2e-parts.mjs <part> <count>');
    const files = readdirSync(folder).filter((file) => file.endsWith('.e2e.ts')).sort();
    console.log(shareOut(files, JSON.parse(readFileSync(timesFile, 'utf-8')), count)[part - 1].files.map((file) => `e2e/${file}`).join('\n'));
  }
}
