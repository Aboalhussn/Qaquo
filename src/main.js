// قاقو, the whole game on one page: front screens, rooms, the race and the war, over one loaded world.
// ?r=1234 is a friend's invitation.
import './lang/names.js'; // first: names in shared/ get their language before anything reads them
import { LANG, RTL, T, onLang } from './lang/index.js';
import { loading } from './app/loading.js';
import { createStage } from './app/stage.js';
import { createBack } from './app/back.js';
import { phone } from './app/phone.js';
import { announce } from './app/drawn.js';
import { PLACE_KEY } from '../shared/places/index.js';
import { createSoloMenu } from './app/solo.js';
import { quality } from './app/quality.js';
import { createTour } from './app/tour.js';
import { createMusic } from './app/music.js';
import { wallet } from './app/wallet.js';
import { hush } from './app/double.js';
import { createPrizes } from './app/prize.js';
import { news as unseenCount, unseen } from './skins/seen.js';
import { createWorld } from './world/index.js';
import { createTracks } from './world/tracks.js';
import { createNet } from './net/net.js';
import { createLobby } from './net/lobby.js';
import { createResults } from './net/results.js';
import { createCouch } from './couch/index.js';
import { keepInk } from './paint/backlog.js';
import { createSoloCup } from './cup/solo.js';
import { createCupScreens } from './cup/index.js';

const net = createNet({ look: () => wallet.look }), lobby = createLobby(net, { phone, onSolo: (name, mode) => { myName = name; go('solo', mode); }, onNames: () => music.names() }); createResults(net); keepInk(net); const prizes = createPrizes(wallet, { spot: () => cups.spot }); prizes.watch(net); lobby.visible(false);
// Somebody stands in the inventory that was opened in a room: the points of a cup or the results call back to the room's screens, and so does the end of the room. First of all listeners, so the others find the room's page. A match that starts: meet().
net.on('room', r => { if (overRoom() && r.state === 'results') go('front'); }); net.on('left', () => { if (overRoom()) go('front'); }); wallet.on(() => net.dress());
const menu = createSoloMenu({ look: () => wallet.look, onBag: (mode, page = 0, kind = mode) => openBag(kind, { to: 'solo', mode, page }), onRace: o => { go('race'); race.solo(o.kart, o.laps, o.track, o.bots); }, onWar: o => soloWar(o), onPaint: o => soloWar(o, 'paint'), onBomb: o => soloWar(o, 'bomb'), onCup: o => cup.start(o), onBack: () => go('front') });
const music = createMusic({ front: lobby.root, solo: menu.root });
let stage = null, myName = '', where = 'front', world = null, tracks = null, race = null, raceDone = false, war = null, warNet = null, warKind = '', warNo = 0, warResults = null, up = false, couch = null, tour = null, ahead = 0; // ahead: the number of a war or paint client that is made ready behind the cup's table
let scanning = false; const cover = () => { if (stage) stage.covered = scanning || cups.covers || (up && (where === 'solo' || (where === 'front' && !!net.room && !online() && net.room.state !== 'results'))); }; // the pages for playing alone and the room hide the whole picture

// Only in the app: this phone as a joystick for the race on the computer. Its code comes when the button is pressed.
let scan = null; const openScan = async () => { try { const { createScan } = await import('./app/scan.js'); scan ||= createScan({ phone, onChange: on => { scanning = on; cover(); } }); if (where === 'front' && !net.room) scan.open(); } catch (e) { console.warn(e); lobby.error(T('صار خطأ. سد اللعبة وافتحها وجرّب مرة ثانية.')); } };

