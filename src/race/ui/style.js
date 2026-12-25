// CSS of the race UI, added to the page once. "12u" means 12 scaled units: 1u = 1px on a small phone.
const CSS = `
.qr{--qu:clamp(.82px,min(.5px + 100vh/720,.5px + 100vw/1480),2px);
  --red:#f0202c;--yellow:#ffc21a;--sky:#28b4ff;--lime:#7fd12b;--orange:#ff7a1a;--purple:#8b4dff;--ink:#1b2140;--white:#fffaf0;
  --sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px);--st:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px);
  display:contents;color:var(--white);font-family:Cairo,ui-rounded,system-ui,"SF Arabic","Noto Sans Arabic UI","Noto Sans Arabic","Segoe UI",Tahoma,"Geeza Pro",sans-serif;font-weight:800;line-height:1.25}
@supports (height:1dvh){.qr{--qu:clamp(.82px,min(.5px + 100dvh/720,.5px + 100vw/1480),2px)}}
.qr *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.qr,.qr *{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.qr svg{display:block;width:100%;height:100%;overflow:visible}
.qr [hidden]{display:none!important}
.qr button{font:inherit;color:inherit;border:0;margin:0;padding:0;background:none;cursor:pointer;touch-action:manipulation}
.qr button:focus-visible{outline:3u solid var(--ink);outline-offset:2u;box-shadow:0 0 0 7u var(--white)}
.qr .num{direction:ltr;unicode-bidi:isolate;font-variant-numeric:tabular-nums}

/* ---- race HUD ---- */
.qr-race{position:fixed;inset:0;z-index:10;pointer-events:none;overflow:hidden;contain:strict}
.qr-top{position:absolute;top:calc(10u + var(--st));left:calc(14u + var(--sl));right:calc(14u + var(--sr));display:flex;justify-content:space-between;align-items:flex-start}
.qr-id{display:flex;align-items:stretch;height:64u;filter:none}
.qr-pos{position:relative;display:flex;align-items:baseline;justify-content:center;min-width:92u;padding:0 14u;color:var(--kt);z-index:1;direction:ltr}
.qr-pos::before,.qr-info::before{content:"";position:absolute;inset:0;transform:skewX(-9deg)}
.qr-pos::before{background:var(--kc);border-radius:10u;box-shadow:0 0 0 3.500u var(--white)}
.qr-pos b{position:relative;font-size:62u;line-height:64u;font-weight:900;letter-spacing:-.03em}
.qr-pos small{position:relative;font-size:20u;font-weight:800;opacity:.85;margin-left:2u}
.qr-info{position:relative;display:flex;flex-direction:column;justify-content:center;align-self:center;height:50u;padding:0 18u;margin-inline-start:-1u;min-width:112u}
.qr-info::before{background:var(--ink);opacity:.86;border-radius:9u}
.qr-info>div{position:relative;display:flex;align-items:baseline;gap:6u;white-space:nowrap}
.qr-lap{font-size:18u;line-height:22u}.qr-lap .num{font-size:20u;font-weight:900;color:var(--yellow)}
.qr-time{font-size:15u;line-height:19u;font-weight:700}
.qr-side{display:flex;align-items:flex-start;gap:10u}
.qr-mapbox{display:flex;flex-direction:column;align-items:center;gap:2u}
.qr-map{position:relative}
.qr-dot{position:absolute;left:-4.500u;top:-4.500u;width:9u;height:9u;border-radius:50%;border:1.600u solid var(--ink);will-change:transform}
.qr-dot.is-me{left:-7.500u;top:-7.500u;width:15u;height:15u;border:3u solid var(--white);box-shadow:0 0 0 2u var(--ink);z-index:2}
.qr-speed{display:flex;align-items:baseline;gap:4u;font-size:11u;font-weight:700;background:rgb(27 33 64/.82);border-radius:6u;padding:1u 8u}
.qr-speed .num{font-size:16u;font-weight:900;min-width:2ch;text-align:end}
.qr-pause{position:relative;pointer-events:auto;width:44u;height:44u;padding:11u!important;border-radius:12u;background:rgb(27 33 64/.82)!important;color:var(--white)}
.qr-pause::after{content:"";position:absolute;inset:-8u}
.qr-pause:active{transform:scale(.92)}
.qr-tools{display:flex;flex-direction:column;gap:12u}.qr-tools .qr-pause::after{inset:-6u}
.qr-view{padding:9u!important}.qr-view kbd{position:absolute;left:-5u;bottom:-5u;font:inherit;font-size:12u;font-weight:900;line-height:18u;min-width:19u;text-align:center;color:var(--ink);background:var(--yellow);border-radius:6u}.is-touch .qr-view kbd{display:none}

.qr-slot{position:relative;display:block;width:100%;height:100%;color:var(--ink)}
.qr-slot-star{position:absolute;inset:0;opacity:.5}.is-rolling>.qr-slot-star,.is-held>.qr-slot-star{opacity:1}
.qr-slot.is-held{color:var(--white)}
.qr-slot-view{position:absolute;inset:21%;overflow:hidden}
.qr-slot.is-held .qr-slot-view{overflow:visible;inset:19%}
.qr-reel,.qr-slot-icon{position:absolute;inset:0;display:none}
.qr-reel{height:500%;bottom:auto;flex-direction:column;will-change:transform}
.qr-reel svg{height:20%;flex:none;padding:3%}
.is-rolling>.qr-slot-view>.qr-reel{display:flex}.is-held>.qr-slot-view>.qr-slot-icon{display:block}
.qr-itembox{position:absolute;bottom:calc(18u + var(--sb));right:calc(20u + var(--sr));width:96u;height:96u}
.qr-itembox kbd{position:absolute;left:-4u;bottom:-2u;font:inherit;font-size:14u;font-weight:900;line-height:24u;min-width:26u;text-align:center;color:var(--ink);background:var(--yellow);border-radius:7u;opacity:0;transition:opacity .15s}
.qr-slot.is-held+kbd{opacity:1}
.qr-race.is-touch .qr-itembox{display:none}

.qr-mid{position:absolute;left:0;right:0;display:flex;justify-content:center;text-align:center;pointer-events:none}
.qr-count{top:11%}
.qr-count>div{position:relative;width:132u;height:132u;display:grid;place-items:center;opacity:0;will-change:transform,opacity}
.qr-count .qr-star{position:absolute;inset:0;color:var(--c)}
.qr-count b{position:relative;font-size:80u;line-height:1;font-weight:900;color:var(--ct)}
.qr-count .is-go{width:176u;height:176u}.qr-count .is-go b{font-size:60u}
.qr-feed{top:calc(12u + var(--st))}
.qr-feed>div{display:flex;align-items:center;gap:9u;max-width:40vw;min-height:38u;padding:4u 14u;border-radius:11u;background:var(--ink);font-size:16u;opacity:0}
.qr-feed i{flex:none;width:28u;height:28u;font-style:normal}.qr-feed i:empty{display:none}
.qr-feed em{font-style:normal;color:var(--yellow);font-size:13u}.qr-feed em:empty{display:none}
.qr-feed .num{font-size:20u;font-weight:900}
.qr-banner{top:21%}
.qr-slab{position:relative;padding:5u 30u;opacity:0;color:var(--ct);will-change:transform,opacity}
.qr-slab::before{content:"";position:absolute;inset:0;background:var(--c);border-radius:12u;transform:skewX(-9deg);box-shadow:0 0 0 4u var(--white)}
.qr-slab>*{position:relative}.qr-slab b,.qr-slab span{display:block}
.qr-slab b{font-size:38u;font-weight:900;line-height:1.3}
.qr-slab span{font-size:16u;margin-top:-4u;padding-bottom:3u}.qr-slab span:empty{display:none}
.qr-wrong{top:21%;visibility:hidden}.qr-wrong.is-on{visibility:visible}
.qr-wrong .qr-slab{opacity:1;--c:var(--red);--ct:var(--white);display:flex;align-items:center;gap:14u}
.qr-wrong .qr-slab i{width:44u;height:44u}
.qr-wrong.is-on .qr-slab{animation:qr-beat .7s ease-in-out infinite}
.qr-wrong.is-on~.qr-banner{visibility:hidden}
@keyframes qr-beat{50%{transform:scale(1.07)}}

/* ---- several people on one screen ---- */
.qr-split{position:fixed;inset:0;z-index:10;pointer-events:none;overflow:hidden;contain:strict;direction:ltr}
.qr-lines{position:absolute;inset:0}.qr-lines i{position:absolute;background:#1b2140}
.qr.qr-cell,.qr.qr-board{display:block;position:absolute;overflow:hidden;contain:strict}
.qr-cell .qr-race{position:absolute}
.qr-cell .qr-top{top:12u;left:14u;right:14u}
.qr-cell .qr-feed{top:86u}.qr-cell .qr-feed>div{max-width:92%}
.qr-cell .qr-count{top:13%}.qr-cell .qr-banner,.qr-cell .qr-wrong{top:30%}
.qr-cell .qr-slab b{font-size:32u}
.qr-cell .qr-itembox{bottom:14u;right:16u;width:88u;height:88u}
.qr-plate{position:absolute;left:14u;bottom:14u;display:flex;align-items:center;gap:8u;max-width:62%;height:38u;padding:0 14u 0 8u;border-radius:11u;background:rgb(27 33 64/.86);font-size:19u;direction:ltr}
.qr-plate i{flex:none;width:18u;height:18u;border-radius:50%;background:var(--kc);box-shadow:0 0 0 2.500u var(--white)}
.qr-plate b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;unicode-bidi:plaintext;margin-left:3u}
.qr-done{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;background:rgb(27 33 64/.62);visibility:hidden}
.qr-done>div{position:relative;width:150u;height:150u;display:grid;place-items:center;color:var(--kt)}
.qr-done .qr-star{position:absolute;inset:0;color:var(--kc)}
.qr-done b{position:relative;font-size:84u;line-height:1;font-weight:900}
.qr-done h2{margin:4u 0 0;font-size:34u;line-height:1.3;font-weight:900}.qr-done p{margin:0;min-height:22u;font-size:16u;line-height:22u}
.is-over .qr-done{visibility:visible}.is-over .qr-pos,.is-over .qr-info,.is-over .qr-itembox,.is-over .qr-speed,.is-over .qr-wrong,.is-over .qr-banner{visibility:hidden}
.qr.qr-board{display:grid;place-content:center;justify-items:center;gap:10u;background:#232a52}
.qr-board h2{margin:0;font-size:22u;line-height:26u;font-weight:900;color:var(--yellow)}
.qr-board-body{display:flex;align-items:center;gap:26u;direction:rtl}
.qr-board-map{direction:ltr}.is-tall .qr-board-body{flex-direction:column}
.qr-board ol{list-style:none;margin:0;padding:0;display:grid;gap:5u;width:200u}
.qr-board li{display:flex;align-items:center;gap:9u;height:32u;padding:0 10u;border-radius:9u;background:rgb(255 250 240/.1);font-size:16u}
.qr-board li.is-one{background:var(--white);color:var(--ink)}
.qr-board li b{font-weight:900;font-size:19u;min-width:1ch}.qr-board li i{flex:none;width:13u;height:13u;border-radius:50%;box-shadow:0 0 0 2u var(--ink)}
.qr-board li span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.qr-board li em{font-style:normal;font-size:13u}
@media (orientation:portrait){.qr-cell .qr-race:not(.is-touch) .qr-itembox{bottom:14u}}

/* ---- full screens ---- */
.qr-screen{position:fixed;inset:0;z-index:30;overflow:hidden;background:var(--kc);color:var(--kt);
  padding:calc(12u + var(--st)) calc(20u + var(--sr)) calc(12u + var(--sb)) calc(20u + var(--sl));transition:background-color .22s}
.qr-screen .qr-fill{position:absolute;color:var(--ink);opacity:.14;pointer-events:none}
.qr-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10u;min-height:50u;padding:0 26u!important;border-radius:14u;font-size:19u;font-weight:900!important;white-space:nowrap;transition:transform .08s}
.qr-btn:active{transform:translateY(3u)}
.qr-btn.is-main{background:var(--ink)!important;color:var(--white)!important}
.qr-btn.is-plain{background:var(--white)!important;color:var(--ink)!important}
.qr-btn .qr-star{width:24u;height:24u;color:var(--yellow)}
.qr-lang{min-height:44px;padding:0 16u!important;border-radius:12u;background:rgb(27 33 64/.88)!important;color:var(--white)!important;font-size:15u}

.qr-menu{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1.32fr) minmax(0,1fr);gap:8u 22u}
.qr-menu header{grid-column:1/-1;display:flex;align-items:center;gap:16u;min-height:44u}
.qr-word{font-size:38u;font-weight:900;line-height:44u}
.qr-menu h2{margin:0;font-size:18u;font-weight:800;margin-inline-end:auto;padding-top:6u}
.qr-picks{display:grid;grid-template:repeat(2,minmax(0,1fr))/repeat(3,minmax(0,1fr));gap:9u}
.qr-pick{position:relative;display:flex;flex-direction:column;border-radius:15u;background:var(--white)!important;color:var(--ink)!important;overflow:hidden;transition:transform .1s}
.qr-pick:active{transform:scale(.97)}
.qr-pic{flex:1;min-height:0;display:grid;place-items:center;padding:4u 5u 0}
.qr-pic img,.qr-pic svg{width:100%;height:100%;object-fit:contain;min-height:0}
.qr-pick>b{display:block;font-size:14.500u;line-height:18u;padding:2u 4u 4u;font-weight:900;text-align:center}
.qr-pick small{display:block;font-size:11.500u;line-height:13u;font-weight:700;opacity:.78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qr-pick>b::before{content:"";display:inline-block;width:9u;height:9u;border-radius:50%;background:var(--pc);margin-inline-end:6u}
.qr-pick>b{transition:background-color .12s}.qr-pick[aria-checked=true]>b{background:var(--ink);color:var(--white)}.qr-pick[aria-checked=true]{box-shadow:0 0 0 4.500u var(--ink)}
.qr-stage{position:relative;display:flex;flex-direction:column;min-height:0}
.qr-stage .qr-fill{width:250u;height:250u;left:calc(50% - 125u);top:calc(38% - 125u)}
.qr-stage .qr-pic{position:relative;padding:0}
.qr-stage h3{position:relative;margin:0;font-size:29u;line-height:36u;font-weight:900;text-align:center}
.qr-stage p{position:relative;margin:0;text-align:center}
.qr-driver{font-size:17u;line-height:22u}
.qr-note{font-size:13u;line-height:18u;font-weight:700;padding-top:5u}
.qr-menu footer{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:16u}
.qr-laps{display:flex;align-items:center;gap:12u;font-size:17u}
.qr-laps>div{display:flex;gap:6u}
.qr-laps button{width:56u;height:50u;border-radius:13u;background:var(--white)!important;color:var(--ink)!important;font-size:22u;font-weight:900!important}
.qr-laps button[aria-checked=true]{background:var(--ink)!important;color:var(--white)!important;box-shadow:0 0 0 3.500u var(--white)}
.qr-start{min-width:min(230u,34vw);font-size:22u!important}

.qr-results{display:grid;grid-template:minmax(0,1fr) auto/minmax(0,.62fr) minmax(0,1.6fr);gap:10u 24u}
.qr-mine{position:relative;display:grid;place-content:center;justify-items:center;text-align:center}
.qr-mine>div{position:relative;width:150u;height:150u;display:grid;place-items:center;color:var(--kc)}
.qr-mine .qr-star{position:absolute;inset:0;color:var(--kt)}
.qr-mine b{position:relative;font-size:92u;line-height:1;font-weight:900}
.qr-mine h2{margin:6u 0 0;font-size:24u;font-weight:900}
.qr-table{align-self:center;width:100%;border-spacing:0 4u;border-collapse:separate;font-size:16u;table-layout:fixed}
.qr-table th{font-size:12.500u;font-weight:700;text-align:start;padding:0 8u;height:18u}
.qr-table td{height:max(37u,8.4vh);background:var(--white);color:var(--ink);padding:0 8u;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qr-table td:first-child{border-start-start-radius:11u;border-end-start-radius:11u;font-size:22u;font-weight:900;text-align:center;padding:0}
.qr-table td:last-child{border-start-end-radius:11u;border-end-end-radius:11u}
.qr-table .me td{background:var(--ink);color:var(--white)}
.qr-table .chip{display:inline-block;vertical-align:middle;width:40u;height:27u;margin-inline-end:9u}
.qr-table .chip img{width:100%;height:100%;object-fit:contain}
.qr-table .tag{display:inline-block;margin-inline-start:7u;padding:0 7u;border-radius:6u;background:var(--yellow);color:var(--ink);font-size:12u;line-height:18u;vertical-align:middle}
.qr-table span.num{display:inline-block}.qr-table .muted{font-size:13u;font-weight:700;opacity:.75}
.qr-table .fast{background:var(--purple);color:#fff;border-radius:7u;padding:1u 8u;margin-inline-start:-8u}
.qr-results footer{grid-column:1/-1;display:flex;justify-content:flex-end;gap:12u}

.qr-paused{background:rgb(27 33 64/.72);color:var(--white);display:grid;place-content:center;justify-items:stretch;gap:10u;text-align:center}
.qr-paused h2{margin:0 0 4u;font-size:38u;font-weight:900}
.qr-paused .qr-btn{min-width:230u}
.qr-paused .is-main{background:var(--yellow)!important;color:var(--ink)!important}
.qr-paused .qr-lang{background:transparent!important;text-decoration:underline;text-underline-offset:.3em}

/* ---- touch ---- */
.qr-touch{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden}
.qr-zone{position:absolute;bottom:0;pointer-events:auto;touch-action:none}
.qr-zone.l{left:0;width:calc(222u + var(--sl));height:calc(160u + var(--sb))}
.qr-zone.r{right:0;width:calc(226u + var(--sr));height:calc(212u + var(--sb))}
.qr-tb{position:absolute;display:grid;place-content:center;justify-items:center;pointer-events:none;transition:transform .07s,opacity .1s;opacity:.86;font-size:14u;line-height:18u;font-weight:900}
.qr-tb.is-down{transform:scale(.92);opacity:1}
.qr-tb.steer{bottom:calc(16u + var(--sb));width:92u;height:96u;border-radius:20u;background:rgb(27 33 64/.5);box-shadow:inset 0 0 0 3u rgb(255 250 240/.9);opacity:.8}
.qr-tb.steer.is-down{background:var(--white);color:var(--ink);opacity:.95}
.qr-tb.steer svg{width:46u;height:46u}
.qr-tb.left{left:calc(14u + var(--sl))}.qr-tb.right{left:calc(114u + var(--sl))}
.qr-tb.round{--d:max(60px,var(--w));width:var(--d);height:var(--d);right:calc(var(--x) - var(--d)/2 + var(--sr));bottom:calc(var(--y) - var(--d)/2 + var(--sb));border-radius:50%}
.qr-tb.gas{--w:106u;--x:66u;--y:68u;background:var(--lime);color:var(--ink);--hole:var(--lime);font-size:18u;line-height:22u}
.qr-tb.gas svg{width:42u;height:42u}
.qr-tb.drift{--w:84u;--x:164u;--y:56u;background:var(--sky);color:var(--ink)}
.qr-tb.drift svg{width:36u;height:36u}
.qr-tb.brake{--w:64u;--x:52u;--y:164u;background:var(--red);--hole:var(--red);font-size:12.500u;line-height:15u}
.qr-tb.brake svg{width:28u;height:24u}
.qr-tb.item{--w:80u;--x:139u;--y:142u;place-content:stretch;justify-items:stretch;opacity:1}
.qr-pick,.qr-btn{touch-action:manipulation}

/* ---- phone held upright: everything still fits and plays ---- */
@media (orientation:portrait){
.qr{--qu:clamp(.7px,100vw/452,1.9px)}
.qr-feed{top:calc(104u + var(--st))}.qr-feed>div{max-width:88vw}
.qr-count{top:22%}.qr-banner,.qr-wrong{top:25%}.qr-slab b{font-size:32u}
.qr-zone.l{height:calc(210u + var(--sb))}.qr-tb.steer{bottom:calc(40u + var(--sb))}
.qr-race:not(.is-touch) .qr-itembox{bottom:calc(40u + var(--sb))}
.qr-menu{grid-template:auto minmax(0,.72fr) minmax(0,1fr) auto/minmax(0,1fr);gap:10u}
.qr-stage{grid-row:2}.qr-picks{grid-row:3}.qr-menu footer{flex-direction:column;align-items:stretch;gap:12u}
.qr-laps{justify-content:space-between}.qr-laps button{width:72u}.qr-start{min-height:60u}
.qr-results{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr)}.qr-mine{padding-top:26u}.qr-table{align-self:start}
.qr-table td{height:54u;padding:0 6u}.qr-table th{padding:0 6u}
.qr-results footer .qr-btn{flex:1;padding:0 10u!important}
}
@media (prefers-reduced-motion:reduce){.qr-wrong.is-on .qr-slab{animation:none}}
`;
export function addStyle() {
  if (document.getElementById('qr-style')) return;
  const s = document.createElement('style');
  s.id = 'qr-style';
  s.textContent = CSS.replace(/(-?\d+(?:\.\d+)?)u(?![\w-])/g, 'calc(var(--qu)*$1)');
  document.head.append(s);
}
