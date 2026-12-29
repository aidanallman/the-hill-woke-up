#!/bin/sh
# Start (or restart) the collector and the window server in the background.
cd "$(dirname "$0")/.." || exit 1
[ -f live/data/pids.txt ] && awk '{print $2}' live/data/pids.txt | while read p; do case "$(ps -o command= -p "$p" 2>/dev/null)" in *live/collector.mjs*|*live/server.mjs*) kill "$p";; esac; done
sleep 0.5
nohup node live/collector.mjs > live/data/raw/collector.log 2>&1 &
echo "collector $!" > live/data/pids.txt
nohup node live/server.mjs > live/data/raw/server.log 2>&1 &
echo "server $!" >> live/data/pids.txt
cat live/data/pids.txt
