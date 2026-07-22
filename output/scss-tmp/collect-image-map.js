'use strict';
// Emit unique original-path -> placeholder pairs for one page, matching the
// exact same transform replace-images.js applies to the HTML.
// Usage: node collect-image-map.js <in.html-or-dist-source> <pageSlug>
const fs = require('fs');
const [, , inFile, page] = process.argv;
const html = fs.readFileSync(inFile, 'utf8');
const seen = new Map();

const re = /\/images\/([A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|svg|webp))/g;
let m;
while ((m = re.exec(html))) {
  const path = m[1];
  const parts = path.split('/');
  const base = parts.pop();
  const parent = parts.pop();
  const name = parent ? `${parent}-${base}` : base;
  const placeholder = `{{WP_MEDIA_URL}}/${page}-${name}`;
  seen.set(placeholder, `src/images/${path}`);
}

for (const [placeholder, original] of seen) {
  console.log(`${placeholder}  <-  ${original}`);
}
