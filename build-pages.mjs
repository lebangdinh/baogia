import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

mkdirSync('docs', {recursive: true});

const html = readFileSync('src/page.html', 'utf8');
const defaults = JSON.stringify(JSON.parse(readFileSync('src/defaults.json', 'utf8'))).replace(/</g, '\\u003c');
const script = '<script>const DEFAULTS = ' + defaults + ';</script>';
writeFileSync('docs/index.html', html.replace('<script src="./app.js" defer>', script + '<script src="./app.js" defer>'));
writeFileSync('docs/.nojekyll', '');

for (const name of readdirSync('src')) {
  if (['defaults.json', 'page.html', 'worker.mjs'].includes(name)) continue;
  copyFileSync('src/' + name, 'docs/' + name);
}
