
// Any uncaught error lands in the play-data log (Settings -> Export Play
// Data) with its screen, so a tester's "it froze" report comes with a stack.
window.addEventListener('error', (ev)=>{
  try{ teleLog('error', {msg:String(ev.message||'').slice(0,200), at:String((ev.error&&ev.error.stack)||'').split('\n').slice(0,3).join(' | ').slice(0,300), screen:S&&S.screen}); }catch(e){}
});
window.addEventListener('unhandledrejection', (ev)=>{
  try{ teleLog('error', {msg:'unhandledrejection: '+String(ev.reason&&ev.reason.message||ev.reason).slice(0,200), screen:S&&S.screen}); }catch(e){}
});

// Nov 14 (Steam Deck: the cursor ring, hint footer and tutorial bubble landed in the wrong places): Chrome before 128
// reported an element's position inside a CSS-zoomed block divided by that zoom, and had no element.currentCSSZoom.
// The PC layout zooms its blocks, and everything the game places by measuring (tooltips, doors, callouts, the path
// line, the tutorial) assumes today's numbers. On such a browser, correct getBoundingClientRect to screen pixels and
// supply currentCSSZoom, so every placement works the same on old and new Chrome.
const LEGACY_ZOOM = (()=>{ try{
  const a = document.createElement('div'); a.style.cssText = 'position:absolute;left:-9999px;top:0;zoom:2;width:10px;height:10px';
  const b = document.createElement('div'); b.style.cssText = 'width:10px;height:10px'; a.appendChild(b); document.body.appendChild(a);
  const w = b.getBoundingClientRect().width; a.remove();
  return w > 0 && w < 15 && !('currentCSSZoom' in Element.prototype); // today's Chrome says 20 (screen px) and has currentCSSZoom; the old one 10 and none (both changed in Chrome 128)
}catch(e){ return false; } })();
// Chrome before 123 ignores paint-order on page text, so a thick -webkit-text-stroke covers the letters (health bar
// numbers read as black blobs on the Steam Deck, Nov 14): those browsers get a shadow outline instead (body.old-text).
try{ const m = navigator.userAgent.match(/Chrome\/(\d+)/); if(m && +m[1] < 123) document.body.classList.add('old-text'); }catch(e){}
if(LEGACY_ZOOM){
  const effZoom = el=>{ let z = 1; for(let n = el; n && n.nodeType === 1; n = n.parentElement){ const v = parseFloat(getComputedStyle(n).zoom); if(v && v !== 1) z *= v; } return z; };
  const orig = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function(){ const r = orig.call(this), z = effZoom(this); return z === 1 ? r : new DOMRect(r.x*z, r.y*z, r.width*z, r.height*z); };
  if(!('currentCSSZoom' in Element.prototype)) Object.defineProperty(Element.prototype, 'currentCSSZoom', { get(){ return effZoom(this); }, configurable:true });
}
document.getElementById('settings-btn').onclick = openSettingsModal;
// Wide screens (a computer): the cover scene, dimmed, fills the space around the game card instead of a black void (Oct 28).
// (Nov 25: the desktop backdrop is a stone wall drawn in CSS; it no longer uses the cover art)
applyReducedMotionClass();
try{ applyPcMode(); }catch(e){} // PC layout (opt-in while it is built): before the first draw
// Existing players: everything already found counts as "seen", so NEW! tags
// only light up for discoveries made from this version on.
try{
  if(localStorage.getItem(SEEN_KEY)===null){
    saveSeen({ dice:new Set(DISCOVERED_DICE), relics:new Set((META && META.relicsFound)||[]) });
  }
}catch(e){}

// Keyboard shortcuts for desktop play: Enter = Go, Backspace/Delete = Clear,
// and a 4x4 key block (matching the tray's own 4-column grid, row by row)
// to tap a tray die directly -- 1234 / qwer / asdf / zxcv. All routed
// through the real buttons/die nodes' own click handlers (never duplicating
// their logic), so every existing guard (disabled state, S.transitioning,
// etc.) still applies automatically. Disabled whenever any modal/dialog is
// open, or outside the main game screen.
const TRAY_KEYS = ['1','2','3','4','q','w','e','r','a','s','d','f','z','x','c','v'];
document.addEventListener('keydown', (ev)=>{
  if(!S || S.screen!=='game') return;
  if(ev.ctrlKey || ev.metaKey || ev.altKey) return; // Dec 23: Ctrl+R, Ctrl+C and friends belong to the browser (they tapped a die instead)
  if(document.querySelector('.modal-overlay')) return;
  if(document.activeElement && document.activeElement.tagName==='INPUT') return;
  if(/^Numpad/.test(ev.code||'') && ev.code!=='NumpadEnter') return; // the numpad moves the PC cursor (below), never taps dice by digit
  const key = ev.key.toLowerCase();
  if(key==='enter'){
    if(S.needRoll){ scrambleRoll(0, -1); ev.preventDefault(); return; } // keyboard: Enter rolls
    const btn = document.getElementById('resolve-btn');
    if(btn) btn.click();
    ev.preventDefault();
    return;
  }
  if(key==='backspace' || key==='delete'){
    const btn = document.getElementById('clear-path-btn');
    if(btn) btn.click();
    ev.preventDefault();
    return;
  }
  const idx = TRAY_KEYS.indexOf(key);
  if(idx>=0){
    const node = document.querySelector(`.die[data-idx="${idx}"]`);
    if(node) node.click();
    ev.preventDefault();
  }
});

