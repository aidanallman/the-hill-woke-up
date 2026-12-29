#!/usr/bin/env python3
"""Stand-in for ears. python3 tools/audio/ears.py file.wav ...  prints pitch error, spectrum balance, attack, decay, clicks."""
import sys, wave, math
import numpy as np
def load(p):
    w = wave.open(p); n = w.getnframes(); c = w.getnchannels(); sr = w.getframerate(); x = np.frombuffer(w.readframes(n), dtype='<i2').reshape(-1, c) / 32768.0
    return x, sr
NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
def f0(x, sr, lo=30, hi=2500):
    """autocorrelation by FFT, then parabolic refine on the spectrum peak nearest"""
    n = len(x); w = x * np.hanning(n); S = np.fft.rfft(w, 2 * n); ac = np.fft.irfft(np.abs(S) ** 2); a, b = int(sr / hi), min(n - 2, int(sr / lo)); ac = ac[:b + 2] / ac[0]
    seg = ac[a:b]; k0 = seg.max(); 
    for i in range(1, len(seg) - 1):
        if seg[i] > 0.85 * k0 and seg[i] >= seg[i - 1] and seg[i] >= seg[i + 1]: break
    k = a + i; d = (ac[k - 1] - ac[k + 1]) / (2 * (ac[k - 1] - 2 * ac[k] + ac[k + 1]) + 1e-12); g = sr / (k + d)
    m = 1 << 19; Z = np.abs(np.fft.rfft(w, m)); q = int(g * m / sr); r = max(3, int(q * 0.03)); j = q - r + np.argmax(Z[q - r:q + r]); a0, b0, c0 = np.log(Z[j - 1:j + 2] + 1e-12); j = j + (a0 - c0) / (2 * (a0 - 2 * b0 + c0))
    return j * sr / m
def bands(x, sr):
    S = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / sr); t = S.sum() + 1e-20
    return [10 * math.log10(S[(f >= a) & (f < b)].sum() / t + 1e-9) for a, b in ((0, 60), (60, 200), (200, 800), (800, 2500), (2500, 5000), (5000, 16000))]
if __name__ == '__main__':
    print(f"{'file':<16}{'dur':>5} {'peak':>5} {'rms':>6} {'pitch':>16}  sub  low  mid  upm  hars air   attack  click")
    for p in sys.argv[1:]:
        x, sr = load(p); m = x.mean(axis=1); n = len(m); a, b = int(min(0.25 * n, 0.4 * sr)), int(min(0.75 * n, 1.6 * sr)); s = m[a:b]
        try: f = f0(s, sr); md = 69 + 12 * math.log2(f / 440); note = f"{NAMES[round(md) % 12]}{round(md) // 12 - 1} {100 * (md - round(md)):+.0f}c {f:.0f}"
        except Exception: note = '-'
        env = np.abs(m); k = max(1, sr // 200); e = env[:n // k * k].reshape(-1, k).max(axis=1); at = np.argmax(e > 0.7 * e.max()) * k / sr
        d = np.abs(np.diff(m, 2)); click = d.max() / (np.percentile(d, 99.5) + 1e-6)
        print(f"{p.split('/')[-1][:-4]:<16}{n / sr:5.2f} {np.abs(x).max():5.2f} {20 * math.log10(np.sqrt((m ** 2).mean()) + 1e-9):6.1f} {note:>16} " + ' '.join(f'{v:4.0f}' for v in bands(m, sr)) + f"  {at * 1000:6.0f}ms {click:5.1f}  ends {abs(m[0]):.3f}/{abs(m[-1]):.3f}")
