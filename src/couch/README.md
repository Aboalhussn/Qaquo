# Phones as joysticks ("couch")

The game runs on the computer. The screen shows a QR code, phones scan it, each phone becomes a joystick, everybody races on the computer's split screen. Racing only. Up to 6 phones. Same wifi, plain http, so no gyroscope, no wake lock, no camera in the browser page (they need https). The Android app shows the same pad page from its own files.

```
phone browser   http://IP:PORT/j?k=4821  (/j = pad.html)      --ws /pad-->  server (netlify/server/pads.js)  <--ws /pad--  computer's page (src/couch)
Android app     its own pad.html?k=4821&at=192.168.1.7:5173   --ws ws://at/pad-->  same
```
The server only seats the phones and passes things on. The computer's page decides everything (src/couch/session.js).

## Wire (path /pad; shared/pads.js has the numbers and the binary packets)
JSON, max 2048 bytes a message:
- screen: `{t:'screen',token}` -> `{t:'party',key,pads}`. Same token again = same party and key. A party without its screen for screenKeepMs ends; meanwhile phones get `{t:'screen',on:false}` / `on:true`.
- phone: `{t:'pad',k,token,name}` -> `{t:'seat',seat}` or `{t:'err',e}` with e = nokey | full | slow (too many wrong keys from this address) | bad | kicked | over (the party ended). Same token = same seat; a second socket with the token replaces the first (close 4001).
- server -> screen whenever phones change: `{t:'pads',pads:[{seat,name,on}]}`. A phone gone for keepMs loses its seat.
- phone `{t:'up',m}` -> screen `{t:'up',seat,m}`. Screen `{t:'down',seat,m}` -> that phone `{t:'down',m}`; without seat to all.
- phone `{t:'leave'}`; screen `{t:'kick',seat}`; both `{t:'ping',c}` -> `{t:'pong',c}`.
- phone input is binary, sent at every change and again every beatMs while anything is held, every idleMs otherwise. When a phone drops, the server sends the screen a packet with everything released.

m from phones: `{k:'name',name}` `{k:'kart',kart}` `{k:'laps',laps}` `{k:'cpu',on}` `{k:'view',view:'first'|'third'}` (this phone's own part of the screen, at any time) `{k:'start'}` `{k:'pause'}` `{k:'resume'}` `{k:'again'}` `{k:'lobby'}` (back to choosing karts; from pause or results). Anyone may send any of them.
m to phones:
- `{k:'state',phase:'lobby'|'race'|'paused'|'results',you:{seat,name,kart,late,view},players:[{seat,name,kart,on}],laps,cpu,results}` at every change and when a phone (re)joins. late = joined during a race, plays the next one. view = 'third' until the phone says otherwise; the choice lives on the phone (src/app/view.js), which sends it on joining and at every change. results = `[{place,name,kart,time,seat|null}]` in phase results, time in seconds or null.
- `{k:'hud',count,place,of,lap,laps,item,roll,wrong,done}` in a race, only when something changed, at most 8 a second. count 3..0 in the countdown else null; item 'boost'|'bomb'|'shield'|'slow'|null; roll = the item wheel is turning; done = this player finished.
- `{k:'buzz',ms:[..]}` for navigator.vibrate.

## Modules
- `src/couch/link.js` `createScreenLink({url?}) -> { on('party'|'pads'|'up'|'input'|'status',f), key, pads, down(m,seat?), kick(seat), close() }` reconnects by itself, token in sessionStorage. input = `{seat,steer,buttons}`.
- `src/pad/link.js` `createPadLink({url,key,name}) -> { on('seat'|'down'|'err'|'screen'|'status',f), seat, input(steer,buttons), up(m), leave(), close(), ping }` token in localStorage (survives a closed tab), reconnects by itself, at once when the page becomes visible again; pings every 2 s and drops a dead line fast.
- `src/couch/qr.js` `qrMatrix(text) -> boolean[][]` and `qrSvg(text) -> string` (4 modules quiet zone, dark on white).
- `src/couch/session.js` the state behind all of it, no page elements.
- `src/couch/ui.js` what the computer shows: the QR card on the front page, the lobby, pause, results.
- `src/pad/*`, `pad.html` the phone's page. Must stay small: no three.js.
- the split race: `race.start({ laps, seed, players, couch: { locals:[ids], read(id)->input, view(id)->'first'|'third', onFrame(state,events), onFinish(results) } })`, see src/race/README.md.

## session.js
`createSession({ link, karts:[ids] }) ->`
`{ on('change'|'start'|'pause'|'stop',f), phase, players:[{seat,name,kart,on,late}], laps, cpu, results, open(), close(), setLaps(n), setCpu(bool), setKart(seat,id), kick(seat), start(), pause(), resume(), again(), lobby(), read(id), view(id) }`. Player ids in the race are `'s'+seat`. `view(id)` = 'first' | 'third', what that player's phone chose. `canStart` = at least one connected phone.

Words people read are Iraqi Arabic, short and plain. Code style like the rest of the repo: compact, few comments that say why. No new npm packages in the game.
