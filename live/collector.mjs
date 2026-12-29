#!/usr/bin/env node
// Watches the studio at work and writes down only the outline: who, when, what kind of thing, and at
// most the bare name of a file in this repository. Prompts, messages, commands and paths never leave.
//   node live/collector.mjs
// Which sessions: live/data/sessions.json, a small list of session ids of this same project folder. It is read
// again all the time, so a second session can be added while the collector runs. Only helpers whose first
// prompt starts with "You are NAME, " are ever read past that first line.
import { appendFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, closeSync, readdirSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename, extname, dirname } from 'node:path';
import { homedir } from 'node:os';
import { ROOT, cleanText, repoFile } from './clean.mjs';
const DATA = join(ROOT, 'live/data'), RAW = join(DATA, 'raw'); mkdirSync(RAW, { recursive: true });
const PROJECT = join(homedir(), '.claude/projects', dirname(ROOT).replace(/[^A-Za-z0-9]/g, '-')), LIST = join(DATA, 'sessions.json');
const sessions = () => { try { return JSON.parse(readFileSync(LIST, 'utf8')).filter(s => /^[0-9a-f-]{36}$/.test(s)); } catch { return []; } };
const OUT = join(DATA, 'activity.jsonl'), STATE = join(RAW, 'collector-state.json'), STATS = join(DATA, 'stats.json');
const saved = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : { offsets: {}, commits: [] };
const files = new Map(), stats = {}, lastOut = new Map(), commitCalls = [];
// A continued session may carry copies of old lines, so everything counted is remembered by its own id, over all sessions.
const msgs = new Map(), toolIds = new Set(), lines = new Set(), helpers = {};
const ROLES = [['judge', /judg|jury|critic|panel/], ['tester', /test|qa|quality|break it|playtest|play pad|proof/], ['trailer', /trailer|film|video|clip/], ['publisher', /publish|submit|deploy|release/],
  ['window', /window|live view/], ['sculptor', /dragon|creature|sculpt/], ['painter', /world|sky|cloud|weather/], ['carpenter', /village|house|sheep/], ['musician', /music|sound|audio/], ['pilot', /game|flight|play|pilot|camera|steer/], ['letterer', /title|ui|interface|letter|menu/]];
