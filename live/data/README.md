# The night's record

Start or restart the collector and the window server (safe to run at any time, it stops the old ones first):

    ./live/start.sh

Then open http://127.0.0.1:5212/ for live, or http://127.0.0.1:5212/?replay for the night so far.

- `events.jsonl` what the studio logged, `activity.jsonl` light activity from the real transcripts and commits
- `stats.json` token and tool counts per helper, for the fact sheet. The director is not counted.
- `pids.txt` the two running processes
- `raw/` stays on this machine: which session to watch, how far we have read, process logs
