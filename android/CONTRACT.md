# The Android app: how the parts talk

A plain Java app (no libraries, no Gradle) that shows the game in a full screen WebView. Package `io.github.aboalhussn.qaquo`, label قاقو, minSdk 26, targetSdk 35. Java 8 language level, no Kotlin.

```
WebView page  http://127.0.0.1:PORT/            the same build as the website, from the APK's assets/www
GameServer    inside the app, plain Java        serves the files and the sockets, on 127.0.0.1 always, on the wifi address only while hosting
hub worker    a Web Worker in the page          runs netlify/server/rooms.js unchanged, talks to GameServer over /hub
friends       other phones, PCs or iPhones      open http://PHONE-IP:PORT/ in a browser, or use the app and type the 4 digits
```
Rooms can also be on a PC running `npm start` (port 5173, answers GET /lan.json with {"app":"qaquo","url":"http://ip:port",...}). That code is already used by people: do not change what it expects.

## GameServer.java (no android.* imports, runs on any JVM)
- `interface Files { InputStream open(String path) throws IOException; }` path like `index.html`, `assets/x.js`; IOException = 404
- `GameServer(Files files, String key)`; `int start(int first) throws IOException` listens on 127.0.0.1 at the first free port from `first` (tries 50); `int port()`; `void stop()`
- `void setLan(Collection<InetAddress> want)` listens on exactly these addresses too, same port (opens the missing, closes the others and their connections; an address that fails is skipped). Empty = not hosting. `List<String> lan()` = the ones that are open, first is the best.
- GET/HEAD files (index.html for `/`, right content types, `cache-control: no-cache`, nosniff, gzip not needed), GET `/lan.json` -> `{"app":"qaquo","phone":true,"url":"http://IP:PORT"}` (url null when not hosting)
- WebSocket `/ws` for players (text and binary, ping/pong, fragments, client frames must be masked, max 2048 bytes a message, TCP_NODELAY). WebSocket `/hub?k=KEY` only from 127.0.0.1 and with the right key; one hub at a time, a new one replaces the old. When there is no hub, `/ws` answers 503. When the hub goes away every player is closed with 1012. When a player's outgoing queue is over 16000 bytes binary messages are dropped, over 1e6 bytes the player is cut. One slow player never blocks another or the hub.
- /hub frames, always binary, big endian: `u8 type, u32 player, payload`.
  To the hub: 1 opened (payload = ip as text), 2 text message, 3 binary message, 4 closed. From the hub: 2 send text, 3 send binary, 4 close (payload `u16 code` + reason text).
## Finder.java (no android.* imports)
- `static List<String> find(List<InetAddress> mine, int port, int ms)`: asks every address of each /24 (not the own ones) for `GET /lan.json` in parallel (about 64 threads, connect timeout ~700 ms), returns `http://ip:port` of those answering `"app":"qaquo"`, all within ms; a hosting phone's address ends in `#phone`. `static String check(String hostOrUrl, int port, int ms)` the same for one typed address (`192.168.1.7`, `192.168.1.7:8080`, `http://...`), null if it is not the game.

## window.QaquoApp (JavascriptInterface, all calls are quick)
`version()` text; `lang('ar'|'en')` the game's language, for the app's own messages (res/values, res/values-en); `hubUrl()` `ws://127.0.0.1:PORT/hub?k=KEY`; `host(bool)` opens or closes the wifi side, keeps the wifi awake; `lan()` JSON `{"url":"http://IP:PORT"|null}`; `find()` starts a search, the answer comes as `window.qaquoFound(["http://192.168.1.7:5173", ...])`; `check(text)` same for one typed address, answer `window.qaquoChecked(url|null)`; `share(text)` Android's share sheet; `play(bool)` screen kept on while playing; `settings()` opens the app's page in Android's settings; `exit()`; `kept()` / `keep(text)` a second copy of the wallet of the skin shop.
The wallet: the page's storage belongs to its address, and the app's port may change, so `src/app/wallet.js` gives the app the same text after every change: `keep(json)` puts it in the app's own preferences (under 20000 signs, anything longer is ignored and the last one stays), `kept()` gives back the last one, `''` when there is none. The page compares `rev` of both copies and takes the newer. The app never reads what is inside. An app older than 1.4 has neither; the page calls them with `?.` and inside try, and then has only its own storage.
The camera: `getUserMedia({video})` works on the app's own origin only, without sound; Android asks the player at that moment.
The app is never put in the browser's sideways frame (`src/app/side.js` stops when `window.QaquoApp` exists). The app is always landscape, either way round, also when the phone's own rotation is off (`sensorLandscape` in the manifest). `/pad.html` starts with the screen kept on; every other page without that. The app calls `window.qaquoBack()` on the back button; it returns true when the page dealt with it, otherwise the app goes to the background. The app sets the CSS variables `--app-top --app-right --app-bottom --app-left` (px) on `:root` for the camera hole.

## src/app/phone.js
`export const phone = window.QaquoApp ? {...} : null;` everything else in the page uses only this:
`phone.startHub()` promise, true when the worker is connected to /hub (safe to call twice); also calls host(true). `phone.stopHub()` tells everybody `{t:'err',e:'closed'}`, then ends the worker, host(false). `phone.hosting` bool. `phone.local` = `ws://127.0.0.1:PORT/ws`. `phone.lanUrl()` url or null. `phone.find(pcOnly)` promise of urls. `phone.check(text)` promise of url or null. `phone.share(text)`, `phone.play(bool)`, `phone.settings()`, `phone.exit()`.
`src/app/hub-worker.js` is the worker, `src/app/ws-shim.js` stands in for the npm package `ws` there (vite alias).

## The joystick for the computer: src/app/scan.js
The start menu's "QR الحاسبة" opens it (own chunk). It reads the computer's QR `http://HOST:PORT/j?k=1234` (src/app/pc-code.js: private IPv4 or .local only) or takes the four digits and finds the computer on the wifi, then opens `pad.html?k=1234&at=HOST:PORT` in the same WebView. pad.html goes back with `location.href = 'index.html'` and has its own `window.qaquoBack`. Pictures are read by BarcodeDetector where it works and by jsQR in a worker (src/app/vendor, Apache-2.0). The camera stops when the scanner closes, a code is read, or the app goes to the background.

Text people read is Iraqi Arabic, short and plain. Code style: like the rest of the repo, compact, few comments that say why.
