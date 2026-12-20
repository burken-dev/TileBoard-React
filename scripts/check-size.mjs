import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';

// gzip budgets (bytes) = measured baseline 2026-12-20 x 1.10, rounded up.
// Baseline: JS 450077, CSS 60622. Raise only with a recorded reason.
const BUDGETS = { js: 495085, css: 66685 };

const dir = 'dist/assets';
const totals = { js: 0, css: 0 };
for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith('.js') && !file.endsWith('.css')) continue;
  const gz = gzipSync(readFileSync(join(dir, file))).length;
  totals[file.endsWith('.js') ? 'js' : 'css'] += gz;
}

let failed = false;
for (const kind of ['js', 'css']) {
  const over = totals[kind] - BUDGETS[kind];
  if (over > 0) {
    console.error(`${kind}: ${totals[kind]} bytes gzip exceeds budget ${BUDGETS[kind]} by ${over}`);
    failed = true;
  } else {
    console.log(`${kind}: ${totals[kind]} bytes gzip (budget ${BUDGETS[kind]})`);
  }
}
process.exit(failed ? 1 : 0);
