/** After `expo export --platform web`: give dist/sw.js the list of built files to keep offline. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const files = ['_expo/static', 'assets'].flatMap((dir) =>
  readdirSync(`dist/${dir}`, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !f.name.endsWith('.map'))
    .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^dist/, ''))
    // The font package ships 18 styles; keep only the four loaded in src/app/_layout.tsx.
    .filter((f) => !f.includes('/be-vietnam-pro/') || /\/(400Regular|500Medium|600SemiBold|700Bold)\//.test(f)),
).sort();

const index = readFileSync('dist/index.html', 'utf8');
for (const need of ['manifest.webmanifest', 'apple-touch-icon', 'sw.js', '/_expo/static/js/web/entry-']) {
  if (!index.includes(need)) throw new Error(`dist/index.html is missing ${need}`);
}

const source = readFileSync('dist/sw.js', 'utf8');
const build = createHash('sha256').update(index + source + files.join()).digest('hex').slice(0, 12);
const out = source
  .replace("const BUILD = 'dev';", `const BUILD = '${build}';`)
  .replace('const ASSETS = [];', `const ASSETS = ${JSON.stringify(files)};`);
if (!out.includes(build) || out.includes('const ASSETS = [];')) throw new Error('sw.js placeholders not found');
writeFileSync('dist/sw.js', out);
console.log(`sw.js: build ${build}, ${files.length} files`);
