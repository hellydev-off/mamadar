#!/usr/bin/env bash
# Build an isolated, namespaced CSS file for one page.
# Usage: build-page.sh <pageSlug> <rootClass> <pageAlias|-> <import1> [import2 ...]
# imports are @import paths relative to output/scss-tmp/<page>.entry.scss,
# e.g. "../../src/scss/components/callout" or "./_shared-dayplan"
set -euo pipefail
cd "$(dirname "$0")/../.."   # -> project root (mamabar/)

PAGE="$1"; ROOT_CLASS="$2"; ALIAS="$3"; shift 3
ENTRY="output/scss-tmp/${PAGE}.entry.scss"
COMPILED="output/scss-tmp/${PAGE}.compiled.css"
NAMESPACED="output/scss-tmp/${PAGE}.namespaced.css"
FINAL="output/css/${PAGE}.css"

{
  echo '@import "../../src/scss/components/variables";'
  echo '@import "../../src/scss/components/fonts";'
  echo '@import "../../src/scss/components/base";'
  echo '@import "./_shared-container";'
  for imp in "$@"; do
    echo "@import \"${imp}\";"
  done
} > "$ENTRY"

node_modules/.bin/sass --no-source-map --style=expanded --quiet "$ENTRY" "$COMPILED"

if [ "$ALIAS" = "-" ]; then
  node output/scss-tmp/namespace.js "$COMPILED" "$NAMESPACED" "$ROOT_CLASS"
else
  node output/scss-tmp/namespace.js "$COMPILED" "$NAMESPACED" "$ROOT_CLASS" "$ALIAS"
fi

cp "$NAMESPACED" "$FINAL"
echo "Built -> $FINAL"
