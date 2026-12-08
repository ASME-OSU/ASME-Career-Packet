// Builds index.html from the files in src/.
//
//   npm run build          write index.html
//   npm run build:check    fail if index.html is out of date (used by validate and CI)
//
// src/index.html is the page frame. Each line of the form
//   <!-- @include chapters/05-resume.html -->
// is replaced with that file's contents (paths are relative to src/).
// GitHub Pages serves the built index.html, so commit it together with your src/ changes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const INCLUDE = /^<!-- @include ([\w./-]+) -->$/;

export function build() {
  const frame = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  const used = new Set();
  const lines = frame.split('\n').map(line => {
    const match = line.match(INCLUDE);
    if (!match) return line;
    const file = path.join(src, match[1]);
    if (!file.startsWith(src + path.sep) || !fs.existsSync(file)) throw new Error(`src/index.html includes a missing file: ${match[1]}`);
    used.add(match[1]);
    return fs.readFileSync(file, 'utf8').replace(/\n$/, '');
  });
  const all = ['chapters', 'partials'].flatMap(dir =>
    fs.readdirSync(path.join(src, dir)).filter(name => name.endsWith('.html')).map(name => `${dir}/${name}`));
  const unused = all.filter(file => !used.has(file));
  if (unused.length) throw new Error(`Files in src/ that src/index.html never includes: ${unused.join(', ')}`);
  return lines.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = build();
  const target = path.join(root, 'index.html');
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(target, 'utf8') !== output) {
      console.error('index.html is out of date with src/. Run: npm run build');
      process.exit(1);
    }
    console.log('index.html matches src/.');
  } else {
    fs.writeFileSync(target, output);
    console.log('Built index.html from src/.');
  }
}
