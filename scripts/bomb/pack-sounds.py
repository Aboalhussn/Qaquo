# Builds src/bomb/sound/bomb.mp3 and parts.js from recordings. Where they come from: src/bomb/sound/CREDITS.md
#   python3 -I scripts/bomb/pack-sounds.py <folder with the sources>      needs ffmpeg and numpy
import sys, os, json, subprocess as sp, numpy as np
R = 44100; SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/bomb/sound/')
def ff(x, af): return np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32).copy()
def load(p, rate=1.0, af=''): # rate: slower and lower below 1, like a tape
    f = f'aresample={R}' + (f',asetrate={int(R * rate)},aresample={R}' if rate != 1 else '') + (',' + af if af else '')
    return np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, p), '-af', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).copy()
def onset(x, th=.04, pre=.003): i = int(np.nonzero(np.abs(x) > np.abs(x).max() * th)[0][0]); return x[max(0, i - int(pre * R)):].copy()
def cut(x, a, b): return x[int(a * R):int(b * R)].copy()
def fade(x, t=None, out=.05, inn=.001): x = x[:int(t * R)].copy() if t else x.copy(); n = min(len(x), int(out * R)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; m = max(2, min(len(x), int(inn * R))); x[:m] *= np.linspace(0, 1, m); return x
def peak(x, g=1.0): return x * (g / (np.abs(x).max() + 1e-9))
def mix(*l): # (sound, seconds, share)
    n = max(int(at * R) + len(x) for x, at, g in l); y = np.zeros(n, np.float32)
    for x, at, g in l: i = int(at * R); y[i:i + len(x)] += peak(x) * g
    return y
def warm(x, k): x = peak(x); return np.tanh(x * k) / np.tanh(k)
# How loud ears find it: the K curve of ITU-R BS.1770, the loudest 0.4 s (short sounds: over their own length, at least 0.1 s)
def kw(x): S = np.fft.rfft(x, len(x) + 4096); f = np.fft.rfftfreq(len(x) + 4096, 1 / R); w = 2 * np.pi * f; s = 1j * w; w0 = 2 * np.pi * 38.1; hp = s * s / (s * s + w0 / .5 * s + w0 * w0); w1 = 2 * np.pi * 1682; A = 10 ** (4 / 40); sh = A * (A * s * s + np.sqrt(A) / .707 * w1 * s + w1 * w1) / (s * s + np.sqrt(A) / .707 * w1 * s + A * w1 * w1); return np.fft.irfft(S * hp * sh)[:len(x)]
def loud(x): y = kw(x) ** 2; n = max(int(.1 * R), min(len(y), int(.4 * R))); c = np.concatenate([[0], np.cumsum(np.concatenate([y, np.zeros(max(0, n - len(y)))]))]); return -0.691 + 10 * np.log10(((c[n:] - c[:-n]) / n).max() + 1e-12)
def level(x, lufs=-18.0, top=.89): # equally loud, peaks rounded off softly where they would go over
    x = x - x.mean(); g = 10 ** ((lufs - loud(x)) / 20); y = x * g
    for _ in range(4):
        z = np.where(np.abs(y) > .6 * top, np.sign(y) * (.6 * top + .4 * top * np.tanh((np.abs(y) - .6 * top) / (.4 * top))), y); d = lufs - loud(z)
        if d < .3: break
        y = y * 10 ** (min(d, 3) / 20)
    return z.astype(np.float32)
def loop(x, x_t): # the end melts into the beginning, equally strong
    n = int(x_t * R); k = np.linspace(0, np.pi / 2, n); y = x[:-n].copy(); y[:n] = y[:n] * np.sin(k) + x[-n:] * np.cos(k); return y
HI = 'highpass=f=110,equalizer=f=2600:t=q:w=1:g=9'
S = {}; L = {}
# ---- the bomb
tk = [onset(load(f'ctick{i}.wav', r, 'highpass=f=250')) for i, r in ((1, 1.06), (4, 1.0), (2, 1.0), (3, 1.04))]
S['tick'] = [fade(x, .13, .06) for x in tk]
big = load('oc_CLOCKTick_ClockCreepy_OS_01.ogg', 1, 'highpass=f=180'); i = int(np.argmax(np.abs(big))); big = big[max(0, i - int(.012 * R)):][:int(.3 * R)]
S['tock'] = [fade(mix((onset(load(f'ctick{i}.wav', r, 'highpass=f=200')), 0, 1), (big, 0, .55), (onset(load('oc_UIClick_WoodBack_OS_01.ogg', w, 'highpass=f=200')), 0, .6)), .22, .12) for i, r, w in ((1, .84, 1.0), (4, .74, .88))]
fz = load('fuse.ogg', 1, 'highpass=f=1500,lowpass=f=12000'); rs = np.random.default_rng(5); n = int(2.6 * R); f0 = np.zeros(n + R, np.float32)
for k in range(26): g = cut(fz, *(lambda a: (a, a + .22))(rs.uniform(.02, .28))); w = np.hanning(len(g)); j = int(k * .1 * R); f0[j:j + len(g)] += peak(g * w) * rs.uniform(.5, 1)
cr = np.tile(load('fire-crackling.wav', 1.2, 'highpass=f=1100'), 2); cr2 = np.tile(load('fire-crackling.ogg', 1.45, 'highpass=f=1500'), 3) # real embers over the hiss of a real fuse
L['fuse'] = loop(peak(f0[int(.1 * R):][:int(2.4 * R)]) * .28 + peak(cr[:int(2.4 * R)]) * .9 + peak(cr2[int(.4 * R):][:int(2.4 * R)]) * .7, .25)
slap = lambda i, r=1.0: onset(load(f'oc_FGHTImpt_PunchHarder_OS_0{i}.ogg', r, 'highpass=f=120,equalizer=f=1800:t=q:w=1:g=8'))
S['pass'] = [fade(mix((slap(1, a), 0, 1), (onset(load('oc_UIClick_CasualPopsConfirm_OS_01.ogg', b)), .01, .5), (onset(load('sw_Quick_Rise_2.wav', 1.25)), .05, .5)), .6, .2) for a, b in ((1.1, 1), (1.22, .9))]
S['got'] = [fade(mix((slap(4, .9), 0, .9), (onset(load('squeak2.wav', .92)), .03, .75), (onset(load('wind1.wav', 1.5, 'highpass=f=180,equalizer=f=1500:t=q:w=1:g=10'), .1), .22, .9)), .95, .2)]
S['throw'] = [fade(mix((onset(load('oc_SWSH_Swoosh_OS_06.ogg', 1.05, HI)), 0, 1), (onset(load('oc_CLOTHMvmt_ClothingMovement_OS_02.ogg', 1.1)), 0, .4)), .42, .2)]
a, b, c = [onset(load(f'oc_SWSH_Swoosh_OS_0{i}.ogg', 1.35, 'highpass=f=150,equalizer=f=1500:t=q:w=1:g=6'), .03) for i in (4, 6, 1)]; w = np.zeros(int(1.55 * R), np.float32) # a bomb that tumbles: three swishes, round and round
for k, x in enumerate((a, b, c, a, b)): j = int((.02 + k * .31) * R); q = peak(x)[:max(0, len(w) - j)]; w[j:j + len(q)] += q
L['whoosh'] = w[int(.31 * R):int(1.24 * R)] # whole turns, so it closes by itself
S['back'] = [fade(onset(load('sw_Fast_Fall_Rise.wav', 1.12)), .68, .1)]
S['no'] = [fade(onset(load('oc_UIAlert_WoodError_OS_01.ogg', 1, HI)), .34, .1)]
S['boom'] = [fade(warm(mix((onset(load('cannon_01.ogg', .82)), 0, 1), (onset(load('bang_01.ogg', .6)), .012, 1), (onset(load('bang_06.ogg', 1.05)), 0, .55), (onset(load('fw_02.ogg', .9)), .3, .34), (onset(load('oc_WOODImpt_LargeWoodDrop_OS_01.ogg', .8)), .02, .5)), 1.7), 1.9, .9)]
S['sky'] = [fade(mix((onset(load('sw_Fast_Rise.wav', .82)), 0, .8), (onset(load('sw_Quick_High.wav', 1.12)), 1.0, .5), (onset(load('fw_05.ogg', 1.1, 'lowpass=f=3800')), 1.62, .75), (onset(load('fw_02.ogg', 1.1, 'lowpass=f=6000')), 1.7, .4)), 2.6, .5)]
# ---- the round
S['count'] = [fade(onset(load('oc_UIClick_WoodConfirm_OS_01.ogg', .94, 'highpass=f=160')), .2, .1)]
S['go'] = [fade(onset(load('horn.wav', 1.0, 'highpass=f=150')), .62, .08)]
S['win'] = [fade(mix((onset(load('oc_MUSCStngr_VictoryMallet_OS_01.ogg')), 0, 1), (onset(load('cracker1.wav')), .02, .5), (onset(load('cracker2.wav')), .86, .4)), 2.7, .7)]
S['lose'] = [fade(mix((onset(load('oc_MUSCStngr_LossMallet_OS_01.ogg', 1.05)), 0, 1), (onset(load('sw_Wobble_Fall.wav')), .9, .42)), 3.0, .6)]
hb = warm(load('heart.flac', 1.7), 5); hb = ff(hb, 'highpass=f=90,equalizer=f=260:t=q:w=1:g=8,lowpass=f=1400'); hb = fade(onset(hb, .1), .5, .15); h = np.zeros(int(.86 * R), np.float32); h[:len(hb)] = hb; L['near'] = h
# ---- things to take and use
S['star'] = [fade(mix((onset(load('oc_UIMisc_BelltreeUp_OS_01.ogg', 1.15)), 0, 1), (onset(load('oc_UIClick_CasualPopsConfirm_OS_01.ogg', 1.3)), 0, .5)), 1.0, .5)]
S['box'] = [fade(mix((onset(load('oc_OBJLug_CaseOpen_OS_01.ogg', 1.15, HI)), 0, 1), (onset(load('sw_Quick_Rise.wav', 1.2)), .1, .4)), .62, .2)]
S['push'] = [fade(mix((onset(load('airmove.wav', 1.1, 'highpass=f=90,equalizer=f=1500:t=q:w=1:g=8'), .15), 0, 1), (slap(3, .8), .05, .7), (onset(load('rb_sfx100v2_air_03.ogg', .7)), .03, .4)), .75, .35)]
S['spring'] = [fade(mix((onset(load('oc_TOONBoing_BounceCartoony_OS_03.ogg', 1.05)), 0, 1), (onset(load('rb_spring_02.ogg', .9)), 0, .45)), .95, .4)]
S['smoke'] = [fade(mix((onset(load('steam1.wav', .7, 'highpass=f=300,lowpass=f=7000')), 0, .9), (load('gas.ogg', .6, 'lowpass=f=4000,highpass=f=300')[:int(1.5 * R)], .02, .6), (onset(load('kn_impactSoft_heavy_0.ogg', 1, HI)), 0, .5)), 1.4, 1.0)]
# ---- feet and hands
S['jump'] = [fade(mix((onset(load(f'oc_WHSH_WhooshSmall_OS_0{i}.ogg', .95, HI)), 0, .8), (onset(load(f'oc_CLOTHMvmt_ClothingMovement_OS_0{j}.ogg', 1.15, 'highpass=f=200')), 0, .7)), .26, .12) for i, j in ((2, 2), (3, 1))]
S['land'] = [fade(onset(load(f'oc_FEETHmn_ShoeConcreteLand_OS_0{i}.ogg', .96, HI)), .2, .1) for i in (1, 2)]
S['step'] = [fade(onset(load(f'oc_FEETHmn_ShoeConcrete{k}_OS_0{i}.ogg', 1, HI)), .13, .06) for k, i in (('Run', 2), ('Run', 3), ('Run', 4), ('Walk', 2), ('Walk', 4))]
sc = [cut(load(f'scrape{i}.wav', 1.1, 'highpass=f=220,equalizer=f=1800:t=q:w=.8:g=6,lowpass=f=7000'), .1, .98) for i in (1, 2)]; L['slide'] = loop(sum(peak(x) for x in sc), .2)
S['climb'] = [fade(mix((onset(load(f'oc_CLOTHMvmt_MovementWithGear_OS_0{i}.ogg', 1.15, 'highpass=f=160')), 0, .8), (onset(load('kn_impactSoft_medium_0.ogg' if os.path.exists(os.path.join(SRC, 'kn_impactSoft_medium_0.ogg')) else 'kn_impactSoft_heavy_1.ogg', 1.2, HI)), .0, .6)), .4, .15) for i in (1, 4)]
S['pad'] = [fade(mix((onset(load('oc_TOONBoing_BounceCartoony_OS_01.ogg', .78)), 0, 1), (onset(load('kn_impactSoft_heavy_2.ogg', .9, HI)), 0, .8)), .7, .35)]
# ---- the map falls apart
S['shake'] = [fade(mix((cut(load('oc_CHAINMvmt_ChainsCreepy_OS_02.ogg', .9, 'highpass=f=200,lowpass=f=7000'), .5, 1.9), 0, .7), (onset(load('oc_WOODFric_LargeWoodMetalDrag_OS_01.ogg', 1.2)), .05, .8), *[(onset(load(f'rb_metal_sheet_0{1 + k % 5}.ogg', .8)), .08 + k * .21, .4 + .05 * k) for k in range(5)]), 1.4, .3, .05)]
S['fall'] = [fade(warm(mix((onset(load('rb_metal_falling_01.ogg', .7)), .1, .8), (onset(load('oc_WOODImpt_LargeWoodDrop_OS_01.ogg', .9)), .28, 1), (onset(load('rb_metal_slam_01.ogg', .75)), .3, .9), (onset(load('oc_METLImpt_BucketDrop_OS_01.ogg', .8)), .55, .5), (onset(load('sw_Fast_Drop.wav', .9)), 0, .3)), 1.4), 1.9, .7)]
LUFS = {'boom': -13, 'fall': -15, 'step': -20, 'land': -19, 'jump': -21, 'climb': -21, 'tick': -18, 'fuse': -22, 'near': -20}
y = [np.zeros(int(.1 * R), np.float32)]; y[0][-int(.05 * R)] = .9; GAP = np.zeros(int(.09 * R), np.float32); y.append(GAP); pos = sum(map(len, y)); T = {}; LT = {}
print('name        seconds  LUFS   peak')
for D, out in ((S, T), (L, LT)):
    for n, l in D.items():
        for x in (l if D is S else [l]):
            z = level(x, LUFS.get(n, -18)); pad = np.concatenate([z[-int(.04 * R):], z, z[:int(.04 * R)]]) if D is L else z; at = pos + (int(.04 * R) if D is L else 0); e = [round(at / R, 5), len(z) if D is L else round(len(z) / R, 3)]
            if D is S: out.setdefault(n, []).append(e)
            else: out[n] = e
            y += [pad, GAP]; pos += len(pad) + len(GAP); print(f'{n:10} {len(z) / R:6.2f} {loud(z):7.1f} {np.abs(z).max():6.2f}')
z = np.concatenate(y); f = OUT + 'bomb.mp3'; sp.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', f], input=z.tobytes(), check=True)
open(OUT + 'parts.js', 'w').write('// Made by scripts/bomb/pack-sounds.py: where each recording lies in bomb.mp3. PARTS: [start, length] in seconds, several takes for some.\n// LOOPS: [start in seconds, length in samples at 44100]. A lone tick at 0.05 s tells how much silence this browser\'s mp3 decoder puts in front.\nexport const TICK = 0.05;\nexport const PARTS = ' + json.dumps(T, separators=(',', ':')) + ';\nexport const LOOPS = ' + json.dumps(LT, separators=(',', ':')) + ';\n')
print(round(len(z) / R, 1), 's', os.path.getsize(f) // 1024, 'KB')
