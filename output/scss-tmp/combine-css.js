'use strict';
// Concatenate all per-page CSS files into one, keeping the (identical)
// @font-face block only once at the top — WordPress's Additional CSS field
// is global for the whole site, so all pages' namespaced CSS must live
// together in a single stylesheet rather than being pasted one at a time.
const fs = require('fs');
const path = require('path');

const cssDir = path.join(__dirname, '..', 'css');
const pages = ['afterschool', 'shortstay', 'electives', 'kindergarten', 'developmental-activities', 'speech-therapist', 'contacts', 'mamadar'];

let fontFace = null;
const parts = [];

for (const page of pages) {
  const file = path.join(cssDir, `${page}.css`);
  let css = fs.readFileSync(file, 'utf8');

  const match = css.match(/@font-face\s*\{[^}]*\}\s*/);
  if (match) {
    if (!fontFace) fontFace = match[0].trim();
    css = css.slice(0, match.index) + css.slice(match.index + match[0].length);
  }

  parts.push(`/* ===== ${page}.html — wraps in <div class="mamadar-${page}"> ===== */\n${css.trim()}\n`);
}

const combined = `${fontFace}\n\n${parts.join('\n')}`;
const outFile = path.join(cssDir, '..', 'all-pages-combined.css');
fs.writeFileSync(outFile, combined);
console.log('Written ->', outFile);