// Never write the same moment twice, whatever happened to the last collector.
const idOf = e => e.t + '|' + e.agent + '|' + e.kind, written = new Set(); if (existsSync(OUT)) for (const l of readFileSync(OUT, 'utf8').split('\n')) { try { written.add(idOf(JSON.parse(l))); } catch {} }
const put = e => { if (written.has(idOf(e))) return; written.add(idOf(e)); appendFileSync(OUT, JSON.stringify(e) + '\n'); };
function act(agent, t, kind, file) {
  const k = agent + kind + (file || ''), p = lastOut.get(agent);
  if (p && p.k === k && t - p.t < 5000) return; lastOut.set(agent, { k, t });
  put({ t, agent, kind, file });
}
const anyRepoFile = s => { for (const m of String(s).matchAll(/[\w./-]+\.(?:js|mjs|html|css|json|md|txt|glsl)\b/g)) { const f = repoFile(m[0]); if (f && f !== 'say.mjs' && f !== 'shot.mjs') return f; } };
function fromBash(cmd) {
  if (/say\.mjs/.test(cmd) && cmd.length < 400) return null;
  if (/git commit/.test(cmd)) return ['commitcall'];
  if (/node\s+\S*shot\.mjs|screenshot\(|ffmpeg /.test(cmd)) return ['look'];
  const w = cmd.match(/(?:>\s*|tee\s+|sed -i[^|;]*?\s)["']?([\w./-]+\.(?:js|mjs|html|css|json|md))\b/);
  if (w || /writeFileSync|write_text|\.write\(|<<\s*'?EOF/.test(cmd)) return ['edit', repoFile(w && w[1]) || anyRepoFile(cmd)];
  if (/^\s*(?:cd [^;&]*[;&]+\s*)?(?:cat|sed -n|head|tail|grep|rg|ls|wc|find|git (?:log|diff|status|show))\b/.test(cmd)) return ['read', anyRepoFile(cmd)];
  return ['run', anyRepoFile(cmd)];
}
function fromTool(name, input) {
  if (name === 'Bash') return fromBash(String(input.command || ''));
  const f = input.file_path || input.path;
  if (name === 'Edit' || name === 'Write' || name === 'NotebookEdit') return ['edit', repoFile(f)];
  if (name === 'Read') return /\.(png|jpe?g|webp|gif)$/i.test(extname(String(f))) ? ['look'] : ['read', repoFile(f)];
  if (name === 'Grep' || name === 'Glob') return ['read'];
  if (/screenshot|zoom|computer|preview|navigate/i.test(name)) return ['look'];
  return ['run'];
}
const KNOWN_TOOLS = /^(Bash|Read|Edit|Write|Grep|Glob|Monitor|ToolSearch|TaskStop|Skill|WebFetch|WebSearch|NotebookEdit)$/;
function line(o, f, fresh) {
  if (!f.agent) {
    if (o.type !== 'user') return;
    if (o.uuid) lines.add(o.uuid);
    const c = o.message?.content, txt = (typeof c === 'string' ? c : (c || []).map(x => x.text || '').join('\n')).replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim();
    const m = txt.match(/^You are ([A-Z][A-Z0-9]+(?: [A-Z0-9]+)?),/);
    if (!m) { f.ignore = true; return; }
    f.agent = m[1].toLowerCase();
    const hint = (txt.slice(0, 260) + ' ' + (f.meta || '')).toLowerCase(); f.role = (ROLES.find(r => r[0] === f.agent) || ROLES.find(r => r[1].test((f.meta || '').toLowerCase())) || ROLES.find(r => r[1].test(hint)) || ['helper'])[0];
    const s = stats[f.agent] ||= { role: f.role, runs: 0, first: Date.parse(o.timestamp), last: 0, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, toolCalls: 0, tools: {}, looks: 0, slips: 0, models: {} };
    s.runs++; (helpers[f.session] ||= new Set()).add(f.agent); s.sessions = Object.values(helpers).filter(h => h.has(f.agent)).length; if (fresh) put({ t: Date.parse(o.timestamp), agent: f.agent, kind: 'arrive', role: f.role });
    return;
  }
  if (o.uuid) { if (lines.has(o.uuid)) return; lines.add(o.uuid); }
  const t = Date.parse(o.timestamp), s = stats[f.agent], c = o.message?.content; if (!t) return; s.last = Math.max(s.last, t);
  if (o.type === 'assistant') {
    const u = o.message.usage, id = o.message.id;
    if (u && id) { const p = msgs.get(id) || [0, 0, 0, 0], n = [u.input_tokens || 0, u.output_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0]; ['input', 'output', 'cacheRead', 'cacheWrite'].forEach((k, i) => s.tokens[k] += n[i] - p[i]); msgs.set(id, n); if (/^claude-[\w.-]+$/.test(o.message.model || '') && !p.seen) s.models[o.message.model] = true; }
    if (Array.isArray(c)) for (const b of c) {
      if (b.type === 'tool_use') {
        if (toolIds.has(b.id)) continue; toolIds.add(b.id); s.toolCalls++; const nm = KNOWN_TOOLS.test(b.name) ? b.name : 'other'; s.tools[nm] = (s.tools[nm] || 0) + 1;
        const a = fromTool(b.name, b.input || {}); if (!a) continue; if (a[0] === 'look') s.looks++;
        if (a[0] === 'commitcall') commitCalls.push({ t, agent: f.agent }); else if (fresh) act(f.agent, t, a[0], a[1]);
      } else if (b.type === 'thinking' && fresh) act(f.agent, t, 'think');
    }
    if (o.message.stop_reason === 'end_turn' && fresh) act(f.agent, t, 'rest');
  } else if (o.type === 'user' && Array.isArray(c)) for (const b of c) if (b.type === 'tool_result' && b.is_error) { s.slips++; if (fresh) act(f.agent, t, 'oops'); }
}
function tail() { for (const id of sessions()) tailOne(id, join(PROJECT, id, 'subagents')); }
function tailOne(session, SUB) {
  let names = []; try { names = readdirSync(SUB).filter(n => n.endsWith('.jsonl')); } catch { return; }
  for (const n of names) {
    const key = session.slice(0, 8) + '/' + n; let f = files.get(key);
    if (!f) { f = { session, pos: 0, rest: Buffer.alloc(0), seenTo: saved.offsets[key] || saved.offsets[n] || 0 }; try { f.meta = JSON.parse(readFileSync(join(SUB, n.replace('.jsonl', '.meta.json')), 'utf8')).description || ''; } catch { f.meta = ''; } files.set(key, f); }
    if (f.ignore) continue; const size = statSync(join(SUB, n)).size; if (size <= f.pos) continue;
    const fd = openSync(join(SUB, n), 'r'), buf = Buffer.alloc(size - f.pos); readSync(fd, buf, 0, buf.length, f.pos); closeSync(fd);
    let data = Buffer.concat([f.rest, buf]), start = f.pos - f.rest.length, i; f.pos = size;
    while ((i = data.indexOf(10)) >= 0) { const l = data.subarray(0, i), end = start + i + 1; data = data.subarray(i + 1); start = end; if (l.length > 2 && !f.ignore) { try { line(JSON.parse(l.toString('utf8')), f, end > f.seenTo); } catch {} } saved.offsets[key] = Math.max(saved.offsets[key] || 0, end); }
    f.rest = Buffer.from(data);
  }
}
const OWN = [[/^src\/dragon/, 'alder'], [/^src\/(world|shared\/look)/, 'lark'], [/^src\/village/, 'bramble'], [/^(live|watch)\//, 'wren'], [/^src\/audio/, 'finch']];
function commits() {
  let out = ''; try { out = execFileSync('git', ['log', '--reverse', '-n', '400', '--format=%h%x09%ct%x09%s'], { cwd: ROOT }).toString(); } catch { return; }
  for (const l of out.split('\n').filter(Boolean)) {
    const [h, ct, subject] = l.split('\t'); if (saved.commits.includes(h)) continue; const t = +ct * 1000; if (Date.now() - t < 2500) continue;
    let agent = commitCalls.filter(c => Math.abs(c.t - t) < 25000).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]?.agent;
    let paths = ''; try { paths = execFileSync('git', ['show', '--format=', '--name-only', h], { cwd: ROOT }).toString(); } catch {}
    const own = OWN.find(o => paths.split('\n').some(p => o[0].test(p))); if (own && (!agent || paths.split('\n').filter(Boolean).every(p => own[0].test(p)))) agent = own[1];
    saved.commits.push(h); put({ t, agent: agent || 'director', kind: 'commit', text: cleanText(subject, 72) });
  }
}
let n = 0;
function tick() {
  try { tail(); if (n++ % 5 === 0) { commits();
    const T = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }; let calls = 0; const agents = {};
    for (const [k, s] of Object.entries(stats)) { for (const q in T) T[q] += s.tokens[q]; calls += s.toolCalls; agents[k] = { ...s, models: Object.keys(s.models), busyMinutes: Math.round((s.last - s.first) / 6000) / 10 }; }
    writeFileSync(STATS + '.tmp', JSON.stringify({ updated: Date.now(), note: 'Counted from the real transcripts of the helpers, each message and tool call once, over all sessions. leads is one lead agent (the director) per session: counted as an agent, its own tokens and tools are not.', totals: { sessions: Object.keys(helpers).length, agents: Object.keys(stats).length + Object.keys(helpers).length, helpers: Object.keys(stats).length, leads: Object.keys(helpers).length, helperRuns: Object.values(stats).reduce((n, s) => n + s.runs, 0), toolCalls: calls, tokens: T, commits: saved.commits.length }, perSession: Object.values(helpers).map(h => ({ leads: 1, helpers: h.size, names: [...h] })), agents }, null, 1)); renameSync(STATS + '.tmp', STATS);
    writeFileSync(STATE, JSON.stringify(saved)); } } catch (e) { console.error(new Date().toISOString(), e.message); }
}
tick(); setInterval(tick, 3000);
