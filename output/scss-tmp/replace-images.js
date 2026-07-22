'use strict';
// Replace /images/... paths with {{WP_MEDIA_URL}}/<page>-<parentdir>-<filename>
// (or <page>-<filename> when there's no parent dir) so images stay unique
// even when multiple sibling folders share the same basename (e.g. three
// different slide-1.png..slide-4.png slider decks on one page).
// Usage: node replace-images.js <in.html> <out.html> <pageSlug>
const fs = require('fs');
const [, , inFile, outFile, page] = process.argv;
let html = fs.readFileSync(inFile, 'utf8');

html = html.replace(/\/images\/([A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|svg|webp))/g, (m, path) => {
  const parts = path.split('/');
  const base = parts.pop();
  const parent = parts.pop(); // may be undefined if file was directly under /images/
  const name = parent ? `${parent}-${base}` : base;
  return `{{WP_MEDIA_URL}}/${page}-${name}`;
});

fs.writeFileSync(outFile, html);
console.log('Rewrote images ->', outFile);
