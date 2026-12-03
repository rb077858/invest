#!/bin/bash
# מכין את תיקיית dist לפריסה ב-Firebase Hosting.
# חותמת הגרסה נוספת בדפדפן (ראו index.html), כך שאין צורך בהחלפות כאן.
set -e
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
cp -r index.html css js dist/
echo "built dist"
