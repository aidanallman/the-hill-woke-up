#!/usr/bin/env python3
"""hits.py file.wav t1 t2 ...  how far from each planned time the sound really changes, and the level before and after."""
import sys, math
import numpy as np
from ears import load
x, sr = load(sys.argv[1]); m = x.mean(axis=1); db = lambda a: 20 * math.log10(np.sqrt((a ** 2).mean()) + 1e-6)
n = 1024; h = 128; w = np.hanning(n); F = np.log1p(200 * np.array([np.abs(np.fft.rfft(m[i:i + n] * w)) for i in range(0, len(m) - n, h)])); flux = np.maximum(0, np.diff(F, axis=0)).sum(axis=1); tt = (np.arange(len(flux)) + 1) * h / sr + n / 2 / sr
for t in map(float, sys.argv[2:]):
    s = np.where((tt > t - 0.16) & (tt < t + 0.22))[0]; q = s[np.argmax(flux[s])] if len(s) else 0; a = lambda u, v: db(m[max(0, int(u * sr)):max(1, int(v * sr))]) if v > 0 else -120
    print(f"planned {t:6.2f}  strongest onset {tt[q]:6.3f}  level {a(t - 0.6, t - 0.05):6.1f} -> {a(t + 0.05, t + 0.65):6.1f} dB")