// Oct 15 (Jeremy): texture filters for small diegetic pieces -- paper grain (Quests sign, route doorways) and worn,
// scratched metal (the chest's iron corners and lock). Referenced from styles.css as url(#fx-paper) / url(#fx-worn).
(function addTextureFilters(){
  const d = document.createElement('div'); d.setAttribute('aria-hidden','true');
  d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0" focusable="false"><defs>
    <filter id="fx-paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="4" result="n"/>
      <feDiffuseLighting in="n" surfaceScale="1.4" lighting-color="#c9c9c9" result="l"><feDistantLight azimuth="225" elevation="50"/></feDiffuseLighting>
      <feBlend in="l" in2="SourceGraphic" mode="soft-light" result="b"/>
      <feComposite in="b" in2="SourceGraphic" operator="in"/>
    </filter>
    <!-- Nov 26: grain for drawn objects (class objects): multiply only darkens, so black outlines stay black -->
    <filter id="fx-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" result="n"/>
      <feComponentTransfer in="n" result="g"><feFuncR type="linear" slope="0.42" intercept="0.72"/><feFuncG type="linear" slope="0.42" intercept="0.72"/><feFuncB type="linear" slope="0.42" intercept="0.72"/><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      <feBlend in="g" in2="SourceGraphic" mode="multiply" result="b"/>
      <feComposite in="b" in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="fx-paper-soft" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="4" result="n"/>
      <feDiffuseLighting in="n" surfaceScale="0.55" lighting-color="#d6d6d6" result="l"><feDistantLight azimuth="225" elevation="60"/></feDiffuseLighting>
      <feBlend in="l" in2="SourceGraphic" mode="soft-light" result="b"/>
      <feComposite in="b" in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="fx-worn" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9 0.05" numOctaves="2" seed="7" result="s"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="2" result="f"/>
      <feBlend in="s" in2="f" mode="multiply" result="sf"/>
      <feColorMatrix in="sf" type="matrix" values="0.3 0.3 0.3 0 0.05  0.3 0.3 0.3 0 0.05  0.3 0.3 0.3 0 0.05  0 0 0 0 1" result="g"/>
      <feBlend in="g" in2="SourceGraphic" mode="soft-light" result="b"/>
      <feComposite in="b" in2="SourceGraphic" operator="in"/>
    </filter></defs></svg>`;
  document.body.appendChild(d);
  try{ paperTileImg(); }catch(e){} // load the paper tile now, so hero select and the first camp already have their textures
})();
if(againPick==='daily' && !hasSave()){ againPick = ''; resetSetupPortraitPreviews(); startDaily(!!dailyResult(dailyToday().key)); } // the demo ending's Daily button (Dec 23)
else render();
BODY_BASE = new Set(document.body.children); // what a fresh page has; backToTitle() clears the rest (Dec 26)
setTimeout(()=>{ try{ resendUnconfirmedRuns(); flushRunUploads(); }catch(e){} }, 4000); // send any runs left over from an offline session

// Nov 20 (Jeremy): no "Tap to begin" splash any more (one less tap before play). The first touch anywhere unlocks
// audio and starts the music (audioUnlockOnGesture, music.js), and still does what it touched.


// Android Back button in the store app (Oct 26): close what's on top first, pause a run with the Settings menu (it has
// Abandon Run), step back from character setup to the title, and only from the title send the app to the background.
// Dec 23: a window you have to answer (loot, a relic, a shrine's options, which die to replace) has no way back: Back used
// to throw it away and leave the room with nothing to tap. There, Back opens the Settings menu over it, as in a fight.
const MUST_ANSWER = ['loot', 'relic-choice', 'shrine-choice', 'swap'];
function phoneBack(leave){
  const overlays = document.querySelectorAll('.modal-overlay:not(.modal-closing)');
  if(overlays.length){ const top = overlays[overlays.length-1], x = top.querySelector('.modal-x-btn');
    if(x) x.click(); else if(MUST_ANSWER.includes(top.dataset.overlayRole)) openSettingsModal(); else closeModal(top); return; }
  const pop = document.querySelector('#symbol-intro, #tip-bubble, .coach-overlay');
  if(pop){ if(pop.id==='tip-bubble' && typeof hideTip==='function') hideTip(); else pop.click(); return; }
  if(typeof S!=='undefined' && S && ['game','camp','shrine','unlock'].includes(S.screen)){ openSettingsModal(); return; }
  if((typeof S==='undefined' || !S) && preGameScreen==='setup'){ preGameScreen='title'; render(); return; }
  leave();
}
(function(){
  const cap = typeof window!=='undefined' && window.Capacitor;
  if(!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const AppPlugin = cap.registerPlugin ? cap.registerPlugin('App') : (cap.Plugins && cap.Plugins.App);
  if(!AppPlugin || !AppPlugin.addListener) return;
  AppPlugin.addListener('backButton', ()=> phoneBack(()=>{ if(AppPlugin.minimizeApp) AppPlugin.minimizeApp(); }));
})();

// Google Play's rating sheet (Dec 10; store app only): maybeAskRating (logic.js) decides when.
(function(){
  const cap = typeof window!=='undefined' && window.Capacitor;
  if(typeof BUILD==='undefined' || !BUILD.app || !cap || !cap.isNativePlatform || !cap.isNativePlatform() || !cap.registerPlugin) return;
  const R = cap.registerPlugin('InAppReview');
  window.DSReview = ()=> R.requestReview();
})();

// Google Play Billing for the unlock (Nov 25; store app only): window.DSStore is what STORE (logic.js) talks to. One
// one-time product, 'full_game' (Play Console > Monetize > One-time products). The price shown is Google's, in the player's
// currency. A purchase still pending (cash or slow payment methods) unlocks later, on the next launch or Restore. On every
// launch a purchase already on this Google account unlocks quietly (reinstall, new phone), and any purchase Google has not
// had acknowledged yet is acknowledged (Google refunds unacknowledged ones after 3 days).
(function(){
  const cap = typeof window!=='undefined' && window.Capacitor;
  if(typeof BUILD==='undefined' || !BUILD.app || !cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
  const IAP = cap.registerPlugin ? cap.registerPlugin('NativePurchases') : (cap.Plugins && cap.Plugins.NativePurchases);
  if(!IAP || !IAP.purchaseProduct) return;
  const PID = 'full_game', TYPE = 'inapp';
  const IOS = cap.getPlatform && cap.getPlatform()==='ios';
  const state = t=> String(t && t.purchaseState != null ? t.purchaseState : '1'); // Android: 1 purchased, 2 pending, 0 unknown
  const mine = t=> t && t.productIdentifier===PID;
  const settle = list=>{ let owned = false, pending = false;
    (list||[]).filter(mine).forEach(t=>{ const st = state(t);
      if(st==='1'){ owned = true; if(t.isAcknowledged===false && t.purchaseToken && IAP.acknowledgePurchase) IAP.acknowledgePurchase({purchaseToken:t.purchaseToken}).catch(()=>{}); }
      else if(st==='2') pending = true; });
    DS.pending = pending && !owned; return owned; };
  // Nov 25: the bridge goes live only once Google offers the product. Dec 10: there is no free fallback any more in the
  // phone app (DSStoreCheck exists): Unlock asks Google again and, if it still has no answer, says so and charges nothing.
  const DS = {
    price: null, pending: false,
    buy: async ()=>{ try{ const t = await IAP.purchaseProduct({productIdentifier:PID, productType:TYPE}); return settle([t]); }catch(e){ DS.pending = false; return false; } },
    // Dec 11: on iPhone restorePurchases asks for the Apple Account password, so only the Restore button calls it there;
    // the quiet launch check reads the purchases StoreKit already has (getPurchases), which never prompts.
    restore: async (asked)=>{ try{ if(IAP.restorePurchases && (asked || !IOS)) await IAP.restorePurchases().catch(()=>{}); const r = await IAP.getPurchases({productType:TYPE}); return settle(r && r.purchases); }catch(e){ return false; } },
  };
  // Dec 9: what Google answered is kept in window.DSStoreInfo (Settings > Full Dungeon shows it), and DSStoreCheck() asks
  // again without a restart (a new product can take hours to reach phones).
  window.DSStoreInfo = { state:'checking' };
  const check = ()=> IAP.getProducts({productIdentifiers:[PID], productType:TYPE}).then(r=>{ const list = (r && r.products) || [], p = list.find(x=>x.identifier===PID);
    window.DSStoreInfo = { state: p ? 'found' : 'missing', count: list.length, at: Date.now() };
    if(p){ DS.price = p.priceString || null; window.DSStore = DS; if(typeof S!=='undefined' && S && S.screen==='unlock') render(); } return !!p; })
    .catch(e=>{ window.DSStoreInfo = { state:'error', err: String((e && (e.message || e.code)) || e).slice(0, 160), at: Date.now() }; return false; });
  window.DSStoreRestore = ()=> DS.restore(true);
  window.DSStoreCheck = ()=> check().then(ok=> ok || (window.DSStore === DS));
  // Dec 10: Google sometimes answers "Product not found" right after launch; ask again a few times before the player gets to the unlock.
  let tries = 0; const retry = ()=> check().then(ok=>{ if(!ok && window.DSStore !== DS && ++tries < 4) setTimeout(retry, [5000, 20000, 60000][tries-1]); });
  retry();
  DS.restore().then(ok=>{ if(ok && typeof hasFullGame==='function' && !hasFullGame() && typeof grantFullGame==='function'){ grantFullGame('restore');
    if(typeof S!=='undefined' && S && S.screen==='unlock'){ S._unlockFx = false; continueAfterUnlock(); render(); } } });
})();

// ---- Cursor: keyboard and controller play (PC layout, mockup H; Nov 13) ----
// One mechanism for the whole game instead of per-screen key maps: a gold cursor sits on something clickable, the
// arrow keys / D-pad / left stick move it to the nearest clickable thing in that direction, and A (Space) presses it
// exactly as a finger would (pointerdown, pointerup, click), so every guard in the real handlers still applies and
// holding A works for the shrine's Hold button and for long-press. B (Esc) goes back: closes the top window, or in a
// fight disarms the Skill / steps the Path back one die. X is Skill, Y (or Start) is Go, Select opens Settings.
// What counts as clickable: buttons, the tray's dice, and anything with an onclick, in the top layer only (the top
// pop-up window, else the fork doors or the room door, else the screen). PC mode only; a mouse move hides the cursor.
let pcCur = null, pcCurPt = null, pcCurOn = false, pcPress = null, pcPadSeen = false;
const PC_CLICKABLE = 'button, [role="button"], input, select, a[href], #tray > .die, .util-btn, #chest-lid, #shrine-lid';
function pcLayer(){
  const ov = [...document.querySelectorAll('.modal-overlay:not(.modal-closing)')];
  if(ov.length) return ov[ov.length-1];
  return document.getElementById('fork-callout') || document.getElementById('room-callout') || null;
}
function pcTargets(){
  const layer = pcLayer(), root = layer || document.body, W = window.innerWidth, H = window.innerHeight, out = [];
  const cand = [...root.querySelectorAll('*')].filter(n=> n.onclick || n.matches(PC_CLICKABLE));
  if(layer && (layer.onclick || layer.id==='room-callout') && !layer.classList.contains('modal-overlay')) cand.push(layer);
  for(const n of cand){
    if(n.disabled || n.classList.contains('disabled') || n.closest('#pc-hover') || n.id==='pc-cursor') continue;
    if(!layer && n.closest('.modal-overlay')) continue;
    const r = n.getBoundingClientRect();
    if(r.width<8 || r.height<8) continue;
    // off the screen: only reachable inside a pop-up window, whose content scrolls (the cursor scrolls it into view)
    if((r.bottom<2 || r.top>H-2) && !(layer && layer.classList.contains('modal-overlay'))) continue; // sideways never skipped (Nov 14: on the Deck the rightmost buttons measured past the edge)
    if(r.width>W*0.7 && r.height>H*0.7) continue; // a scrim or a whole-screen catcher, not a thing to point at
    const cs = getComputedStyle(n);
    if(cs.visibility==='hidden' || cs.display==='none' || cs.pointerEvents==='none' || +cs.opacity===0) continue;
    out.push(n);
  }
  return out.filter(n=> !out.some(m=> m!==n && n.contains(m))); // innermost wins
}
function pcCentre(n){ const r = n.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, r}; }
function pcCursorRing(){
  let ring = document.getElementById('pc-cursor');
  if(!ring){ ring = document.createElement('div'); ring.id = 'pc-cursor'; ring.hidden = true; document.body.appendChild(ring); }
  return ring;
}
function pcCursorSet(n){
  pcCur = n; pcCurOn = !!n; pcCurWhere = pcWhere(); if(pcCurOn) pcPadWake();
  if(n){ pcCurPt = pcCentre(n); try{ n.scrollIntoView({block:'nearest', inline:'nearest'}); }catch(e){} }
  // the hover panel explains what the cursor is on, as it does for the mouse
  try{
    const die = n && n.matches('#tray > .die') ? parseInt(n.dataset.idx) : null;
    const t = n && die==null ? (n.closest('[title], [data-pc-tip]')) : null;
    pcHoverIdx = die; pcHoverTip = t ? (t.getAttribute('data-pc-tip') || t.getAttribute('title')) : null; pcHoverRender();
  }catch(e){}
  pcCursorDraw();
}
function pcCursorDraw(){
  const ring = pcCursorRing();
  if(!pcCurOn || !pcMode()){ ring.hidden = true; if(pcCurMarked){ pcCurMarked.classList.remove('pc-cur'); pcCurMarked = null; } pcDieRing(null); return; }
  const where = pcWhere();
  if(!pcCur || !pcCur.isConnected || !pcTargetOk(pcCur) || where!==pcCurWhere){
    const ts = pcTargets(); if(!ts.length){ ring.hidden = true; pcCur = null; return; }
    if(where!==pcCurWhere){ pcCur = pcStartTarget(ts); } // a new screen or window: start on its main thing
    else { // the same screen was redrawn: find what is now where the cursor was
      const p = pcCurPt || {x:window.innerWidth/2, y:window.innerHeight/2};
      let best = null, bd = 1e9; ts.forEach(n=>{ const c = pcCentre(n), d = Math.hypot(c.x-p.x, c.y-p.y); if(d<bd){ bd = d; best = n; } });
      pcCur = (pcCurPt && bd < 60) ? best : pcStartTarget(ts);
    }
    pcCurWhere = where; pcCurPt = pcCentre(pcCur);
    try{ const die = pcCur.matches('#tray > .die') ? parseInt(pcCur.dataset.idx) : null; pcHoverIdx = die; pcHoverTip = null; pcHoverRender(); }catch(e){}
  }
  // Nov 14 (Steam Deck: the ring sat off its target): the highlight is an outline on the target itself, so the browser
  // places it (measured screen positions inside zoomed blocks differ between Chrome versions)
  ring.hidden = true;
  if(pcCurMarked && pcCurMarked !== pcCur) pcCurMarked.classList.remove('pc-cur');
  if(!pcCur.classList.contains('pc-cur')) pcCur.classList.add('pc-cur'); // re-added after a redraw rewrote its classes
  pcCurMarked = pcCur;
  pcDieRing(pcCur.matches('#tray > .die') ? pcCur : null);
}
// A tray die's highlight is its own ring in the box (Nov 14, Deck photo: the dice grid is a layer under the box's walls,
// so a die's own outline was cut off by them). Placed from layout offsets (unaffected by zoom), never screen measurements.
function pcDieRing(die){
  document.querySelectorAll('.pc-die-ring').forEach(r=>{ if(!die || r.parentNode !== die.closest('.tray-wrap')) r.remove(); });
  if(!die) return;
  const tray = die.parentNode, wrap = tray.closest('.tray-wrap'); if(!wrap) return;
  let r = wrap.querySelector(':scope > .pc-die-ring');
  if(!r){ r = document.createElement('div'); r.className = 'pc-die-ring'; r.setAttribute('data-morph-keep', ''); r.setAttribute('aria-hidden', 'true'); wrap.appendChild(r); }
  const x = tray.offsetLeft + tray.clientLeft + die.offsetLeft, y = tray.offsetTop + tray.clientTop + die.offsetTop;
  r.style.left = (x - 6)+'px'; r.style.top = (y - 6)+'px'; r.style.width = (die.offsetWidth + 12)+'px'; r.style.height = (die.offsetHeight + 12)+'px';
}
let pcCurMarked = null;
// Which screen or window the cursor is on (a change sends it to that screen's starting point).
let pcCurWhere = null;
function pcWhere(){ const l = pcLayer(); return (S ? S.screen : 'pre:'+preGameScreen) + '|' + (l ? (l.id || l.className) : '') + '|' + (S && S.screen==='game' ? (S.routeStep+':'+S.floorIdx) : ''); }
function pcTargetOk(n){ const l = pcLayer(); return l ? (l===n || l.contains(n)) : !n.closest('.modal-overlay'); }
// Where the cursor starts on a screen: a legal die in a fight, else the gold main button, else the first thing.
function pcStartTarget(ts){
  return ts.find(n=> n.matches('#tray > .die.selectable')) || ts.find(n=> n.matches('#tray > .die:not(.blank)'))
      || ts.find(n=> n.classList.contains('primary')) || ts.slice().sort((a,b)=>{ const A = pcCentre(a), B = pcCentre(b); return (A.y-B.y) || (A.x-B.x); })[0];
}
// Nov 14 (Steam Deck: the cursor could not reach the 4th column or the buttons): inside the fight's tray the cursor moves
// by the dice grid's structure (4x4 by data-idx) and the rail's button order, not by measured positions, so it works
// whatever a browser reports. Right from the 4th column goes to the rail, left from the rail back to that row.
function pcGridMove(ts, dx, dy){
  const die = n=> n && n.matches && n.matches('#tray > .die');
  const dieAt = i=> ts.find(n=> die(n) && +n.dataset.idx === i);
  const rail = ts.filter(n=> !die(n) && n.closest('.tray-panel') && !n.closest('#tray') && !n.closest('.tray-head'));
  const RAIL_ORDER = ['skip-transition-btn','resolve-btn','ability-btn','open-backpocket-btn','open-tokens-btn','clear-path-btn']; // top to bottom on screen
  rail.sort((a,b)=>{ const ia = RAIL_ORDER.indexOf(a.id), ib = RAIL_ORDER.indexOf(b.id); return (ia<0?99:ia) - (ib<0?99:ib); });
  if(die(pcCur)){
    const i = +pcCur.dataset.idx, r = Math.floor(i/4), c = i%4;
    if(dx){ for(let k=c+dx; k>=0 && k<4; k+=dx){ const n = dieAt(r*4+k); if(n) return n; }
      if(dx>0 && rail.length) return rail[Math.min(rail.length-1, Math.round(r/3*(rail.length-1)))];
      return null; }
    for(let k=r+dy; k>=0 && k<4; k+=dy){ const n = dieAt(k*4+c); if(n) return n; }
    return null; // off the top or bottom of the tray: the usual search (route, room, footer)
  }
  const ri = rail.indexOf(pcCur); if(ri < 0) return null;
  if(dy){ const n = rail[ri+dy]; return n || null; }
  if(dx<0){ const row = rail.length>1 ? Math.round(ri/(rail.length-1)*3) : 0; for(let k=3;k>=0;k--){ const n = dieAt(row*4+k); if(n) return n; } }
  return null;
}
function pcMove(dx, dy){
  if(!pcMode()) return;
  const ts = pcTargets(); if(!ts.length) return;
  if(!pcCurOn || !pcCur || !pcCur.isConnected || !ts.includes(pcCur)){ pcCurOn = true; pcCursorSet(ts.includes(pcCur) ? pcCur : pcStartTarget(ts)); return; }
  if(pcCur.matches('input[type="range"]') && dx){ // a slider: left/right change it
    const st = parseFloat(pcCur.step)||1; pcCur.value = Math.max(+pcCur.min||0, Math.min(+pcCur.max||100, (+pcCur.value) + dx*st*5));
    pcCur.dispatchEvent(new Event('input', {bubbles:true})); pcCur.dispatchEvent(new Event('change', {bubbles:true})); return; }
  { const g = pcGridMove(ts, dx, dy); if(g){ pcCursorSet(g); return; } } // the tray and its button rail by structure, no measuring
  const c = pcCentre(pcCur); let best = null, bs = 1e9;
  for(const n of ts){ if(n===pcCur) continue;
    const r = n.getBoundingClientRect(), o = c.r;
    // distance between the two boxes along the move (edge to edge) and how far off to the side the box lies
    const along = dx ? (dx>0 ? r.left - o.right : o.left - r.right) : (dy>0 ? r.top - o.bottom : o.top - r.bottom);
    const cx = r.left+r.width/2, cy = r.top+r.height/2;
    const fwd = dx ? (cx - c.x)*dx : (cy - c.y)*dy; if(fwd < 6) continue;
    const side = dx ? Math.max(0, Math.max(r.top - o.bottom, o.top - r.bottom)) : Math.max(0, Math.max(r.left - o.right, o.left - r.right));
    const offc = dx ? Math.abs(cy - c.y) : Math.abs(cx - c.x);
    if(offc > fwd*3 + 70) continue; // far off the line of travel (e.g. the gear from the button rail): not "that way"
    const score = Math.max(0, along) + side*3 + offc*0.35 + fwd*0.05;
    if(score < bs){ bs = score; best = n; }
  }
  // nothing found that way (a browser that measures oddly): right/down step to the next thing in page order, left/up to
  // the previous, so every button stays reachable
  if(!best){ const i = ts.indexOf(pcCur), j = i + ((dx||dy) > 0 ? 1 : -1); if(i >= 0 && ts[j] && ts[j].id !== 'settings-btn') best = ts[j]; }
  if(best) pcCursorSet(best);
}
function pcDown(){
  if(!pcMode()) return;
  if(S && S.screen==='game' && S.needRoll && !pcLayer()){ try{ scrambleRoll(0, -1); }catch(e){} return; } // the chest lid: A opens it
  if(!pcCurOn || !pcCur || !pcCur.isConnected){ pcMove(0, 0); return; }
  const c = pcCentre(pcCur); pcPress = pcCur;
  try{ pcCur.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, cancelable:true, clientX:c.x, clientY:c.y, pointerType:'mouse', isPrimary:true, button:0, buttons:1})); }catch(e){}
  pcCursorRing().classList.add('down');
}
function pcUp(){
  const n = pcPress; pcPress = null; pcCursorRing().classList.remove('down');
  if(!n || !n.isConnected) return;
  const c = pcCentre(n);
  try{ n.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, cancelable:true, clientX:c.x, clientY:c.y, pointerType:'mouse', isPrimary:true, button:0})); }catch(e){}
  if(n.id==='chest-lid' || n.id==='shrine-lid'){ try{ scrambleRoll(0, -1); }catch(e){} return; }
  if(n.matches('input[type="text"], input:not([type])')){ n.focus(); return; }
  n.click();
  requestAnimationFrame(pcCursorDraw);
}
function pcBack(){
  if(!pcMode()) return;
  const layer = pcLayer();
  if(layer && layer.classList.contains('modal-overlay')){
    const x = layer.querySelector('.modal-x-btn'); if(x){ x.click(); return; }
    if(typeof layer.onclick==='function'){ try{ layer.onclick({target:layer}); }catch(e){} }
    return;
  }
  if(layer) return; // a door: there is nothing to go back to
  if(!S || S.screen!=='game') return;
  if(typeof abilityArmed!=='undefined' && abilityArmed){ const b = document.getElementById('ability-btn'); if(b) b.click(); return; }
  if(S.trayAct || !S.path.length){ const b = document.getElementById('clear-path-btn'); if(b && (S.trayAct)) b.click(); return; }
  const last = document.querySelector(`#tray > .die[data-idx="${S.path[S.path.length-1]}"]`); if(last) last.click(); // step back one
}
function pcHeroSheetKey(){ if(!pcMode() || !S || S.screen!=='game' || document.querySelector('.modal-overlay:not(.hero-sheet-overlay), .coach-overlay') || typeof openHeroSheet!=='function') return false; openHeroSheet(); return true; }
function pcQuick(id){ if(!pcMode() || pcLayer()) return; const b = document.getElementById(id); if(b && !b.classList.contains('disabled')) b.click(); }
function pcGo(){ if(!pcMode() || pcLayer() || !S || S.screen!=='game') return; if(S.needRoll){ try{ scrambleRoll(0, -1); }catch(e){} return; } pcQuick('resolve-btn'); }

document.addEventListener('keydown', ev=>{
  if(!pcMode() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const inText = document.activeElement && document.activeElement.matches && document.activeElement.matches('input[type="text"], input:not([type]), textarea');
  const k = ev.key;
  if(inText){ if(k==='Escape' || k==='Enter') document.activeElement.blur(); return; }
  // Nov 14 (Jeremy, Deck numpad): numpad 4/6/8/2 move and 5/0 press, NumLock on or off (by key position, ev.code)
  const np = {Numpad4:[-1,0], Numpad6:[1,0], Numpad8:[0,-1], Numpad2:[0,1]}[ev.code];
  if(np){ pcMove(np[0], np[1]); ev.preventDefault(); return; }
  if(ev.code==='Numpad5' || ev.code==='Numpad0'){ if(!ev.repeat){ pcDown(); pcUp(); } ev.preventDefault(); return; }
  const dir = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[k];
  if(dir){ pcMove(dir[0], dir[1]); ev.preventDefault(); return; }
  if(k===' ' || k==='Spacebar'){ if(!ev.repeat) pcDown(); ev.preventDefault(); return; }
  if(k==='Escape'){ pcBack(); ev.preventDefault(); return; }
  if(k==='Tab' && !ev.altKey && !ev.ctrlKey){ if(pcHeroSheetKey()) ev.preventDefault(); return; } // Nov 26: the hero sheet
  // Enter stays Go in a fight (the older handler above); on every other screen it presses what the cursor is on
  if(k==='Enter' && pcCurOn && (pcLayer() || !S || S.screen!=='game')){ if(!ev.repeat){ pcDown(); pcUp(); } ev.preventDefault(); ev.stopImmediatePropagation(); }
}, true);
document.addEventListener('keyup', ev=>{ if(pcMode() && (ev.key===' ' || ev.key==='Spacebar')){ pcUp(); ev.preventDefault(); } }, true);
document.addEventListener('mousemove', ev=>{ if(pcCurOn && (Math.abs(ev.movementX)+Math.abs(ev.movementY) > 2)){ pcCurOn = false; pcCursorDraw(); } }, {passive:true});
window.addEventListener('scroll', ()=>{ if(pcCurOn) pcCursorDraw(); }, true);

// Controllers (Steam Deck, any standard-mapping pad). Polled once a frame while one is connected.
// buttons: 0 A, 1 B, 2 X, 3 Y, 8 Select/View, 9 Start/Menu, 12-15 D-pad; axes 0/1 = left stick.
const pcPad = {prev:{}, dir:null, at:0, rep:0};
function pcPadPoll(){
  let pads = []; try{ pads = window.__pcPads || (navigator.getGamepads ? [...navigator.getGamepads()] : []); }catch(e){}
  const gp = pads.find(p=> p && p.connected!==false && p.buttons && p.buttons.length);
  if(gp && pcMode()){
    if(!pcPadSeen){ pcPadSeen = true; document.body.classList.add('pad'); try{ pcHoverRender(); }catch(e){} }
    const b = i=> !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    const edge = (i, down, up)=>{ const now = b(i), was = !!pcPad.prev[i]; if(now && !was && down) down(); if(!now && was && up) up(); pcPad.prev[i] = now; };
    edge(0, pcDown, pcUp); edge(1, pcBack); edge(2, ()=>pcQuick('ability-btn')); edge(3, pcGo); edge(9, pcGo); edge(4, pcHeroSheetKey);
    edge(8, ()=>{ const s = document.getElementById('settings-btn'); if(s && !pcLayer()) s.click(); });
    const ax = gp.axes || [], x = (b(15)?1:0) - (b(14)?1:0) || (Math.abs(ax[0]||0) > 0.55 ? Math.sign(ax[0]) : 0), y = (b(13)?1:0) - (b(12)?1:0) || (Math.abs(ax[1]||0) > 0.55 ? Math.sign(ax[1]) : 0);
    const dir = x ? (x>0?'R':'L') : y ? (y>0?'D':'U') : null, now = performance.now();
    if(dir !== pcPad.dir){ pcPad.dir = dir; pcPad.at = now; pcPad.rep = 0; if(dir) pcMove(x, x?0:y); }
    else if(dir && now - pcPad.at > (pcPad.rep ? 130 : 300)){ pcPad.at = now; pcPad.rep++; pcMove(x, x?0:y); } // held: repeat
  }
  if(pcCurOn) pcCursorDraw(); // keeps the ring on its target through redraws and animations
  // Nov 25 (Dylan: a warm phone, cap idle work): the frame loop only runs while a controller is connected or the key cursor
  // is showing; otherwise it stops, and a connected pad (or the cursor) starts it again.
  if(gp || pcCurOn) requestAnimationFrame(pcPadPoll); else pcPadLoop = false;
}
var pcPadLoop = false;
function pcPadWake(){ if(!pcPadLoop){ pcPadLoop = true; requestAnimationFrame(pcPadPoll); } }
window.addEventListener('gamepadconnected', pcPadWake);
setInterval(()=>{ if(pcPadLoop || document.hidden) return; let has = !!window.__pcPads; try{ if(!has && navigator.getGamepads) has = [...navigator.getGamepads()].some(p=> p && p.connected!==false); }catch(e){} if(has) pcPadWake(); }, 1000); // a pad that was already connected, or a test's fake one
pcPadWake();

// Fullscreen keys (Nov 25, Steam ready): F11 and Alt+Enter toggle the game's own fullscreen (render.js toggleFullscreen)
window.addEventListener('keydown', ev=>{
  if(!(typeof canFullscreen==='function' && canFullscreen())) return;
  if(ev.key==='F11' || (ev.key==='Enter' && ev.altKey)){ ev.preventDefault(); ev.stopPropagation(); toggleFullscreen(); }
}, true);

// Calm (Nov 25, Dylan's notes: hard-cap idle work so a phone left on a screen doesn't run warm): after 20 s with no input the
// looping room dressing pauses (styles.css "Calm"); the next touch, key, wheel, mouse move or gamepad wakes it.
(function(){
  if(typeof document==='undefined') return; let t = 0;
  const wake = ()=>{ if(document.body && document.body.classList.contains('calm')) document.body.classList.remove('calm'); clearTimeout(t); t = setTimeoutRaw(()=>{ if(document.body) document.body.classList.add('calm'); }, 20000); };
  ['pointerdown','pointermove','keydown','wheel','touchstart','gamepadconnected'].forEach(ev=> window.addEventListener(ev, wake, {passive:true, capture:true}));
  window.__calmWake = wake; wake();
})();

// Steam (Nov 25): once the game has started, tell the desktop app every achievement already earned (no-op elsewhere).
setTimeout(()=>{ if(typeof steamAchievementsSync==='function') steamAchievementsSync(); }, 2500);
