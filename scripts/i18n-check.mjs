// Fails when Slovak text is found outside the Slovak dictionary: every
// user-facing string belongs in src/lib/i18n/<lang>/ (and the Slovak copy of
// the web manifest). The check looks for Slovak letters (á, č, ľ, š …), so it
// also catches comments and identifiers.
//   pnpm i18n:check            lists every line
//   pnpm i18n:check --summary  counts per file only
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const roots = ['src', 'static', 'scripts'];
const extensions = /\.(ts|js|mjs|svelte|html|css|json|webmanifest)$/;
const allowed = (file) =>
	file.startsWith('src/lib/i18n/sk/') ||
	file === 'static/manifest.sk.webmanifest' ||
	file.endsWith('.test.ts') ||
	file === 'scripts/i18n-check.mjs';
// The low opening quote is Slovak only; the closing one is also the English opening quote.
const slovak = /[áäčďéíĺľňóôŕšťúýžÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ„]/;
const summary = process.argv.includes('--summary');

function* walk(dir) {
	for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
		const rel = path.posix.join(dir, entry.name);
		if (entry.isDirectory()) yield* walk(rel);
		else if (extensions.test(entry.name)) yield rel;
	}
}

let lines = 0;
let files = 0;
for (const file of roots.flatMap((r) => [...walk(r)]).sort()) {
	if (allowed(file)) continue;
	const hits = readFileSync(path.join(root, file), 'utf8')
		.split('\n')
		.map((text, i) => ({ text, n: i + 1 }))
		.filter((l) => slovak.test(l.text));
	if (!hits.length) continue;
	files++;
	lines += hits.length;
	if (summary) console.log(`${String(hits.length).padStart(4)}  ${file}`);
	else for (const l of hits) console.log(`${file}:${l.n}: ${l.text.trim().slice(0, 140)}`);
}

if (lines) {
	console.error(`\n${lines} lines with Slovak text in ${files} files outside src/lib/i18n/sk/.`);
	process.exit(1);
}
console.log('No Slovak text outside the Slovak dictionary.');
