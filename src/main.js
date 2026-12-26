// قاقو, the whole game on one page: front screens, rooms, the race and the war, over one loaded world.
// ?q=low|medium|high picks the quality; phones use low by themselves. ?r=1234 is a friend's invitation.
import { loading } from './app/loading.js';
import { createStage } from './app/stage.js';
import { createBack } from './app/back.js';
import { phone } from './app/phone.js';
import { createTurn } from './app/turn.js';
import { announce } from './app/drawn.js';
import { PLACE_KEY } from '../shared/places/index.js';
import { createSoloMenu } from './app/solo.js';
import { createMusic } from './app/music.js';
import { createWorld } from './world/index.js';
import { createTracks } from './world/tracks.js';
import { createNet } from './net/net.js';
import { createLobby } from './net/lobby.js';
import { createResults } from './net/results.js';
import { createCouch } from './couch/index.js';
import { keepInk } from './paint/backlog.js';

const Q = new URLSearchParams(location.search), quality = Q.get('q') || (phone || matchMedia('(pointer:coarse)').matches ? 'low' : 'high');
const net = createNet(), lobby = createLobby(net, { phone, onSolo: (name, mode) => { myName = name; go('solo', mode); }, onPad: () => openScan() }); createResults(net); keepInk(net); lobby.visible(false);
const menu = createSoloMenu({ onRace: o => { go('race'); race.solo(o.kart, o.laps, o.track, o.bots); }, onWar: o => soloWar(o), onPaint: o => soloWar(o, 'paint'), onBack: () => go('front') });
const music = createMusic({ front: lobby.root, solo: menu.root });
let stage = null, myName = '', where = 'front', world = null, tracks = null, race = null, raceDone = false, war = null, warNet = null, warKind = '', warNo = 0, warResults = null, up = false, couch = null;
// A phone's browser held upright: the page says to turn it, nothing is drawn below, and a match alone waits.
let scanning = false; const cover = () => { if (stage) stage.covered = scanning || turn.on; };
const turn = createTurn({ app: !!phone, onChange: () => queueMicrotask(cover) });

// Only in the app: this phone as a joystick for the race on the computer. Its code comes when the button is pressed.
let scan = null; const openScan = async () => { try { scan ||= (await import('./app/scan.js')).createScan({ phone, onChange: on => { scanning = on; cover(); } }); if (where === 'front' && !net.room) scan.open(); } catch (e) { console.warn(e); lobby.error('صار خطأ. سد اللعبة وافتحها وجرّب مرة ثانية.'); } };

// where: front (name, mode, friends, room) | solo (the pages with the choices for playing alone) | race (alone) | war (a war or a paint match alone) | couch (phones are the joysticks). Online matches start on top of 'front' by themselves.
function go(to, mode, page) {
  const was = where; where = to; if (was === 'couch' && to !== 'couch') couch.show(false); if (to !== 'war') endSoloWar(); if (to !== 'race') { race?.stop(); race?.hud.show('none', {}); }
  if (to === 'solo') menu.show(mode, page); else menu.hide(); if (to === 'couch') couch.show(true, mode); curtain();
}
const onFoot = k => k === 'war' || k === 'paint'; // these two share one place: `war` is the client of either
const online = () => (net.race && net.room?.state === 'racing' ? net.race.kind || 'race' : null);
const curtain = () => { couch?.front(up && where === 'front' && !net.room); lobby.visible(up && where === 'front' && !(online() && (onFoot(net.race.kind) || race?.online)) && net.room?.state !== 'results'); };
// Leaving a race alone goes back to its choices: to the rules, or to the cars when it was over.
const quitRace = () => (lobby.asking ? 0 /* 'stay' must find the race still on */ : where !== 'race' ? go('front') : go('solo', 'race', raceDone ? 1 : 0));

// The war or paint client for this net: the room's, or a match alone. True when it is ready and still wanted.
async function startWar(n, kind = 'war') {
  const no = ++warNo; tracks.home(); war?.dispose(); war = null; warNet = n; warKind = kind; loading.busy('نجهّز الساحة');
  try { const create = kind === 'paint' ? (await import('./paint/index.js')).createPaint : (await import('./battle/index.js')).createBattle; if (no !== warNo) return false; war = create({ scene: stage.scene, camera: stage.camera, renderer: stage.renderer, world, net: n, quality, busy: t => loading.busy(t) }); await war.ready; }
  catch (e) { if (no === warNo) { war?.dispose(); war = warNet = null; loading.fail('load', e); } return false; }
  if (no !== warNo) return false; loading.busy(null); return true;
}
async function soloWar(o, kind = 'war') {
  go('war'); loading.busy('نجهّز الساحة'); let solo; try { solo = kind === 'paint' ? (await import('./paint/solo.js')).createPaintSolo : (await import('./battle/solo.js')).createSolo; } catch (e) { return loading.fail('load', e); } if (where !== 'war') return;
  const n = solo({ name: myName, ...o }), hold = n.pause; warResults = createResults(n); n.on('left', () => go('solo', kind));
  n.pause = on => hold(on || turn.on || !!document.querySelector('.wb-play:not([hidden])')); // the countdown waits behind "press to play"
  if (!await startWar(n, kind)) return; n.on('start', r => { if (n.room.drawn) announce(kind, r[PLACE_KEY[kind]]); }); n.on('start', () => war?.input.play()); /* the press on start or rematch also takes the mouse, when the browser still counts it */ n.start();
}
function endSoloWar() { if (!warNet || warNet === net) return; const n = warNet; warNo++; loading.busy(null); war?.dispose(); war = warNet = null; n.close(); warResults?.root.remove(); warResults = null; }

