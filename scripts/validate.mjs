import fs from 'node:fs';
import { build } from './build.mjs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const config = fs.readFileSync(new URL('../config.js', import.meta.url), 'utf8');
const serviceWorker = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
const errors = [];

const fail = message => errors.push(message);

if (!/^<!DOCTYPE html>/i.test(html)) fail('index.html must begin with an HTML5 doctype.');

const scriptMatches = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
for (const [index, match] of scriptMatches.entries()) {
  try { new Function(match[1]); }
  catch (error) { fail(`Inline script ${index + 1} has invalid JavaScript: ${error.message}`); }
}

for (const [name, source] of [['config.js', config], ['sw.js', serviceWorker]]) {
  try { new Function(source); }
  catch (error) { fail(`${name} has invalid JavaScript: ${error.message}`); }
}

for (const file of ['assets/app.js', 'assets/guide-nav.js']) {
  try { new Function(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')); }
  catch (error) { fail(`${file} is missing or has invalid JavaScript: ${error.message}`); }
}

// index.html is built from src/; the two must match.
try { if (build() !== html) fail('index.html is out of date with src/. Run: npm run build'); }
catch (error) { fail(error.message); }

// Every local stylesheet and script the page loads must be cached for offline use.
for (const match of html.matchAll(/<(?:link rel="stylesheet" href|script src)="((?:assets\/)[^"]+)"/g)) {
  if (!serviceWorker.includes(`'./${match[1]}'`)) fail(`sw.js does not cache ${match[1]} for offline use.`);
}

// Gearly remains a local, offline-capable addition to the packet.
for (const file of ['assets/gearly/coach.js', 'assets/gearly/career-engine.js', 'assets/gearly/career-gearly.js']) {
  try { new Function(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')); }
  catch (error) { fail(`${file} is missing or has invalid JavaScript: ${error.message}`); }
}
for (const file of ['assets/gearly/coach.js?v=1', 'assets/gearly/career-engine.js?v=6', 'assets/gearly/career-gearly.js?v=12', 'assets/gearly/career-gearly.css?v=9']) {
  if (!html.includes(file)) fail(`Missing Gearly integration: ${file}`);
  if (!serviceWorker.includes(`'./${file}'`)) fail(`Missing offline Gearly asset: ${file}`);
}

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicateIds.length) fail(`Duplicate IDs: ${duplicateIds.join(', ')}`);

const anchors = [...html.matchAll(/href="\#([A-Za-z][\w:-]*)"/g)].map(match => match[1]);
const missingTargets = [...new Set(anchors.filter(anchor => !ids.includes(anchor)))];
if (missingTargets.length) fail(`Internal links without targets: ${missingTargets.join(', ')}`);

// A stray closing </div> inside a chapter can end <main> early once the page is wrapped in a layout box.
for (const match of html.matchAll(/<section id="([^"]+)"[\s\S]*?<\/section>/g)) {
  const opened = (match[0].match(/<div\b/g) || []).length;
  const closed = (match[0].match(/<\/div>/g) || []).length;
  if (opened !== closed) fail(`Chapter #${match[1]} has ${opened} <div> tags but ${closed} </div> tags.`);
}

const openingSections = (html.match(/<section\b/gi) || []).length;
const closingSections = (html.match(/<\/section>/gi) || []).length;
if (openingSections !== closingSections) fail(`Section tags are unbalanced: ${openingSections} opening, ${closingSections} closing.`);

for (const match of html.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/gi)) {
  const attributes = match[1];
  const body = match[2];
  const forMatch = attributes.match(/\bfor="([^"]+)"/i);
  if (!forMatch && !/<input\b/i.test(body)) fail(`Label is not associated with a control: ${body.replace(/<[^>]+>/g, '').trim().slice(0, 60)}`);
  if (forMatch && !ids.includes(forMatch[1])) fail(`Label points to missing control: ${forMatch[1]}`);
}

for (const match of html.matchAll(/<a\b([^>]*)>/gi)) {
  const attributes = match[1];
  if (/target="_blank"/i.test(attributes) && !/rel="[^"]*noopener/i.test(attributes)) {
    fail(`External link opened in a new tab is missing rel="noopener": <a${attributes}>`);
  }
}

if (/2025[–-]26/.test(html)) fail('The previous 2025–26 edition remains in index.html.');
if (/Resume_2025\.pdf/.test(html)) fail('A year-specific 2025 resume filename remains in index.html.');
if (/\.innerHTML\s*=/.test(html)) fail('Avoid innerHTML assignments; render dynamic content with DOM APIs and textContent.');

if (!/rel="manifest"[^>]+href="manifest\.webmanifest"/.test(html)) fail('index.html must link to manifest.webmanifest.');
if (!manifest.name || !manifest.short_name || manifest.display !== 'standalone') fail('The web app manifest is missing required install metadata.');
for (const icon of manifest.icons || []) {
  if (!fs.existsSync(new URL(`../${icon.src}`, import.meta.url))) fail(`Manifest icon is missing: ${icon.src}`);
}
if (!fs.existsSync(new URL('../assets/asme-osu-logo.png', import.meta.url))) fail('The local ASME Ohio State logo is missing.');
if (!serviceWorker.includes("'./index.html'") || !serviceWorker.includes("'./config.js'")) fail('The offline app shell must cache index.html and config.js.');

if (errors.length) {
  console.error('Validation failed:\n');
  errors.forEach(error => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Validation passed: ${ids.length} IDs, ${anchors.length} internal links, ${openingSections} sections, ${scriptMatches.length} inline script, configuration, manifest, and offline shell checked.`);
