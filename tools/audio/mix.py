#!/usr/bin/env python3
"""mix.py a.wav ...  what an engineer would listen for: level over time, tone balance, clicks, stereo, crest."""
import sys, math, wave
import numpy as np
from ears import load, bands
B = ((20, 60), (60, 200), (200, 500), (500, 1200), (1200, 2500), (2500, 5000), (5000, 12000))
print(f"{'file':<20} {'rms':>6} {'crest':>5}  <60 -200 -500 -1k2 -2k5  -5k -12k  mono  clicks  level each 4 s (dB)")
for p in sys.argv[1:]:
    x, sr = load(p); m = x.mean(axis=1); s = (x[:, 0] - x[:, -1]) / 2; S = np.zeros(8193)
    for i in range(0, len(m) - 16384, 8192): S += np.abs(np.fft.rfft(m[i:i + 16384] * np.hanning(16384))) ** 2
    f = np.fft.rfftfreq(16384, 1 / sr); t = S.sum() + 1e-20; b = [10 * math.log10(S[(f >= a) & (f < c)].sum() / t + 1e-9) for a, c in B]
    d = np.abs(np.diff(m, 3)); k = sr // 100; e = d[:len(d) // k * k].reshape(-1, k); mx = e.max(axis=1); med = np.median(e, axis=1) + 1e-6; bad = np.where((mx > 0.05) & (mx > 24 * med))[0]
    n = sr * 4; lev = [20 * math.log10(np.sqrt((m[i:i + n] ** 2).mean()) + 1e-6) for i in range(0, len(m) - n // 2, n)]
    r = np.sqrt((m ** 2).mean()); print(f"{p.split('/')[-1][:-4]:<20} {20 * math.log10(r + 1e-9):6.1f} {20 * math.log10(np.abs(m).max() / (r + 1e-9)):5.1f} " + ' '.join(f'{v:4.0f}' for v in b) + f"  {np.sqrt((s ** 2).mean()) / (r + 1e-9):4.2f}  {len(bad):3d} {[round(q / 100, 2) for q in bad[:4]]}  " + ' '.join(f'{v:.0f}' for v in lev))
