#!/bin/sh
# Copies the committed files and a fresh build into the public repo as one new commit each. Scans first, stops on any hit.
#   tools/publish.sh "what changed" /path/to/work/folder
set -e
MSG="$1"; W="$2"; R="$(cd "$(dirname "$0")/.." && pwd)"; URL=https://github.com/aidanallman/the-hill-woke-up.git
[ -n "$MSG" ] && [ -n "$W" ] || { echo 'usage: tools/publish.sh "what changed" workfolder'; exit 2; }
for d in pub site; do [ -d "$W/$d/.git" ] || { echo "no $d checkout in $W"; exit 2; }; find "$W/$d" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +; done
cd "$R"; git archive HEAD | tar -x -C "$W/pub"
ln -s "$R/node_modules" "$W/pub/node_modules"; (cd "$W/pub" && npx vite build --outDir "$W/site" --emptyOutDir=false 2>&1 | tail -1); rm "$W/pub/node_modules"; touch "$W/site/.nojekyll"
mkdir -p "$W/site/live"; echo '<!doctype html><meta charset="utf-8"><title>The night shift</title><meta http-equiv="refresh" content="0;url=../watch/"><a href="../watch/">Watch the night shift</a>' > "$W/site/live/index.html"
for d in pub site; do sh "$W/scan.sh" "$W/$d" > "$W/hits.txt"; [ -s "$W/hits.txt" ] && { echo "STOP, private words in $d:"; cat "$W/hits.txt"; exit 1; }; done
for d in pub site; do cd "$W/$d"; git add -A; git diff --cached --quiet || git commit -qm "$MSG

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin HEAD; git log --oneline -1; done
