// Fake race to look at the UI alone. ?screen=menu|race|results&lang=ar|en
import { TRACK } from '../../../shared/layout.js';
import { createInput } from '../input/index.js';
import { createKart, createRaceState } from '../sim/state.js';
import { createHud } from '../ui/hud.js';

const q = new URLSearchParams(location.search);
const names = [['sagr', 'صقر', 'Sagr', 0xf0202c, 'المتسابق', 'Young racer'], ['k2', 'نحلة', 'Nahla', 0xffc21a, 'زرافة', 'Giraffe'], ['k3', 'موجة', 'Moja', 0x28b4ff, 'فيل', 'Elephant'],
  ['k4', 'نخلة', 'Nakhla', 0x7fd12b, 'الميكانيكية', 'Mechanic girl'], ['k5', 'جمرة', 'Jamra', 0xff7a1a, 'جمل', 'Camel'], ['k6', 'ليل', 'Layl', 0x8b4dff, 'العملاق', 'Muscular giant']];
export const karts = Object.fromEntries(names.map(([id, ar, en, color, dar, den]) => [id, { name: { ar, en }, driver: { ar: dar, en: den }, color }]));

document.body.insertAdjacentHTML('afterbegin', '<svg style="position:fixed;inset:0;width:100%;height:100%" viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="42" fill="#7cc8ff"/><rect y="42" width="100" height="58" fill="#6fbf4a"/><path d="M46 42h8l46 48v10H0V90Z" fill="#6b7080"/><path d="M49.700 42h.6L53 100h-6Z" fill="#fff"/></svg>');
const log = window.calls = [];
const input = createInput({ root: document.body });
const hud = createHud({ root: document.body, lang: q.get('lang') ?? 'ar', track: TRACK, karts, on: Object.fromEntries(['start', 'rematch', 'quit', 'lang', 'pause'].map(n => [n, a => log.push([n, a])])) });
const state = createRaceState({ laps: 3 });
state.karts = names.map(([id], i) => createKart({ id: `p${i}`, kart: id, cpu: i > 0 }));
state.karts.forEach((k, i) => {
  const p = TRACK.at(700 - i * 37, (i % 3) * 3 - 3); k.position = { x: p.x, y: p.y, z: p.z };
  k.place = [3, 1, 2, 4, 5, 6][i]; k.speed = 29; k.lap = 1; k.bestLap = 43.214 + i * 0.377;
});
const finish = () => { state.phase = 'finished'; state.karts.forEach(k => { k.finished = k.place < 6; k.finishTime = k.place < 6 ? 128.4 + k.place * 1.913 : null; }); };
Object.assign(window, { hud, input, state, me: state.karts[0], finish, tick: (dt = 1 / 60, ev = []) => hud.update(state, 'p0', dt, ev) });
const s = q.get('screen') ?? 'menu';
state.clock = 83.46; if (s === 'results') finish();
window.tick(); hud.show(s, { state, localId: 'p0' }); input.setTouchVisible(s === 'race'); window.tick();
window.ready = true;
