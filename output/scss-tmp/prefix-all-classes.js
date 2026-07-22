'use strict';
// Rename every class used on one page to a page-specific prefixed name
// (e.g. "page-title" -> "mda-page-title"), in both the HTML and CSS, so
// there is zero chance of colliding with an unrelated same-named class
// already defined by the WP theme — independent of CSS specificity/nesting.
const fs = require('fs');
const postcss = require('postcss');

const [, , htmlIn, cssIn, htmlOut, cssOut, prefix, rootClass] = process.argv;
if (!htmlIn || !cssIn || !htmlOut || !cssOut || !prefix || !rootClass) {
  console.error('Usage: node prefix-all-classes.js <in.html> <in.css> <out.html> <out.css> <prefix> <rootClass>');
  process.exit(1);
}

let html = fs.readFileSync(htmlIn, 'utf8');
const css = fs.readFileSync(cssIn, 'utf8');

// Collect every distinct class used in the HTML, excluding the root wrapper.
const classSet = new Set();
html.replace(/class="([^"]*)"/g, (m, list) => {
  list.split(/\s+/).filter(Boolean).forEach((c) => classSet.add(c));
  return m;
});
classSet.delete(rootClass);

const rename = new Map();
for (const c of classSet) rename.set(c, `${prefix}-${c}`);

// --- HTML: rewrite class="..." attributes token by token ---
html = html.replace(/class="([^"]*)"/g, (m, list) => {
  const newList = list
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => rename.get(c) || c)
    .join(' ');
  return `class="${newList}"`;
});
fs.writeFileSync(htmlOut, html);

// --- CSS: rewrite .classname tokens inside selectors ---
const parsed = postcss.parse(css);
parsed.walkRules((rule) => {
  if (rule.parent && rule.parent.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;
  rule.selector = rule.selector.replace(/\.([a-zA-Z0-9_-]+)/g, (m, name) => {
    return rename.has(name) ? `.${rename.get(name)}` : m;
  });
});
fs.writeFileSync(cssOut, parsed.toString());

console.log(`Renamed ${rename.size} classes.`);
console.log('HTML ->', htmlOut);
console.log('CSS  ->', cssOut);
