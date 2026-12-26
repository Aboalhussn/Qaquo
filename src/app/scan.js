// "جوستك للحاسبة" in the app: the camera reads the QR on the computer's screen, or the four digits are typed, and this phone becomes a joystick (pad.html).
import { T } from '../lang/index.js';
import './scan.css';
import { homeAt, latin, padPage, readCode } from './pc-code.js';
const SAY = () => T('خلي الكود اللي على شاشة الحاسبة بنص المربع.'), WIFI = () => T('ما لكينا الحاسبة. شغّل اللعبة عليها، وخلي التلفون والحاسبة على نفس الواي فاي.'), EVERY = 100, SIDE = 640;
const el = (tag, o = {}, ...kids) => { const e = document.createElement(tag), { on = {}, ...rest } = o; for (const [k, v] of Object.entries(rest)) k in e ? (e[k] = v) : e.setAttribute(k, v); for (const [k, f] of Object.entries(on)) e.addEventListener(k, f); e.append(...kids); return e; };
const saved = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

// read(canvas) -> promise of the QR's text or null. Android's own reader is quicker, but on some phones it is there and never finds anything, so ours looks at every second picture.
function createReader() {
  let own = null, no = 0, worker = null, done = null;
  (async () => { try { if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) own = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch { /* not on this phone */ } })();
  const end = t => { const f = done; done = null; f?.(t); };
  const ours = c => new Promise(ok => {
    if (!worker) { worker = new Worker(new URL('./scan-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => end(e.data); worker.onerror = () => end(null); }
    done = ok; const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height); worker.postMessage({ data: data.buffer, w: c.width, h: c.height }, [data.buffer]);
  });
  return { async read(c) { if (own && no++ % 2 === 0) { try { return (await own.detect(c))[0]?.rawValue || null; } catch { own = null; } } return ours(c); }, close() { worker?.terminate(); worker = null; end(null); } };
}

// onChange(open): the page stops drawing the world behind it. go: opens the joystick's page
export function createScan({ phone, onChange = () => {}, go = url => { location.href = url; }, parent = document.body }) {
  let open = false, cam = 'off', turn = 0, job = 0, stream = null, timer = 0, reader = null, back = null, toSettings = false, sayT = 0; // cam: off | asking | on | away (stopped because the app went to the background)
  // An empty poster: Android otherwise draws a big play sign until the camera's first picture.
  const video = el('video', { poster: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', muted: true, playsInline: true, 'aria-hidden': 'true' }), canvas = el('canvas', { width: SIDE, height: SIDE }), pen = canvas.getContext('2d', { willReadFrequently: true });
  const why = el('p'), again = el('button', { className: 'small', textContent: T('جرّب مرة ثانية'), on: { click: () => start() } }), settings = el('button', { className: 'small', textContent: T('إعدادات التطبيق'), on: { click: () => { toSettings = true; phone.settings(); } } }), off = el('div', { className: 'off', hidden: true }, why, el('div', {}, again, settings));
  const say = el('p', { className: 'say', role: 'status', textContent: SAY() }), tell = el('p', { className: 'tell', role: 'status', hidden: true }), err = el('p', { className: 'err', role: 'alert', hidden: true }), pcs = el('div', { className: 'pcs', hidden: true });
  const enter = e => { if (e.key === 'Enter' && !e.isComposing) typed(); };
  const codeIn = el('input', { inputMode: 'numeric', autocomplete: 'off', maxLength: 4, enterKeyHint: 'go', placeholder: '••••', on: { keydown: enter, input: () => { codeIn.value = latin(codeIn.value).replace(/\D/g, ''); if (codeIn.value.length === 4 && addr.hidden) typed(); } } });
  const addrIn = el('input', { dir: 'ltr', inputMode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: false, enterKeyHint: 'go', placeholder: '192.168.1.7:5173', on: { keydown: enter } }), addr = el('label', { hidden: true }, T('عنوان الحاسبة'), addrIn);
  const goB = el('button', { className: 'big go', textContent: T('ادخل'), on: { click: () => typed() } }), way = el('button', { className: 'way', textContent: T('اكتب عنوان الحاسبة بإيدك'), on: { click: () => { askAddr(); addrIn.focus(); } } });
  const x = el('button', { className: 'x', 'aria-label': T('رجوع'), on: { click: () => ui.close() } }); x.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>';
  const eye = el('div', { className: 'eye' }, video); eye.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" fill="none" stroke="#ffc531" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M2 24V12A10 10 0 0 1 12 2h12M76 2h12a10 10 0 0 1 10 10v12M98 76v12a10 10 0 0 1-10 10H76M24 98H12A10 10 0 0 1 2 88V76"/></svg>'); eye.append(off);
  const root = el('div', { className: 'qq scan', hidden: true, role: 'dialog', 'aria-label': T('جوستك للحاسبة'), tabIndex: -1, on: { keydown: e => { if (e.key === 'Escape') { e.stopPropagation(); ui.close(); } } } },
    el('div', { className: 'in' }, el('div', { className: 'top' }, el('h2', { textContent: T('جوستك للحاسبة') }), x), eye, say, el('div', { className: 'card' }, el('div', { className: 'hand' }, el('label', {}, T('لو اكتب الأرقام اللي يم الكود'), codeIn), goB), addr, tell, err, pcs, way)));
  parent.append(root);

  const hint = (t, no) => { clearTimeout(sayT); say.textContent = t; say.classList.toggle('no', !!no); if (no) sayT = setTimeout(hint, 3000, SAY()); };
  const problem = (t, { retry = true, perm = false } = {}) => { why.textContent = t; again.hidden = !retry; settings.hidden = !perm || !phone.settings; off.hidden = false; say.hidden = true; };
  const askAddr = () => { addr.hidden = false; way.hidden = true; addrIn.value ||= (saved('qaquo-pc') || '').replace(/^http:\/\//, ''); };
  const doing = t => { tell.textContent = t; tell.hidden = !t; goB.disabled = !!t; }, bad = t => { err.textContent = t; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); };

  function stop(next = 'off') { turn++; cam = next; clearInterval(timer); stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); stream = null; video.srcObject = null; reader?.close(); reader = null; }
  async function start() {
    if (!open || cam === 'asking') return; stop('asking'); const no = turn; off.hidden = true; say.hidden = false; hint(SAY()); let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); }
    catch (e) {
      if (no !== turn) return; cam = 'off';
      if (e?.name === 'NotAllowedError') problem(T('حتى نقرا الكود لازم تسمح بالكاميرا. إذا ما يطلعلك السؤال، افتح إعدادات التطبيق، بعدين الأذونات، وشغّل الكاميرا.'), { perm: true });
      else if (e?.name === 'NotFoundError' || !navigator.mediaDevices) problem(T('ما لكينا كاميرا. اكتب الأرقام الأربعة.'), { retry: false }); else problem(T('الكاميرا ما اشتغلت. سد التطبيقات اللي تستعملها وجرّب مرة ثانية.')); return;
    }
    if (no !== turn) return s.getTracks().forEach(t => t.stop()); stream = s;
    if (document.hidden) return stop('away'); // Android's own question covers the app: go on when the page shows again
    cam = 'on'; s.getVideoTracks()[0].onended = () => { stop(); problem(T('وكفت الكاميرا.')); }; video.srcObject = s; video.play().catch(() => {}); reader = createReader(); let busy = false, n = 0;
    timer = setInterval(async () => {
      const { videoWidth: w, videoHeight: h } = video; if (busy || !w || video.readyState < 2) return; busy = true;
      const d = Math.min(w, h) * (n++ % 3 === 2 ? 0.5 : 1); pen.drawImage(video, (w - d) / 2, (h - d) / 2, d, d, 0, 0, SIDE, SIDE); // the square on the screen; now and then its middle, for a code far away
      const text = await reader.read(canvas).catch(() => null); busy = false; if (no !== turn || !text) return;
      const got = readCode(text); if (got) leave(got); else hint(T('هذا مو كود قاقو. صوّر الكود اللي على شاشة الحاسبة.'), true);
    }, EVERY);
  }
  function leave(got) { job++; stop(); saved('qaquo-pc', `http://${got.at}`); try { navigator.vibrate?.(60); } catch { /* no motor */ } off.hidden = pcs.hidden = err.hidden = true; doing(''); goB.disabled = true; say.hidden = false; hint(T('نفتح الجوستك...')); go(padPage(got)); }

  // By hand: the digits, and the computer is looked for on the wifi
  async function typed() {
    if (goB.disabled) return; const k = codeIn.value; err.hidden = pcs.hidden = true; if (k.length < 4) { bad(T('اكتب الأرقام الأربعة اللي يم الكود.')); return codeIn.focus(); }
    const text = addr.hidden ? '' : latin(addrIn.value).replace(/[٫,،]/g, '.').replace(/\s/g, ''), no = ++job, old = saved('qaquo-pc'); document.activeElement?.blur?.(); doing(T('ندور على الحاسبة...')); let l = [];
    try { if (text) l = [await phone.check(text)]; else { l = [old && await phone.check(old)]; if (!l[0] && no === job) l = await phone.find(true); } } catch { /* nothing found */ }
    if (no !== job) return; doing(''); l = [...new Set(l.map(homeAt).filter(Boolean))];
    if (l.length === 1) return leave({ k, at: l[0] });
    if (!l.length) { askAddr(); return bad(text ? T('ماكو لعبة بهذا العنوان. تأكد منه وجرّب مرة ثانية.') : WIFI()); }
    pcs.replaceChildren(T('لكينا أكثر من حاسبة، اختار وحدة:'), ...l.map(at => el('button', { className: 'small', textContent: at, on: { click: () => leave({ k, at }) } }))); pcs.hidden = false; pcs.scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('visibilitychange', () => { if (!open) return; if (document.hidden) { if (cam === 'on') stop('away'); } else if (cam === 'away' || (toSettings && cam === 'off')) { toSettings = false; start(); } });
  addEventListener('pagehide', () => stop());
  root.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT') setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 300); });
  const ui = {
    root, get isOpen() { return open; }, get camera() { return cam; },
    open() { if (open) return; open = true; back = document.activeElement; root.hidden = false; root.scrollTop = 0; codeIn.value = ''; addr.hidden = err.hidden = pcs.hidden = true; way.hidden = false; doing(''); root.focus({ preventScroll: true }); onChange(true); start(); },
    close() { if (!open) return; open = toSettings = false; job++; stop(); clearTimeout(sayT); root.hidden = true; onChange(false); back?.focus?.({ preventScroll: true }); },
  };
  return ui;
}
