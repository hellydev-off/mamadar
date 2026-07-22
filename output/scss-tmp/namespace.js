'use strict';
// Prefix every CSS selector with a root wrapper class so the stylesheet
// stays isolated inside a WordPress "Custom HTML" block. Run per page:
//   node namespace.js <input.css> <output.css> <rootClass> [pageAlias]
//
// pageAlias (optional): the page's original body class (e.g. "page-speech-therapist").
// Some component partials contain selectors scoped to that body class
// (e.g. ".page-speech-therapist .callout--overlap"), which must be treated
// as equivalent to the new root wrapper, not double-prefixed.
const fs = require('fs');
const postcss = require('postcss');

const [, , inFile, outFile, rootClass, pageAlias] = process.argv;
if (!inFile || !outFile || !rootClass) {
  console.error('Usage: node namespace.js <in.css> <out.css> <rootClass> [pageAlias]');
  process.exit(1);
}

const root = '.' + rootClass;
const css = fs.readFileSync(inFile, 'utf8');
const parsed = postcss.parse(css);

function prefixSelector(sel) {
  sel = sel.trim();
  if (pageAlias) {
    const aliasSel = '.' + pageAlias;
    if (sel === aliasSel) return root;
    if (sel.startsWith(aliasSel + ' ') || sel.startsWith(aliasSel + '.') || sel.startsWith(aliasSel + ':')) {
      return root + sel.slice(aliasSel.length);
    }
  }
  if (sel === 'body') return root;
  if (sel.startsWith('body.') || sel.startsWith('body:') || sel.startsWith('body ') || sel.startsWith('body[')) {
    return root + sel.slice(4);
  }
  if (sel === 'html' || sel.startsWith('html.') || sel.startsWith('html ')) {
    return root + sel.slice(4);
  }
  return root + ' ' + sel;
}

parsed.walkRules((rule) => {
  if (rule.parent && rule.parent.type === 'atrule' && /keyframes/i.test(rule.parent.name)) {
    return; // don't touch keyframe step selectors (0%, from, to, ...)
  }
  const selectors = rule.selector.split(',').map((s) => s.trim());
  rule.selector = selectors.map(prefixSelector).join(',\n');
});

// Dart Sass's darken()/lighten() migration path emits rgb() with long
// float components (e.g. rgb(151.0778688525, ...)) — same color, just
// noisy output. Round to whole numbers for a clean deliverable.
parsed.walkDecls((decl) => {
  decl.value = decl.value.replace(/rgb\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/g, (m, r, g, b) =>
    `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
  );
});

// LeFunFont is already hosted by the live theme (confirmed: woff/ttf return
// 200 at this path; woff2 doesn't exist there) — point straight at it
// instead of a WP-media placeholder, no re-upload needed.
const LEFUNFONT_BASE = 'https://mamadar.ru/wp-content/themes/mamaDarTheme/fonts/LeFunFont';
parsed.walkAtRules('font-face', (rule) => {
  rule.walkDecls('src', (decl) => {
    decl.value = `url("${LEFUNFONT_BASE}.woff") format("woff"), url("${LEFUNFONT_BASE}.ttf") format("truetype")`;
  });
});

// The live theme has a global reset (html, body, div, span, ...h1-h6... {
// font-family: "Nunito", sans-serif }) that targets bare tags like h2/h3
// directly. Our selectors are more specific and should normally win, but
// to be bulletproof against that reset (with or without !important) force
// priority on every rule that actually requests LeFunFont.
parsed.walkDecls('font-family', (decl) => {
  if (/LeFunFont/i.test(decl.value) && !/!important/i.test(decl.value)) {
    decl.value += ' !important';
  }
});

fs.writeFileSync(outFile, parsed.toString());
console.log('Namespaced ->', outFile);
