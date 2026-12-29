// Everything that leaves this machine goes through here. When in doubt, leave it out.
import { homedir, userInfo } from 'node:os';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const words = new Set([userInfo().username, basename(homedir())]);
try { execFileSync('git', ['config', 'user.name'], { cwd: ROOT }).toString().split(/\s+/).forEach(w => w.length > 2 && words.add(w)); } catch {}
const personal = [...words].filter(Boolean).map(w => new RegExp(w.replace(/[^\w]/g, '.'), 'gi'));
export function cleanText(s, max = 96) {
  s = String(s || '').split('\n')[0]
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '')            // emails
    .replace(/https?:\/\/\S+/g, '')                     // links
    .replace(/(?:~|\.{1,2})?\/[^\s,;]*\/([^\s,;/]+)/g, '$1') // paths become a bare file name
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s*[·•]\s*/g, ', ').replace(/[—–]/g, ',');
  for (const r of personal) s = s.replace(r, 'somebody');
  s = s.replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
export const cleanName = s => String(s || '').toLowerCase().replace(/[^a-z0-9 -]/g, '').slice(0, 16);
// Bare names of files that exist in this repository. Nothing else may be shown as a file.
let known = new Set(), at = 0;
const SKIP = new Set(['node_modules', '.git', 'dist', 'raw', 'data', 'shots', 'out']);
function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { if (SKIP.has(e.name) || e.name.startsWith('.')) continue; if (e.isDirectory()) walk(join(d, e.name)); else known.add(e.name); } }
export function repoFile(name) {
  if (!name) return; const b = basename(String(name)); if (!/^[\w-]+\.(js|mjs|html|css|json|md|txt|glsl)$/.test(b)) return;
  if (!known.has(b) && Date.now() - at > 4000) { at = Date.now(); known = new Set(); try { walk(ROOT); } catch {} }
  return known.has(b) ? b : undefined;
}