let ready = null;
const meet = r => { const other = () => warNet !== net || warKind !== r.kind; if (onFoot(r?.kind) && other()) ready.then(() => { if (online() === r.kind && other()) startWar(net, r.kind); }); curtain(); };
net.on('start', r => { const k = r?.kind || 'race'; if (net.room?.[PLACE_KEY[k]] === 'random') announce(k, r[PLACE_KEY[k]]); }); net.on('start', meet); net.on('joined', ({ race: r }) => { if (where !== 'front') go('front'); meet(r); }); for (const e of ['room', 'left', 'results']) net.on(e, curtain);

async function build() {
  const { renderer, scene, camera } = stage;
  await loading.step(0.75, 'نبني الجزيرة', 6000); world = await createWorld(scene, { quality, renderer });
  await loading.step(0.95, 'نجهّز السيارات', 2500); const { createRaceMode } = await import('./race/index.js');
  tracks = createTracks({ scene, renderer, quality, island: world });
  race = await createRaceMode({ renderer, scene, camera, world, tracks, quality, net, onQuit: quitRace, onDraw: id => announce('race', id), onStart: () => queueMicrotask(curtain), onLoad: on => loading.busy(on ? 'نجهّز الحلبة' : null) });
  couch = await createCouch({ race, onOpen: joined => up && where === 'front' && !net.room && go('couch', joined), onClose: () => go('front') });
}
// After a page reload inside a room: wait a little for the room, so the first screen is the right one.
const back = () => new Promise(r => { if (!net.resume(phone?.local)) return r(); loading.step(0.98, 'نرجعك للغرفة', 1500); for (const e of ['joined', 'error', 'left']) net.on(e, r); setTimeout(r, 4000); });

if (phone) createBack({ net, lobby, scan: () => scan, quitRace, quitWar: () => go('solo', warKind || 'war'), state: () => ({ up, where, race, war, warOn: where === 'war' || onFoot(online()) }) });
let playing = null; const tellPhone = () => { const on = !!(war?.state || (race.sim && race.sim.state.phase !== 'finished')); if (on !== playing) phone.play(playing = on); }; // awake during a match

function run() {
  let tour = 0, held = false, was = false; const eye = { x: 0, y: 0, z: 0 }, { camera } = stage;
  stage.run(dt => {
    if (turn.on && !held && race.sim && !race.online) { held = true; was = race.paused; race.pause(true); } else if (!turn.on && held) { held = false; race.pause(was); }
    race.frame(dt); war?.update(dt); raceDone = race.sim?.state.phase === 'finished'; music.follow({ race, war, warNet }); if (phone) tellPhone(); let focus;
    if (war?.state) focus = war.state.w || camera.position; else if (race.sim) focus = race.focus;
    else { const T = tracks.world.track.data; tour += dt * 9; const a = T.at(tour), b = T.at(tour + 30); camera.fov = 62; camera.updateProjectionMatrix(); camera.position.set(a.x, a.y + 11, a.z); camera.lookAt(b.x, b.y + 4, b.z); Object.assign(eye, { x: a.x, y: a.y, z: a.z }); focus = eye; }
    if (!(war?.hidesWorld && war.state)) tracks.world.update(dt, focus); return race.views; // the paint arena is a place of its own
  });
  const canvas = stage.renderer.domElement; let lost = 0; // the graphics card gave up: say so, unless it comes back
  canvas.addEventListener('webglcontextlost', () => { lost = setTimeout(() => loading.fail('lost'), 4000); }); canvas.addEventListener('webglcontextrestored', () => clearTimeout(lost));
}

(async () => {
  try { stage = createStage({ quality }); } catch (e) { return loading.fail('webgl', e); }
  try { ready = build(); await ready; await back(); run(); cover(); up = true; curtain(); loading.done(); } catch (e) { return loading.fail('load', e); }
  Object.assign(window, { game: { get where() { return where; }, go, get race() { return race; }, get war() { return war; }, get warNet() { return warNet; }, get couch() { return couch; }, world, tracks, stage, lobby, menu, music }, net, ready: true });
})();
