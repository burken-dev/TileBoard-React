import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import console from 'node:console';
import process from 'node:process';

// gzip budgets (bytes) = measured baseline 2026-12-21 x 1.10, rounded up.
// Baseline: mainJs 135080, totalJs 462968, css 60637. Raise only with a recorded reason.
const BUDGETS = { mainJs: 148588, totalJs: 509265, css: 66701 };

const dir = 'dist/assets';
const totals = { mainJs: 0, totalJs: 0, css: 0 };
let foundMainJs = false;
for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith('.js') && !file.endsWith('.css')) continue;
  const gz = gzipSync(readFileSync(join(dir, file))).length;
  if (file.endsWith('.css')) {
    totals.css += gz;
  } else {
    totals.totalJs += gz;
    if (/^index-.*\.js$/.test(file)) {
      foundMainJs = true;
      totals.mainJs += gz;
    }
  }
}

let failed = false;
if (!foundMainJs) {
  console.error(`mainJs: no entry chunk matching /^index-.*\\.js$/ found in ${dir}`);
  failed = true;
}
for (const kind of ['mainJs', 'totalJs', 'css']) {
  const over = totals[kind] - BUDGETS[kind];
  if (over > 0) {
    console.error(`${kind}: ${totals[kind]} bytes gzip exceeds budget ${BUDGETS[kind]} by ${over}`);
    failed = true;
  } else {
    console.log(`${kind}: ${totals[kind]} bytes gzip (budget ${BUDGETS[kind]})`);
  }
}
process.exit(failed ? 1 : 0);
