import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const [round, ...ids] = process.argv.slice(2);
for (const id of ids) for (const p of JSON.parse(readFileSync(`qa/judges/${round}/${id}.json`)).people) execFileSync('node', ['tools/say.mjs', 'judges', 'score', `Judge ${p.name}, ${p.age}: ${p.overall}`]);