// The skin shop, over the start menu: openShop('all' | 'who' | 'arms' | 'cars' | 'chests'), all when nothing is said. Its code comes when it is opened first; a second quick press waits for the same one.
// openBag(mode, from): one's own skins, in the same room. from: { to: 'solo', mode, page } from the pages for playing alone; otherwise the start menu's play page, or the friends' room, which goes on behind it. Back leads there again.
let shop = null, shopping = 0, from = {};
const visit = async (tab, o, src, still) => { const no = ++shopping; try { const { createSkinShop } = await import('./skins/shop.js'); shop ||= createSkinShop({ stage, wallet, quality, phone, onClose: leaveShop }); if (no === shopping && up && still()) { from = src; go('shop', tab, o); } } catch (e) { console.warn(e); lobby.error(T('صار خطأ. سد اللعبة وافتحها وجرّب مرة ثانية.')); } };
const openShop = tab => visit(tab, undefined, { to: 'front', b: '.it.shop' }, () => where === 'front' && !net.room);
const openBag = (mode = null, src = net.room ? { to: 'room', b: '.r-bag' } : { to: 'front', b: '.it.bag' }) => { const step = lobby.root.querySelector('.home').dataset.step; return visit('bag', { mode }, src, () => (src.to === 'solo' ? where === 'solo' : where === 'front' && lobby.root.querySelector('.home').dataset.step === step && !lobby.root.hidden && !!net.room === (src.to === 'room'))); };
const overRoom = () => where === 'shop' && from.to === 'room';
function leaveShop() { const f = from; if (f.to === 'solo') go('solo', f.mode, f.page); else { go('front'); lobby.root.querySelector(f.b)?.focus({ preventScroll: true }); } }

// The cup alone: three rounds one after the other, its table between them (where = 'cup'). In a room the server runs it; the screens are the same.
const cup = createSoloCup({ name: () => myName, look: () => wallet.look, toTable: () => { const kept = cup.view().over ? handOver(cup.kind) : null; go('cup'); cups.open(alone, kept); }, // the podium stands in the map of the last round
  raceStart: o => { go('race'); tellRound('race', o.track); return race.start({ ...o, seed: (Math.random() * 1e9) | 0 }); }, footStart: (kind, o) => soloWar(o, kind, true) });
const alone = { view: () => cup.view(), next: () => cup.next(), again: () => cup.again(), leave: () => { cup.stop(); go('solo', 'cup'); }, home: () => { cup.stop(); go('front'); } };
// The map that the war or paint client stands in, taken out of it before it goes: { kind, id, enter(scene), leave(scene), update(dt, camera), dispose() } or null
const handOver = kind => { const k = onFoot(kind) && warKind === kind ? war?.takePlace?.() ?? null : null; if (k) { warNo++; war.dispose(); if (warNet !== net) warNet.close(); war = warNet = null; warResults?.root.remove(); warResults = null; } return k; };
const cups = createCupScreens({ net, stage: () => stage, tracks: () => tracks, handOver, quality, onChange: () => { cover(); curtain(); prizes.place(); }, onAhead: k => { if (warNet !== net || warKind !== k) startWar(net, k, true); } });
const tellRound = (kind, place) => { const { round, modes } = cup.on ? cup.view() : net.room.cup; announce(kind, place, () => T`${T('كأس قاقو')}، ${T`جولة ${round + 1} من ${modes.length}`}`); };

// where: front (the start menu, room) | cup (between the rounds of a cup alone) | solo (the pages with the choices for playing alone) | race (alone) | war (a war, a paint match or a round with the bomb alone) | couch (phones are the joysticks) | shop (the skins: the shop or one's own). Online matches start on top of 'front' by themselves.
const news = () => lobby.news(unseenCount(wallet), unseen(wallet).length);
function go(to, mode, page) {
  hush(); const was = where; where = to; if (to !== 'cup') { cups.close(); prizes.hide(); } if (to !== 'front') tour?.stop(); if (was === 'couch' && to !== 'couch') couch.show(false); if (to !== 'war') endSoloWar(); if (to !== 'race') { race?.stop(); race?.hud.show('none', {}); }
  if (to === 'solo') menu.show(mode, page); else menu.hide(); if (to === 'couch') couch.show(true, mode); if (to === 'shop') shop.show(mode, page); else shop?.hide(); if (was === 'shop') news(); curtain(); // what was looked at in there is not new any more
}
const onFoot = k => k === 'war' || k === 'paint' || k === 'bomb'; // these share one place: `war` is the client of any of them
const online = () => (net.race && net.room?.state === 'racing' ? net.race.kind || 'race' : null);
const curtain = () => { couch?.front(up && where === 'front' && !net.room); lobby.visible(up && where === 'front' && !(online() && (onFoot(net.race.kind) || race?.online)) && net.room?.state !== 'results'); cover(); };
// Leaving a race alone goes back to its choices: to the rules, or to the cars when it was over.
const quitRace = () => (lobby.asking ? 0 : where === 'race' && cup.on ? cup.quit() /* 'stay' must find the race still on */ : where !== 'race' ? go('front') : go('solo', 'race', raceDone ? 1 : 0));

