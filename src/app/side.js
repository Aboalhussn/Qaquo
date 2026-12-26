// A phone's browser: the game is always drawn sideways, by itself. vite.config.js puts this file at the top of index.html and pad.html.
// The page a phone opens is only a holder: the game runs in a frame that fills it, and that frame lies on its side while the phone is
// held upright (the game's top on the phone's right edge, as if the phone had been turned to the left). Inside the frame everything is an
// ordinary sideways page: sizes, touches, scrolling and media queries need no sums. Turning the phone only stands the frame up again,
// so nothing jumps or starts over. Computers, tablets and the Android app (always sideways itself) open the game without a frame.
// ?flat (tests only): no frame.
(function () {
  if (window.QaquoApp || window.top !== window || location.protocol === 'file:' || /[?&]flat\b/.test(location.search) || !window.visualViewport) return;
  if (!matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) >= 600) return;
  var root = document.documentElement, vv = window.visualViewport, first = true;
  window.qaquoSide = true; root.className = 'side'; // src/start.js and src/pad/start.js see it and load nothing here
  var css = document.createElement('style'); css.textContent = '.side,.side body{background:#2a3160!important}.side body>*:not(.side-game){display:none!important}.side-game{position:fixed;left:0;top:0;border:0;margin:0;transform-origin:0 0;background:#2a3160}.side-safe{position:fixed;visibility:hidden;pointer-events:none;left:0;top:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}'; document.head.appendChild(css);
  var safe = document.createElement('div'); safe.className = 'side-safe'; root.appendChild(safe);
  var game = document.createElement('iframe'); game.className = 'side-game'; game.title = document.title; game.allow = 'autoplay; fullscreen; clipboard-write; web-share; screen-wake-lock';
  // Not from the page's size alone: an open keyboard makes an upright page look wide.
  function upright() { var o = screen.orientation && screen.orientation.type; return o ? o.indexOf('portrait') === 0 : innerHeight > innerWidth; }
  function fit() {
    var zoomed = vv.scale > 1.01, W = innerWidth, H = zoomed ? innerHeight : vv.height, top = zoomed ? 0 : vv.offsetTop, up = upright(), s = getComputedStyle(safe), typing = innerHeight - H > 80;
    game.style.width = (up ? H : W) + 'px'; game.style.height = (up ? W : H) + 'px'; game.style.transform = up ? 'translate(' + W + 'px,' + top + 'px) rotate(90deg)' : top ? 'translateY(' + top + 'px)' : '';
    var d = game.contentDocument && game.contentDocument.documentElement; if (!d) return; var t = s.paddingTop, r = s.paddingRight, b = typing ? '0px' : s.paddingBottom, l = s.paddingLeft, p = up ? [r, b, l, t] : [t, r, b, l];
    ['top', 'right', 'bottom', 'left'].forEach(function (k, i) { d.style.setProperty('--app-' + k, p[i]); }); d.classList.toggle('side-up', up); if (!d.querySelector('.side-css')) { var c = game.contentDocument.createElement('style'); c.className = 'side-css'; c.textContent = '.side-up *{touch-action:none!important}'; d.appendChild(c); } // the same names the Android app uses for its camera hole
  }
  // An extra where the browser has it: the first press takes the whole screen and holds it sideways. The picture already lies that way, so
  // nothing seems to turn. Once only: who leaves it wants out.
  function wide(e) {
    if (!first || !root.requestFullscreen || !screen.orientation || !screen.orientation.lock || (e.target.closest && e.target.closest('input'))) return; first = false;
    try { root.requestFullscreen({ navigationUI: 'hide' }).then(function () { return screen.orientation.lock('landscape'); }).catch(function () {}); } catch (x) { /* not here */ }
  }
  // Browsers scroll a list along the phone's own edges, not along the turned picture, so upright the finger is followed here.
  function scrolls(w) {
    var d = w.document, box = null, x = 0, y = 0, at = 0, v = 0, ax = '', run = 0;
    function find(e, k) { for (; e && e.nodeType === 1; e = e.parentElement) { var c = w.getComputedStyle(e)[k ? 'overflowX' : 'overflowY']; if ((c === 'auto' || c === 'scroll') && (k ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight) > 1) return e; } return null; }
    function by(n) { box[ax] += n; }
    d.addEventListener('touchstart', function (e) { w.cancelAnimationFrame(run); box = null; ax = ''; v = 0; if (!upright() || e.touches.length > 1 || (e.target.closest && e.target.closest('input'))) return; box = e.target; x = e.touches[0].clientX; y = e.touches[0].clientY; at = e.timeStamp; }, { passive: true });
    d.addEventListener('touchmove', function (e) {
      if (!box || e.touches.length > 1) return; var t = e.touches[0], dx = t.clientX - x, dy = t.clientY - y;
      if (!ax) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return; var k = Math.abs(dx) > Math.abs(dy); box = find(box, k); if (!box) return; ax = k ? 'scrollLeft' : 'scrollTop'; }
      var n = ax === 'scrollLeft' ? -dx : -dy, ms = Math.max(1, e.timeStamp - at); by(n); v = v * 0.6 + n / ms * 0.4; x = t.clientX; y = t.clientY; at = e.timeStamp;
    }, { passive: true });
    d.addEventListener('touchend', function (e) { if (!box || !ax || e.touches.length || e.timeStamp - at > 80) return; var last = w.performance.now(); (function on() { run = w.requestAnimationFrame(function (now) { var ms = Math.min(50, now - last); last = now; by(v * ms); v *= Math.exp(-ms / 325); if (Math.abs(v) > 0.02) on(); }); })(); }, { passive: true });
  }
  // The holder carries the game's title and language, also when the settings change them
  function words(d) {
    function copy() { document.title = game.title = d.title; root.lang = d.documentElement.lang; }
    copy(); var see = new game.contentWindow.MutationObserver(copy); see.observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] }); see.observe(d.head, { childList: true, subtree: true, characterData: true });
  }
  game.addEventListener('load', function () { fit(); try { words(game.contentDocument); scrolls(game.contentWindow); game.contentWindow.addEventListener('click', wide, true); game.contentWindow.focus(); } catch (x) { /* an error page */ } });
  addEventListener('resize', fit); vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', fit);
  document.addEventListener('touchmove', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  game.src = location.pathname + (location.search ? location.search + '&' : '?') + 'side' + location.hash; // never the holder's own address: a page may not hold itself
  document.body.appendChild(game); fit();
})();
