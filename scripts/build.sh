#!/bin/bash
# בונה את תיקיית dist לפריסה: מעתיק את האתר ומחליף __V__ במספר גרסה ייחודי,
# כדי שכל דפדפן יטען מיד את הגרסה החדשה ולא עותק ישן מהמטמון.
set -e
cd "$(dirname "$0")/.."
V=$(git rev-parse --short HEAD 2>/dev/null || echo dev)-$(date +%s)
rm -rf dist && mkdir dist
cp -r index.html css js dist/
find dist -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -exec sed -i "s/__V__/$V/g" {} +
echo "built dist (version $V)"
