// Tiny WAV writer and reader (16 bit out, 16/32f in).
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
export function writeWav(path, chs, sr) {
  const n = chs[0].length, c = chs.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  let s = 12345, o = 44; const d = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) { const v = Math.max(-32768, Math.min(32767, Math.round(chs[k][i] * 32767 + d() - d()))); b.writeInt16LE(v, o); o += 2; }
  mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, b);
}
export function readWav(path) {
  const b = readFileSync(path); let p = 12, fmt, data; while (p < b.length) { const id = b.toString('latin1', p, p + 4), n = b.readUInt32LE(p + 4); if (id === 'fmt ') fmt = { f: b.readUInt16LE(p + 8), c: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) }; if (id === 'data') { data = b.subarray(p + 8, p + 8 + n); break; } p += 8 + n + (n & 1); }
  const by = fmt.bits / 8, n = data.length / by / fmt.c, chs = Array.from({ length: fmt.c }, () => new Float32Array(n)); for (let i = 0; i < n; i++) for (let k = 0; k < fmt.c; k++) { const o = (i * fmt.c + k) * by; chs[k][i] = by === 4 ? data.readFloatLE(o) : data.readInt16LE(o) / 32768; } return { chs, sr: fmt.sr };
}
