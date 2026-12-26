// Words of the race screens: Iraqi Arabic first, English second. Digits stay 0-9 in both.
import { LANG, onLang as onGame } from '../../lang/index.js'; // chosen in the game's settings
const KEY = 'qaquo.lang';
export const TEXT = {
  ar: {
    lap: 'لفة', kmh: 'كم/س', go: 'يلا!',
    finalLap: 'آخر لفة!', bestLapNow: 'أسرع لفة إلك!',
    wrongWay: 'ماشي بالعكس!', wrongWaySub: 'لفّ وارجع',
    bombBy: 'رمّانة {name} صابتك!', bombOwn: 'رمّانتك صابتك!', bombAny: 'انفجرت بيك رمّانة!',
    slowBy: 'سرعتك نزلت بسبب {name}', slowAny: 'سرعتك نزلت',
    youHit: 'صبت {name}!', youSlowed: 'بطّأت اللي گدامك!', shieldSaved: 'الدرع حماك!', shieldOther: 'درع {name} صدّها!',
    rocket: 'انطلاقة صاروخ!', stall: 'طفى المحرك!', stallSub: 'دست بنزين من وكت',
    finished: 'خلّصت!', place: 'المركز {n}', waiting: 'ننتظر الباقين',
    pause: 'وقفة', resume: 'كمّل', quit: 'اطلع من السباق', soundOn: 'شغّل الصوت', soundOff: 'سكّت الصوت', musicOn: 'شغّل الموسيقى', musicOff: 'سكّت الموسيقى', pauseHint: 'وقّف السباق',
    pickKart: 'اختار سيارتك', laps: 'كم لفة؟', start: 'يلا نبدي',
    sameSpeed: 'كلهن نفس السرعة، اختار اللي يعجبك',
    results: 'النتائج', time: 'الوقت', bestLap: 'أسرع لفة', you: 'انت', racing: 'بعده يسوق', dnf: 'ما كمّل',
    rematch: 'نعيدها', back: 'رجوع', change: 'غيّر السيارة',
    gas: 'بنزين', brake: 'بريك', drift: 'درفت', item: 'استعمل', left: 'يسار', right: 'يمين',
  },
  en: {
    lap: 'Lap', kmh: 'km/h', go: 'GO!',
    finalLap: 'Final lap!', bestLapNow: 'Your best lap!',
    wrongWay: 'Wrong way!', wrongWaySub: 'Turn around',
    bombBy: '{name} got you!', bombOwn: 'You hit yourself!', bombAny: 'Direct hit!',
    slowBy: '{name} slowed you down', slowAny: 'Slowed down',
    youHit: 'You hit {name}!', youSlowed: 'You slowed the one ahead!', shieldSaved: 'Shield saved you!', shieldOther: "{name}'s shield held!",
    rocket: 'Rocket start!', stall: 'Engine stalled!', stallSub: 'Gas pressed too early',
    finished: 'Finished!', place: '{n} place', waiting: 'Waiting for the others',
    pause: 'Paused', resume: 'Resume', quit: 'Leave the race', soundOn: 'Sound on', soundOff: 'Mute', musicOn: 'Music on', musicOff: 'Music off', pauseHint: 'Pause',
    pickKart: 'Pick your kart', laps: 'How many laps?', start: 'Start race',
    sameSpeed: 'All drive the same. Pick your favourite.',
    results: 'Results', time: 'Time', bestLap: 'Best lap', you: 'You', racing: 'Still racing', dnf: 'Did not finish',
    rematch: 'Race again', back: 'Back', change: 'Change kart',
    gas: 'Gas', brake: 'Brake', drift: 'Drift', item: 'Use item', left: 'Left', right: 'Right',
  },
};

const ok = l => l === 'ar' || l === 'en';
export function savedLang() { try { const l = localStorage.getItem(KEY); return ok(l) ? l : null; } catch { return null; } }
let lang = LANG;
const subs = new Set();

export const getLang = () => lang;
export const dirOf = () => (lang === 'ar' ? 'rtl' : 'ltr');
// One language for the whole page: the HUD and the touch buttons both follow it.
export function changeLang(l, remember = true) {
  if (!ok(l)) return;
  if (remember) try { localStorage.setItem(KEY, l); } catch { /* private mode */ }
  if (l === lang) return;
  lang = l; for (const f of subs) f(l);
}
onGame(l => changeLang(l, false)); // the settings change it for the whole game
export function onLang(f) { subs.add(f); return () => subs.delete(f); }
export const t = (key, vars) => {
  const s = TEXT[lang][key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s;
};
// Accepts 'text' or { ar, en }
export const pick = v => (v && typeof v === 'object' ? v[lang] ?? v.en ?? v.ar ?? '' : v ?? '');
export function time(sec, digits = 2) {
  if (sec == null || !isFinite(sec)) return '';
  const p = 10 ** digits, n = Math.max(0, Math.floor(sec * p + 1e-6)), m = Math.floor(n / (60 * p)), r = n - m * 60 * p;
  return `${m}:${String(Math.floor(r / p)).padStart(2, '0')}.${String(r % p).padStart(digits, '0')}`;
}
