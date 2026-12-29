// Small seeded random so every build of the village and every capture is repeatable.
export function rng(seed = 1) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.pick = arr => arr[Math.floor(f() * arr.length)]; f.int = (a, b) => Math.floor(f.range(a, b + 1)); return f; }
