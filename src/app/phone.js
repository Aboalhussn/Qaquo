// The Android app around the page (window.QaquoApp, see android/CONTRACT.md). phone is null on the website and in node.
const app = globalThis.window?.QaquoApp;

function createPhone() {
  let worker = null, want = null, line = Promise.resolve(), hosting = false; // line: starting and stopping wait for each other
  // The app answers through a function on window, without saying which question it was, so one question at a time.
  const asker = (name, ms, none) => { let last = Promise.resolve(); return ask => (last = last.then(() => new Promise(ok => { const t = setTimeout(done, ms, none); function done(v) { clearTimeout(t); window[name] = () => {}; ok(v ?? none); } window[name] = done; try { ask(); } catch { done(none); } }))); };
  const found = asker('qaquoFound', 15000, []), checked = asker('qaquoChecked', 8000, null); let finding = null;
  async function start() {
    app.host(true); const w = worker = new Worker(new URL('./hub-worker.js', import.meta.url), { type: 'module' });
    hosting = await new Promise(done => { const t = setTimeout(done, 8000, false), end = v => { clearTimeout(t); done(v); }; w.onmessage = e => { if (e.data === 'on') end(true); }; w.onerror = () => end(false); w.postMessage({ url: app.hubUrl() }); });
    if (!hosting) { w.terminate(); worker = want = null; app.host(false); }
    return hosting;
  }
  async function stop() {
    const w = worker; if (!w) return; worker = null; hosting = false;
    await new Promise(done => { const t = setTimeout(done, 3000); w.onmessage = e => { if (e.data === 'ended') { clearTimeout(t); done(); } }; w.postMessage({ stop: true }); });
    w.terminate(); app.host(false);
  }
  const plain = u => u && u.replace(/#.*/, '');
  return {
    startHub: () => want || (want = line = line.then(start)),
    stopHub() { if (want) { want = null; hosting = false; line = line.then(stop); } return line; }, // when it is done, the friends know
    get hosting() { return hosting; },
    get local() { const u = new URL(app.hubUrl()); return `ws://${u.host}/ws`; },
    lanUrl() { try { return JSON.parse(app.lan()).url || null; } catch { return null; } },
    // Addresses of phones that host end in #phone. pc: only computers
    find: pc => (finding ||= found(() => app.find()).finally(() => { finding = null; })).then(l => l.filter(u => !pc || !u.endsWith('#phone')).map(plain)),
    check: text => checked(() => app.check(String(text))).then(plain),
    share: text => app.share(String(text)), play: on => app.play(!!on), exit: () => app.exit(), lang: l => app.lang?.(l), settings: app.settings && (() => app.settings()), version: () => app.version(),
  };
}
export const phone = app ? createPhone() : null;
