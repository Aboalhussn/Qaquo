// Builds src/skins/sound/shop.mp3 and shop.js: the sounds of the skin shop and the chests. Every one is cut and layered out of real recordings
// that are already in the game (src/battle/sound/guns.mp3 and one part of src/race/sound/cars.mp3, all CC0): nothing here is made by a machine.
//   node scripts/skins/sounds.mjs        needs ffmpeg
import { execFileSync } from 'node:child_process'; import { mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { PACKS } from '../../src/battle/sound/guns.js'; import { PARTS } from '../../src/race/sound/cars.js';
const at = p => fileURLToPath(new URL('../../' + p, import.meta.url)), GUNS = at('src/battle/sound/guns.mp3'), CARS = at('src/race/sound/cars.mp3'), RATE = 44100, dir = mkdtempSync(join(tmpdir(), 'qaquo-')), ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const whoosh = [CARS, PARTS.boostA[0], PARTS.boostA[1] / 44100], from = (name, i = 0) => (name === 'whoosh' ? whoosh : [GUNS, ...PACKS[0][name][i]]);
// A layer: [recording, take, when it starts, loudness, speed (lower = deeper and longer), { lp, hp: filters in Hz, cut: seconds kept, fade: seconds of the end, rise: backwards, echo }]
const ring = (at, g, r, o = {}) => ['bounce', at * 10 % 2 | 0, at, g, r, { hp: 500, ...o }];
const RECIPES = {
  land: [0.9, [['hit:launcher', 0, 0, 1, 0.95, { lp: 520, cut: 0.75, fade: 0.5 }], ['hit:rifle', 0, 0, 0.9, 0.62], ['hit:pistol', 1, 0.035, 0.6, 0.75], ['reload:shotgun', 0, 0.09, 0.22, 0.8, { cut: 0.4, fade: 0.2 }], ['hit:smg', 0, 0.2, 0.35, 0.8]]],
  shake: [0.62, [['hit:smg', 0, 0, 0.8, 0.8], ['hit:shotgun', 0, 0.09, 0.6, 0.9], ['hit:smg', 0, 0.2, 0.85, 0.72], ['hit:shotgun', 0, 0.3, 0.6, 0.95], ['hit:smg', 0, 0.41, 0.7, 0.8], ring(0.05, 0.16, 0.8), ring(0.25, 0.14, 0.86), ring(0.4, 0.12, 0.8)]],
  burst: [1.7, [['hit:launcher', 0, 0, 0.85, 1.15, { fade: 0.5 }], ['hit:shotgun', 0, 0, 0.7, 0.6], ['whoosh', 0, 0.02, 0.55, 1.1, { cut: 1.2, fade: 0.8 }], ['hit:blade', 0, 0.03, 0.3, 1.2, { hp: 700 }], ring(0.08, 0.3, 0.9), ring(0.16, 0.26, 1.12), ring(0.24, 0.24, 1.35), ring(0.33, 0.2, 1.8), ring(0.45, 0.14, 1.5), ring(0.58, 0.1, 1.8)]],
  whoosh: [0.62, [['whoosh', 0, 0, 0.7, 1.45, { cut: 0.55, fade: 0.35, hp: 200 }], ['blade', 0, 0, 0.35, 1.25, { cut: 0.4, fade: 0.25, hp: 900 }]]],
  rare: [0.8, [ring(0, 0.8, 1), ring(0.09, 0.8, 1.5, { echo: 1 }), ['catch', 0, 0, 0.35, 1.2]]],
  royal: [1.3, [['hit:launcher', 0, 0, 0.4, 1.3, { lp: 700, cut: 0.6, fade: 0.4 }], ring(0, 0.7, 0.8), ring(0.1, 0.7, 1), ring(0.2, 0.75, 1.2), ring(0.31, 0.85, 1.6, { echo: 1 }), ['slowed', 0, 0.05, 0.3, 1.1, { hp: 900 }]]],
  legend: [3, [['hit:launcher', 0, 0, 1, 0.7, { lp: 900, fade: 1 }], ['hit:shotgun', 0, 0, 0.7, 0.55], ['whoosh', 0, 0, 0.5, 0.8, { fade: 1 }], ['slowed', 0, 0.04, 0.45, 0.7, { hp: 700, echo: 1 }], ['hit:blade', 1, 0.02, 0.4, 0.8, { hp: 600 }], ...[[0.1, 0.8], [0.24, 1], [0.38, 1.2], [0.52, 1.6], [0.8, 1.2], [0.94, 1.6], [1.1, 2]].map(([t, r], i) => ring(t, 0.62 + i * 0.03, r, { echo: 1 })), ['slowed', 0, 1.1, 0.3, 1, { hp: 900, echo: 1 }]]],
  rise: [1.5, [['hit:launcher', 0, 0, 0.9, 0.85, { rise: 1, lp: 420 }], ['whoosh', 0, 0.1, 0.5, 1.2, { rise: 1, cut: 1.4, lp: 1800 }]]],
  bead: [0.1, [ring(0, 0.8, 2, { cut: 0.09, fade: 0.07 }), ['hit:smg', 0, 0, 0.35, 2.2, { cut: 0.05, fade: 0.03 }]]],
  buy: [0.75, [['swap', 0, 0, 0.7, 1.15], ['hit:shotgun', 0, 0.1, 0.5, 1.2], ring(0.12, 0.6, 1.2), ring(0.2, 0.7, 1.8, { echo: 1 })]],
  wear: [0.5, [['swap', 0, 0, 0.95, 1], ['hit:pistol', 0, 0.16, 0.45, 1.1]]],
  poor: [0.35, [['empty', 0, 0, 0.8, 0.72], ['hit:smg', 0, 0.09, 0.7, 0.62]]],
  tap: [0.09, [['hit:smg', 0, 0, 0.7, 1.5, { cut: 0.07, fade: 0.04 }]]],
};
// a lone tick at 0.05 s tells the page how much silence its mp3 decoder puts in front
const GAP = 0.08, out = {}, files = []; let t = 0.25; const tick = join(dir, 'tick.wav'); ff(['-ss', String(PACKS[0].bounce[0][0]), '-t', '0.02', '-i', GUNS, '-af', 'afade=t=out:d=0.012:st=0.008,volume=0.9,adelay=50:all=1,apad=whole_dur=0.25,atrim=0:0.25', '-ar', RATE, '-ac', 1, tick]); files.push(tick);
for (const [name, [len, layers]] of Object.entries(RECIPES)) {
  const args = [], chains = layers.map(([src, take, when, g, r, o = {}], i) => { const [file, s, l] = from(src, take), d = Math.min(l, (o.cut ?? 9) * r); args.push('-ss', String(s), '-t', String(d), '-i', file); const real = d / r, fade = Math.min(o.fade ?? real * 0.35, real);
    return `[${i}]aresample=${RATE},asetrate=${Math.round(RATE * r)},aresample=${RATE}${o.rise ? ',areverse' : ''}${o.hp ? `,highpass=f=${o.hp}` : ''}${o.lp ? `,lowpass=f=${o.lp}` : ''},${o.rise ? `afade=t=in:d=${(real * 0.7).toFixed(3)}` : `afade=t=out:st=${(real - fade).toFixed(3)}:d=${fade.toFixed(3)}`}${o.echo ? ',apad=pad_dur=1.2,aecho=0.9:0.7:70|140|230:0.42|0.26|0.14' : ''},volume=${g},adelay=${Math.round(when * 1000)}:all=1,apad=whole_dur=${len}[l${i}]`; });
  const f = join(dir, name.replace(/\W/g, '') + '.wav'), mix = `${chains.join(';')};${layers.map((_, i) => `[l${i}]`).join('')}amix=inputs=${layers.length}:normalize=0:duration=longest,atrim=0:${len},afade=t=out:st=${(len * 0.8).toFixed(3)}:d=${(len * 0.2).toFixed(3)}`;
  ff([...args, '-filter_complex', mix, '-ar', RATE, '-ac', 1, '-c:a', 'pcm_f32le', f + '.raw.wav']);
  const peak = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `amovie=${f}.raw.wav,asetnsamples=n=${Math.ceil(len * RATE)}:p=1,astats=metadata=1:reset=1`, '-show_entries', 'frame_tags=lavfi.astats.Overall.Peak_level', '-of', 'json'], { encoding: 'utf8' })).frames.map(q => +q.tags['lavfi.astats.Overall.Peak_level']); const gain = -1.5 - Math.max(...peak);
  ff(['-i', f + '.raw.wav', '-af', `volume=${gain.toFixed(2)}dB,apad=whole_dur=${(len + GAP).toFixed(3)},atrim=0:${(len + GAP).toFixed(3)}`, '-ar', RATE, '-ac', 1, f]); files.push(f); out[name] = [+t.toFixed(4), len]; t += len + GAP;
}
const list = join(dir, 'list.txt'); writeFileSync(list, files.map(f => `file '${f}'`).join('\n')); const mp3 = at('src/skins/sound/shop.mp3'); ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-b:a', '80k', '-map_metadata', '-1', mp3]);
writeFileSync(at('src/skins/sound/shop.js'), `// Made by scripts/skins/sounds.mjs: where each sound lies in shop.mp3, [start, length] in seconds. A lone tick at 0.05 s tells how much silence the mp3 decoder of this browser puts in front.\nexport const TICK = 0.05;\nexport const PARTS = ${JSON.stringify(out)};\n`);
rmSync(dir, { recursive: true }); console.log(out, statSync(mp3).size);