// The war, paint or bomb client for this net: the room's, or a match alone. True when it is ready and still wanted.
async function startWar(n, kind = 'war', early = false) {
  const no = ++warNo; ahead = early ? no : 0; tour?.stop(); tracks.home(); war?.dispose(); war = null; warNet = n; warKind = kind; if (!early) loading.busy(T('نجهّز الساحة'));
  try { const create = kind === 'bomb' ? (await import('./bomb/index.js')).createBomb : kind === 'paint' ? (await import('./paint/index.js')).createPaint : (await import('./battle/index.js')).createBattle; if (no !== warNo) return false; war = create({ scene: stage.scene, camera: stage.camera, renderer: stage.renderer, world, net: n, quality, busy: t => ahead !== no && loading.busy(t) }); await war.ready; }
  catch (e) { if (no === warNo) { war?.dispose(); war = warNet = null; if (ahead === no) ahead = 0; else loading.fail('load', e); } return false; }
  if (no !== warNo) return false; if (ahead === no) ahead = 0; else loading.busy(null); return true;
}
async function soloWar(o, kind = 'war', round = false) { // round: of the cup, which has its own screens
  go('war'); loading.busy(T('نجهّز الساحة')); let solo; try { solo = kind === 'bomb' ? (await import('./bomb/solo.js')).createBombSolo : kind === 'paint' ? (await import('./paint/solo.js')).createPaintSolo : (await import('./battle/solo.js')).createSolo; } catch (e) { return loading.fail('load', e); } if (where !== 'war') return;
  const n = solo({ name: myName, look: wallet.look, ...o }), hold = n.pause; prizes.watch(n); if (round) { n.on('results', rows => cup.done(kind, rows, n.lastWar)); n.on('left', () => cup.quit()); } else { warResults = createResults(n); n.on('left', () => go('solo', kind)); }
  n.pause = on => hold(on || !!document.querySelector('.wb-play:not([hidden])')); // the countdown waits behind "press to play"
  if (!await startWar(n, kind)) return; n.on('start', r => { if (round) tellRound(kind, r[PLACE_KEY[kind]]); else if (n.room.drawn) announce(kind, r[PLACE_KEY[kind]]); }); n.on('start', () => war?.input.play()); /* the press on start or rematch also takes the mouse, when the browser still counts it */ n.start();
}
function endSoloWar() { if (!warNet || warNet === net) return; const n = warNet; warNo++; loading.busy(null); war?.dispose(); war = warNet = null; n.close(); warResults?.root.remove(); warResults = null; }

let ready = null;
const meet = r => { if (where === 'shop' && (r || !overRoom())) go('front'); if (ahead && onFoot(r?.kind) && warKind === r.kind) { ahead = 0; loading.busy(T('نجهّز الساحة')); } const other = () => warNet !== net || warKind !== r.kind; if (onFoot(r?.kind) && other()) ready.then(() => { if (online() === r.kind && other()) startWar(net, r.kind); }); curtain(); };
net.on('start', r => { const k = r?.kind || 'race'; if (net.room?.cup?.on) tellRound(k, r[PLACE_KEY[k]]); else if (net.room?.[PLACE_KEY[k]] === 'random') announce(k, r[PLACE_KEY[k]]); }); net.on('start', meet); net.on('joined', ({ race: r }) => { tour?.stop(); if (where !== 'front' && !overRoom()) go('front'); /* the line came back: the inventory stays, when nobody plays */ meet(r); }); for (const e of ['room', 'left', 'results']) net.on(e, curtain);

