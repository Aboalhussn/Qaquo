# Builds src/race/sound/cars.mp3 and cars.js. Sources and licences: src/race/sound/CREDITS.md
#   python3 scripts/pack-cars.py <folder with the originals> <out folder>     needs numpy, scipy, ffmpeg
import sys, re, json, subprocess, tempfile, os, wave, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
SRC, OUT = sys.argv[1] + '/', sys.argv[2] + '/'; SR = 44100; TMP = tempfile.mkdtemp() + '/'; db = lambda v: 10 ** (v / 20)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
def save(f, x):
    w = wave.open(f, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
def lufs(x):
    save(TMP + 'l.wav', np.tile(x, max(1, int(np.ceil(3 * SR / len(x))))) * .5)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-nostats', '-i', TMP + 'l.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]) + 6.02
level = lambda x, to: x * db(to - lufs(x))
def even(x, win=.25, amt=.85):   # irons out swells, wraps round
    n = int(win * SR); e = np.sqrt(np.convolve(np.concatenate([x[-n:], x, x[:n]]) ** 2, np.hanning(n) / np.hanning(n).sum(), 'same')[n:-n]); return x * np.clip((e.mean() / (e + 1e-4)) ** amt, .4, 2.5)
def seamless(x, want, xf=.08):   # the best matching end point, then a short crossfade: closes without a click
    m = int(xf * SR); a = x[:m]; lo, hi = int((want - .35) * SR), min(len(x) - m, int((want + .35) * SR)); seg = x[lo:hi + m]
    s = np.correlate(seg, a, 'valid') / ((np.sqrt(np.convolve(seg ** 2, np.ones(m), 'valid')) + 1e-9) * np.linalg.norm(a)); i = int(s.argmax()); n = lo + i; t = np.linspace(0, 1, m)
    w1, w0 = (t, 1 - t) if s[i] > .6 else (np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)); o = x[:n].copy(); o[:m] = a * w1 + x[n:n + m] * w0; return o
def bp(x, lo, hi, n=2): return sosfiltfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def engine(f, want, off, lift):  # lift: the middle comes up, so a phone's small speaker carries the motor too
    o = even(seamless(bp(load(f)[int(off * SR):], 45, 7000), want)); o3 = np.tile(o, 3); o3 = o3 + lift * bp(o3, 350, 2600, 1); return level(o3[len(o):2 * len(o)], -20)
def skid(f, want, off): return level(even(seamless(bp(load(f)[int(off * SR):], 250, 6000), want, .2), .15, .7), -20)
def swoosh(i, r): x = load(f'SWSH_Swoosh_OS_0{i}.ogg'); return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def nitro():
    x = bp(load('stk-nitro.ogg')[SR:int(2.7 * SR)], 70, 8000); t = np.arange(len(x)) / SR; return x * np.clip(t / .03, 0, 1) * np.where(t < .55, 1, np.exp(-(t - .55) / .3)) * np.clip((len(x) / SR - t) / .08, 0, 1)
def swooshes(): a, b = swoosh(3, .55), swoosh(6, .85); m = np.zeros(max(len(a), len(b))); m[:len(a)] += a; m[:len(b)] += b * .7; return m
CAR = 'VEHCar_CarEngine'
LOOPS = {'light': engine('kenney-engine.ogg', 7, .2, 1.0), 'moto': engine('kenney-engine-motorcycle.ogg', 7, .2, 1.0), 'smooth': engine('stk-engine_small.ogg', 3.4, .05, 2.2),
         'slow': engine(CAR + 'Slow_LOOP_01.ogg', 3.6, .05, 1.8), 'fast': engine(CAR + 'High_LOOP_01.ogg', 3.4, .05, 1.8), 'skidA': skid('kenney-skid.ogg', 2.6, .2), 'skidB': skid('stk-skid.ogg', 2.4, .1)}
ONCE = {'boostA': level(nitro(), -22.5), 'boostB': level(swooshes(), -20)}
gap = np.zeros(int(.09 * SR)); tick = np.zeros(int(.1 * SR)); tick[int(.05 * SR)] = .9; y = [tick, gap]; pos = len(tick) + len(gap); T = {}
for name, x in {**LOOPS, **ONCE}.items():
    assert abs(x).max() < .98, (name, abs(x).max()); m = int(.06 * SR) if name in LOOPS else 0                       # a loop has its own end in front and its start behind, so the mp3 is right at the seam
    T[name] = [round((pos + m) / SR, 5), len(x)]; part = np.concatenate([x[-m:], x, x[:m]]) if m else x; y += [part, gap]; pos += len(part) + len(gap)
os.makedirs(OUT, exist_ok=True); save(TMP + 'a.wav', np.concatenate(y))
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', TMP + 'a.wav', '-c:a', 'libmp3lame', '-b:a', '96k', OUT + 'cars.mp3'], check=True)
open(OUT + 'cars.js', 'w').write('// Made by scripts/pack-cars.py: where each recording lies in cars.mp3, [start in seconds, length in samples at 44100].\n// A lone tick at 0.05 s tells how much silence the mp3 decoder of this browser puts in front.\nexport const TICK = 0.05;\nexport const PARTS = ' + json.dumps(T) + ';\n')
print(T, os.path.getsize(OUT + 'cars.mp3') // 1024, 'KB', {k: round(abs(v).max(), 2) for k, v in {**LOOPS, **ONCE}.items()})
