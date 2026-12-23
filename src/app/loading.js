// The loading picture lives in index.html, so it shows before any code arrives. This drives its bar and its messages.
const ui = window.qaquo || { step() {}, fail() {}, hide() {}, show() {} };
const painted = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });
export const loading = {
  // The bar walks towards `to` by itself while the page is busy building; ms is about how long that takes.
  step(to, text, ms = 1500) { ui.step(to, text, ms); return painted(); },
  busy(text) { if (text) { ui.show(); ui.step(0, text, 0); return this.step(0.9, text, 5000); } ui.hide(); return painted(); },
  done() { ui.step(1, '', 200); ui.hide(); },
  fail(why, error) { if (error) console.warn(error); ui.fail(why); },
};