async function build() {
  const { renderer, scene, camera } = stage;
  await loading.step(0.75, T('نبني الجزيرة'), 6000); world = await createWorld(scene, { quality, renderer });
  await loading.step(0.95, T('نجهّز السيارات'), 2500); const { createRaceMode } = await import('./race/index.js');
  tracks = createTracks({ scene, renderer, quality, island: world });
  race = await createRaceMode({ look: () => wallet.look, renderer, scene, camera, world, tracks, quality, net, onQuit: quitRace, onDraw: id => announce('race', id), onStart: () => { prizes.hide(); queueMicrotask(curtain); }, onOver: (r, ids, sec) => prizes.race(r, ids, sec, where === 'couch'), onLoad: on => loading.busy(on ? T('نجهّز الحلبة') : null) });
  couch = await createCouch({ race, onOpen: joined => up && where === 'front' && !net.room && go('couch', joined), onClose: () => go('front') }); tour = createTour({ stage, world, quality });
  lobby.shop(() => openShop()); lobby.bag?.(kind => openBag(kind)); news(); wallet.on(news);
  if (phone) lobby.qr(openScan); else if (couch) lobby.qr(() => go('couch')); // on a friend's phone the same page asks for the four digits, when a computer serves it
  else if (matchMedia('(pointer:coarse)').matches) fetch('/lan.json').then(r => r.json()).then(j => { if (j.pads) lobby.qr(() => { window.top.location.href = `/j${RTL ? '' : '?l=en'}`; }); }).catch(() => {});
}
// After a page reload inside a room: wait a little for the room, so the first screen is the right one.
const back = () => new Promise(r => { if (!net.resume(phone?.local)) return r(); loading.step(0.98, T('نرجعك للغرفة'), 1500); for (const e of ['joined', 'error', 'left']) net.on(e, r); setTimeout(r, 4000); });

const spoken = () => { phone?.lang(LANG); window.qaquo?.lang?.(LANG); shop?.redraw(); }; spoken(); onLang(spoken); if (phone) createBack({ net, lobby, scan: () => scan, quitRace, quitWar: () => (cup.on ? cup.quit() : go('solo', warKind || 'war')), cups, state: () => ({ up, where, race, war, warOn: where === 'war' || onFoot(online()) }) });
let playing = null; const tellPhone = () => { const on = !!(war?.state || (race.sim && race.sim.state.phase !== 'finished')); if (on !== playing) phone.play(playing = on); }; // awake during a match

function run() {
  const { camera } = stage;
  stage.run(dt => {
    if (shop?.open) { music.follow({ race, war, warNet }); if (phone) tellPhone(); return shop.update(dt); } // the shop has a scene of its own, the world rests
    race.frame(dt); war?.update(dt); raceDone = race.sim?.state.phase === 'finished'; music.follow({ race, war, warNet }); if (phone) tellPhone(); let focus;
    if (cups.update(dt)) return race.views; // the podium has the whole picture
    if (war?.state) focus = war.state.w || camera.position; else if (race.sim) focus = race.focus;
    else if (where !== 'front' || net.room) { tour.stop(); focus = camera.position; } else { if (tracks.world !== world) tracks.home(); focus = tour.update(dt); }
    if (!(war?.hidesWorld && war.state) && !tour.away) tracks.world.update(dt, focus); return race.views; // the paint arena is a place of its own
  });
  const canvas = stage.renderer.domElement; let lost = 0; // the graphics card gave up: say so, unless it comes back
  canvas.addEventListener('webglcontextlost', () => { lost = setTimeout(() => loading.fail('lost'), 4000); }); canvas.addEventListener('webglcontextrestored', () => clearTimeout(lost));
}

(async () => {
  try { stage = createStage({ quality }); } catch (e) { return loading.fail('webgl', e); }
  try { ready = build(); await ready; await back(); run(); cover(); up = true; curtain(); loading.done(); } catch (e) { return loading.fail('load', e); }
  Object.assign(window, { game: { get where() { return where; }, go, get race() { return race; }, get war() { return war; }, get warNet() { return warNet; }, get couch() { return couch; }, world, tracks, stage, lobby, menu, music, tour, openShop, openBag, get shop() { return shop; }, cup, cups }, net, ready: true });
})();
