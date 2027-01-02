/* =========================================================================
   RENDER
   ========================================================================= */
const app = document.getElementById('app');
// Dec 21 (speed, Kat's S10): every animation the game starts from script (el.animate) is listed here, so a fight redraw can
// drop the ones on redrawn parts without asking the browser (getAnimations forces a full style pass: up to 130 ms a turn)
const SCRIPT_ANIMS = new Set();
try{
  const origAnimate = Element.prototype.animate;
  if(origAnimate) Element.prototype.animate = function(){
    const a = origAnimate.apply(this, arguments);
    try{ SCRIPT_ANIMS.add(a); const drop = ()=> SCRIPT_ANIMS.delete(a); a.addEventListener('cancel', drop); a.addEventListener('remove', drop); }catch(e){}
    return a;
  };
}catch(e){}

// Clear-button confirm-arm state. Pure UI/interaction state (not game
// state), so it lives here rather than on S -- clearing a path you spent a
// few taps building shouldn't be a single accidental tap away.
let clearConfirmArmed = false;
let clearConfirmTimeout = null;
function disarmClearConfirm(){
  if(clearConfirmTimeout){ clearTimeout(clearConfirmTimeout); clearConfirmTimeout = null; }
  clearConfirmArmed = false;
}

// Class-ability "armed" state: true for the window between tapping Skill
// and actually tapping a die in the zone to convert it. Same kind of
// transient UI state as clearConfirmArmed above (not on S), so the button
// can show it's mid-toggle instead of looking identical before and after
// the tap. Reset alongside every S.classAbilityUsed=false (logic.js) so it
// never survives into a turn/floor where nothing is actually armed.
let abilityArmed = false;
function protoClassesOn(){ try{ return /[?&]proto=1/.test(location.search) || localStorage.getItem('dungeonScrambleProto')==='1'; }catch(e){ return false; } } // Nov 25: prototype classes in the picker

// Colors for the per-die resolve pulse (see .die.resolving in styles.css),
// keyed by the same "what kind of thing just happened" bucket describeStepFx()
// sorts every path step into.
const RESOLVE_PULSE_COLORS = {
  dmg: 'rgba(192,57,43,0.75)', heal: 'rgba(63,174,84,0.75)',
  block: 'rgba(127,209,255,0.75)', status: 'rgba(212,175,82,0.75)',
  move: 'rgba(255,255,255,0.45)',
};

// Turns one computePathSteps() entry (logic.js) into what its beat should
// look/sound like: a pulse color/tone bucket, a CSS class for its floating
// number's color, and the number's own text. A pure Dodge/Leap/Pivot step
// has no numeric effect -- it still gets a pulse (movement, not impact) but
// no popped-off number.
function describeStepFx(step){
  if(step.dmg>0) return {pulse:'dmg', cls:'damage', text:`-${step.dmg%1?step.dmg.toFixed(1):step.dmg}`, size: Math.round(14 + Math.min(step.dmg,14)*1.4)}; // bigger hit, bigger number
  if(step.healGain>0) return {pulse:'heal', cls:'heal', text:`+${step.healGain}`};
  if(step.blockGain>0) return {pulse:'block', cls:'block', text:`+${step.blockGain}`};
  if(step.hotToPlayer>0) return {pulse:'heal', cls:'heal', text:`+${step.hotToPlayer} HOT`};
  if(step.dotToEncounter>0) return {pulse:'status', cls:'status', text:`+${step.dotToEncounter} DOT`};
  if(step.selfDot>0) return {pulse:'status', cls:'status', text:`+${step.selfDot} DOT`};
  if(step.nullify) return {pulse:'status', cls:'status', text:'Nullify'};
  if(step.freeze) return {pulse:'status', cls:'status', text:'Freeze'};
  if(step.boostMultApplied) return {pulse:'status', cls:'status', text:`x${step.boostMultApplied}`};
  return {pulse:'move', cls:'', text:''};
}

// The sound half of describeStepFx()'s bucket -- silent for plain movement
// so a long Dodge/Leap/Pivot chain doesn't turn into a rattle of blips.
function playStepTone(fx, pitchStep, step){
  if(!fx) return;
  // v1.39.0: one instrument per action family (see TONE_SEQUENCES).
  const t = step && step.type;
  if(step && step.dmg>0) return playTone('hit', pitchStep);
  const kind = {block:'woodKnock', heal:'bell', hot:'bell', dot:'pluck', leech:'pluck', freeze:'glass', nullify:'swell',
    boost:'whistle', fumble:'sour'}[t];
  if(t==='freeze') playIceCrackle();
  if(kind) return playTone(kind, pitchStep);
  if(t==='dodge' || t==='leap' || t==='pivot' || t==='swap' || t==='reroll') return playWhoosh(pitchStep);
  if(fx.pulse==='move') return;
  const old = {heal:'heal', block:'block', status:'status'}[fx.pulse];
  if(old) playTone(old, 0);
}
// An airy whoosh for Maneuvers. Nov 1 (Jeremy: too quiet, more of a whoosh): louder and longer, with the filter
// sweeping up and back down so the air moves past you; a touch higher each step.
function playWhoosh(pitchStep){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const now = ctx.currentTime, f = 500*Math.pow(2, Math.min(10, pitchStep||0)*0.1), dur = 0.3, sr = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.floor(sr*dur), sr), d = buf.getChannelData(0);
  for(let j=0;j<d.length;j++) d[j] = Math.random()*2-1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
  bp.frequency.setValueAtTime(f, now); bp.frequency.exponentialRampToValueAtTime(f*3.2, now+dur*0.45); bp.frequency.exponentialRampToValueAtTime(f*1.4, now+dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.42, now+dur*0.4); g.gain.exponentialRampToValueAtTime(0.0001, now+dur);
  src.connect(bp).connect(g).connect(sfxOut(ctx)); src.start(now); src.stop(now+dur);
}
// Nov 1 (Jeremy: Freeze should crackle): ice forming -- a scatter of tiny bright cracks over the glassy ring.
function playIceCrackle(){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const now = ctx.currentTime;
  for(let i=0;i<14;i++){
    const at = now + 0.01 + Math.pow(i/14, 1.4)*0.32 + Math.random()*0.015;
    playNoiseBurst(ctx, at, 0.006 + Math.random()*0.01, (0.16 + Math.random()*0.14)*(1 - i/20), 'highpass', 3000 + Math.random()*3500, 0.8);
  }
}

function updateHeaderMeta(){
  // The old top bar (logo + "Origin Class - Floor N" text + Settings gear)
  // has been removed from every screen -- it's pure chrome, and a
  // persistent floating Settings button (see _body.html / styles.css
  // .settings-btn-floating) now covers the one thing it did that mattered.
  // Nothing to update here anymore; kept as a no-op hook in case per-screen
  // header state is needed again later.
}

// Low-health danger cue: a fixed, full-viewport pulsing red vignette --
// entirely decorative, position:fixed and pointer-events:none, so it can
// never affect layout height or block a tap. Lives once in document.body
// (like the toast stack/modals) and its visibility is just toggled per
// render rather than being rebuilt into app.innerHTML each time.
const LOW_HEALTH_PCT = 0.25;
let lowHealthAlerted = false; // fires the heartbeat cue once per drop into danger, not every render
function updateLowHealthVignette(){
  let vig = document.getElementById('low-health-vignette');
  if(!vig){
    vig = el(`<div id="low-health-vignette"></div>`);
    document.body.appendChild(vig);
  }
  const danger = S && S.maxHealth>0 && (S.health/S.maxHealth) <= LOW_HEALTH_PCT && (S.health>0)
    && S.screen!=='victory' && S.screen!=='gameover';
  if(danger && !lowHealthAlerted){
    playTone('heartbeat');
    vibrate([80,60,80]);
    lowHealthAlerted = true;
  } else if(!danger){
    lowHealthAlerted = false;
  }
  vig.classList.toggle('active', !!danger);
}

// ---- Path trail: a connecting line drawn between the dice you've tapped,
// so building a path actually reads as routing a line across the board --
// the game's core Boggle-style mechanic -- instead of just lighting up
// isolated tiles. Lives once in document.body as a position:fixed SVG (same
// pattern as the low-health vignette/toast stack) since app.innerHTML gets
// fully rebuilt on every render() and a DOM node can't animate a CSS
// transition across being torn down and recreated. Only the newest segment
// animates itself in (stroke-dashoffset draw-on); every other change
// (undo, clear, a fresh scrambled tray) redraws instantly with no
// animation, since those aren't "extending a path" moments. ----
let trailLastPath = [];
function clearPathTrail(){
  const svg = document.getElementById('path-trail-svg');
  if(svg) svg.remove(); // Dec 14: removed, not emptied (a redraw in place keeps its panel; a full redraw never had it)
  trailLastPath = [];
}
// Dec 27 (slow-phone profile): each die's centre is kept until something could have moved the dice (a new tray or
// panel, either one changing size, the window or the body classes changing, an animation in the panel ending), so a tap
// or a playback beat no longer measures the tray (it was the largest forced layout left on a slowed phone).
let TRAIL_PTS = null, TRAIL_FIX_Q = 0;
function trailPtsKey(trayEl, host){
  const b = document.body;
  return innerWidth+'x'+innerHeight+'|'+b.className.replace(/\b(is-resolving|cog-arch|hit-stop|hs-dock)\b/g,'').replace(/\s+/g,' ')+'|'+(b.style.zoom||'')+'|'+(host.className||'');
}
function trailPtsValid(trayEl, host){
  const c = TRAIL_PTS;
  return !!(c && c.tray === trayEl && c.host === host && !c.dirty && c.key === trailPtsKey(trayEl, host));
}
function trailPtsReset(trayEl, host){
  const c = TRAIL_PTS;
  if(c && c.ro) c.ro.disconnect();
  TRAIL_PTS = { tray: trayEl, host, key: trailPtsKey(trayEl, host), pts: {}, dirty: false, ro: null };
  if(typeof ResizeObserver === 'function'){
    const me = TRAIL_PTS; let first = 2; // a new observer reports each element once at the start
    me.ro = new ResizeObserver(()=>{ if(first > 0){ first--; return; } me.dirty = true;
      if(trailLastPath.length > 1 && !TRAIL_FIX_Q) TRAIL_FIX_Q = requestAnimationFrame(()=>{ TRAIL_FIX_Q = 0; try{ if(TRAIL_PTS === me && S && S.path && S.path.length>1){ trailLastPath = []; updatePathTrail(); } }catch(e){} }); });
    me.ro.observe(trayEl); if(host !== document.body) me.ro.observe(host);
  } else TRAIL_PTS.dirty = true; // no observer: measure every time, as before
  if(host !== document.body && !host._trailEndBound){ host._trailEndBound = true;
    // only an animation on the tray itself or something around it moves the dice (one die's pop or twitch does not)
    // and a die that was measured mid-animation (its roll-in) is measured again once it has landed, and the line redrawn
    const refit = ()=>{ if(trailLastPath.length > 1 && !TRAIL_FIX_Q) TRAIL_FIX_Q = requestAnimationFrame(()=>{ TRAIL_FIX_Q = 0;
      try{ if(S && S.path && S.path.length>1 && !(TRAIL_PTS && TRAIL_PTS.ro && !TRAIL_PTS.dirty)) { trailLastPath = []; updatePathTrail(); } }catch(e){} }); };
    const end = ev=>{ const c = TRAIL_PTS, t = ev.target; if(!c || c.host !== host || !t || t.nodeType!==1) return;
      if(t.contains(c.tray)){ c.dirty = true; refit(); return; }
      const d = t.closest && t.closest('.die[data-idx]');
      if(d && c.tray.contains(d) && (d.dataset.idx in c.pts)){ c.dirty = true; if(trailLastPath.includes(+d.dataset.idx)) refit(); } };
    host.addEventListener('animationend', end, true); host.addEventListener('transitionend', end, true); }
}
function trailCenter(trayEl, host, idx){
  if(!trailPtsValid(trayEl, host)) trailPtsReset(trayEl, host);
  const c = TRAIL_PTS;
  if(c.dirty){ return pathTrailCenterOf(trayEl, idx); }
  if(!(idx in c.pts)) c.pts[idx] = pathTrailCenterOf(trayEl, idx);
  return c.pts[idx];
}
function pathTrailCenterOf(trayEl, idx){
  const node = trayEl.querySelector(`.die[data-idx="${idx}"]`);
  if(!node) return null;
  const r = node.getBoundingClientRect();
  // Oct 31 (Jeremy saw the path twitch while damage landed): the line is positioned inside its host panel, so points
  // are measured from the panel's own corner. A screen shake moves the panel and the dice together, so the line
  // stays on the dice instead of jumping against them.
  const svg = document.getElementById('path-trail-svg'), host = svg && svg.parentNode;
  let ox = 0, oy = 0;
  const z = (host && host !== document.body && host.currentCSSZoom) || 1; // PC layout: the tray panel is zoomed, the line is drawn in its own px
  if(host && host !== document.body){ const h = host.getBoundingClientRect(); ox = h.left + host.clientLeft*z; oy = h.top + host.clientTop*z; }
  return {x: (r.left+r.width/2-ox)/z, y: (r.top+r.height/2-oy)/z};
}
function pathTrailAppendSegment(svg, a, b, animate, curved){
  // A Leap segment connects two tiles that are 2 apart in a straight line,
  // passing directly over the skipped tile's center -- drawn as a straight
  // line, that reads as crossing itself the moment a later segment of the
  // same path also passes through that middle tile. Bowing it slightly to
  // one side keeps the two visually distinct instead of overlapping.
  // Dec 19 (Kat: path steps flashed, chains popped in and out on her Android phone): the glow is a wider soft stroke under
  // each link (.path-trail-glow), not a drop-shadow filter on the whole layer -- a filtered layer re-rasterizes everything
  // in it on each frame of a link's draw-in, which repainted most of the screen per tap (paint trace, check.js paint)
  let el;
  if(curved){
    const dx = b.x-a.x, dy = b.y-a.y;
    const len = Math.hypot(dx,dy) || 1;
    const ux = dx/len, uy = dy/len;
    let px = -uy, py = ux; // perpendicular unit vector
    if(py > 0.01){ px = -px; py = -py; } // Oct 31 (Jeremy): a real hop -- it arcs upward (sideways on a vertical leap)
    const bow = len*0.32; // peak ~1/6 of the leap above the straight line (was a 9px max bow)
    const mx = (a.x+b.x)/2 + px*bow, my = (a.y+b.y)/2 + py*bow;
    el = document.createElementNS('http://www.w3.org/2000/svg','path');
    el.setAttribute('d', `M ${a.x},${a.y} Q ${mx},${my} ${b.x},${b.y}`);
  } else {
    el = document.createElementNS('http://www.w3.org/2000/svg','line');
    el.setAttribute('x1', a.x); el.setAttribute('y1', a.y);
    el.setAttribute('x2', b.x); el.setAttribute('y2', b.y);
  }
  const glow = el.cloneNode(false); glow.setAttribute('class', 'path-trail-glow');
  el.setAttribute('class', 'path-trail-line');
  svg.appendChild(glow); svg.appendChild(el);
  if(animate && !PREFS.reducedMotion){
    const len = curved ? el.getTotalLength() : (Math.hypot(b.x-a.x, b.y-a.y) || 1);
    [glow, el].forEach(n=>{ n.style.strokeDasharray = String(len); n.style.strokeDashoffset = String(len); });
    // eslint-disable-next-line no-unused-expressions
    el.getBoundingClientRect(); // force layout so the transition below doesn't get coalesced with the dash-offset write above
    requestAnimationFrame(()=>{
      [glow, el].forEach(n=>{ n.style.transition = 'stroke-dashoffset 0.22s ease-out'; n.style.strokeDashoffset = '0'; });
    });
  }
}
function updatePathTrail(){
  const trayEl = document.getElementById('tray');
  if(!trayEl || !S || !S.path || S.path.length<2){
    clearPathTrail();
    return;
  }
  let svg = document.getElementById('path-trail-svg');
  // Oct 31 (Jeremy): the line lives inside the tray's panel (its own stacking context, z-index 2), still above the dice
  // but under the damage badge (z-index 13 in the same context), so a big badge covers the line instead of being crossed by it
  const host = trayEl.closest('.panel') || document.body;
  if(svg && svg.parentNode !== host){ svg.remove(); svg = null; }
  if(!svg){
    svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.id = 'path-trail-svg';
    host.appendChild(svg);
    trailLastPath = []; // a fresh layer: redraw every segment
  }
  const path = S.path;
  const isIncrementalAdd = path.length===trailLastPath.length+1
    && trailLastPath.every((v,i)=> v===path[i]);
  // same path, same tray, nothing moved: the drawn line is still right (playback beats redraw with the path unchanged)
  const ptsOk = trailPtsValid(trayEl, host);
  if(ptsOk && path.length===trailLastPath.length && trailLastPath.every((v,i)=> v===path[i]) && svg.childElementCount) return;
  if(!ptsOk) trailPtsReset(trayEl, host);
  if(!isIncrementalAdd){
    // Dec 21 (speed): every point is measured before anything is drawn; measuring between draws forced a layout per segment
    const pts = path.map(i=> trailCenter(trayEl, host, i));
    svg.innerHTML = '';
    for(let i=1;i<path.length;i++){
      const a = pts[i-1], b = pts[i];
      if(a && b) pathTrailAppendSegment(svg, a, b, false, adjLeap(trayRC(path[i-1]), trayRC(path[i])));
    }
  } else {
    const prevIdx = path[path.length-2], idx = path[path.length-1];
    const a = trailCenter(trayEl, host, prevIdx);
    const b = trailCenter(trayEl, host, idx);
    if(a && b) pathTrailAppendSegment(svg, a, b, true, adjLeap(trayRC(prevIdx), trayRC(idx)));
  }
  trailLastPath = path.slice();
}
// The trail SVG is position:fixed (viewport-anchored) so it draws above
// everything regardless of where #tray ends up in the document, but that
// means its already-drawn line/path coordinates -- captured once from
// getBoundingClientRect() at draw time -- go stale the instant the page
// scrolls (the dice tiles move within the viewport; the SVG's children
// don't follow). Re-running the non-animated full-redraw branch on every
// scroll/resize keeps the trail glued to the tray instead of drifting off
// into empty space above/below it.
window.addEventListener('scroll', ()=>{
  if(trailLastPath.length>1) updatePathTrail();
}, {passive:true});
window.addEventListener('resize', ()=>{
  if(trailLastPath.length>1) updatePathTrail();
});

// ---- Screen transition: a quick fade+rise on #app whenever the top-level
// screen actually changes (Setup -> Camp -> Encounter -> Loot/Swap ->
// Victory, etc.), so moving through the dungeon reads as going somewhere
// new rather than an instant snap. Deliberately keyed off S.screen (or
// 'setup' pre-game) rather than firing on every render() -- renderGame()
// alone is called every single turn, and re-fading the whole screen on
// every hit/heal/tray update would be noisy, not a "screen transition."
// #app itself survives the innerHTML rebuild each render does to its
// children, so toggling a class on #app works the same way the path-trail
// SVG and low-health vignette persist outside that rebuild. ----
let lastScreenKey = null;
// Dec 21 (speed): a style write that changes nothing still marks the page for a fresh layout; timers that re-place a
// bubble every 300 ms use this so an unmoved bubble costs nothing
function styleIf(el, prop, v){ if(el.style[prop] !== v) el.style[prop] = v; }
function styleVarIf(el, prop, v){ if(el.style.getPropertyValue(prop) !== String(v)) el.style.setProperty(prop, v); }
function maybeScreenTransition(key){
  if(key===lastScreenKey) return;
  lastScreenKey = key;
  // Dec 21 (speed): two identical fades take turns; a new animation name restarts it without the forced layout
  // (void offsetWidth) the old remove/re-add needed, which cost a whole extra layout of the new screen on every change
  const b = app.classList.contains('screen-fade-in');
  app.classList.toggle('screen-fade-in', !b); app.classList.toggle('screen-fade-in-b', b);
}

// Pre-game screen the player sees before S exists: 'title' is the landing
// page (logo/tagline, Continue if a save exists, New Run, and quick links
// to Achievements/Run History/How to Play); 'setup' is the actual Origin/
// Class character-creation screen. Module-level rather than part of S since
// S doesn't exist yet -- resets to 'title' on every full page load (a fresh
// tab, or the location.reload() a run ends with), which is exactly the
// "always land on the title screen" behavior wanted.
let preGameScreen = 'title';
// Play Again / Try Again on an end screen (Dec 6, Nick: the way back to the menu was unclear) goes straight to setup; Menu lands on the title
// The demo ending's two buttons use the same way back (Dec 23): 'daily' starts today's Daily (main.js, startAgainPick), an origin's id opens setup with it chosen
let againPick = '';
try{ againPick = sessionStorage.getItem('dsAgain') || ''; if(againPick){ sessionStorage.removeItem('dsAgain'); if(againPick!=='daily') preGameScreen = 'setup'; } }catch(e){}
function playAgain(pick){ backToTitle(pick); }
// Back to the title without reloading the page (Dec 26, Jeremy: "Menu without reload"; a reload is slow on weak phones and
// game portals may flag it). Everything a run leaves behind is reset here: S, the per-run screen state below, the
// layers fights put on <body> (anything not there at startup, BODY_BASE in main.js) and the run's body classes. What
// was still pending when Menu was tapped (Dec 26 timer census): music fades, the idle timer and cleanups that check
// their element is still on the page, so nothing from the old run can reach the next one. pick: '' = title, 'daily' =
// today's Daily, an origin id = setup with it chosen (Play Again / Try Again, the demo ending).
let BODY_BASE = null;
// Between-run ads (Dec 27, Jeremy, YouTube Playables only): leaving an end screen first asks the platform (window.DSPlatform,
// set by tools/playables/web.js) for a break; it calls back once the ad is over, failed or was not due. Other builds have no
// DSPlatform and go straight on. Only end screens: Main Menu or Abandon in the middle of a run never shows an ad.
let BETWEEN_RUNS_BUSY = false;
function backToTitle(pick){
  const P = typeof window!=='undefined' && window.DSPlatform;
  if(P && typeof P.betweenRuns==='function' && S && /^(gameover|victory|demoEnd|unlock)$/.test(S.screen)){
    if(BETWEEN_RUNS_BUSY) return; BETWEEN_RUNS_BUSY = true; let done = false;
    const go = ()=>{ if(done) return; done = true; BETWEEN_RUNS_BUSY = false; backToTitleNow(pick); };
    try{ P.betweenRuns(go); }catch(e){ go(); }
    return; }
  backToTitleNow(pick);
}
function backToTitleNow(pick){
  pick = pick || ''; RUN_GEN++; // timers the run left waiting are skipped (data.js)
  try{ if(typeof startCubeRoll==='function') startCubeRoll.gen = (startCubeRoll.gen||0) + 1; }catch(e){} // a roll still landing stops
  S = null; SAVES_CLOSED = false; RNG = Math.random; DAILY_STARTING = false; SHRINE_LOOT = false;
  clearTimeout(clearConfirmTimeout); clearConfirmArmed = false; abilityArmed = false; debugArmed = false; lowHealthAlerted = false;
  trailLastPath = []; BOSS_DROP_PENDING = false; RATE_PENDING = null; chestLockFxAt = -1e9; foPlayer = null; pcfLastTier = 0; pcfLastVal = 0; khLast = '';
  reachGeo = null; HEADLINE_Q = []; GUIDE_TOAST_PENDING = false; _tip = null; LESSON_ROOM = null; FIT_SIGS = {}; FIT_LAST = {}; FACEOFF_FIT_DUE = true; cubeRollDir = null; _finishStyleTier = -1;
  if(petMiniTimer){ clearInterval(petMiniTimer); petMiniTimer = null; }
  try{ if(ROOM_RO) ROOM_RO.disconnect(); cancelAnimationFrame(ROOM_RAF); }catch(e){} ROOM_RAF = 0; ROOM_WATCHED = null;
  try{ cancelAnimationFrame(RK.raf); }catch(e){} Object.assign(RK, { el:null, ids:'', charms:[], raf:0, label:null }); RK_SWIPE = null;
  faceTooltipEl = null; actionNoteEl = null; lastScreenKey = null;
  if(BODY_BASE) [...document.body.children].forEach(n=>{ if(!BODY_BASE.has(n) && n.id!=='pc-hover') n.remove(); });
  ['cog-arch','hit-stop','hs-dock','is-resolving','run-walkin'].forEach(c=> document.body.classList.remove(c));
  preGameScreen = pick && pick!=='daily' ? 'setup' : 'title'; againPick = pick;
  try{ resetSetupPortraitPreviews(); }catch(e){}
  try{ window.scrollTo(0, 0); }catch(e){}
  if(pick==='daily' && !hasSave()){ againPick = ''; startDaily(!!dailyResult(dailyToday().key)); } else render();
  try{ musicUpdate(); }catch(e){}
  setTimeout(()=>{ try{ flushRunUploads(); }catch(e){} }, 1500); // as at startup: send a finished run's play data
}

function render(){
  if(typeof relicKeysSync==='function' && RK.el && !(S && S.screen==='game')) relicKeysSync();
  { const a = document.getElementById('app'); if(a && a.style.zoom) a.style.removeProperty('zoom'); } // pcFitCard's zoom is per screen
  if(pcMode() || document.getElementById('pc-hover')) requestAnimationFrame(pcHoverSync); // PC hover panel follows the room
  hideFaceTooltip(); closeActionNote();
  if(typeof musicUpdate==='function') musicUpdate(); // start/stop the music for this screen
  if(typeof applyDiceFinish==='function') applyDiceFinish();
  document.body.classList.remove('cog-arch');
  if(!S || S.screen!=='game') document.body.classList.remove('hs-dock'); // the hero sheet docks beside fights only
  // only screens without the room floor drop its class: removing and re-adding it on the game screen restyled the whole
  // page on every path tap (Oct 12)
  { const a = document.getElementById('app'); if(a && !(S && (S.screen==='game' || S.screen==='shrine'))) a.classList.remove('has-room-floor'); }
  updateHeaderMeta();
  updateLowHealthVignette();
  if(!S){
    clearPathTrail();
    if(preGameScreen==='title'){ renderTitle(); maybeScreenTransition('title'); }
    else { renderSetup(); maybeScreenTransition('setup'); }
    return;
  }
  if(S.screen==='victory'){ clearPathTrail(); renderVictory(); pcFitCard(); maybeScreenTransition('victory'); return; }
  if(S.screen==='demoEnd'){ clearPathTrail(); renderDemoEnd(); pcFitCard(); maybeScreenTransition('victory'); return; }
  if(S.screen==='unlock'){ clearPathTrail(); renderUnlock(); pcFitCard(); maybeAutosave(); maybeScreenTransition('victory'); return; }
  if(S.screen==='gameover'){ clearPathTrail(); renderGameOver(); pcFitCard(); maybeScreenTransition('gameover'); return; }
  if(S.screen==='camp'){ clearPathTrail(); renderCamp(); pcFitCamp(); tuckCampCog(); maybeAutosave(); maybeScreenTransition('camp'); return; }
  if(S.screen==='shrine'){ clearPathTrail(); renderShrineEncounter(); syncChestArt(); decorateArch(); maybeAutosave(); maybeScreenTransition('shrine'); syncForkCallout(); return; }
  placeVs._inRender = true;
  try{ renderGame(); } finally { placeVs._inRender = false; }
  const fitDue = FACEOFF_FIT_DUE; FACEOFF_FIT_DUE = true;
  bossPhaseFx();
  relicKeysSync();
  pcFitFight();
  // Nov 4 (speed pass): measure everything first, write after -- the chips are fitted while the layout placeVs already
  // forced is still clean, the arch decoration measures before it writes, and the VS mark's position is applied last.
  // Nov 27: the chest art is measured with the other reads and drawn after the arch (drawing it first dirtied the layout,
  // so the next measurement forced a second full layout, ~10% of a fight redraw). A chip shift is only a transform.
  if(fitDue){ fitFoChips(); fitFoeRule(); }
  const chestM = measureChestArt();
  if(fitDue) decorateArch(); else { const card = document.querySelector('#enc-panel .fo-arch'); if(card) archEveryRedraw(card); }
  syncChestArt(chestM);
  flushVs();
  if(fitDue) lockQuestSign();
  maybeAutosave();
  maybeScreenTransition('game');
  syncForkCallout();
}

// ---- Doorway frame: a stone arch (with floor-by-floor creeping moss) drawn as SVG over the
// face-off card. Built after layout because it needs the card's real pixel size. Floor 1 is
// lightly mossy; floors 2 and 3 get progressively more overgrown. Growth keeps clear of the
// torches. ----
function archPath(w,h,i){ const rx=120, ry=90, r=12;
  return 'M'+i+','+(h-r)+' L'+i+','+ry+' A'+(rx-i)+','+(ry-i)+' 0 0 1 '+rx+','+i+' L'+(w-rx)+','+i+' A'+(rx-i)+','+(ry-i)+' 0 0 1 '+(w-i)+','+ry+' L'+(w-i)+','+(h-r); }
function archPoints(w,h,i,step){ const pts=[], rx=120, ry=90;
  for(let y=h-12;y>=ry;y-=step) pts.push([i,y]);
  for(let a=Math.PI;a<=1.5*Math.PI+0.001;a+=step/110) pts.push([rx+(rx-i)*Math.cos(a), ry+(ry-i)*Math.sin(a)]);
  for(let x=rx;x<=w-rx;x+=step) pts.push([x,i]);
  for(let a=1.5*Math.PI;a<=2*Math.PI+0.001;a+=step/110) pts.push([w-rx+(rx-i)*Math.cos(a), ry+(ry-i)*Math.sin(a)]);
  for(let y=ry;y<=h-12;y+=step) pts.push([w-i,y]);
  return pts; }
// Oct 29 (Jeremy picked V2): the greenery is inked like the rest of the art (dark outline on every leaf, blob and stem),
// and the hanging ivy gathers at the arch's two shoulders, more strands on deeper floors, leaving the top middle clear.
const IVY_INK = '#0c0705', IVY_G = ['#3f6a2c','#4f7a34','#5f8c3c','#6f9a46'];
function ivyLeafSVG(x,y,ang,sz,c){
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(0)})"><path d="M0,0 C${(sz*.5).toFixed(1)},${(-sz*.55).toFixed(1)} ${(sz*1.2).toFixed(1)},${(-sz*.35).toFixed(1)} ${(sz*1.5).toFixed(1)},0 C${(sz*1.2).toFixed(1)},${(sz*.35).toFixed(1)} ${(sz*.5).toFixed(1)},${(sz*.55).toFixed(1)} 0,0Z" fill="${c}" stroke="${IVY_INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M1,0 L${(sz*1.2).toFixed(1)},0" stroke="rgba(255,255,255,.35)" stroke-width="1" fill="none"/></g>`;
}
function ivyStrandSVG(rnd,x,y0,len,sway,lvl){
  const d = `M${x.toFixed(1)},${y0.toFixed(1)} q${sway.toFixed(1)},${(len/2).toFixed(1)} ${(sway/2).toFixed(1)},${len.toFixed(1)}`;
  let s = `<path d="${d}" stroke="${IVY_INK}" stroke-width="${(4.6+lvl*.4).toFixed(1)}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${IVY_G[1]}" stroke-width="${(2+lvl*.4).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
  const nl = Math.max(2, Math.round(len/11));
  for(let i=1;i<=nl;i++){ const t=i/(nl+.4), px=x+sway*2*t*(1-t)+sway/2*t*t, py=y0+len*t, side=i%2?1:-1;
    s += ivyLeafSVG(px, py, side>0 ? 20+rnd()*25 : 160-rnd()*25, 5.5+rnd()*2.5, IVY_G[2+(i%2)]); }
  return s;
}
function ivyCornersSVG(w,h,lvl){
  let s=11*lvl+7; const rnd=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  const torchZone=(x,y)=>(x<40||x>w-40)&&y>34&&y<96;
  let v=''; const N=[0,2,3,4][lvl];
  for(let k=0;k<N;k++) for(const side of [-1,1]){
    const t=.10+k*.075+rnd()*.03, tt=side<0?t:1-t, x=46+(w-92)*tt, y=Math.max(3,60*Math.pow(2*tt-1,2)*.9+4), len=18+rnd()*(16+lvl*12)-k*4;
    if(torchZone(x,y+len)) continue;
    v += ivyStrandSVG(rnd,x,y,len,side*(4+rnd()*6),lvl);
  }
  return v;
}
function archFrameSVG(w,h,lvl){
  archFrameSVG.vines = ivyCornersSVG(w,h,Math.max(1,Math.min(3,lvl)));
  const AP = archPath(w,h,5);
  // Outlined bricks: one stone band over a black underlay, cut into bricks by thin black joints; a faint second pass on a
  // different period lightens a few bricks at irregular intervals so it reads as stonework, not stripes.
  const base = `<path d="${AP}" fill="none" stroke="#0c0705" stroke-width="14"/><path d="${AP}" fill="none" stroke="#8d7d68" stroke-width="10" stroke-dasharray="21 2.5"/><path d="${AP}" fill="none" stroke="#b3a48d" stroke-width="10" stroke-dasharray="21 47" stroke-dashoffset="-9" opacity=".32"/><path d="${AP}" fill="none" stroke="#6f6252" stroke-width="10" stroke-dasharray="21 61" stroke-dashoffset="-44" opacity=".35"/><path d="${archPath(w,h,2)}" fill="none" stroke="#a89880" stroke-width="1.5" opacity=".35"/>`;
  if(lvl<=1){
    return base + `<g fill="#4f7a34" stroke="${IVY_INK}" stroke-width="1.6">
  <circle cx="70" cy="14" r="6"/><circle cx="80" cy="9" r="4.5"/><circle cx="60" cy="20" r="4"/><circle cx="92" cy="7" r="3.5"/>
  <circle cx="${w-70}" cy="14" r="6"/><circle cx="${w-80}" cy="9" r="4.5"/><circle cx="${w-60}" cy="20" r="4"/><circle cx="${w-92}" cy="7" r="3.5"/>
  <circle cx="9" cy="${h-40}" r="5"/><circle cx="8" cy="${h-28}" r="6.5"/><circle cx="14" cy="${h-16}" r="5"/>
  <circle cx="${w-9}" cy="${h-40}" r="5"/><circle cx="${w-8}" cy="${h-28}" r="6.5"/><circle cx="${w-14}" cy="${h-16}" r="5"/>
  <circle cx="${w/2-10}" cy="4" r="4"/><circle cx="${w/2+8}" cy="3" r="3.5"/></g>
 ${['#0c0705 5','#4f7a34 2'].map(st=>{ const [c,sw]=st.split(' '); return `<g stroke="${c}" stroke-width="${sw}" fill="none" stroke-linecap="round">
  <path d="M66,20 q-3,14 1,26"/><path d="M84,13 q2,12 -1,20"/><path d="M${w-66},20 q3,14 -1,26"/><path d="M${w-84},13 q-2,12 1,20"/>
  <path d="M10,${h-44} q4,-10 1,-22"/><path d="M${w-10},${h-44} q-4,-10 -1,-22"/></g>`; }).join('')}`;
  }
  let s=11*lvl+3; const rnd=()=>{ s=(s*9301+49297)%233280; return s/233280; };
  const G=['#3f6a2c','#4f7a34','#5f8c3c','#6f9a46'];
  const torchZone=(x,y)=>(x<40||x>w-40)&&y>34&&y<96;   // keep the torches clear
  let out=base;
  const dens=[0,1,2.4,4.6][lvl];
  const pts=archPoints(w,h,5,6);
  let g='';
  pts.forEach(p=>{ if(torchZone(p[0],p[1])) return; if(rnd()<0.10*dens){ const n=1+Math.floor(rnd()*2*lvl); for(let k=0;k<n;k++){ g+=`<circle cx="${(p[0]+(rnd()-.5)*10).toFixed(1)}" cy="${(p[1]+(rnd()-.5)*10).toFixed(1)}" r="${(2+rnd()*(2+lvl*1.6)).toFixed(1)}" fill="${G[Math.floor(rnd()*4)]}" stroke="${IVY_INK}" stroke-width="1.6"/>`; } } });
  out+=`<g opacity=".93">${g}</g>`;
  if(lvl>=3){
    out+=`<path d="${archPath(w,h,5)}" fill="none" stroke="#4a7430" stroke-width="9" stroke-dasharray="14 5 6 7 11 4" opacity=".8"/>`;
    out+=`<path d="${archPath(w,h,2)}" fill="none" stroke="#6f9a46" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round" opacity=".8"/>`;
  }
  // hanging ivy (ivyCornersSVG, set above) goes on its own layer behind the quest paper (decorateArch, Oct 17)
  const n=[0,2,4,7][lvl]; let sv='';
  for(let k=0;k<n;k++){ const side=k%2?1:-1, x=side>0?w-9:9, y0=h-14-Math.floor(k/2)*10, len=22+rnd()*(14+lvl*8);
    const d=`M${x},${y0} q${side*-4},${-len/2} ${side*-1},${-len}`;
    sv+=`<path d="${d}" stroke="${IVY_INK}" stroke-width="${(4.6+lvl*.4).toFixed(1)}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${G[1]}" stroke-width="${(1.6+lvl*.4).toFixed(1)}" fill="none" stroke-linecap="round"/>`; }
  out+=sv;
  if(lvl>=2){ const fl=[0,0,5,9][lvl]; let f=''; for(let k=0;k<fl;k++){ const p=pts[Math.floor(rnd()*pts.length)]; if(torchZone(p[0],p[1])) continue; f+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2" fill="${k%2?'#f2d35c':'#f4eee0'}"/>`; } out+=f; }
  if(lvl>=3){
    const mush=(x,y,c)=>`<g transform="translate(${x},${y})"><rect x="-1" y="0" width="2" height="5" fill="#d8d0b0"/><path d="M-5,0 a5,4 0 0 1 10,0z" fill="${c}"/><circle cx="0" cy="-1" r="9" fill="${c}" opacity=".18"/></g>`;
    out+=mush(14,h-9,'#6fe0d0')+mush(24,h-7,'#b78cf0')+mush(w-14,h-9,'#6fe0d0')+mush(w-25,h-7,'#b78cf0');
    out+=`<path d="M0,${h-8} q10,-10 8,-26" stroke="#4a3320" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${w},${h-8} q-10,-10 -8,-26" stroke="#4a3320" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  return out;
}
// ---- Animation polish (v1.32.13) ----
// Ghost "recent damage" segment: when a bar drops, a pale chunk lingers where the lost health was
// and then slides away. State survives render() rebuilds via S._ghost so the chunk isn't cut short.
function hpFillHTML(side, cls, pct, asData){
  try{
    pct = Math.max(0, Math.min(100, pct||0));
    const noAnim = (typeof PREFS!=='undefined' && PREFS.reducedMotion);
    const g = (S._ghost = S._ghost || {});
    const st = g[side] || (g[side] = {last:pct, from:pct, t:0, hf:pct, ht:0});
    const now = performance.now();
    if(pct < st.last - 0.01){
      if(now - st.t >= 900) st.from = st.last;
      st.t = now; st.ht = 0;
    } else if(pct > st.last + 0.01){
      st.from = pct; st.t = 0;
      if(now - st.ht >= 650) st.hf = st.last;   // healing: the fill sweeps up from where it was
      st.ht = now;
    }
    st.last = pct;
    let fillStyle = `width:${pct}%`, healCls = '', dHeal = null, dGhost = null;
    const he = now - st.ht;
    if(!noAnim && st.ht && he < 650 && pct > st.hf + 0.01){
      healCls = ' hp-heal-fill';
      fillStyle += `; --from:${st.hf}%; animation-delay:-${Math.round(he)}ms`;
      dHeal = {from:st.hf, delay:Math.round(he)};
    }
    let ghost = '';
    const el = now - st.t;
    if(!noAnim && st.t && el < 900 && pct < st.from - 0.01){
      const big = Math.min(1,(st.from-pct)/35); const gc = `rgb(255,${Math.round(230-big*95)},${Math.round(196-big*110)})`;
      dGhost = {from:st.from, color:gc, delay:Math.round(el)};
      ghost = `<div class="bar-fill hp-ghost" style="left:${pct}%; width:${st.from-pct}%; background:${gc} !important; animation-delay:-${Math.round(el)}ms"></div>`;
    }
    if(asData) return {pct, heal:dHeal, ghost:dGhost};
    return `<div class="bar-fill ${cls}${healCls}" style="${fillStyle}"></div>${ghost}`;
  }catch(err){
    if(asData) return {pct, heal:null, ghost:null}; return `<div class="bar-fill ${cls}" style="width:${pct}%"></div>`; }
}
// Idle breathing: render() rebuilds the DOM, so a plain CSS loop would restart on every redraw.
// A negative delay tied to the clock keeps the loop continuous across rebuilds.
function syncIdleBreath(){
  try{
    const figs = document.querySelectorAll('#enc-panel .fo-player .fo-fig > *, #enc-panel .fo-enemy .fo-fig > *');
    figs.forEach((el,i)=>{
      const seedStr = ((S.encounter&&S.encounter.name)||'')+(S.routeStep||0)+(el.closest('.fo-enemy')?'e':'p'); let hsh=0; for(let c=0;c<seedStr.length;c++) hsh=(hsh*31+seedStr.charCodeAt(c))>>>0;
      const period = Math.round(11000 + (hsh%7000));
      const side = el.closest('.fo-enemy')?'idle-e':'idle-p';
      // Dec 27 (slow-phone profile): a figure that already sways at this period is left alone, and the in-place redraw is
      // told to keep its sway (morphKeep): the markup has neither, so each redraw used to wipe the class and timing, then
      // rewrite every attribute (src included) and restart the loop, on all three figures at every beat of a turn.
      if(el.classList.contains('idle-breath') && el.classList.contains(side) && el.style.animationDuration===period+'ms' && el._morphKeep) return;
      el.classList.add('idle-breath', side);
      el.style.animationDuration = period+'ms';
      el.style.animationDelay = '-'+Math.round(performance.now() % period)+'ms';
      el._morphKeep = t=>{ if(t.nodeType!==1 || t.tagName!==el.tagName) return; t.classList.add('idle-breath', side);
        t.style.animationDuration = el.style.animationDuration; t.style.animationDelay = el.style.animationDelay; };
    });
  }catch(err){}
  if(!glintTick._on){ glintTick._on = true; setInterval(glintTick, 200); }
}
// The art glint (Oct 13 perf pass): instead of a filter keyframe running all cycle long (which repaints every frame),
// a cheap timer flags each figure's frame for just the glint window of its idle cycle (same clock as idle-breath).
const GLINT_WIN = {p:[0.86, 0.95], e:[0.78, 0.90]};
function glintTick(){
  if(document.hidden || document.body.classList.contains('is-resolving') || (typeof PREFS!=='undefined' && (PREFS.reducedMotion || PREFS.lowIntensity))) return;
  document.querySelectorAll('#enc-panel .fo-fig > .idle-breath').forEach(el=>{
    const fig = el.parentNode, side = el.classList.contains('idle-e') ? 'e' : 'p', cls = 'glint-'+side;
    if(!fig || fig.classList.contains(cls) || fig.classList.contains('fo-dead')) return;
    const P = parseFloat(el.style.animationDuration) || 14000, ph = (performance.now() % P) / P, [a,b] = GLINT_WIN[side];
    if(ph < a || ph >= b) return;
    const ms = Math.round((b - ph) * P);
    fig.style.setProperty('--gd', ms+'ms'); fig.classList.add(cls);
    setTimeout(()=>{ fig.classList.remove(cls); }, ms + 30);
  });
}
// One-shot lunge toward the other side (Web Animations API: never fights the CSS transforms).
function lungeFigure(side, dmg){
  try{
    if(typeof PREFS!=='undefined' && (PREFS.reducedMotion || PREFS.lowIntensity)) return;
    const sel = (side==='player') ? 'player' : 'enemy';
    const el = document.querySelector(`#enc-panel .fo-${sel} .fo-fig > .fo-img, #enc-panel .fo-${sel} .fo-fig > .enc-art`) || document.querySelector(`#enc-panel .fo-${sel} .fo-fig > *:not(.hero-gear)`); // the portrait, not a gear layer
    if(!el || !el.animate) return;
    if(side==='player'){
      const d = Math.max(1, dmg||1);
      const dist = 8 + Math.min(d,8)*2;            // 10px .. 24px by damage
      const big = d>=4 ? 1.07 : 1;
      el.animate([{translate:'0 0', scale:'1 1'},{translate:`${dist}px -2px`, scale:`${big} ${big}`, offset:0.35},{translate:'0 0', scale:'1 1'}], {duration:200 + Math.min(d,8)*8, easing:'cubic-bezier(.2,.8,.3,1)'});
    } else if(side==='playerReady'){
      el.animate([{translate:'0 0', scale:'1 1'},{translate:'3px 0', scale:'1.015 .99', offset:.4},{translate:'0 0', scale:'1 1'}], {duration:260, easing:'ease-out'});
    } else if(side==='enemyWind'){
      el.animate([{translate:'0 0', scale:'1 1'},{translate:'9px 1px', scale:'1.05 .95'}], {duration:200, easing:'ease-out', fill:'forwards'});
      document.querySelectorAll('#enc-panel .fo-enemy .next-plaque').forEach(c=>{
        if(c.animate) c.animate([{scale:'1'},{scale:'1.2', offset:0.5},{scale:'1'}], {duration:300, easing:'ease-out'});
      });
    } else if(side==='enemyStrike'){
      el.animate([{translate:'9px 1px', scale:'1.05 .95'},{translate:'-20px -2px', scale:'1 1', offset:0.35},{translate:'0 0'}], {duration:260, easing:'cubic-bezier(.2,.8,.3,1)'});
    }
  }catch(err){}
}
// Mascot hop: the route marker hops across to its new node instead of snapping.
function syncMascotHop(){
  try{
    const m = document.querySelector('.route-wrap .mascot-wrap'); if(!m) return;
    const left = parseFloat(m.style.left);
    // a new floor (or run) starts fresh: never hop in from where the last floor's marker ended up
    if(S._mascotFloor !== S.floorIdx){ S._mascotFloor = S.floorIdx; S._mascotLeft = null; }
    const prev = S._mascotLeft; S._mascotLeft = left;
    if(prev==null || prev>=left || !m.animate) return; // the marker only ever hops forward
    if(typeof PREFS!=='undefined' && PREFS.reducedMotion) return;
    const w = m.parentElement.getBoundingClientRect().width;
    const dx = (prev-left)/100*w;
    m.animate([{translate:`${dx}px 0`},{translate:'0 0'}], {duration:520, easing:'cubic-bezier(.35,.1,.3,1)'});
    const img = m.firstElementChild;
    if(img && img.animate) img.animate([{translate:'0 0', scale:'1 1'},{translate:'0 -14px', scale:'.94 1.08', offset:.4},{translate:'0 0', scale:'1.18 .82', offset:.88},{translate:'0 0', scale:'1 1'}], {duration:520, easing:'ease-in-out'});
  }catch(err){}
}
// Rolling HP numbers: the digits count toward the new value. State lives in S._roll so it
// survives the DOM being rebuilt mid-count.
const ROLL_REAL = new WeakMap(); // bar-num element -> its real text
function rollHpNumbers(){
  try{
    const noAnim = (typeof PREFS!=='undefined' && PREFS.reducedMotion);
    const sides = {player:'#enc-panel .fo-player .bar-num', enemy:'#enc-panel .fo-enemy .bar-num'};
    const r = (S._roll = S._roll || {});
    const now = performance.now();
    for(const side in sides){
      const el = document.querySelector(sides[side]); if(!el) continue;
      // the real numbers are kept on the element: the roll rewrites its text, and a playback redraw that keeps the
      // element (patchGameDOM) must not read a half-rolled number back as the new target (Nov 4)
      // (Nov 15) ...but a redraw that keeps the element and changes its number (e.g. Block gained) must be read again:
      // the cached text is only trusted while the element still shows what the roll itself last wrote
      let rc = ROLL_REAL.get(el); if(!rc || el.innerHTML!==rc.wrote){ rc = {real:el.textContent.trim(), wrote:el.innerHTML}; ROLL_REAL.set(el, rc); }
      const real = rc.real;
      const m = /^(-?\d+)(?:\+(\d+))?\/(\d+)$/.exec(real); if(!m) continue;
      const to = +m[1], sh = m[2], max = m[3];
      const st = r[side] || (r[side] = {from:to, to, t:0, shown:to});
      if(st.t > now) st.t = 0; // timestamp from another page session
      if(st.to !== to){ st.from = st.shown; st.to = to; st.t = now; }
      if(noAnim){ st.shown = to; continue; }
      const tick = ()=>{
        const e = document.querySelector(sides[side]); if(!e) return;
        const k = Math.max(0, Math.min(1, (performance.now()-st.t)/450));
        const up = st.to>st.from; const c1=1.7, c3=c1+1; const ease = up ? 1 + c3*Math.pow(k-1,3) + c1*Math.pow(k-1,2) : 1-Math.pow(1-k,3);
        st.shown = Math.min(+max, Math.round(st.from + (st.to-st.from)*ease));
        e.innerHTML = `${st.shown}${shieldNumHTML(+sh||0)}/${max}`;
        const ec = ROLL_REAL.get(e); if(ec) ec.wrote = e.innerHTML; else ROLL_REAL.set(e, {real:`${st.to}${sh?'+'+sh:''}/${max}`, wrote:e.innerHTML});
        if(k<1) requestAnimationFrame(tick);
      };
      if(now - st.t < 450) tick();
    }
  }catch(err){}
}
function shieldNumHTML(v){ return v>0 ? `<span class="bn-sh" title="Shield/Block ${v}: absorbs damage before health">+${v}</span>` : ''; }
function shieldBarHTML(val, max, hpPct, side){
  side = side || 'x';
  const g = (S._shieldFx = S._shieldFx || {});
  const st = g[side] || (g[side] = {last:0, dir:'', t:0});
  const now = performance.now();
  val = val || 0;
  if(val !== st.last){ st.dir = val>st.last ? 'up' : 'down'; st.t = now; }
  st.last = val;
  if(!val) return '';
  const noAnim = (typeof PREFS!=='undefined' && PREFS.reducedMotion);
  const el = now - st.t;
  const fx = (!noAnim && st.dir && el<600) ? ` sh-${st.dir}` : '';
  const dl = fx ? `animation-delay:-${Math.round(el)}ms` : '';
  const room = Math.max(0, 100 - (hpPct||0));
  const w = Math.min(room, val/Math.max(1,max)*100);
  return (w>0?`<div class="bar-fill shield-seg${fx}" style="left:${hpPct||0}%; width:${w}%; ${dl}" title="Shield ${val}"></div>`:'');
}

// Boss health bar: a U-shaped arc that starts and ends where the straight bar would, and dips below. Segments are
// SVG strokes on one path (pathLength=100, so a segment is just "start, length" in percent of the bar).
// Oct 28 (Jeremy): the bar starts straight and only sags when the boss drops onto it (bossDropIn, after the room banner),
// and its ends are bolted to the room with stress cracks at the dip (K1).
let BOSS_DROP_PENDING = false;
function bossArcBarHTML(o){
  const W=160, D=24, T=8, mid=T, P='M 10 '+mid+' Q '+(W/2)+' '+(mid+2*D)+' '+(W-10)+' '+mid;
  const sagPath = k => 'M 10 '+mid+' Q '+(W/2)+' '+(mid+2*D*k).toFixed(1)+' '+(W-10)+' '+mid;
  const H=T+D+T, seg=(a,len)=>`stroke-dasharray="0 ${Math.max(0,a).toFixed(2)} ${Math.max(0,len).toFixed(2)} 300"`;
  const fx = hpFillHTML('enemy','hp',o.hpPct,true);
  const hp = Math.max(0,Math.min(100,fx.pct));
  const head = `<path class="ba-out" d="${P}"/><path class="ba-track" d="${P}"/>`;
  let s = '';
  if(fx.ghost){ s += `<path class="ba-seg ba-ghost" pathLength="100" d="${P}" ${seg(hp,fx.ghost.from-hp)} style="stroke:${fx.ghost.color}; animation-delay:-${fx.ghost.delay}ms"/>`; }
  const healCls = fx.heal ? ' ba-heal' : '';
  const healStyle = fx.heal ? ` style="--from:${fx.heal.from}; --to:${hp}; animation-delay:-${fx.heal.delay}ms"` : '';
  s += `<path class="ba-seg ba-hp${healCls}" pathLength="100" d="${P}" stroke-dasharray="${hp.toFixed(2)} 300"${healStyle}/>`;
  if(o.shieldVal>0){ const sh = shieldBarHTML(o.shieldVal,o.shieldMax,hp,'enemy'); const m = /shield-seg( sh-\w+)?" style="left:([\d.]+)%; width:([\d.]+)%; ([^"]*)"/.exec(sh);
    if(m) s += `<path class="ba-seg ba-shield${m[1]||''}" pathLength="100" d="${P}" ${seg(+m[2],+m[3])} style="${m[4]}"/>`; }
  if(o.prevW>0){ s += `<path class="ba-seg ba-prev" pathLength="100" d="${P}" ${seg(o.prevLeft,o.prevW)}/><path class="ba-seg ba-prev-end" pathLength="100" d="${P}" ${seg(o.prevLeft+o.prevW-1.2,1.2)}/>`; }
  // round the fill's outer ends to the track's rounded caps
  { // butt-capped segments leave the bar's two ends square: add round end caps in the color of whichever segment touches that end
    const ends = [{c:'#ff3b3b', a:0, b:hp}];
    const mS = o.shieldVal>0 ? /left:([\d.]+)%; width:([\d.]+)%/.exec(shieldBarHTML(o.shieldVal,o.shieldMax,hp,'enemy')||'') : null;
    if(mS) ends.push({c:'#5fa8d8', a:+mS[1], b:+mS[1]+ +mS[2]});
    const startC = ends.find(e=>e.a<0.5 && e.b>0.5), endC = ends.slice().reverse().find(e=>e.b>99.5);
    if(startC) s = `<circle cx="10" cy="${mid}" r="7" fill="${startC.c}"/>` + s;
    if(endC) s = `<circle cx="${W-10}" cy="${mid}" r="7" fill="${endC.c}"/>` + s;
  }
  s = `<mask id="ba-mask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${W+40}" height="${H+40}"><path d="${P}" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round"/></mask>` + head + `<g mask="url(#ba-mask)">` + s + '</g>';
  // top-light highlight twins (the straight bars are light on top, darker below)
  s = s.replace(/<path class="ba-seg (ba-hp|ba-shield)([^"]*)"([^>]*)\/>/g, (m,k,rest,attrs)=> m + `<path class="ba-seg ba-hl ba-hl-${k.slice(3)}${rest}"${attrs}/>`);
  if(BOSS_DROP_PENDING){ // straight until the boss lands; then sag past the rest point and settle back (SMIL, started by bossDropIn)
    const flat = sagPath(0), anim = `<animate class="ba-drop" attributeName="d" begin="indefinite" dur="0.75s" fill="freeze" values="${flat};${sagPath(1.3)};${sagPath(0.88)};${P}" keyTimes="0;0.38;0.72;1"/>`;
    s = s.replace(/<path ([^>]*?)\/>/g, (m, attrs)=> attrs.includes(`d="${P}"`) ? `<path ${attrs.replace(`d="${P}"`, `d="${flat}"`)}>${anim}</path>` : m);
  }
  const bolts = (x)=>`<rect x="${x-7}" y="${mid-10}" width="14" height="20" rx="2" class="ba-bracket"/><circle cx="${x-3}" cy="${mid-5.5}" r="1.7" class="ba-rivet"/><circle cx="${x+3}" cy="${mid-5.5}" r="1.7" class="ba-rivet"/><circle cx="${x-3}" cy="${mid+5.5}" r="1.7" class="ba-rivet"/><circle cx="${x+3}" cy="${mid+5.5}" r="1.7" class="ba-rivet"/>`;
  s += `<g class="ba-strain">${bolts(8)}${bolts(W-8)}<path class="ba-crack" d="M70 ${mid+22} l2 3 -2 2 2 3"/><path class="ba-crack" d="M90 ${mid+22} l-2 3 2 2 -1 3"/><path class="ba-crack" d="M80 ${mid+29} l1 3 -1 2"/>
    <g class="ba-dust"><circle cx="20" cy="${mid+14}" r="2"/><circle cx="24" cy="${mid+18}" r="1.4"/><circle cx="17" cy="${mid+19}" r="1.1"/><circle cx="${W-20}" cy="${mid+14}" r="2"/><circle cx="${W-24}" cy="${mid+18}" r="1.4"/><circle cx="${W-17}" cy="${mid+19}" r="1.1"/></g></g>`;
  return `<div class="bar bar-arc ${o.cls||''}${BOSS_DROP_PENDING?' ba-waiting':''}"><svg viewBox="0 0 ${W} ${H}" width="100%" overflow="visible" aria-hidden="true">${s}</svg>${o.numHTML}</div>`;
}
// ---- Stone-floor room: the doorway's back wall (brick, above a horizon ledge) and one flagstone floor that
// runs from the horizon down behind the chest, so the top of the screen reads as a wall and the chest as
// something you look down on. Textures are painted once at runtime (canvas) into CSS variables.
const ROOM_HORIZON = 0.38, ROOM_MIN_HORIZON = 118; // Oct 15 (Jeremy): floor line 16px higher (was 134); the tallest 3-quest sign still clears it
let ROOM_TEX_READY = false;
let ROOM_FLOOR_SRC = null, ROOM_TEX_VER = 0;
// Oct 16 (Jeremy's screen recording: parts of the fight screen blanked out for a moment on his phone): the floor used to be a
// tilted 3D plane (perspective + rotateX), which the phone kept as a ~22 MB graphics layer (bigger than everything else
// on screen) and ran short of graphics memory. Now the same view is drawn once into a flat canvas, row by row, with the
// same perspective math (880px, 70 degrees, 170px tiles), plus the top fade and bottom vignette. Cached per size.
function bakedFloorCanvas(W, H){
  try{
    if(!ROOM_FLOOR_SRC || W<2 || H<2) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const key = W+'x'+H+'x'+dpr+'x'+ROOM_TEX_VER;
    if(bakedFloorCanvas._c && bakedFloorCanvas._c.key === key) return bakedFloorCanvas._c.cv;
    // Nov 25 (slow-phone check): the room changes height (lid on/off, rule plaque, quests), so keep the last few sizes
    const kept = (bakedFloorCanvas._all = bakedFloorCanvas._all || new Map()).get(key);
    if(kept){ bakedFloorCanvas._c = {key, cv:kept}; return kept; }
    // Nov 4: always a fresh canvas -- redrawing the one still on screen (the old floor is now removed after measuring)
    // could show torn, streaky rows on phones while the GPU layer was being repainted
    const cv = document.createElement('canvas');
    cv.className = 'rf-canvas'; cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
    const g = cv.getContext('2d');
    const d = 880, a = 70*Math.PI/180, sn = Math.sin(a), co = Math.cos(a), cx = W/2, PW = 1.8*W, k = 170/ROOM_FLOOR_SRC.width;
    const pat = g.createPattern(ROOM_FLOOR_SRC, 'repeat');
    g.fillStyle = '#0a0604'; g.fillRect(0, 0, cv.width, cv.height);
    for(let py=0; py<cv.height; py++){
      const Y = (py+0.5)/dpr, y = Y*d/(co*d + Y*sn), sc = d/(d - y*sn);
      // Nov 4: the texture's scale (k) and row offset (y) live in the context transform, not pattern.setTransform --
      // some embedded browsers (the Claude artifact viewer on iPad) ignore a pattern's own transform, which drew every
      // row from the texture's first line (vertical streaks). Same pixels: device = row * [k,0,0,k,0,-y] * texture.
      g.setTransform(sc*dpr*k, 0, 0, k, (cx - 0.9*W*sc)*dpr, py - y);
      g.fillStyle = pat; g.fillRect(0, y/k, PW/k, 1/k);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(10,6,4,.97)'); gr.addColorStop(.07, 'rgba(10,6,4,.6)'); gr.addColorStop(.26, 'rgba(10,6,4,.1)'); gr.addColorStop(.4, 'rgba(10,6,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    bakedFloorCanvas._c = { key, cv };
    { const all = bakedFloorCanvas._all; all.set(key, cv); if(all.size > 4) all.delete(all.keys().next().value); } // at most 4 sizes kept
    return cv;
  }catch(e){ return null; }
}
// Heavy paper on the environment (Jeremy, Oct 15): the paper tile is blended (soft-light) into the generated wall and
// floor textures, the archway and the dice chest. PAPER_ENV is its strength (1 = heavy, Jeremy's pick).
const PAPER_ENV = 1;
let PAPER_IMG = null;
function paperTileImg(){
  if(typeof PAPER_TILE==='undefined') return null;
  if(!PAPER_IMG){
    PAPER_IMG = new Image();
    PAPER_IMG.onload = ()=>{ ROOM_TEX_READY = false; ensureRoomTextures(); decorateArch._c = null; try{ if(S && (S.screen==='game' || S.screen==='shrine')) decorateArch(); }catch(e){} };
    PAPER_IMG.src = PAPER_TILE;
    try{ document.documentElement.style.setProperty('--paper-tile', `url("${PAPER_TILE}")`); }catch(e){}
  }
  return (PAPER_IMG.complete && PAPER_IMG.naturalWidth) ? PAPER_IMG : null;
}
function paperOver(g, W, H, scale){
  const t = paperTileImg(); if(!t || !PAPER_ENV) return;
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = Math.min(1, PAPER_ENV);
  g.setTransform(scale,0,0,scale,0,0); g.fillStyle = g.createPattern(t,'repeat'); g.fillRect(0,0,W/scale,H/scale); g.restore();
}
function ensureRoomTextures(){
  if(ROOM_TEX_READY) return; ROOM_TEX_READY = true;
  try{
    let seed = 23; const rnd = ()=>{ seed = (seed*16807)%2147483647; return seed/2147483647; };
    const rr = (g,x,y,w,h,r)=>{ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
    const noise = (g,W,H,amt)=>{ const id=g.getImageData(0,0,W,H); for(let i=0;i<id.data.length;i+=4){ const n=(rnd()-.5)*amt; id.data[i]+=n; id.data[i+1]+=n; id.data[i+2]+=n; } g.putImageData(id,0,0); };
    // floor: crisp flagstones, thin mortar, a few cracks and moss patches
    { const W=1024,H=1024,c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
      g.fillStyle='#0c0705'; g.fillRect(0,0,W,H);
      let y=0; while(y<H){ const rh=128+rnd()*80; let x=-rnd()*130;
        while(x<W){ const sw=160+rnd()*160; const k=.78+rnd()*.4; const warm=rnd()>.8; const b=warm?[104,84,62]:[96,88,76];
          const x0=x+2.5,y0=y+2.5,w=sw-5,h=rh-5;
          const gr=g.createLinearGradient(x0,y0,x0,y0+h); gr.addColorStop(0,`rgb(${b[0]*k*1.06|0},${b[1]*k*1.06|0},${b[2]*k*1.06|0})`); gr.addColorStop(1,`rgb(${b[0]*k*.88|0},${b[1]*k*.88|0},${b[2]*k*.88|0})`);
          g.fillStyle=gr; rr(g,x0,y0,w,h,5); g.fill();
          g.fillStyle='rgba(255,236,200,.13)'; g.fillRect(x0+4,y0+1,w-8,2);
          if(rnd()>.72){ g.strokeStyle='rgba(10,6,4,.5)'; g.lineWidth=1.2; g.beginPath(); let cx=x0+w*rnd(),cy=y0; g.moveTo(cx,cy); for(let i=0;i<4;i++){ cx+=(rnd()-.5)*20; cy+=h/4; g.lineTo(cx,cy); } g.stroke(); }
          if(rnd()>.84){ const m=g.createRadialGradient(x0+w*.5,y0+h*.9,0,x0+w*.5,y0+h*.9,w*.45); m.addColorStop(0,'rgba(70,110,50,.3)'); m.addColorStop(1,'rgba(70,110,50,0)'); g.fillStyle=m; rr(g,x0,y0,w,h,5); g.fill(); }
          x+=sw; }
        y+=rh; }
      noise(g,W,H,14); paperOver(g,W,H,2.4); ROOM_FLOOR_SRC = c; ROOM_TEX_VER++;
      document.documentElement.style.setProperty('--tex-floor', `url("${c.toDataURL('image/jpeg',.85)}")`); }
    // wall: dark running-bond brick
    { const W=512,H=256,c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d');
      g.fillStyle='#0a0705'; g.fillRect(0,0,W,H);
      let y=0,row=0; while(y<H){ const rh=40; let x=-(row%2)*50; while(x<W){ const sw=100, k=.7+rnd()*.5; g.fillStyle=`rgb(${62*k|0},${44*k|0},${32*k|0})`; rr(g,x+2,y+2,sw-4,rh-4,3); g.fill(); g.fillStyle='rgba(255,230,190,.08)'; g.fillRect(x+5,y+3,sw-10,2); x+=sw; } y+=rh; row++; }
      noise(g,W,H,12); paperOver(g,W,H,1.6);
      document.documentElement.style.setProperty('--tex-wall', `url("${c.toDataURL('image/jpeg',.85)}")`); }
  }catch(err){}
}
function syncRoomFloor(card){
  try{
    const appEl = document.getElementById('app'); if(!appEl || !card) return;
    ensureRoomTextures();
    if(!appEl.classList.contains('has-room-floor')) appEl.classList.add('has-room-floor');
    // PC layout (Nov 13): the room panel is zoomed on its own, so the floor lives inside it (same maths, measured from the
    // panel instead of the app)
    const pc = pcMode(), app = (pc && card.closest('#enc-panel')) || appEl, zf = (pc && app.currentCSSZoom) || 1;
    const off = el=>{ let t=0,l=0,n=el; while(n && n!==app){ t+=n.offsetTop; l+=n.offsetLeft; n=n.offsetParent; } return {t,l}; };
    const c = off(card), cw = card.offsetWidth, ch = card.offsetHeight;
    const appL = 0, vw = app.offsetWidth; // hard cutoff at the app's own width
    // Horizon: 38% down, but never above the bottom of the tallest possible quest note (about 122px) plus a margin.
    const hz = Math.round(Math.min(ch*0.6, Math.max(ch*ROOM_HORIZON, ROOM_MIN_HORIZON)));
    if(card.style.getPropertyValue('--hz') !== hz+'px') card.style.setProperty('--hz', hz+'px');
    syncRoomFloor._hz = hz; // renderGame pre-sets it on the next card, so this isn't a fresh style change every render
    // Where the doorway's stone pillars end (archPath stops 12px above the frame's bottom, which sits 5px above the card's top edge + 10px taller)
    const hy = Math.round(c.t + hz), yb = Math.round(ch - 7 - hz), edge = 3;
    const xl = Math.round(appL + c.l + edge), xr = Math.round(appL + c.l + cw - edge);
    // Oct 16 (Jeremy: the fight screen scrolled a little on his phone): the floor used to hang a fixed 30px below the
    // app, past the bottom of the screen; now it reaches exactly the screen's bottom edge and no further.
    // PC layout (Nov 13, second pass): the floor stops at the bottom of the room column, level with the tray
    const floorBelow = pc && app !== appEl ? 0 : -Math.min(30, Math.max(0, Math.round((window.innerHeight - app.getBoundingClientRect().bottom)/zf)));
    // Ground shadows: a feet shadow plus a tall soft pool running down through the health bar, name and chips.
    // All measuring happens before anything is inserted, so this costs one layout, not two (Oct 12).
    const hf = card.querySelector('.hall-fx');
    const shadows = [];
    if(hf){
      const cr = card.getBoundingClientRect(), sc = cr.width/cw || 1;
      ['.fo-enemy','.fo-player'].forEach(sel=>{
        const side = card.querySelector(sel); const fig = side && side.querySelector('.fo-fig'); if(!fig) return;
        const art = fig.querySelector('img,svg,.fo-img') || fig, r = art.getBoundingClientRect();
        let B = r.bottom + 30;
        side.querySelectorAll('.fo-name, .fo-chips, .fo-chips *').forEach(e=>{ B = Math.max(B, e.getBoundingClientRect().bottom); });
        shadows.push({cx:(r.left + r.width/2 - cr.left)/sc, fb:(r.bottom - cr.top)/sc, H:(B - r.bottom)/sc + 16});
      });
    }
    // Dec 20: a resync whose measurements all match the floor on screen keeps it (image loads and resizes that moved
    // nothing used to rebuild the floor and shadows, sometimes in the middle of a path tap; check.js: pathpaint)
    const key = [hy, vw, yb, xl, xr, floorBelow, Math.round(app.offsetHeight), S.floorIdx||0, ROOM_TEX_VER].join('|');
    const old = app.querySelector(':scope > #room-floor');
    const shadowCss = shadows.map(({cx, fb, H})=>[`left:${cx-96}px;top:${fb-18}px;height:${H}px;`, `left:${cx-78}px;top:${fb-20}px;`]);
    // Dec 21 (hitch hunt): the shadows follow the chips under each fighter, which change height during a turn; they used
    // to be in the key, so the whole floor (a big baked canvas, a repaint from scratch on a phone) was rebuilt with them
    if(old && old._rfKey === key){
      const pools = hf ? [...hf.querySelectorAll(':scope > .rf-pool')] : [], feet = hf ? [...hf.querySelectorAll(':scope > .rf-feet')] : [];
      if(!hf || (pools.length === shadows.length && feet.length === shadows.length)){
        shadowCss.forEach(([pc, fc], i)=>{ if(pools[i].style.cssText !== pc) pools[i].style.cssText = pc; if(feet[i].style.cssText !== fc) feet[i].style.cssText = fc; });
        return;
      }
      hf.querySelectorAll('.rf-shadow').forEach(n=>n.remove());
      shadowCss.forEach(([pc, fc])=>{ const pool = document.createElement('div'); pool.className = 'rf-shadow rf-pool'; pool.style.cssText = pc;
        const ft = document.createElement('div'); ft.className = 'rf-shadow rf-feet'; ft.style.cssText = fc; hf.appendChild(pool); hf.appendChild(ft); });
      return;
    }
    const fl = document.createElement('div'); fl.id = 'room-floor';
    fl.style.cssText = `left:${-appL}px;width:${vw}px;top:${hy}px;bottom:${floorBelow}px;clip-path:polygon(${xl}px 0,${xr}px 0,${xr}px ${yb}px,100% ${yb}px,100% 100%,0 100%,0 ${yb}px,${xl}px ${yb}px);`;
    fl.style.setProperty('--ld', '-'+Math.round(performance.now()%3100)+'ms');
    const fcv = bakedFloorCanvas(vw, Math.max(1, Math.round(app.offsetHeight - hy - floorBelow)));
    if(fcv){ fl.innerHTML = '<div class="rf-light"></div>'; fl.insertBefore(fcv, fl.firstChild); }
    else fl.innerHTML = '<div class="rf-plane"></div><div class="rf-fade"></div><div class="rf-light"></div><div class="rf-vig"></div>';
    // Oct 31 (Jeremy): the floor's color per floor (ROOM_TINTS) carries on below the arch, down the rest of the screen;
    // the part inside the arch is already tinted by the card's own layer, so this starts at the card's bottom edge
    { const T = ROOM_TINTS[Math.min(3,(S.floorIdx||0)+1)]; if(T) fl.insertAdjacentHTML('beforeend', `<div class="room-tint" style="top:${yb}px;background:${T[0]};mix-blend-mode:multiply"></div>`); }
    fl._rfKey = key;
    document.querySelectorAll('#room-floor, .rf-shadow').forEach(n=>n.remove()); // Nov 4: removed after measuring, not before
    app.insertBefore(fl, app.firstChild);
    shadowCss.forEach(([pc, fc])=>{
      const pool = document.createElement('div'); pool.className = 'rf-shadow rf-pool'; pool.style.cssText = pc;
      const feet = document.createElement('div'); feet.className = 'rf-shadow rf-feet'; feet.style.cssText = fc;
      hf.appendChild(pool); hf.appendChild(feet);
    });
  }catch(err){}
}
// Layout can shift after decorateArch ran (monster art finishing loading, chips/labels changing during a turn, new room swapping in),
// which left the floor's horizon out of step with the wall ledge. Re-sync whenever the card or the app is resized or an image inside lands.
let ROOM_RO = null, ROOM_RAF = 0, ROOM_WATCHED = null;
function watchRoomFloor(card){
  try{
    const resync = ()=>{ if(ROOM_RAF) return; ROOM_RAF = requestAnimationFrame(()=>{ ROOM_RAF = 0;
      const c = document.querySelector('#enc-panel .fo-arch'); if(c && document.getElementById('app')) syncRoomFloor(c); }); };
    if(typeof ResizeObserver!=='undefined'){
      if(!ROOM_RO) ROOM_RO = new ResizeObserver(resync);
      ROOM_RO.disconnect(); ROOM_RO.observe(card); const app = document.getElementById('app'); if(app) ROOM_RO.observe(app);
    }
    card.querySelectorAll('img').forEach(im=>{ if(!im.complete) im.addEventListener('load', resync, {once:true}); });
    ROOM_WATCHED = card;
  }catch(e){}
}
const ROOM_TINTS = [null, ['rgba(255,170,90,.10)','rgba(0,0,0,0)'], ['rgba(70,120,110,.28)','rgba(0,0,0,.18)'], ['rgba(80,60,150,.36)','rgba(0,0,0,.38)']];
// The part of decorateArch that measures nothing (Dec 27): put the cached arch drawing back if a redraw dropped it, the
// floor's tints, the resolving flag and the figures' idle loops. It runs on every fight redraw, also when the face-off
// fingerprint (faceoffFitDue) says nothing moved and decorateArch itself is skipped.
function archEveryRedraw(card){
  try{
  if(decorateArch._c){
    card.querySelectorAll('.fo-frame').forEach(n=>{ if(n!==decorateArch._c.img && n!==decorateArch._c.vimg) n.remove(); }); // after measuring (Nov 4)
    // Dec 14 (flicker on Android): the arch is a big drawn image; moving it out and back in on every redraw made older
    // phones paint it again each time. Left where it is when it already is in place (in-place redraws keep the card).
    if(card.lastElementChild !== decorateArch._c.img) card.appendChild(decorateArch._c.img);
    // the vines layer goes first in the card (after the room tint), so the quest paper and the monster (same layer, later) paint over it
    if(decorateArch._c.vimg && decorateArch._c.vimg.parentNode !== card) card.insertBefore(decorateArch._c.vimg, card.firstChild);
    else if(!decorateArch._c.vimg) card.querySelectorAll('.fo-vines').forEach(n=>n.remove());
  }
    // Oct 29 (Jeremy picked D1): the room's color and light change with depth -- warm torchlight on Floor 1, cool and damp
    // on Floor 2, deep violet with darker edges on Floor 3. Under everything else in the card, so figures and text are untouched.
    const T = ROOM_TINTS[Math.min(3,(S.floorIdx||0)+1)];
    { // Dec 14: rebuilt only when the floor or Depth changed (in-place redraws keep the card; re-adding them repainted the room)
      // Nov 24: Depth closes in on the room: a crimson vignette that grows with the Depth you see (none at Depth 0)
      const dd = Math.min(1, depthLabel(currentDepth())/12);
      const html = (dd>0 ? `<div class="room-tint room-depth" style="--dd:${dd.toFixed(2)}"></div>` : '') + (T ? `<div class="room-tint" style="background:${T[0]};mix-blend-mode:multiply"></div><div class="room-tint" style="background:radial-gradient(ellipse at 50% 45%, transparent 45%, ${T[1]} 100%)"></div>` : '');
      if(card.dataset.tints !== html || (html && !(card.firstElementChild && card.firstElementChild.classList.contains('room-tint')))){
        card.querySelectorAll(':scope > .room-tint').forEach(n=>n.remove());
        if(html) card.insertAdjacentHTML('afterbegin', html);
        card.dataset.tints = html;
      }
    }
    try{ document.body.classList.toggle('is-resolving', !!S.transitioning); }catch(e){}
    syncIdleBreath(); syncMascotHop(); rollHpNumbers();
  }catch(err){}
}
function decorateArch(){
  try{
    const card = document.querySelector('#enc-panel .fo-arch');
    if(!card) return;
    // offset sizes, NOT getBoundingClientRect: the room-enter animation scales the card while this runs
    const r = card.getBoundingClientRect();
    const w = Math.round(card.offsetWidth), h = Math.round(card.offsetHeight+10);
    const lvl = Math.min(3,(S.floorIdx||0)+1);
    // Nov 4 (speed pass): every measurement this function needs is taken here, before its first write
    const vw = document.documentElement.clientWidth || window.innerWidth, sy = window.scrollY;
    const efig = card.querySelector('.fo-enemy .fo-fig');
    let efTop = null; if(efig){ efTop = 0; let n = efig; while(n && n !== card){ efTop += n.offsetTop; n = n.offsetParent; } }
    syncRoomFloor(card);
    // Oct 31 (Jeremy): nothing shows outside the arch -- torch light and monsters too tall for the doorway are cut at the
    // stonework's outer edge. The frame is drawn 5px left and 10px up of the card (see the frame img below).
    { const ox=-5, oy=-10, rx=120, ry=90, i=-3;
      card.style.clipPath = `path("M${i+ox},${h+60} L${i+ox},${ry+oy} A${rx-i},${ry-i} 0 0 1 ${rx+ox},${i+oy} L${w-rx+ox},${i+oy} A${rx-i},${ry-i} 0 0 1 ${w-i+ox},${ry+oy} L${w-i+ox},${h+60} Z")`; }
    watchRoomFloor(card);
    // The arch (thousands of brick/moss shapes) is drawn once per size+floor into a cached SVG image: one <img> to
    // lay out instead of rebuilding and laying out the whole SVG on every render, i.e. every path tap (Oct 12).
    // padding for moss that hangs past the frame (up to 8px), but never past the screen edge
    const PX = Math.max(0, Math.min(8, Math.floor(r.left) - 5, Math.floor(vw - r.right) - 5)), PY = 8;
    const key = w+'x'+h+'x'+lvl+'x'+PX;
    if(!decorateArch._c || decorateArch._c.key !== key){
      // paper on the stones (Oct 15): the tile, tiled and soft-light blended, clipped to the arch's own pixels
      const pt = PAPER_ENV && paperTileImg() ? PAPER_TILE : null;
      const pf = pt ? `<defs><filter id="pp" filterUnits="userSpaceOnUse" x="${-PX}" y="${-PY}" width="${w+2*PX}" height="${h+2*PY}" color-interpolation-filters="sRGB"><feImage href="${pt}" xlink:href="${pt}" x="${-PX}" y="${-PY}" width="110" height="110" preserveAspectRatio="none" result="t1"/><feTile in="t1" result="tile"/><feBlend in="tile" in2="SourceGraphic" mode="soft-light" result="b"/><feComposite in="b" in2="SourceGraphic" operator="in"/></filter></defs>` : '';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w+2*PX}" height="${h+2*PY}" viewBox="${-PX} ${-PY} ${w+2*PX} ${h+2*PY}">${pf}${pt?'<g filter="url(#pp)">':''}${archFrameSVG(w,h,lvl)}${pt?'</g>':''}</svg>`;
      // one <img> element, built once and moved into each new card: no re-parsing and it stays decoded
      // (a blob: URL was tried first and is refused on file:// pages)
      const img = document.createElement('img');
      img.className = 'fo-frame'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
      img.width = w+2*PX; img.height = h+2*PY;
      img.style.cssText = `left:${-5-PX}px;top:${-10-PY}px;max-width:none`;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      let vimg = null;
      if(archFrameSVG.vines){
        const vsvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w+2*PX}" height="${h+2*PY}" viewBox="${-PX} ${-PY} ${w+2*PX} ${h+2*PY}">${pf}${pt?'<g filter="url(#pp)">':''}<g>${archFrameSVG.vines}</g>${pt?'</g>':''}</svg>`;
        vimg = img.cloneNode(false); vimg.className = 'fo-frame fo-vines';
        vimg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(vsvg);
      }
      decorateArch._c = { key, img, vimg };
    }
    archEveryRedraw(card);
    // Headroom above the monster (offset sizes again), so big monsters grow upward only until the arch would hide them.
    if(efTop != null) card.style.setProperty('--head', Math.max(0, Math.round(efTop - 16)) + 'px');
    FIT_LAST.head = card.style.getPropertyValue('--head');
    // The settings cog tucks into the empty corner beside the arch's right shoulder.
    document.body.classList.add('cog-arch');
    document.body.style.setProperty('--cog-top', Math.max(2, Math.round(r.top + sy - 10))+'px');
  } catch(err){ /* decoration only -- never let it break the game */ }
}
// Camp: the cog sits in the empty space to the right of the "Camp" heading.
function tuckCampCog(){
  try{
    const h = document.querySelector('#app h2'); if(!h) return;
    const r = h.getBoundingClientRect();
    document.body.classList.add('cog-arch');
    document.body.style.setProperty('--cog-top', Math.round(r.top + window.scrollY + r.height/2 - 16)+'px');
  } catch(err){}
}
document.addEventListener('animationend', ev=>{ if(ev.target && ev.target.classList && ev.target.classList.contains('fo-arch')) decorateArch(); }, true);
window.addEventListener('resize', ()=>{ if(document.querySelector('#enc-panel .fo-arch')){ decorateArch(); fitFoChips(); fitFoeRule(); } else if(S && S.screen==='camp') tuckCampCog(); });

function el(html){ const d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstChild; }

// One padlock glyph, drawn (not emoji) so every "this is locked" spot in the
// UI -- the Origin icon badge, its showcase hint, Achievements, the Dice
// Compendium -- shares the same inked line-art mark instead of a colorful
// platform-rendered lock emoji that clashes with the parchment/ink palette.
function lockSVG(size){
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="11" width="14" height="9" rx="1.5"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>`;
}

// Oct 28 (Jeremy picked C2): upgrade rows show three small dice, an arrow and one bigger die, then how many you own.
function upgDie(level, big){ return `<span class="upg-die${big?' upg-die-big':''}">${ROMAN[level]}</span>`; }

// Plain chevron, used as the bouncing "tap here next" cue between Camp's
// Organize Dice lists (see groupedCampTilesHTML()/organizeSwapArrowHTML()
// below) -- points down when the next tap belongs in Back Pocket, up when
// it belongs in Tray, by rotating the same glyph via CSS rather than
// drawing two separate icons.
function chevronSVG(size){
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>`;
}

const CAMP_CAT_ORDER = ['origin','attack','maneuver','alloy','gilded','magic'];
// Collapses identical dice (same name -- interchangeable, since two
// "Attack Die I"s have identical faces) in a Tray/Back Pocket list into one
// card-stack entry, like a deck showing one card face with a count instead
// of spreading every copy out individually. `items` is [{die, idx}], idx
// being that die's real position in S.tray/S.backPocket; a stack keeps
// every index it represents (`indices`) so a tap can swap any one instance
// -- they're all equivalent -- while the OTHER instances stay put and the
// stack's count just drops by one on the next render.
function buildDieStacks(items){
  const byName = new Map();
  items.forEach(({die, idx})=>{
    if(!byName.has(die.name)) byName.set(die.name, {die, indices:[]});
    byName.get(die.name).indices.push(idx);
  });
  return [...byName.values()].sort((a,b)=>{
    const ai = CAMP_CAT_ORDER.indexOf(a.die.cat), bi = CAMP_CAT_ORDER.indexOf(b.die.cat);
    if(ai!==bi) return ai-bi;
    if(a.die.level!=null && b.die.level!=null && a.die.level!==b.die.level) return a.die.level-b.die.level;
    return a.die.name.localeCompare(b.die.name);
  });
}
// One square tile per stack -- art (LOOT_ART covers every Origin and Loot
// die) fills the square for anything that has it; the two generic Basic
// dice (Attack/Maneuver, no unique art) fall back to a short category +
// tier label instead of their full name, since there's no room to spell
// "Attack Die I" out in a square this size (the truncation problem Camp
// used to have). More than one copy gets a layered box-shadow "stack of
// cards" look plus a corner count badge.
function campStackTileHTML(stack, type){
  const { die, indices } = stack;
  const sel = S.organizeSelection;
  const isSelected = sel && sel.type===type && indices.includes(sel.idx);
  const repIdx = indices[0]; // any instance will do -- they're interchangeable
  const art = LOOT_ART[die.name];
  const isBasic = die.cat==='attack' || die.cat==='maneuver';
  const inner = isBasic
    ? `<span class="camp-die-basic-label">${die.cat==='attack'?'Atk':'Mvr'}<br>${ROMAN[die.level]}</span>`
    : (art ? `<img src="${art}" alt="${die.name}">` : `<span class="camp-die-basic-label">${die.name}</span>`);
  const layers = Math.min(3, indices.length-1); // dice drawn behind the top one (Jeremy, Oct 13: read as a pile of dice)
  return `<div class="die dietype-${die.cat} camp-die-tile ${indices.length>1?'stacked stk-'+layers:''} ${isSelected?'organize-selected':''}" data-camp-type="${type}" data-camp-idx="${repIdx}" title="${die.name}${indices.length>1?` ×${indices.length}`:''}">
      ${inner}
      ${indices.length>1?`<span class="camp-stack-badge">${indices.length}</span>`:''}
    </div>`;
}
// Chest dressing for the dice tray: four riveted iron corner brackets and a front lock (CSS gives the box its planks/interior).
let chestLockFxAt = -1e9; // when Go was last pressed (render() rebuilds the lock, so the animation resumes from this)
const CHEST_TRIM_STATIC = (()=>{
  const g='<defs><linearGradient id="chMg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d98a2"/><stop offset="1" stop-color="#4a5560"/></linearGradient><linearGradient id="chLg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b14a"/><stop offset="1" stop-color="#9a6d1d"/></linearGradient></defs>';
  const corner='<svg viewBox="0 0 36 36" width="36" height="36">'+g+'<path d="M2 2H34V13H13V34H2Z" fill="url(#chMg)" stroke="#0c0705" stroke-width="2.2" stroke-linejoin="round"/><circle cx="7.5" cy="7.5" r="2.2" fill="#0c0705" opacity=".55"/><circle cx="24" cy="7.5" r="2.2" fill="#0c0705" opacity=".55"/><circle cx="7.5" cy="24" r="2.2" fill="#0c0705" opacity=".55"/><circle cx="7.1" cy="7.1" r="1.1" fill="#fff" opacity=".5"/></svg>';
  const lock='<svg viewBox="0 0 64 58" width="58" height="52">'+g+'<path class="ch-shackle" d="M14 6 Q32 -2 50 6 L50 18 L14 18Z" fill="url(#chMg)" stroke="#0c0705" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 16 H58 Q60 16 60 19 V40 Q60 54 32 55 Q4 54 4 40 V19 Q4 16 6 16Z" fill="url(#chLg)" stroke="#0c0705" stroke-width="2.6" stroke-linejoin="round"/><path d="M9 21 H55 V30" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/><circle cx="32" cy="28" r="5" fill="#0c0705"/><path d="M32 31 L29 43 H35Z" fill="#0c0705"/><clipPath id="chLockClip"><path d="M6 16 H58 Q60 16 60 19 V40 Q60 54 32 55 Q4 54 4 40 V19 Q4 16 6 16Z"/></clipPath><g clip-path="url(#chLockClip)"><g class="ch-shine"><rect x="-26" y="0" width="12" height="60" fill="#fff" opacity=".7" transform="skewX(-20)"/></g></g><path d="M6 16 H58 Q60 16 60 19 V40 Q60 54 32 55 Q4 54 4 40 V19 Q4 16 6 16Z" fill="none" stroke="#0c0705" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  return {corners:'<div class="cc tl">'+corner+'</div><div class="cc tr">'+corner+'</div><div class="cc bl">'+corner+'</div><div class="cc br">'+corner+'</div>', lock};
})();
// Dice box as a strapped chest seen slightly from above (Nov 14, Jeremy; mockup https://claude.ai/artifact/AJBD5RJxY15cD9vV4e8z3T):
// the wall tops, the inner faces of the back and side walls, the front wall's outer face (passing just in front of the
// bottom row of dice), an iron band across the front's top edge with strips down the corners, the lid's straps carried on
// down the front and clipped over the back wall's top edge, and the game's padlock in front. Drawn as SVG at the box's
// measured size (the tray changes size with the screen), 3 px below the box frame, in layers: behind the dice (inside
// #tray), the back rim above them, and the front over them. The layers are data-morph-keep, so fast redraws keep them;
// syncChestArt() rebuilds them only when the box's size changes or a full redraw removed them.
function chestArtSVGs(W, H, F0x, F1x, F0y, F1y){
  const O = 'stroke="#0c0705" stroke-width="2" stroke-linejoin="round"';
  const defs = `<defs>
 <linearGradient id="caBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c3519"/><stop offset="1" stop-color="#8a5629"/></linearGradient>
 <linearGradient id="caSideL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3317"/><stop offset="1" stop-color="#7f4c22"/></linearGradient>
 <linearGradient id="caSideR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#5a3317"/><stop offset="1" stop-color="#7f4c22"/></linearGradient>
 <linearGradient id="caFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f5f33"/><stop offset="1" stop-color="#6c4322"/></linearGradient>
 <linearGradient id="caUnder" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0705" stop-opacity=".85"/><stop offset="1" stop-color="#0c0705" stop-opacity="0"/></linearGradient>
 <linearGradient id="caRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a463"/><stop offset="1" stop-color="#b97b42"/></linearGradient>
 <linearGradient id="caSt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9b3bc"/><stop offset="1" stop-color="#4a5560"/></linearGradient></defs>`;
  const rivet = (x,y,r=1.8)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#20262b"/><circle cx="${x-0.5}" cy="${y-0.6}" r="${r*0.45}" fill="#d5dce2"/>`;
  const R = 4, yT = -2, FWB = F0y+7, FB = F1y-8, FT = F1y-4;
  const sx = x=> F0x + (x-R)*(F1x-F0x)/(W-2*R);
  const strapX = [1 + 0.18*(W-2), W-1 - 0.18*(W-2) - 15]; // under the lid's own straps (left/right 18%)
  // behind the dice: back wall, side walls, wall tops, the back corner caps and the straps clipped over the back edge
  let u = `<path d="M${R} ${yT+R} H${W-R} L${F1x} ${FWB} H${F0x} Z" fill="url(#caBack)" ${O}/>`;
  for(let x=40;x<W;x+=46) u += `<path d="M${x} ${yT+R+1} L${sx(x)} ${FWB-1}" stroke="#2a170a" stroke-width="1"/>`;
  u += `<path d="M${R} ${yT+R} L${F0x} ${FWB} V${FB} L${R} ${FB} Z" fill="url(#caSideL)" ${O}/>`;
  u += `<path d="M${W-R} ${yT+R} L${F1x} ${FWB} V${FB} L${W-R} ${FB} Z" fill="url(#caSideR)" ${O}/>`;
  u += `<path d="M0 ${yT} H${W} V${FT} H0 Z M${R} ${yT+R} V${FB} H${W-R} V${yT+R} Z" fill="url(#caRim)" fill-rule="evenodd" ${O}/>`;
  u += `<path d="M${F0x} ${FB} V${FWB} H${F1x} V${FB}" fill="none" stroke="#0c0705" stroke-width="1.6" opacity=".7"/><path d="M${R} ${FB} H${W-R}" stroke="#0c0705" stroke-width="2"/>`;
  strapX.forEach(x=>{ u += `<path d="M${x} ${yT-2} H${x+15} V${yT+R+3} Q${x+7.5} ${yT+R+5} ${x} ${yT+R+3} Z" fill="url(#caSt)" ${O}/>${rivet(x+7.5,yT+1.5)}`; });
  [[0,1],[W,-1]].forEach(([x,d])=>{ u += `<path d="M${x} ${yT} H${x+d*15} V${yT+R+1} L${x+d*9} ${yT+R+5} V${yT+16} H${x} Z" fill="url(#caSt)" ${O}/>${rivet(x+d*4.5, yT+9)}`; });
  // in front of the dice: the front wall's outer face, the lid's shadow on it, the straps, the corner strips, the iron band
  let o = `<ellipse cx="${W/2}" cy="${H+7}" rx="${W/2+6}" ry="7" fill="rgba(0,0,0,.35)"/><rect x="0" y="${FT}" width="${W}" height="${H+3-FT}" fill="url(#caFront)" ${O}/>`;
  for(let x=31;x<W;x+=32) o += `<rect x="${x}" y="${FT+1}" width="2" height="${H+2-FT}" fill="rgba(0,0,0,.32)"/>`;
  o += `<rect x="1" y="${FT+1}" width="${W-2}" height="15" fill="url(#caUnder)"/>`;
  strapX.forEach(x=>{ o += `<rect x="${x}" y="${FT-4}" width="15" height="${H+6-FT}" fill="url(#caSt)" ${O}/>${rivet(x+7.5,FT+5)}${rivet(x+7.5,H-3)}`; });
  [[0,1],[W,-1]].forEach(([x,d])=>{ o += `<rect x="${Math.min(x,x+d*9)}" y="${FT}" width="9" height="${H+3-FT}" fill="url(#caSt)" ${O}/>${rivet(x+d*4.5, FT+11)}${rivet(x+d*4.5, H-4)}`; });
  o += `<rect x="0" y="${FT-2}" width="${W}" height="8" fill="url(#caSt)" ${O}/>`; for(let x=8;x<W;x+=26) o += rivet(x, FT+2, 1.5);
  o += `<rect x="${W/2-12}" y="${FT+3}" width="24" height="16" rx="3" fill="url(#caSt)" ${O}/>${rivet(W/2-7,FT+7.5)}${rivet(W/2+7,FT+7.5)}`;
  return { defs, under:u, over:o, FT };
}
// Nov 27 (speed): measuring and drawing are split so render() can take these measurements with the other reads, before
// any write; called with no argument it measures for itself (shrine screen).
// Dec 27 (slow-phone profile): the reading is kept on the box until a ResizeObserver on the box, the tray or the box's
// other children sees a size change (that also redraws the art at once, before the frame paints), or the window or body
// classes change, so a redraw that moved nothing in the tray no longer measures it.
function chestArtKey(){ return innerWidth+'x'+innerHeight+'|'+document.body.className.replace(/\b(is-resolving|cog-arch|hit-stop|hs-dock)\b/g,'').replace(/\s+/g,' '); }
function measureChestArt(){
  const key = chestArtKey();
  return [...document.querySelectorAll('.tray-wrap.tray-wrap-full')].map(w=>{
    const tr = w.querySelector(':scope > .tray'); if(!tr) return null;
    const c = w._caM;
    if(c && c.ok && c.tr === tr && c.key === key && c.kids === w.childElementCount) return c.m;
    const m = { w, tr, W:w.offsetWidth, H:w.offsetHeight, bl:w.clientLeft, ct:w.clientTop, tl:tr.offsetLeft, tt:tr.offsetTop, tw:tr.offsetWidth, th:tr.offsetHeight, tcl:tr.clientLeft, tct:tr.clientTop };
    if(typeof ResizeObserver === 'function'){
      if(c && c.ro) c.ro.disconnect();
      const me = { m, tr, key, kids: w.childElementCount, ok: true, ro: null };
      const els = [w, ...[...w.children].filter(n=>!n.classList.contains('chest-art'))];
      let skip = els.length; // each observed element reports once at the start
      me.ro = new ResizeObserver(entries=>{ if(skip > 0){ skip -= entries.length; if(skip >= 0) return; }
        me.ok = false; if(w.isConnected){ try{ syncChestArt(measureChestArt().filter(x=>x.w===w)); }catch(e){} } });
      els.forEach(n=>me.ro.observe(n));
      w._caM = me;
    }
    return m;
  }).filter(Boolean);
}
function syncChestArt(measured){
  (measured || measureChestArt()).forEach(m=>{
    const { w, tr, W, H, bl } = m, bt = m.ct - 3; // 3 px below the frame (Jeremy)
    if(!W || !H || !w.isConnected) return;
    const F0x = bl + m.tl, F1x = F0x + m.tw, F0y = m.ct + m.tt, F1y = F0y + m.th;
    const key = [W,H,F0x,F1x,F0y,F1y].join(',');
    if(w.dataset.chestKey === key && w.querySelector(':scope > .ca-over') && tr.querySelector(':scope > .ca-under')) return;
    w.querySelectorAll('.chest-art').forEach(n=> n.remove());
    const a = chestArtSVGs(W, H, F0x, F1x, F0y, F1y);
    // each layer gets its own gradient ids: a hidden layer's (display:none, under the lid) would otherwise be the one url(#id) finds, and paint nothing
    const svg = (cls, z, inner, left, top, extra)=> `<svg class="chest-art ${cls}" data-morph-keep aria-hidden="true" viewBox="-6 -6 ${W+12} ${H+50}" style="left:${left}px;top:${top}px;width:${W+12}px;height:${H+50}px;z-index:${z};${extra||''}">${(a.defs+inner).replace(/id="ca/g, `id="${cls}`).replace(/url\(#ca/g, `url(#${cls}`)}</svg>`;
    const tx = -m.tl - m.tcl, ty = -m.tt - m.tct;
    // at the END of #tray: the dice must stay its first children (PC key caps use :nth-child, fast redraws compare them)
    tr.insertAdjacentHTML('beforeend', svg('ca-under', 0, a.under, -6-bl+tx, -6-bt+ty)
      + `<div class="chest-art ca-grain-in" data-morph-keep style="left:${tx-bl}px;top:${ty-bt-2}px;width:${W}px;height:${a.FT+2}px"></div>`);
    w.insertAdjacentHTML('beforeend', `<div class="chest-art ca-grain" data-morph-keep style="left:${-bl}px;right:${-bl}px;top:${a.FT-bt}px;height:${H+3-a.FT}px"></div>`
      + svg('ca-back', 2, a.under, -6-bl, -6-bt, `clip-path:inset(0 0 ${H+50-17}px 0)`)
      + svg('ca-over', 3, a.over, -6-bl, -6-bt));
    w.dataset.chestKey = key;
  });
}
function chestTrimHTML(){
  const age = performance.now() - chestLockFxAt;
  const open = age < 900;
  let ready = false;
  try{ if(S.path && S.path.length && !S.transitioning){ ready = pcfTierFor(computePathEffects(previewPathIdx()).totalDamage) >= 2; } }catch(e){}
  const st = open ? ` style="animation-delay:-${Math.round(age)}ms"` : '';
  // The shackle needs its own delay too, so it is set on the wrapper via a CSS variable
  return `<div class="chest-lock ${open?'unlock':''} ${ready?'ready':''}" style="--lk-delay:-${open?Math.round(age):0}ms">` + CHEST_TRIM_STATIC.lock + '</div>';
}
function campDiceGridHTML(items, type){
  return buildDieStacks(items).map(stack=>campStackTileHTML(stack, type)).join('');
}

// The bouncing arrow between Tray and Back Pocket in Organize Dice, shown
// only once a die is selected -- points at whichever list the player needs
// to tap next to complete the swap, so the two taps read as one connected
// gesture instead of two disconnected clicks into generically-labeled
// lists. Hidden entirely (returns '') with nothing selected.
function organizeSwapArrowHTML(){
  const sel = S.organizeSelection;
  if(!sel) return '';
  const dir = sel.type==='tray' ? 'down' : 'up';
  return `<div class="organize-swap-arrow ${dir}">${chevronSVG(16)}</div>`;
}

// The landing screen before any game exists: logo/tagline, a lifetime-stats
// teaser once the player has history, Continue (if a save is sitting there),
// New Run, and quick links to Achievements/Run History/How to Play. Setup
// (Origin/Class picking) is one tap away via New Run, and the Settings gear
// in the header works here too since it's always present in the title bar.
function renderTitle(){
  const saved = hasSave() ? peekSave() : null;
  const L = META.lifetime;
  const lifetimeLine = L.runsPlayed>0
    ? `<p class="hint title-rank-line" style="text-align:center; margin:0 0 6px;"><button class="title-rank-btn" id="title-rank-btn" title="Your Guild Rank: see what each rank gives">${rankBadgeHTML(rankNow())} ${RANKS[rankNow()].name}</button> ${(L.winStreak||0) >= 1 ? ` &middot; <span class="title-streak" title="Wins in a row${L.bestWinStreak>L.winStreak?` (best: ${L.bestWinStreak})`:''}">Win streak ${L.winStreak}</span>` : ''}</p>` /* Dec 7 (Jeremy): no runs/victories count, only a win streak */
    : '';
  const continueBtn = saved ? `
      <button class="primary" id="title-continue-btn">Continue Saved Game</button>
      <p class="hint" style="text-align:center; margin:-6px 0 2px;">${saved.originName} ${saved.className} &middot; Floor ${saved.floorIdx+1} &middot; ${saved.health}/${saved.maxHealth} HP</p>`
    : '';
  app.innerHTML = `
    <div class="title-screen-fill">
      <div class="panel title-panel">
        <div class="title-art-wrap">
          <img class="title-cover-art" src="${COVER_ART}" alt="Dungeon Scramble">
          <div class="title-art-fade"></div>
        </div>
        <div class="title-content">
          ${lifetimeLine}
          <div class="title-btn-col">
            ${continueBtn}
            <button class="${saved?'':'primary'}" id="title-newrun-btn">${saved?'Start New Run':'New Run'}</button>
            ${(()=>{ if(BUILD.app && !hasFullGame()) return ''; if(!((META.lifetime && META.lifetime.runsPlayed) > 0)) return ''; /* Nov 27 (Jeremy): not before a device's first run (its one scored try would go to a newcomer) */ const t = dailyToday(), r = dailyResult(t.key); // Daily Dungeon (Nov 23)
              return r ? `<div class="title-daily-row"><button class="title-daily-btn done" id="title-daily-btn" title="Share today's result">Daily #${t.n}: ${r.outcome==='victory'?'Conquered':r.outcome==='demo'?'Cleared':'Floor '+r.floor}${dailyStreak()>1?` &middot; ${dailyStreak()}-day streak`:''} &middot; Share</button><button class="title-daily-btn practice" id="title-daily-practice" title="Play today's dungeon again for practice (your shared result stays)">Practice</button></div>`
                       : `<button class="title-daily-btn" id="title-daily-btn" title="Today's dungeon is the same for everyone: one try">Daily Dungeon #${t.n}${dailyStreak()>0?` <small>&middot; keep your ${dailyStreak()}-day streak</small>`:''}</button>`; })()}
            <div class="title-links">
              <button id="title-codex-btn" class="btn-codex">Codex</button>
              <button id="title-history-btn" class="btn-records">Heroes</button>
              <button id="title-howto-btn" class="btn-howto">How to Play</button>
            </div>
          </div>
          ${(()=>{ const earned = CLASSES.filter(k=>!k.debug && DEPTH_BEST.byClass[k.id] && DEPTH_BEST.byClass[k.id].depth); return earned.length ? `<div class="title-badges">${earned.map(k=>`<div class="title-badge">${depthBadgeSVG(k.color, DEPTH_BEST.byClass[k.id].depth, 42, k.id)}</div>`).join('')}</div>` : ''; })()}
        </div>
      </div>
    </div>
  `;
  requestAnimationFrame(()=>{ mountTitleLight(); mountTitleDice(); }); // the torchlight and the logo's dice (Dec 6)
  { const rb = document.getElementById('title-rank-btn'); if(rb) rb.onclick = ()=> openRecordsModal('rank'); }
  { const db = document.getElementById('title-daily-btn'); if(db) db.onclick = ()=>{ const t = dailyToday(), r = dailyResult(t.key);
      if(r){ if(BUILD.playables){ showToast('Come back tomorrow for the next Daily Dungeon'); return; } shareText(dailyShareText(r)); return; }
      if(saved && saved.daily===t.key){ document.getElementById('title-continue-btn').click(); return; } // today's try is already under way: carry on with it (Dec 23)
      dailyStart(false); }; }
  { const pb = document.getElementById('title-daily-practice'); if(pb) pb.onclick = ()=> dailyStart(true); }
  function dailyStart(practice){ const db = null;
      const go = ()=>{ resetSetupPortraitPreviews(); startDaily(practice); };
      if(!saved) return go();
      // a saved run would be replaced: ask first, like New Run does
      const overlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
          <h2>${practice ? 'Practice the Daily?' : 'Start the Daily?'}</h2>
          <p>Your saved run (${saved.originName} ${saved.className}, Floor ${saved.floorIdx+1}) will be lost.${saved.daily ? ' It counts as your one try at that Daily.' : ''}</p>
          <div class="small-btn-row" style="justify-content:center;"><button id="daily-cancel">Keep Saved Run</button><button class="danger" id="daily-go">Start the Daily</button></div>
        </div></div>`);
      openModal(overlay);
      overlay.querySelector('#daily-cancel').onclick = ()=> closeModal(overlay);
      overlay.querySelector('#daily-go').onclick = ()=> closeModal(overlay, ()=>{ abandonSavedRunTelemetry(); clearSave(); go(); });
      overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); }; }
  if(saved) document.getElementById('title-continue-btn').onclick = ()=>{ if(loadGame()){ render(); if(typeof resumeCommittedTurn==='function') resumeCommittedTurn(); } };
  document.getElementById('title-newrun-btn').onclick = ()=>{
    if(!saved && guideWanted()){ resetSetupPortraitPreviews(); newGame('dwarf', 'armsmaster'); return; } // quick start: first run picks Dwarf Armsmaster
    if(!saved){ resetSetupPortraitPreviews(); preGameScreen='setup'; render(); return; }
    const overlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
        <h2>Start a New Run?</h2>
        <p>Your saved run (${saved.originName} ${saved.className}, Floor ${saved.floorIdx+1}) will be lost.${saved.daily ? ' It counts as your one try at that Daily.' : ''}</p>
        <div class="small-btn-row" style="justify-content:center;">
          <button id="title-newrun-cancel">Keep Saved Run</button>
          <button class="danger" id="title-newrun-go">Start New Run</button>
        </div>
      </div></div>`);
    openModal(overlay);
    overlay.querySelector('#title-newrun-cancel').onclick = ()=> closeModal(overlay);
    overlay.querySelector('#title-newrun-go').onclick = ()=> closeModal(overlay, ()=>{ abandonSavedRunTelemetry(); clearSave(); resetSetupPortraitPreviews(); preGameScreen='setup'; render(); });
    overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); };
  };
  document.getElementById('title-codex-btn').onclick = ()=> openCodexModal();
  document.getElementById('title-history-btn').onclick = ()=> openRecordsModal();
  document.getElementById('title-howto-btn').onclick = ()=> openTutorialModal(0);
}

// Starting a new run from the title over a saved one: record the saved run as abandoned in play data (Oct 14 TODO),
// same as Restart in the gear menu. Loads the save only long enough to log it, then puts S back.
function abandonSavedRunTelemetry(){
  const prev = S;
  try{ if(loadGame() && S && S.origin){ dailyGiveUp(); teleLog('run_abandon', {hp:S.health, maxHp:S.maxHealth, from:'title'}); finalizeTelemetry('abandoned'); } }catch(e){}
  S = prev; dailyReseed('title'); // a saved Daily's fixed dice go with it
}

// A generic "unknown" figure -- a dark hooded silhouette with two softly
// glowing eyes -- standing in anywhere a real portrait isn't drawn yet
// (Halfling/Pixie origins, and every un-illustrated monster). Pure CSS, no
// image asset, and reads as an intentional "mystery" design on its own, so
// it replaces the old placeholder art + loud red "PLACEHOLDER" banner
// combo entirely (same idea as the Camp campfire). `sizeStyle` is an inline
// width/aspect-ratio string sized to whatever box is hosting it.
function mysteryFigureHTML(sizeStyle){
  return `<div class="mystery-figure" style="${sizeStyle}"></div>`;
}

// Locked Origin card preview (Setup screen): the real portrait art for that
// Origin, run through a brightness(0) CSS filter (.silhouette-img) so only
// its shape shows through, in solid dark silhouette. Deliberately a
// character-specific silhouette -- a stocky Halfling reads as a Halfling, a
// winged Pixie as a Pixie -- rather than reusing the single generic
// mysteryFigureHTML() blob every un-illustrated monster shares: that blob
// is for art that doesn't exist yet, but Halfling/Pixie's art exists, it's
// just not revealed until the Origin is unlocked. Always picks the array's
// first portrait (arbitrary but deterministic) since which exact pose
// shows doesn't matter for a silhouette.
function lockedOriginPortraitHTML(originId){
  const arr = originPortraitArray(originId);
  if(!arr || !arr.length) return mysteryFigureHTML('width:75%; aspect-ratio:1/1;');
  return `<img class="portrait-img silhouette-img" src="${arr[0]}" alt="">`;
}

// Unlock-condition copy for a locked Origin card (Dwarf/Gnome are always
// unlocked -- see isOriginUnlocked(), logic.js -- so only these two need an
// entry here).
const ORIGIN_UNLOCK_HINT = {
  halfling: 'Win a run to unlock.',
  pixie: 'Win a run with 2 different Origins to unlock.',
};

// Module-level (not a renderSetup() local) because arming it triggers a
// full render() to pick up the real unlock everywhere else it matters --
// see the class-header handler below -- which tears down and rebuilds this
// whole screen, including every local closure renderSetup() would
// otherwise keep this in. A plain local would forget it was armed the
// moment that re-render happened.
let debugArmed = false;

// Compact "sides of this die" preview row -- reused for both the Origin
// showcase and the Starting Boon showcase below, since both are just a
// `faces` array rendered with the exact same icon language the in-run tray
// already uses (iconSpan/LABEL, data.js) at a smaller, non-interactive size.
// `toneCls` picks which die-type color the chips take (origin-tone/
// alloy-tone/gilded-tone/magic-tone, styles.css -- matching the real
// .die.dietype-* colors so a die previewed here looks like itself in-tray).
function dieFaceChipsHTML(faceArr, toneCls){
  return faceArr.map(f=>{
    const label = `${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}`;
    const tip = `${label}: ${FACE_DESC[f.type]||''}`;
    if(f.type==='blank') return `<div class="die-face-chip ${toneCls} blank" title="${tip}"></div>`;
    return `<div class="die-face-chip ${toneCls}" title="${tip}">${iconSpan(f.type, f.value)}</div>`;
  }).join('');
}

// A Class's ability resolves to one concrete action on the tray -- shown as
// a small icon next to its ability text so the Class showcase reads at a
// glance the same way the Origin die's faces do. Dungeoneer's path-wrapping
// rule has no equivalent die-face icon, so it gets its own distinct glyph
// instead of being stretched onto an unrelated one.
const CLASS_ACTION_ICON = { guard:'block', armsmaster:'hit', arcanist:'dodge', medic:'heal', alchemist:'dot', engineer:'reroll', trickster:'swap', ranger:'leap', knuckleduster:'combo' }; // Nov 25: the five new classes too (their badge was an empty square)
const CLASS_WRAP_ICON_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"></path><path d="M21 3v5h-5"></path><path d="M21 12a9 9 0 0 1-15 6.7L3 16"></path><path d="M3 21v-5h5"></path></svg>`;
function classActionIconHTML(k){
  if(k.id==='dungeoneer') return CLASS_WRAP_ICON_SVG;
  const t = CLASS_ACTION_ICON[k.id];
  return t ? iconSpan(t) : '';
}

// Origin showcase: the selected (or previewed-while-locked) Origin's
// portrait + name, then its own die -- item art, name plate, one-line
// blurb, and its 6 real faces -- all in one panel, filled in by the Origin
// icon row above it (WoW-style icon-picker -> detail-panel pattern).
function originShowcaseHTML(o, unlocked){
  const portrait = unlocked ? getSetupPreviewPortrait(o.id) : null;
  const portraitHTML = unlocked
    ? (portrait.placeholder ? mysteryFigureHTML('width:100%;height:100%;') : `<img class="portrait-img" src="${portrait.img}" alt="${o.name}">`)
    : lockedOriginPortraitHTML(o.id);
  const dieArt = LOOT_ART[o.die];
  return `
    <div class="origin-showcase-top">
      <div class="osp-wrap"><div class="origin-showcase-portrait ${unlocked?'':'dim'}">${portraitHTML}</div>${unlocked && !portrait.placeholder ? `<button class="portrait-step ps-prev" data-step="-1" title="Previous look" aria-label="Previous look"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="portrait-step ps-next" data-step="1" title="Next look" aria-label="Next look"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}${unlocked && !portrait.placeholder ? `<button class="portrait-reroll" id="portrait-reroll" title="Randomize your look" aria-label="Randomize your look"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20.5 4.5v6.5H14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}</div>
      <div class="origin-showcase-name-col">
        <div class="origin-showcase-name">${o.name}</div>
        ${unlocked?'':`<div class="origin-lock-hint">${lockSVG(11)} ${ORIGIN_UNLOCK_HINT[o.id]||'Locked.'}</div>`}
      </div>
    </div>
    <div class="origin-die-block ${unlocked?'':'dim'}">
      <div class="origin-die-head">
        ${dieArt?`<div class="die-art-wrap origin-tone"><img class="die-art" src="${dieArt}" alt="${o.die}"></div>`:''}
        <div class="origin-die-name-col">
          <div class="die-plate origin-tone">${o.die}</div>
          <div class="die-blurb">${o.blurb}</div>
        </div>
      </div>
      <div class="die-face-row">${dieFaceChipsHTML(o.faces, 'origin-tone')}</div>
    </div>
    ${originRelicLineHTML(o)}
  `;
}

// Setup screen: the Origin's signature relic -- shown in full once earned,
// otherwise as a locked silhouette with the goal ("win a run as X"), so
// there's always a visible thing to chase.
function originRelicLineHTML(o){
  const r = originRelicFor(o.id);
  if(!r) return '';
  const earned = (META.lifetime.victoriesByOrigin[o.id]||0) >= 1;
  return earned
    ? `<div class="origin-relic-line">${relicBadgeHTML(r)}<div><div class="relic-name">${r.name} <span class="relic-origin-tag">starts every run</span></div><div class="relic-desc">${r.desc}</div></div></div>`
    : `<div class="origin-relic-line locked"><span class="relic-badge relic-locked">?</span><div><div class="relic-name">Signature Relic</div><div class="relic-desc">Win a run as a ${o.name} to earn it.</div></div></div>`;
}

// Class showcase: the selected Class's name, ability text, and its action
// icon (or Dungeoneer's own wrap glyph), in a fixed-height panel so nothing
// reflows as the player taps between the 4 tabs above it.
const PET_TOKEN_SVG = '<svg class="pet-token" viewBox="0 0 40 40" aria-label="Pointer"><g transform="translate(20 20.5) scale(0.62) translate(-42 -33)"><path d="M28 17 L16 24 L25 33 Z" fill="#5d636b" stroke="#0c0705" stroke-width="4.8" stroke-linejoin="round"/><path d="M56 17 L68 24 L59 33 Z" fill="#5d636b" stroke="#0c0705" stroke-width="4.8" stroke-linejoin="round"/><path d="M26 23 C26 15 32 12 42 12 C52 12 58 15 58 23 L58 37 C58 45 55 51 50 53 L46 51 L42 54 L38 51 L34 53 C29 51 26 45 26 37 Z" fill="#8f949a" stroke="#0c0705" stroke-width="4.8" stroke-linejoin="round"/><path d="M30.5 31 C30.5 42 33 49 35 50.5 L38 48.5 L42 51.5 L46 48.5 L49 50.5 C51 49 53.5 42 53.5 31 C49 34 35 34 30.5 31 Z" fill="#e3e6e9"/><path d="M42 35 L42 47" stroke="#a3a9af" stroke-width="2.2" stroke-linecap="round"/><path d="M28 21 C32 15 38 16 41 20 L38 23 C35 21 31 21 28 23 Z" fill="#eef0f2"/><path d="M56 21 C52 15 46 16 43 20 L46 23 C49 21 53 21 56 23 Z" fill="#eef0f2"/><circle cx="35" cy="26.5" r="2.7" fill="#0c0705"/><circle cx="49" cy="26.5" r="2.7" fill="#0c0705"/><ellipse cx="42" cy="32" rx="5" ry="3.6" fill="#0c0705"/></g></svg>';
// Ranger mini tray (Dec 6, Jeremy: "a more illustrative image ... with the hopping loop"): Pointer hops between a few dice
// every ~1.6 s (petMiniHop), the four dice beside it glow with +1, and paw marks show Fetch!: its own die and the +1 die toward
// the end of the gold path.
const PET_MINI_SPOTS = [5, 2, 7, 4], PET_MINI_PATH = [12, 13], PET_MINI_FETCH = {5:9, 2:6, 7:11, 4:8}; // Fetch: Pointer's die + its step toward the path's end
// Knuckleduster (Dec 7): no zone, so the mini tray shows a Flurry: five plain dice in a path, the last one hits +3
function flurryMiniTrayHTML(k){
  const path = [12, 8, 9, 5, 6], cells = [];
  for(let i=0;i<16;i++){ const p = path.indexOf(i); cells.push(`<i class="${p>=0?'zone':''}${p===path.length-1?' kd-last':''}">${p>=0?`<b>${p===path.length-1?'+3':p+1}</b>`:''}</i>`); }
  return `<div class="class-mini-tray kd-mini" style="--class-color:${k.color}" title="Flurry: five plain dice in a path, so the last hit deals +3">${cells.join('')}</div>`;
}
function petMiniTrayHTML(k){
  const near = (a,b)=> Math.abs((a>>2)-(b>>2)) + Math.abs((a&3)-(b&3)) === 1, spot = PET_MINI_SPOTS[0];
  const paw = '<svg class="pm-paw" viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="13" rx="4.6" ry="3.8"/><circle cx="4.6" cy="8" r="2.1"/><circle cx="8.2" cy="4.6" r="2.1"/><circle cx="11.8" cy="4.6" r="2.1"/><circle cx="15.4" cy="8" r="2.1"/></svg>';
  const cells = [];
  for(let i=0;i<16;i++){
    const n = PET_MINI_SPOTS.filter(sp=>near(sp,i)).join(' ');
    const pi = PET_MINI_PATH.indexOf(i), fi = (i===spot || PET_MINI_FETCH[spot]===i) ? 1 : -1;
    cells.push(`<i data-i="${i}"${n?` data-n="${n}"`:''} class="${pi>=0?'pm-path':''}${fi>=0?' pm-fetch':''}${n.split(' ').includes(String(spot))?' pm-near':''}">${pi>=0?`<b>${pi+1}</b>`:paw}${n?'<em>+1</em>':''}${i===spot?`<span class="pm-dog">${PET_TOKEN_SVG}</span>`:''}</i>`);
  }
  petMiniHop();
  return `<div class="class-mini-tray pet-mini" style="--class-color:${k.color}" data-spot="${spot}" title="Pointer gives the four dice beside it +1; Fetch! adds its die and one beside it to your path">${cells.join('')}</div>`;
}
let petMiniTimer = null, petMiniStep = 0;
function petMiniHop(){
  if(petMiniTimer) return;
  petMiniTimer = setInterval(()=>{
    const t = document.querySelector('.pet-mini');
    if(!t){ clearInterval(petMiniTimer); petMiniTimer = null; return; }
    if(document.body.classList.contains('reduced-motion') || document.hidden) return;
    petMiniStep = (petMiniStep + 1) % PET_MINI_SPOTS.length; const sp = PET_MINI_SPOTS[petMiniStep];
    const dog = t.querySelector('.pm-dog'), cell = t.querySelector(`i[data-i="${sp}"]`); if(!dog || !cell) return;
    t.dataset.spot = sp; cell.appendChild(dog); dog.classList.remove('hop'); void dog.offsetWidth; dog.classList.add('hop');
    t.querySelectorAll('i').forEach(c=>{ c.classList.toggle('pm-near', (c.dataset.n||'').split(' ').includes(String(sp))); c.classList.toggle('pm-fetch', +c.dataset.i===sp || PET_MINI_FETCH[sp]===+c.dataset.i); });
  }, 1600);
}
// Dec 23 (Jeremy): how far along a locked class's goal is, under the goal ("7 of 10" and a bar in the class color)
function classGoalProgressHTML(k){
  const u = CLASS_UNLOCKS[k.id], [n, of] = u && u.at ? u.at() : [0, 0]; if(!of) return '';
  const say = u.best ? (n ? `Best: ${u.best} ${n}` : 'Not yet') : `${n} of ${of}${u.unit ? ' '+u.unit : ''}`;
  return `<b>${say}</b><i class="clg-bar"><i style="width:${Math.min(100, n/of*100).toFixed(0)}%;background:${k.color}"></i></i>`;
}
function classShowcaseHTML(k){
  const unlocked = isClassUnlocked(k.id); // a locked class shows its goal where the depth badge sits (it has no wins yet)
  // A little 4x4 tray with this class's zone lit up in the class color.
  const cells = [];
  for(let r=0;r<4;r++) for(let c=0;c<4;c++) cells.push(`<i class="${k.zone(r,c)?'zone':''}"></i>`);
  return `
    ${k.pet ? petMiniTrayHTML(k) : k.flurry ? flurryMiniTrayHTML(k) : `<div class="class-mini-tray" style="--class-color:${k.color}" title="Your zone is highlighted">${cells.join('')}</div>`}
    <div class="class-showcase-text">
      <div class="class-showcase-head">
        <div class="class-action-icon" style="--class-color:${k.color}">${classActionIconHTML(k)}</div>
        <div class="class-showcase-name" style="--class-color:${k.color}">${k.name}</div>
      </div>
      <div class="class-showcase-ability">${k.ability}</div>
    </div>
    <div class="class-showcase-badge">${unlocked ? classBadgeHTML(k, 48, true) : `<div class="class-lock-goal">${lockSVG(14)}<span>${CLASS_UNLOCKS[k.id].hint.replace(/ to unlock\.$/,'')}</span>${classGoalProgressHTML(k)}</div>`}</div>
  `;
}

// Starting Boon showcase: the currently-picked die's own item art, name
// plate (colored by its real tier), and its 6 faces -- the same treatment
// as the Origin die above, shown under the runic carousel once something
// other than "None" is picked.
function boonShowcaseHTML(d){
  if(!d) return `<div class="boon-showcase-empty">No Starting Boon selected: you'll begin with just the standard tray.</div>`;
  const dieArt = LOOT_ART[d.name];
  const tone = `${d.tier}-tone`;
  return `
    <div class="origin-die-head">
      ${dieArt?`<div class="die-art-wrap ${tone}"><img class="die-art" src="${dieArt}" alt="${d.name}"></div>`:''}
      <div class="die-plate ${tone}">${d.name}</div>
    </div>
    <div class="die-face-row">${dieFaceChipsHTML(d.faces, tone)}</div>
  `;
}

function renderSetup(){
  const boonTiers = unlockedBoonTiers();
  const boonDice = boonTiers.flatMap(t=>BOON_TIER_POOLS[t].filter(d=>isBoonReady(d.name)).map(d=>({...d, tier:t})));
  app.innerHTML = `
    <div class="panel setup-panel">
      <button id="setup-back-btn" class="setup-back-btn" title="Back to title"><svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M7.5 1.5 3 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Back</button>

      <div class="setup-name-row">
        <input id="char-name-input" class="char-name-input" type="text" maxlength="24" placeholder="New Character" aria-label="Character name" autocomplete="off">
        <svg class="char-name-pencil" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
      </div>

      <div class="setup-section">
        <div class="setup-label">Origin</div>
        <div class="origin-layout">
          <div class="class-tab-row" id="origin-tab-row" style="--class-color:var(--green)"></div>
          <div class="origin-showcase" id="origin-showcase"></div>
        </div>
      </div>

      <div class="setup-section">
        <div class="setup-label" id="class-header" title="Choose Your Class">Class</div>
        <div class="class-tab-row" id="class-tab-row"></div>
        <div class="class-showcase" id="class-showcase"></div>
      </div>

      ${boonTiers.length ? `
      <div class="setup-section">
        <div class="setup-label">Starting Boon <span class="setup-label-sub">(optional)</span></div>
        ${boonDice.length ? `
          <div class="boon-scroll" id="boon-scroll"></div>
          <div class="boon-showcase" id="boon-showcase"></div>
        ` : `<p class="hint boon-none-hint">No die ready yet. Take the same loot die in ${BOON_COPIES_NEEDED} runs to start with it.</p>`}
      </div>` : ''}

      ${depthMenuUnlocked() ? depthMenuHTML() : ''}

      <button class="primary" id="start-btn" disabled>Enter the Dungeon</button>
    </div>
  `;
  const depthState = depthMenuUnlocked() ? initialDepthState((CLASSES.find(k=>!k.debug && isClassUnlocked(k.id))||{}).id) : { mods:{} };
  wireDepthMenu(depthState);
  document.getElementById('setup-back-btn').onclick = ()=>{ preGameScreen='title'; render(); };

  // chosenOrigin/chosenClass hold whatever is actually selected -- what
  // #start-btn ends up using. previewedOriginId/previewedClassId drive the
  // showcase panels and can point at something merely being looked at (a
  // still-locked Origin, previewed with its lock hint) without that
  // counting as a selection. Dwarf/the first Class are both shown AND
  // selected by default (rather than shown-but-unselected) so a new player
  // isn't looking at a fully-filled-in showcase with no visible selection
  // ring anywhere and wondering what, if anything, is actually chosen --
  // tapping a different Origin or Class still overrides this as normal.
  const defaultClassId = CLASSES.find(k=>!k.debug && isClassUnlocked(k.id)).id;
  let chosenOrigin = ORIGINS.some(o=>o.id===againPick) && isOriginUnlocked(againPick) ? againPick : 'dwarf', chosenClass=defaultClassId, chosenBoonName=null, charName='';
  let previewedOriginId = chosenOrigin, previewedClassId = defaultClassId;

  const nameInput = document.getElementById('char-name-input');
  nameInput.oninput = ()=>{ charName = nameInput.value; };

  const originTabRow = document.getElementById('origin-tab-row');
  const originShowcase = document.getElementById('origin-showcase');
  // Text tabs, same component as the Class row right below -- uniform
  // picker language across both sections instead of Origin getting its own
  // circular face-icon treatment. A locked Origin still gets a small lock
  // glyph inline (rather than a fully separate locked style) so the row
  // stays visually consistent whether or not every slot is unlocked yet.
  function renderOriginTabs(){
    originTabRow.innerHTML = '';
    ORIGINS.forEach(o=>{
      const unlocked = isOriginUnlocked(o.id);
      const previewing = (o.id===previewedOriginId && o.id!==chosenOrigin);
      const c = el(`<button type="button" class="class-tab-btn origin-tab-${o.id} ${o.id===chosenOrigin?'selected':''} ${previewing?'previewing':''} ${unlocked?'':'locked'}">${unlocked?'':lockSVG(10)+' '}${o.name}</button>`);
      c.onclick = ()=>{
        previewedOriginId = o.id;
        if(unlocked){ chosenOrigin = o.id; } else showLockHint(o.name, ORIGIN_UNLOCK_HINT[o.id]||'Locked.', c.getBoundingClientRect());
        renderOriginTabs();
        renderOriginShowcaseNow();
        checkReady();
      };
      originTabRow.appendChild(c);
    });
  }
  function renderOriginShowcaseNow(){
    const o = ORIGINS.find(x=>x.id===previewedOriginId);
    morphHTML(originShowcase, originShowcaseHTML(o, isOriginUnlocked(o.id))); // Nov 12: in place (one redraw path)
    attachLongPressTooltips('#origin-showcase .die-face-chip');
  }
  renderOriginTabs();
  renderOriginShowcaseNow();
  // Oct 16 (Jeremy): the little refresh button on the portrait re-rolls the character's look (another portrait; skin tones removed Oct 31).
  originShowcase.addEventListener('click', ev=>{
    const st = ev.target.closest && ev.target.closest('.portrait-step'); // Dec 6 (Jeremy): arrows step through the origin's looks in order
    if(st){ stepSetupPortrait(previewedOriginId, +st.dataset.step); if(typeof playTone==='function') playTone('uiTick'); renderOriginShowcaseNow(); return; }
    const b = ev.target.closest && ev.target.closest('#portrait-reroll'); if(!b) return;
    rerollSetupPortrait(previewedOriginId);
    if(typeof playTone==='function') playTone('uiTick');
    renderOriginShowcaseNow();
    const nb = document.getElementById('portrait-reroll'); if(nb){ nb.classList.remove('spin'); void nb.offsetWidth; nb.classList.add('spin'); }
  });

  const classTabRow = document.getElementById('class-tab-row');
  const classShowcase = document.getElementById('class-showcase');
  // Debug class has no tab of its own -- it's a testing tool, not a real
  // choice -- and is instead armed by rapid-clicking the section label
  // (see the class-header handler below).
  const realClasses = CLASSES.filter(k=>!k.debug); // Nov 25: every class shows; the new ones stay locked until their goal (CLASS_UNLOCKS, logic.js)
  function renderClassTabs(){
    classTabRow.innerHTML = '';
    realClasses.forEach(k=>{
      const unlocked = isClassUnlocked(k.id), previewing = (k.id===previewedClassId && k.id!==chosenClass);
      const c = el(`<button type="button" class="class-tab-btn ${k.id===chosenClass?'selected':''} ${previewing?'previewing':''} ${unlocked?'':'locked'} ${CLASS_UNLOCKS[k.id]?'class-tab-new':''}" style="--class-color:${k.color}">${unlocked?'':lockSVG(10)+' '}${k.name}</button>`);
      c.onclick = ()=>{
        previewedClassId = k.id;
        if(unlocked){ chosenClass = k.id; if(depthState.setClass) depthState.setClass(k.id); } else showLockHint(k.name, CLASS_UNLOCKS[k.id].hint, c.getBoundingClientRect());
        renderClassTabs();
        renderClassShowcaseNow();
        checkReady();
      };
      classTabRow.appendChild(c);
    });
  }
  function renderClassShowcaseNow(){
    morphHTML(classShowcase, classShowcaseHTML(realClasses.find(k=>k.id===previewedClassId)));
  }
  renderClassTabs();
  renderClassShowcaseNow();
  checkReady();

  const boonScroll = document.getElementById('boon-scroll');
  const boonShowcase = document.getElementById('boon-showcase');
  if(boonScroll){
    function renderBoonScroll(){
      // Favorited dice float to the front -- re-sorted live as the player
      // taps a star, same carousel behavior the mockup demoed (sort is
      // stable, so otherwise-equal dice keep their tier order).
      const sorted = [...boonDice].sort((a,b)=>(isFavoriteBoon(b.name)?1:0)-(isFavoriteBoon(a.name)?1:0));
      boonScroll.innerHTML = '';
      const noneTile = el(`<button type="button" class="boon-tile ${chosenBoonName===null?'selected':''}">
          <div class="boon-tile-circle none-tone">—</div>
          <div class="boon-tile-label">None</div>
        </button>`);
      noneTile.onclick = ()=>{ chosenBoonName=null; renderBoonScroll(); renderBoonShowcaseNow(); };
      boonScroll.appendChild(noneTile);
      sorted.forEach(d=>{
        const art = LOOT_ART[d.name];
        const fav = isFavoriteBoon(d.name);
        const tile = el(`<button type="button" class="boon-tile ${d.name===chosenBoonName?'selected':''}">
            <div class="boon-tile-circle ${d.tier}-tone">${art?`<img src="${art}" alt="">`:''}</div>
            <div class="boon-tile-label">${d.name}</div>
            <span class="boon-fav-btn ${fav?'active':''}" title="Favorite">
              <svg viewBox="0 0 24 24" width="10" height="10" fill="${fav?'currentColor':'none'}" stroke="currentColor" stroke-width="1.5">
                <path d="M12 2.5l2.9 6.3 6.9.7-5.2 4.7 1.5 6.8-6.1-3.6-6.1 3.6 1.5-6.8-5.2-4.7 6.9-.7z"></path>
              </svg>
            </span>
          </button>`);
        tile.onclick = (e)=>{
          const favBtn = e.target.closest('.boon-fav-btn');
          if(favBtn){ e.stopPropagation(); toggleFavoriteBoon(d.name); renderBoonScroll(); return; }
          chosenBoonName = d.name; renderBoonScroll(); renderBoonShowcaseNow();
        };
        boonScroll.appendChild(tile);
      });
    }
    function renderBoonShowcaseNow(){
      morphHTML(boonShowcase, boonShowcaseHTML(chosenBoonName ? boonDice.find(d=>d.name===chosenBoonName) : null));
      attachLongPressTooltips('#boon-showcase .die-face-chip');
    }
    renderBoonScroll();
    renderBoonShowcaseNow();
  }

  function checkReady(){ document.getElementById('start-btn').disabled = !(chosenOrigin&&chosenClass); }
  document.getElementById('start-btn').onclick=()=>{ if(depthMenuUnlocked()) rememberDepthChoice(depthState.mods); newGame(chosenOrigin, chosenClass, chosenBoonName, charName, depthState.mods); };
  // Secret debug trigger: 5 clicks on "Choose Your Class" within a short
  // window. No visible button, so it can't be stumbled into by a normal
  // player, but stays quick to reach for testing. Two-step, since it does
  // two different jobs:
  //   1st time: unlocks every Origin, Achievement, and Dice Compendium
  //      entry for REAL (debugUnlockEverything(), logic.js) -- it drives
  //      the same META.lifetime thresholds normal play would, so every
  //      other unlock check (Starting Boon tiers, isOriginUnlocked()) just
  //      sees it as already-earned progress. That changes what this very
  //      screen should show (real portraits instead of locked silhouettes,
  //      a newly-unlocked Starting Boon section) -- patching individual
  //      DOM nodes in place can't pick all of that up, so this re-renders
  //      the whole Setup screen via render() instead, the same render path
  //      a genuinely-unlocked player would get. debugArmed is module-level
  //      (not a local here) so it survives that rebuild.
  //   2nd time (on the now-rebuilt screen): arms the hidden Debug class
  //      for this run (fills the tray with one of every die type, adds a
  //      one-tap Win button) -- a separate concern from the unlock above,
  //      kept as a quick in-place selection so it doesn't cost a 3rd
  //      re-render.
  let classHeaderClicks = [];
  if(!BUILD.release) document.getElementById('class-header').onclick = ()=>{ // tester builds only: never in a release or demo build
    const now = Date.now();
    classHeaderClicks = classHeaderClicks.filter(t=>now-t<1200);
    classHeaderClicks.push(now);
    if(classHeaderClicks.length>=5){
      classHeaderClicks = [];
      if(!debugArmed){
        debugArmed = true;
        if(typeof debugUnlockEverything==='function') debugUnlockEverything();
        if(typeof showToast==='function') showToast('Debug: Origins, Achievements & Dice Compendium all unlocked', 'good');
        render();
        return;
      }
      chosenClass = 'debug';
      [...classTabRow.children].forEach(x=>x.classList.remove('selected'));
      checkReady();
      if(typeof showToast==='function') showToast('Debug class armed', 'good');
    }
  };
  const fitOpts = {
    origin: ORIGINS.map(o=> originShowcaseHTML(o, isOriginUnlocked(o.id))),
    klass: realClasses.map(k=> classShowcaseHTML(k)),
    boon: boonScroll ? [boonShowcaseHTML(null), ...boonDice.map(d=> boonShowcaseHTML(d))] : null,
  };
  const refit = ()=>{ if(document.contains(originShowcase)) fitSetup(fitOpts); };
  refit();
  try{ if(document.fonts && document.fonts.ready) document.fonts.ready.then(refit); }catch(e){}
  setTimeout(refit, 400); // again once the title font and the art have settled
}
// The setup card must never grow past the screen (Oct 17): veterans get a Starting Boon row and the Depth bar, so
// tighten step by step (fit1..fit3, styles.css) only while the page is still taller than the window.
// Setup layout is decided once per visit, against the TALLEST content each showcase can hold: picking an Origin,
// Class or Boon must never move anything else on the screen (Jeremy, Oct 17). Each showcase gets a min-height
// equal to its tallest option, then fit1..fit4 tighten spacing only while that worst case would scroll.
// opts: {origin:[html...], klass:[html...], boon:[html...]} -- every option each showcase can show.
function fitSetup(opts){
  const p = document.querySelector('.setup-panel'); if(!p) return;
  const se = document.scrollingElement || document.documentElement;
  const boxes = [['#origin-showcase', opts && opts.origin], ['#class-showcase', opts && opts.klass], ['#boon-showcase', opts && opts.boon]]
    .filter(([sel])=> !(sel==='#origin-showcase' && pcMode())); // PC: the Origin panel fills its column instead (Nov 25)
  if(pcMode()){ const o = document.querySelector('#origin-showcase'); if(o) o.style.removeProperty('min-height');
    // the Origin column spans exactly the rows the Class column uses (Boon and Depth only show for veterans)
    const sec = [...p.children].find(c=> c.querySelector && c.querySelector('.origin-layout'));
    const right = [...p.children].filter(c=> c!==sec && !c.classList.contains('setup-back-btn') && !c.classList.contains('setup-name-row') && getComputedStyle(c).display!=='none').length;
    if(sec && right) sec.style.gridRow = `2 / span ${right}`; }
  const lockHeights = ()=>{
    boxes.forEach(([sel, list])=>{
      const box = document.querySelector(sel); if(!box || !list || !list.length) return;
      const keep = box.innerHTML; box.style.removeProperty('min-height');
      let max = 0;
      list.forEach(h=>{ box.innerHTML = h; max = Math.max(max, box.offsetHeight); });
      box.innerHTML = keep; box.style.setProperty('min-height', max + 'px', 'important');
    });
  };
  p.classList.remove('fit1','fit2','fit3','fit4','fit5','fit6');
  lockHeights();
  // PC layout: the page never scrolls there (the card is scaled into the window), so measure the card itself
  const fits = ()=> pcMode() ? p.getBoundingClientRect().bottom <= window.innerHeight - 6 : se.scrollHeight <= window.innerHeight + 1;
  for(const c of ['fit1','fit2','fit3','fit4','fit5','fit6']){ if(fits()) break; p.classList.add(c); lockHeights(); }
}

// Forks (Nov 4, Jeremy picked two doors): after the room before an Elite slot, two of the game's doors stand side by
// side, each showing only its room type and what it pays. Tapping one swings it open and enters that room.
const FORK_DOOR_TEXT = {
  Standard:'A regular monster.<br>Pick 1 of 2 loot dice.',
  Elite:'Hits harder, with heavy turns.<br>Pick 1 of <b>3</b> loot dice%DEEP%.',
  Deadly:'The most dangerous kind.<br>Pick 1 of <b>3</b> loot dice%DEEP%.',
  Shrine:'No fight.<br>A boon, sometimes with a price.',
  Trap:'A trap to get through.<br>Pick 1 of 2 loot dice.',
  'Elite Trap':'A hard trap to get through.<br>Pick 1 of <b>3</b> loot dice%DEEP%.',
};
function forkDoorHTML(d, i){
  const kindCls = ({Elite:'k-elite', Deadly:'k-deadly', Trap:'k-trap', 'Elite Trap':'k-trap', Shrine:'k-shrine'})[d.kind] || 'k-enemy';
  return `<div class="fork-door" role="button" tabindex="0" data-fork="${i}" aria-label="${d.kind} door" title="${(FORK_DOOR_TEXT[d.kind]||'').replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace('%DEEP%', FLOORS[S.floorIdx+1] ? ', one from the '+FLOORS[S.floorIdx+1].lootName+' floor' : '')}" style="--bob:${i*-0.8}s">
    <div class="rc-door ${kindCls}">
      <div class="rc-arch"><div class="rc-leaf"><i class="rc-band b1"></i><i class="rc-band b2"></i><svg class="rc-ring" viewBox="0 0 30 46" aria-hidden="true"><rect x="7" y="2" width="16" height="42" rx="5" fill="#5a646d" stroke="#120b07" stroke-width="2.5"/><circle cx="15" cy="7" r="1.4" fill="#120b07"/><circle cx="15" cy="39" r="1.4" fill="#120b07"/><circle cx="15" cy="17" r="8.5" fill="#d6b25a" stroke="#120b07" stroke-width="2.5"/><circle cx="12.5" cy="14.5" r="2.6" fill="#fff1b8"/><path d="M15 26.5a2.6 2.6 0 0 1 1.3 4.9l1 4.6h-4.6l1-4.6a2.6 2.6 0 0 1 1.3-4.9z" fill="#120b07"/></svg></div></div>
      <div class="rc-sign"><div class="rc-plaque"><span>?</span></div><div class="rc-kind">${d.kind}</div></div>
    </div>
  </div>`;
}
// The fork overlay (Nov 4, Jeremy): two doors float over the finished room behind the same scrim as the room door.
// Picking one glides it to the middle and grows it into the room's own door (showRoomCallout), which
// then appears in exactly that spot with no entrance animation, so the chosen door simply becomes the room's door.
const FORK_ZOOM = 0.7;
function forkMid(){ const a = (pcMode() && document.querySelector('#app > #enc-panel')) || document.getElementById('app'); const r = a ? a.getBoundingClientRect() : {top:0,height:window.innerHeight};
  return Math.max(110, Math.min(window.innerHeight-110, r.top + r.height/2)); }
function pcPlaceDoors(){
  if(!pcMode()) return;
  // Nov 14 (Jeremy, Deck screenshot): the door stands in the room's own archway, centered on the room picture and sized to fit
  // inside it (it used to center on route + room and could cover the hero and the route)
  const rm = document.querySelector('#app > #enc-panel'); if(!rm) return;
  const card = rm.querySelector('.enc-card') || rm, a = card.getBoundingClientRect();
  const cx = a.left + a.width/2, cy = a.top + a.height/2;
  const zm = parseFloat(getComputedStyle(document.body).getPropertyValue('--pc-zm')) || 1.6;
  const fit = (node, parts)=>{
    if(!node || !parts.length || node.classList.contains('picking')) return;
    const z0 = parts[0].currentCSSZoom || zm, h = node.getBoundingClientRect().height; if(!h) return;
    const w = node.getBoundingClientRect().width || 1;
    const cap = node.id==='room-callout' ? zm : 9; // the fork's doors fill the room (Jeremy: bigger)
    const z = Math.min(cap, z0 * a.height * 0.9 / h, z0 * a.width * 0.94 / w); // node's size scales with its parts' zoom
    parts.forEach(p=>{ if(Math.abs((parseFloat(p.style.zoom)||0) - z) > 0.01) p.style.zoom = z.toFixed(3); });
    node.style.left = cx+'px'; node.style.top = cy+'px';
  };
  const rc = document.getElementById('room-callout'); if(rc) fit(rc, [...rc.querySelectorAll(':scope > *')]);
  const fc = document.getElementById('fork-callout'); if(fc) fit(fc, [...fc.children]);
  const gh = document.getElementById('fork-ghost'); if(gh){ const d = gh.querySelector('.rc-door'); if(d) fit(gh, [d]); }
}
function removeForkCallout(){ ['fork-callout','fork-scrim','fork-ghost'].forEach(id=>{ const n=document.getElementById(id); if(n) n.remove(); }); }
function syncForkCallout(){
  if(!S || !S.forkChoice){ removeForkCallout(); return; }
  if(document.getElementById('fork-callout')) return;
  document.querySelectorAll('#room-callout, #room-callout-scrim').forEach(n=>n.remove());
  const fc = S.forkChoice, mid = forkMid();
  const scrim = el(`<div id="fork-scrim"></div>`);
  const node = el(`<div id="fork-callout"><div class="fork-doors">${fc.doors.map(forkDoorHTML).join('')}</div></div>`);
  // an invisible copy of the room door, placed exactly where showRoomCallout will put it: the glide's target
  const ghost = el(`<div id="fork-ghost" aria-hidden="true"><div class="rc-door"><div class="rc-arch"><div class="rc-leaf"></div></div><div class="rc-sign"><div class="rc-plaque"><span>?</span></div><div class="rc-kind">Enemy</div></div></div></div>`);
  document.body.appendChild(scrim); document.body.appendChild(ghost); document.body.appendChild(node);
  node.style.top = mid+'px'; ghost.style.top = mid+'px';
  pcPlaceDoors();
  node.querySelectorAll('.fork-door').forEach(b=>{
    b.onkeydown = ev=>{ if(ev.key==='Enter' || ev.key===' '){ ev.preventDefault(); b.click(); } };
    b.onclick = ()=>{
      if(node.classList.contains('picking')) return;
      node.classList.add('picking');
      const i = +b.dataset.fork, door = b.querySelector('.rc-door'), target = ghost.querySelector('.rc-door');
      node.querySelectorAll('.fork-door').forEach(x=>{ if(x!==b) x.classList.add('passed'); });
      const go = ()=>{ S._forkSeamless = true; removeForkCallout(); pickForkDoor(i); };
      if(PREFS.reducedMotion || !door.animate){ go(); return; }
      b.style.animation = 'none';
      const a = door.getBoundingClientRect(), t = target.getBoundingClientRect();
      const sc = t.width / a.width, dx = (t.left + t.width/2) - (a.left + a.width/2), dy = (t.top + t.height/2) - (a.top + a.height/2);
      door.style.transformOrigin = '50% 50%';
      // translate is in the door's own (zoomed) pixels, so divide by its zoom
      const zf = door.currentCSSZoom || FORK_ZOOM; // the door's whole zoom (PC mode enlarges the fork too)
      const anim = door.animate([{transform:'none'}, {transform:`translate(${dx/zf}px, ${dy/zf}px) scale(${sc})`}], {duration:340, easing:'cubic-bezier(.3,.9,.35,1)', fill:'forwards'});
      try{ playTone('uiTick'); }catch(e){}
      anim.onfinish = go;
    };
  });
}
// Route map (Nov 15, Jeremy picked C): a torn parchment map of the floor with an inked path; the maps of the floors
// already cleared pile up underneath (one more sheet per floor), the paper darkens and cracks floor by floor, and a red
// tab names the floor. Cleared rooms are crossed off in red, the way ahead is dotted, the hero is a gold coin token.
// The rooms stay one element each (titles for the long-press tooltips) and the token is .mascot-wrap (syncMascotHop).
const RM_PAL = [['#ecd9ab','#c9a96b','#3a2414'], ['#d6b985','#9a7642','#2a190d'], ['#b39465','#6a4d2a','#160c05']];
function rmRag(seed, dy){ // a torn sheet across the 1000x40 box (stretched to the bar's width)
  const top = [], bot = [];
  for(let x=0; x<=1000; x+=18){ top.push(`${x},${(2+dy+3*Math.abs(Math.sin(x*.15+seed)*Math.cos(x*.045+seed*2))).toFixed(1)}`); bot.push(`${x},${(38+dy-3*Math.abs(Math.sin(x*.15+seed+3)*Math.cos(x*.045+seed*2+6))).toFixed(1)}`); }
  return top.concat(bot.reverse()).join(' ');
}
function rmGlyph(kind, ink, extra){
  const T = (t,y,c,sz)=>`<text x="0" y="${y}" font-size="${sz||10}" text-anchor="middle" fill="${c||ink}" font-family="Metamorphous, serif">${t}</text>`;
  if(kind==='boss') return `<circle r="10.5" fill="#9b2c1f" stroke="${ink}" stroke-width="2.5"/><path d="M-5 -2a5 5 0 0 1 10 0v3h-3v2h-4v-2h-3z" fill="#f3e3c3" stroke="${ink}" stroke-width="1.2"/><circle cx="-2" cy="-1.5" r="1.3" fill="${ink}"/><circle cx="2" cy="-1.5" r="1.3" fill="${ink}"/>`;
  if(kind==='camp') return `<path d="M-9 7 L0 -8 L9 7 Z" fill="#7b8f4a" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M0 -8 L0 7 M-3 7 L0 1 L3 7" stroke="${ink}" stroke-width="1.6" fill="none"/>`;
  if(kind==='done') return `<path d="M-6 -6 L6 6 M6 -6 L-6 6" stroke="#9b2c1f" stroke-width="3" stroke-linecap="round"/>`;
  if(kind==='fork'){ const [a,b] = extra; const door = (k,y)=>{ const f = k==='Elite'||k==='Elite Trap' ? ['#e6c25a','!'] : k==='Deadly' ? ['#d0533c','!!'] : k==='Shrine' ? ['#7cc4bd','?'] : k==='Trap' ? ['#a9c27a','?'] : [extra[2],'?'];
      return `<circle cx="0" cy="${y}" r="6" fill="${f[0]}" stroke="${ink}" stroke-width="2"/><text x="0" y="${y+3.5}" font-size="${f[1].length>1?7:9}" text-anchor="middle" fill="${ink}" font-family="Metamorphous, serif">${f[1]}</text>`; };
    return `${door(a,-8)}${door(b,8)}`; } // the path itself splits to the two doors (renderRoute)
  return `<circle r="7" fill="${extra}" stroke="${ink}" stroke-width="2"/>${T('?',3.5)}`;
}
function renderRoute(){
  const fl = Math.min(2, S.floorIdx||0), pal = RM_PAL[fl], ink = pal[2];
  const n = S.route.length, cur = Math.min(S.routeStep, n-1);
  const amp = [2,3,4][fl], dyOf = i=> +(amp*Math.sin(i*1.7 + fl + 1)).toFixed(2);
  const X = i=> (i+0.5)/n*1000;
  // the fork you stand at is under the token (its two doors are on screen), so only forks ahead are drawn split
  const isFork = i=> S.route[i]==='enc' && i>S.routeStep && typeof FORK_SLOTS!=='undefined' && FORK_SLOTS.includes(i) && !(i===S.routeStep && !S.forkChoice) && !(S.guide && S.guide.stage && S.guide.stage!=='done') && !(typeof depthRank==='function' && depthRank('gauntlet')>=2);
  // a fork (shown as two doors, 8px above and below the line) splits the path into two branches that rejoin after it
  const ends = i=> isFork(i) ? [20+dyOf(i)-8, 20+dyOf(i)+8] : [20+dyOf(i)];
  const seg = (a, b)=>{ const xa = X(a), xb = X(b), mx = ((xa+xb)/2).toFixed(1), bend = (b%2?-5:5); let d = '';
    ends(a).forEach(ya=> ends(b).forEach(yb=>{ const cy = ends(a).length>1 || ends(b).length>1 ? (ends(a).length>1 ? ya : yb) : (ya+yb)/2 + bend; d += `M${xa.toFixed(1)} ${ya.toFixed(1)} Q${mx} ${cy.toFixed(1)} ${xb.toFixed(1)} ${yb.toFixed(1)} `; }));
    return d; };
  let path = '', trail = '';
  for(let i=1;i<n;i++){ const d = seg(i-1, i); path += d; if(i<=cur) trail += d; }
  const sheets = []; for(let k=0;k<fl;k++){ const back = fl-k; sheets.push(`<polygon points="${rmRag(k+7, 0)}" transform="translate(${back*4} ${back*4}) rotate(${-back*.6} 500 20)" fill="${RM_PAL[k][0]}" stroke="#0c0705" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`); }
  const cracks = fl>=1 ? `<path d="M300 2 l7 16 l-6 12 l8 10" ${fl>=2?'':''}stroke="${pal[1]}" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/>` + (fl>=2 ? `<path d="M720 38 l-5 -14 l7 -12 l-4 -10" stroke="${pal[1]}" stroke-width="1.5" fill="none" vector-effect="non-scaling-stroke"/>` : '') : '';
  const paper = `<svg class="rm-paper" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="rm-pv" cx="50%" cy="50%" r="70%"><stop offset="55%" stop-color="${pal[0]}"/><stop offset="100%" stop-color="${pal[1]}"/></radialGradient></defs>${sheets.join('')}<polygon points="${rmRag(fl+1, 0)}" fill="url(#rm-pv)" stroke="#0c0705" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>${cracks}</svg>`;
  let html = `<div class="route-wrap route-map rm-f${fl+1}">${paper}<div class="rm-tab" title="Floor ${S.floorIdx+1} of ${FLOORS.length}"><small>Floor</small><b>${S.floorIdx+1}</b></div><div class="route rm-route">`;
  html += `<svg class="rm-ink" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" stroke="${ink}" stroke-width="2.2" fill="none" stroke-dasharray="1 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${trail}" stroke="#9b2c1f" stroke-width="2.6" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  S.route.forEach((step,i)=>{
    const cls = i<S.routeStep?'done':(i===S.routeStep?'current':'');
    const statusSuffix = cls==='done' ? ' (cleared)' : (cls==='current' ? ' (current)' : ' (ahead)');
    let tip = (ROUTE_STEP_DESC[step]||'') + statusSuffix, g;
    const fork = isFork(i) || (i===S.routeStep && !!S.forkChoice && S.route[i]==='enc'); // standing at a fork: still a fork room (its tooltip), drawn under the token
    if(fork){ const kinds = (i===S.routeStep && S.forkChoice) ? S.forkChoice.doors.map(d=>d.kind) : ['?','Elite'];
      tip = `A fork: choose one of two doors (${kinds.map(k=>k==='?'?'unknown':k).join(' or ')})${statusSuffix}`; g = rmGlyph('fork', ink, [kinds[0], kinds[1], pal[0]]); }
    else if(step==='boss') g = rmGlyph('boss', ink);
    else if(step==='camp') g = rmGlyph('camp', ink);
    else if(i<S.routeStep) g = rmGlyph('done', ink);
    else g = rmGlyph('room', ink, pal[0]);
    html += `<div class="rm-node rt-${step==='camp'?'camp':(step==='boss'?'boss':'room')}${fork?' rt-fork':''} ${cls} route-tooltip-target" title="${tip}"><svg viewBox="-15 -15 30 30" style="translate:0 ${dyOf(i)}px" aria-hidden="true">${g}</svg></div>`;
  });
  const leftPct = ((cur + 0.5) / n * 100).toFixed(2);
  const portrait = S.portrait || { img: GNOME_PORTRAITS[0], placeholder:true };
  const face = portrait.placeholder ? mysteryFigureHTML('width:22px; height:22px;') : `<img class="mascot-marker" src="${portrait.img}" alt="">`;
  html += `<span class="mascot-wrap rm-token" style="left:${leftPct}%; top:calc(50% + ${dyOf(cur)}px);"><span class="rm-coin">${face}</span></span>`;
  html += '</div></div>';
  return html;
}

// Which path index (if any) a currently-armed free Boost token will land
// on: it compounds through any leading Boost faces already in the path,
// passes through Maneuvers (Dec 19), then is spent (used or wasted) by the next other action --
// mirrors the boostMult bookkeeping in computePathEffects().
// Boost reach (Nov 8, Jeremy): while a Boost waits for its next action (the path ends on a Boost face, or an armed
// Boost token has nothing to land on yet), the dice you can step on next show whether the Boost would multiply them.
const BOOSTABLE_FACES = new Set(['hit','combo','dot','leech','block']); // same as computePathEffects (Dec 19: heals are never boosted, a Boost replaces a Boost)
function boostPending(){
  // Dec 19: a Boost waits through Maneuvers, so look past any Sidestep/Leap/Pivot at the end of the path
  for(let k=S.path.length-1; k>=0; k--){ const t = getFaceForIdx(S.path[k]).type; if(t==='boost') return true; if(!MANEUVER_TYPES.includes(t)) return false; }
  return S.pendingFreeBoost>0;
}
function boostTargetIdx(){
  if(!(S.pendingFreeBoost>0)) return -1;
  for(const idx of S.path){
    const f = getFaceForIdx(idx);
    if(f.type==='boost'){ if(typeof hasRelic==='function' && hasRelic('compound_interest')) continue; return -1; } // Dec 19: a Boost face replaces the token (Compound Interest multiplies them)
    if(MANEUVER_TYPES.includes(f.type)) continue; // Dec 19: a Maneuver passes the token on
    return idx;
  }
  return -1;
}

// Renders a die's name as text arced along the top edge of the tile (like a
// coin legend), so longer names get more usable width than a single straight
// line would allow. The viewBox is sized to roughly match the name-tag's
// actual on-screen box (63x20 CSS px) instead of an arbitrary 100-wide unit
// space, so font-size units here map ~1:1 to real px without the extra
// horizontal squish a wider viewBox would otherwise bake into every glyph --
// that squish was making the text read as smaller than its font-size implied.
// Names long enough to still overflow the arc at their tier's size fall back
// to SVG textLength compression (squeezing glyph width/spacing, not
// font-size) so even the longest names stay at a readable height.
function nameTagSVG(name, idx){
  const len = name.length;
  let fs;
  if(len<=8) fs=9;
  else if(len<=14) fs=8.3;
  else fs=7.6; // floor -- close to the face-word text's own 9px, however long the name
  const budget = 52; // usable arc length in viewBox units
  const estWidth = len * fs * 0.52; // rough average glyph-width heuristic
  const compress = estWidth > budget;
  const pathId = `nametag-arc-${idx}`;
  return `<svg class="name-tag-svg" viewBox="0 0 63 20" preserveAspectRatio="none">
    <defs><path id="${pathId}" d="M 4,19 Q 31.5,3 59,19"/></defs>
    <text font-size="${fs}"${compress ? ` textLength="${budget}" lengthAdjust="spacingAndGlyphs"` : ''}>
      <textPath href="#${pathId}" startOffset="50%" text-anchor="middle">${name}</textPath>
    </text>
  </svg>`;
}

// Each minion gets its own eye placement/skew, stable for the turn but different per die and per turn.
function minionEyeStyle(idx){
  const h = n => { const x = Math.sin((idx+1)*12.9898 + (S.turnNumber||0)*78.233 + n*37.719) * 43758.5453; return x - Math.floor(x); };
  const x = Math.round((h(1)-.5)*34), y = Math.round((h(2)-.5)*30), rot = Math.round((h(3)-.5)*44), sk = Math.round((h(4)-.5)*20);
  return `transform:translate(${x}%,${y}%) rotate(${rot}deg) skewX(${sk}deg)`;
}

function renderDie(cell, idx){
  if(S.needRoll){ // under the chest lid (Scramble flick, Oct 24): the die's color and name, no face yet
    const named = cell.die.cat!=='attack' && cell.die.cat!=='maneuver';
    return `<div class="die dietype-${cell.die.cat} unrolled" data-idx="${idx}">${named?`<div class="name-tag">${nameTagSVG(cell.die.name, idx)}</div>`:''}</div>`;
  }
  const f = classFace(cell.forcedFace || currentFace(cell));
  const isBlank = f.type==='blank';
  const inPath = S.path.includes(idx);
  const isLastMove = S.path.length && S.path[S.path.length-1]===idx;
  const selectable = canSelect(idx);
  // v1.38.0 Swap/Reroll: while one is armed, only its targets (and the armed die, to back out) take taps.
  const ta = S.trayAct;
  const taSrc = !!ta && (idx===ta.src || idx===ta.first);
  const taTarget = !!ta && !taSrc && trayActTargetOk(idx);
  const taReady = !ta && !!trayActFaceAt(idx);
  const clickable = ta ? (taSrc || taTarget) : (selectable || isLastMove);
  const trayActCls = `${taSrc?'trayact-src':''} ${taTarget?'trayact-target':''} ${taReady?'trayact-ready':''} ${taReady && !S.path.length && !S.needRoll ? 'trayact-nudge':''} ${cell.spent?'spent':''} ${S.justRerolledIdx===idx?'just-rerolled':''} ${(S.justSwappedIdx||[]).includes(idx)?'just-swapped':''}`;
  const num = inPath ? S.path.indexOf(idx)+1 : null;
  const zoneCls = inZone(idx) ? 'zone-cell' : '';
  const shakeCls = S.justScrambled && !cubeRollOn() ? 'shaking' : ''; // the 3D roll (startCubeRoll) replaces the flip when it's on
  const strongGlint = S.justScrambled && !cell.minion && !isBlank && f.value>=3 && (f.type==='hit'||f.type==='combo'||f.type==='heal'||f.type==='block'||f.type==='shield');
  const rippleEntry = S.lastComboRipple && S.lastComboRipple.find(r=>r.idx===idx);
  const rippleCls = rippleEntry ? 'combo-ripple' : '';
  const justConverted = S.justConvertedIdx===idx;
  const convertCls = justConverted ? 'ability-convert' : '';
  // A Leap that just jumped clean over this specific cell's Minion, clearing
  // it on the spot (see step.leapClearIdx, computePathSteps(), logic.js) --
  // a bright one-shot burst, distinct from the gold Combo ripple above,
  // since a Minion is being knocked out rather than a chain extending.
  const minionClearCls = S.lastMinionClearIdx===idx ? 'minion-cleared' : '';
  // Turn resolution: this die is the one currently playing back (see
  // runPlayerPathSteps() in logic.js) -- pulses once, colored by what it
  // did, with its own popped-off number rather than everything landing as
  // one instant total.
  const isResolving = S.resolvingIdx===idx;
  const resolveCls = isResolving ? 'resolving' : '';
  const resolveFx = isResolving ? S.resolvingFx : null;
  const styleParts = [];
  if(shakeCls) styleParts.push(`animation-delay:${idx*18}ms`);
  if(strongGlint) styleParts.push(`--glint-delay:${idx*18+400}ms`);
  else if(rippleEntry) styleParts.push(`animation-delay:${rippleEntry.order*90}ms`);
  if(resolveFx) styleParts.push(`--resolve-color:${RESOLVE_PULSE_COLORS[resolveFx.pulse]||RESOLVE_PULSE_COLORS.move}`);
  if(cell.minion) styleParts.push(`--md:${((idx*37)%50)/10}`);
  const shakeDelay = styleParts.length ? `style="${styleParts.join(';')}"` : '';
  // The die's own color is fixed by what it physically IS (dietype-attack/
  // maneuver/origin/alloy/gilded/magic) -- it never changes with the face
  // showing. A blank face just shows that color with no symbol on it.
  const dieTypeCls = cell.minion ? 'minion' : `dietype-${cell.die.cat}${cell.die.inverse?' die-inverse':''}`; // the Easter egg die's dark finish (Nov 25)
  const label = isBlank ? '' : `<div class="face-val">${iconSpan(f.type, f.value)}</div><div class="face-word">${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?(' '+f.value):''}</div>`;
  // Non-starter dice (Origin + Loot, i.e. anything that isn't a plain Basic
  // Attack/Maneuver die) show their own name, faded toward the die's own
  // color so it reads as a label rather than competing with the face symbol.
  const isNonStarter = !cell.minion && cell.die.cat!=='attack' && cell.die.cat!=='maneuver';
  const nameTag = isNonStarter ? `<div class="name-tag">${nameTagSVG(cell.die.name, idx)}</div>` : '';
  const forcedCls = cell.forcedFace ? 'forced-face' : '';
  const boostTargetCls = boostTargetIdx()===idx ? 'boost-target' : '';
  const boostReachCls = (!ta && !inPath && selectable && !cell.minion && boostPending()) ? (BOOSTABLE_FACES.has(f.type) ? 'boost-yes' : MANEUVER_TYPES.includes(f.type) ? '' : 'boost-no') : ''; // a Maneuver carries the Boost on
  // A Combo face's damage scales with however many Hit/Combo/Shield/H.O.T./
  // D.O.T. dice currently sit next to it on the board (attackNeighborsCount
  // -- grid-adjacency, not path-adjacency, so this is true any time, path or
  // no path). Surface that
  // live, before the player ever commits a path through it: a glow around
  // the face icon that steps up through a few tiers as the neighbor count
  // (and so the eventual damage multiplier) grows, so a juiced-up Combo die
  // reads as "worth building toward" at a glance.
  const comboAdjCount = f.type==='combo' ? attackNeighborsCount(idx) : 0;
  const comboActiveCls = comboAdjCount>0 ? `combo-active combo-active-${Math.min(comboAdjCount,3)}` : '';
  // Star-shaped outline with a clear gap: a thin stroke around the star polygon, masked so nothing is drawn within `gap` of the star.
  const comboRingHTML = (()=>{
    if(!comboAdjCount) return '';
    const lvl = Math.min(comboAdjCount,3);
    const P='M0 9.13L5.75 14.87L4.73 22.99L11.49 19.27L12.51 19.27L19.27 22.99L17.92 14.87L23.66 9.13L15.55 7.77L11.83 .68L7.77 8.11Z';
    const col = lvl>=3 ? '#ff8c28' : '#e8c35a';
    const ring=(id,gap,line)=>`<mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="44" height="44"><rect x="-10" y="-10" width="44" height="44" fill="#fff"/><path d="${P}" fill="#000" stroke="#000" stroke-width="${gap*2}" stroke-linejoin="round"/></mask><path d="${P}" fill="none" stroke="${col}" stroke-width="${(gap+line)*2}" stroke-linejoin="round" mask="url(#${id})"/>`;
    const rings = ring('cr'+lvl+'a',1.3,1.0) + (lvl>=2 ? ring('cr'+lvl+'b',2.8,1.0) : '');
    return `<svg class="combo-ring combo-ring-${lvl}" viewBox="-8 -8 40 40" aria-hidden="true">${rings}</svg>`;
  })();
  const foeSt = (typeof foeRuleState==='function') ? foeRuleState() : null;
  const thawGrey = f.type==='freeze' && !cell.minion && foeThawing(); // Thaw (Dec 7, Jeremy): a Freeze face does nothing while the foe thaws
  const foeNull = !!(foeSt && foeSt.rule==='null' && !cell.minion && (f.type===foeSt.nullType || (foeSt.nullType==='dot' && f.type==='leech')));
  return `<div class="die ${dieTypeCls} ${(typeof petNear==='function' && petNear(idx))?'pet-aura':''} ${cell.forcedFace && cell.forcedFace.printed ? 'printed' : ''} ${foeNull?'foe-nulled':''} ${thawGrey?'thaw-greyed':''} ${isBlank?'blank':''} ${inPath?'in-path':''} ${isLastMove?'undoable':''} ${clickable?'selectable':'used'} ${(!ta && selectable && !inPath && S.path.length && !cell.minion) ? 'reach' : ''} ${(!ta && !clickable && !inPath && S.path.length && !S.transitioning && !isBlank && !cell.minion) ? 'dim-l' : ''} ${zoneCls} ${shakeCls} ${strongGlint?'glint-strong':''} ${rippleCls} ${convertCls} ${forcedCls} ${boostTargetCls} ${boostReachCls} ${resolveCls} ${minionClearCls} ${comboActiveCls} ${trayActCls}"
            data-idx="${idx}" title="${isLastMove?'Click to undo this move':(cell.minion?'Minion die':(taReady?`Tap to ${LABEL[trayActFaceAt(idx)]}`:cell.die.name))}" ${shakeDelay}>
            ${num?`<div class="pathnum">${num}</div>`:''}${cell.freshDie && !cell.minion ? '<span class="fresh-die-tag" title="Your new loot die">New</span>' : ''}${S.klass && S.klass.pet && S.petIdx===idx ? PET_TOKEN_SVG : ''}
            ${boostReachCls==='boost-yes'?`<span class="boost-reach-chip" aria-hidden="true">${iconSpan('boost')}</span>`:''}
            ${cell.minion?`<div class="minion-eyes" aria-hidden="true" style="${minionEyeStyle(idx)}"><i class="minion-eye"></i><i class="minion-eye"></i></div>`:''}
            ${(cell.forcedFace || boostTargetCls) ? `<div class="corner-badges">
              ${cell.forcedFace?`<span class="forced-badge ${justConverted?'badge-pop-in':''}" title="Converted by a class ability">${MARK_STAR}</span>`:''}
              ${boostTargetCls?`<span class="boost-target-badge" title="Your armed Boost token will apply to this action">${iconSpan('boost')}</span>`:''}
            </div>` : ''}
            ${(!cell.minion && !cell.blank && ['gilded','alloy','magic'].includes(cell.die.cat)) ? `<span class="die-sheen sheen-${cell.die.inverse ? 'inverse' : cell.die.cat}" style="--sd:${(idx*0.37).toFixed(2)}s"></span>${cell.die.inverse ? `<span class="inv-flip" style="--sd:${(idx*0.37).toFixed(2)}s"></span><span class="inv-tint" style="--sd:${(idx*0.37).toFixed(2)}s"></span>` : ''}` : ''}
            ${nameTag}
            ${comboRingHTML ? label.replace('<span class="icon-svg">','<span class="icon-svg">'+comboRingHTML) : label}
            ${resolveFx && resolveFx.text ? `<span class="delta-float ${resolveFx.cls}" ${resolveFx.size?`style="font-size:${resolveFx.size}px;"`:''}>${resolveFx.text}</span>` : ''}
          </div>`;
}

// Compares a health value against the last-displayed value and returns a
// flash class + a floating "+N"/"-N" for the bar, then the caller is
// responsible for updating the tracked "last" value to match.
function healthFX(current, last){
  const delta = current - (last===undefined ? current : last);
  if(!delta) return {cls:'', deltaHTML:''};
  const isHeal = delta > 0;
  const mag = Math.abs(delta);
  const shown = mag%1 ? mag.toFixed(1) : mag;
  // Bigger hits/heals get a visibly bigger, punchier number instead of a
  // uniform-size float, so a 1-damage tick and a 10-damage combo don't read
  // the same. Scales the font-size and adds a stronger "big" bounce past a
  // threshold, both purely cosmetic (position:absolute, no layout impact).
  const fontSize = Math.round(Math.min(68, 28 + mag*3.4));
  const bigCls = mag>=4 ? 'big' : '';
  return {
    cls: isHeal ? 'flash-heal' : 'flash-damage',
    deltaHTML: `<span class="delta-float ${isHeal?'heal':'damage'} ${bigCls}" style="font-size:${fontSize}px; translate:${((Math.round(shown)*13)%5-2)*7}px 0;">${isHeal?'+':'-'}${shown}</span>`
  };
}

// Encounter art is mirrored to face the hero by default; list any whose original art already faces left here.
// Encounters whose current art is known to be the wrong picture: show the placeholder until the right art is supplied.
const ART_WRONG = new Set([]);
// Shrines face the way they were drawn unless listed here (Monster Footing page, Oct 16)
const SHRINE_FLIP = new Set(['Ecclectrical Outlet','Department Spore','Cryotherapist','Healthy Hearth','Madpie Nest']); // Monster Footing page, Oct 18
const ENCOUNTER_NO_FLIP = new Set(['Grafted Grifter','Whence Wolf','Roudy Rinotter','Viscous Orb','Unbound Automa','Rogue Golemancer','Heating Elemental','Transposer Kitty','Armored Gear-Pest','Blastogenesis Engine','Half-life Host','Adhesive Pest Traps','The Necrorancher','Bellicose Biomancer','Ceramic Golem','Chimeric Sludge','Toadtaur Warrior','Rabbid Rabbats','Oilephant\'s Foot','The Punished']); // Oct 19 footing page: Gestalt Network faces the default way, The Punished turned // Oct 15 (Jeremy): Toadtaur Warrior and Rabbid Rabbats face the other way
// Quest paper nudges (Oct 17 design fixes): [px left, px up] for the monsters whose art would otherwise hide the
// reward badges. Monsters always stand in front of the paper, so the paper moves instead (measured at 395x769).
// Nov 8: re-swept with the taller route-goal signs (screenshot each reward badge with and without the monster)
const QUEST_PAPER_NUDGE = {'The Strike/Break-er':[-36,-14],'Self-Replicating Forge':[-25,-18],'Bio-Mutant Escape':[-31,-17],'Extractnid Matriarch':[-23,-6],
  'Anti-Euclidean Space':[-22,-12],'Extruzeon, Co-consul of Waste':[-15,-10],'Myceleus, Co-consul of Rot':[-19,-10],'Toadtaur Wizard, Assistant to the Co-consul':[-7,-9],'Rusty Golem':[-6,0],'Ergot Eruption':[-7,0],
  'Unventilated Workshop':[-6,0],'Leper Con-Trap':[-5,0],'Ditched Heist':[-5,0],'Grafted Grifter':[-15,-14],'The Warcart':[-9,0],'Roudy Rinotter':[-15,0]};
function questPaperStyle(e){ const n = QUEST_PAPER_NUDGE[e && e.name]; return n ? ` style="--qdx:${n[0]}px;--qdy:${n[1]}px"` : ''; }
let foPlayer = null; // the hero's half of the face-off band, set each renderGame()
// The Next Turn plaque (Dec 22, Jeremy picked mockup A): one sign for everything the foe does next. The big number is what
// you'll really lose to its hit, counting the Block, Freeze and Minions of the path being built (pathOutlook, the same sums
// as the lethal warning). Red = a wind-up or heavy turn, blue = your Block soaks it all, ice = frozen. The split, the
// Freeze answer and the phase are in the note a tap opens.
function nextTurnPlaqueHTML(e){
  const o = pathOutlook(); if(!o) return '';
  const pv = o.pv, boss = !!e.kit, frozen = o.frozen, sp = boss ? pv.special : null, hot = !!pv.heavy && !frozen;
  const KEY = {minion:'minion', shield:'block', heal:'heal', hot:'hot', dot:'dot'};
  const say = (t,v)=> t==='dmg' ? `${v} damage` : t==='minion' ? `${v} Minion${v===1?'':'s'} on your Tray` : t==='shield' ? `gains ${v} Shield` : t==='heal' ? `heals ${v}` : t==='hot' ? `gains H.O.T. ${v}` : t==='dot' ? `gives you D.O.T. ${v}` : t==='dropShield' ? 'drops its Shield' : '';
  const sum = {}, add = (t,v)=>{ if(KEY[t] && v) sum[t] = (sum[t]||0) + v; };
  const note = [];
  const nMin = o.minsLeft!=null ? o.minsLeft : S.tray.filter(c=>c.minion).length;
  if(boss){
    const each = bossKitNow(e).each, line = (acts, hv)=> acts.map(a=>{
      if(a.type==='dmgPerMinion') return `${a.value} damage per Minion on your Tray (${nMin} now: ${nMin ? enemyHitTaken(a.value*nMin + zealBonus(hv), hv && pv.ward) : 0})`;
      if(a.type!=='dmg') return say(a.type, a.value);
      return say('dmg', enemyHitTaken(a.value + (a.grow ? (e.layers||0) : 0) + zealBonus(hv), hv && pv.ward)) + (a.grow ? ` (grows by ${a.grow} every turn, up to +${LAYER_CAP})` : ''); }).filter(Boolean).join(', ');
    each.forEach(a=> add(a.type, a.value)); if(!frozen) sp.acts.forEach(a=> add(a.type, a.value));
    note.push(`Every turn: ${line(each, false)}.`);
    note.push(`${sp.name}: ${line(sp.acts, true) || 'does nothing'}${frozen ? ' (canceled by Freeze)' : ''}.`);
    if(!frozen && sp.acts.length) note.push('A Freeze cancels only the special.');
  } else if(!frozen){
    ['minion','shield','heal','hot','dot'].forEach(k=> add(k, (e[k]||0) * (pv.heavyStat===k ? 2 : 1)));
    const all = [pv.dmg ? say('dmg', pv.dmg) : ''].concat(Object.keys(sum).map(k=> say(k, sum[k]))).filter(Boolean).join(', ');
    if(!all) return '';
    note.push(`This turn: ${all}.`);
    const n = HEAVY_EVERY[e.tier];
    if(pv.heavy) note.push('Heavy turn: one of them is doubled. A Freeze skips it.'); else if(n) note.push(`Every ${n===2?'2nd':n+'rd'} turn is a heavy turn that doubles one of them.`);
  } else note.push('Frozen: it skips its next turn.');
  const gross = pv.dmg||0, net = Math.max(0, gross - o.block), cut = gross - net, safe = gross>0 && net===0;
  if(cut) note.push(net ? `Your Block soaks ${cut}, so you take ${net}.` : 'Your Block soaks the whole hit.');
  const relics = [pv.ward && !frozen ? 'Bisection Method halves it' : '', gross && hasRelic('gambeson') ? 'Minus-One Mantra: -1 a hit' : ''].filter(Boolean); if(relics.length) note.push(`Counted in: ${relics.join(', ')}.`);
  if(e.thaw) note.push("It was frozen last turn, so a Freeze won't work on this one.");
  const chip = (k,v)=> `<span>${iconSpanSolid(KEY[k])}${v}</span>`, ks = Object.keys(sum);
  const lead = gross ? `${iconSpanSolid(safe ? 'block' : 'hit')}<s${cut ? '' : ' hidden'}>${gross}</s><b>${net}</b>` : frozen && !boss ? iconSpanSolid('freeze') : ks.length ? `${iconSpanSolid(KEY[ks[0]])}<b>${sum[ks[0]]}</b>` : `${iconSpanSolid('hit')}<b>0</b>`;
  const rest = (gross ? ks : ks.slice(1)).map(k=> chip(k, sum[k])).join('') + (e.thaw ? `<span class="np-thaw">${iconSpanSolid('freeze')}</span>` : '');
  const n = HEAVY_EVERY[e.tier], to = n ? n - ((e.turnsActed||0) % n) : 0;
  const head = boss ? sp.name : frozen ? 'Frozen' : pv.heavy ? 'Heavy turn' : 'Next turn';
  const under = rest || (frozen && !boss ? 'skips a turn' : cut ? 'after Block' : !boss && !pv.heavy && n ? `heavy in ${to}` : gross ? 'damage' : ({minion:'Minions',shield:'Shield',heal:'healing',hot:'H.O.T.',dot:'D.O.T.'})[ks[0]] || '');
  const when = [boss && e.phase===2 ? 'Phase 2' : '', hot ? (boss ? 'Wind-up!' : 'Heavy turn!') : !boss && n && !frozen ? `Heavy in ${to}` : 'Next turn'].filter(Boolean).join(' \u00b7 ');
  return `<div class="next-plaque${frozen ? ' np-ice' : safe ? ' np-safe' : hot ? ' np-heavy' : ''}${o.foeDead ? ' np-beaten' : ''}" title="${head}${gross ? ' '+net : ''}: ${note.join(' ')}" data-when="${when}"><span class="np-n">${lead}</span><span class="np-side"><span class="np-t${boss && frozen ? ' np-off' : ''}">${head}</span><span class="np-x">${under}</span></span></div>`;
}
function renderEncounterCard(e, mode){
  const curHealthClamped = Math.max(0,e.curHealth);
  const hpPct = e.maxHealth? curHealthClamped/e.maxHealth*100 : 0;
  // Live preview of the currently-built (not-yet-committed) path's damage:
  // a hatched ghost slice at the leading edge of the health bar, so the
  // player can see the projected outcome before tapping Go.
  let dmgPreviewLeftPct = 0, dmgPreviewWidthPct = 0, killHint = null;
  if(e.maxHealth && S.path && S.path.length && S.encounter===e && !S.transitioning){
    const pathPreview = computePathEffects(previewPathIdx());
    const effDmg = Math.max(0, pathPreview.totalDamage - (e.curShield||0));
    const dmgAmt = Math.min(effDmg, curHealthClamped);
    dmgPreviewWidthPct = dmgAmt/e.maxHealth*100;
    dmgPreviewLeftPct = hpPct - dmgPreviewWidthPct;
    // Anticipation tied to real numbers: how this path stacks up against a
    // kill and against the Overkill line (10 past dead, 6 with Bloodthirst).
    const thr = (typeof hasRelic==='function' && hasRelic('hungry_blade')) ? 4 : 9;
    const d = effDmg;
    const hp = e.curHealth;
    if(d > hp + thr)      killHint = {state:'overkill', text:'OVERKILL!'};
    else if(d >= hp && hp > 0) {
      const more = Math.floor(hp + thr) + 1 - d;
      killHint = {state:'kill', text:`Lethal${more<=3?` \u00b7 +${more} for Overkill`:''}`};
    }
    // Nov 27 (Jeremy): not during the guided first turn, whose planned path stops 1 short on purpose (the lid lesson comes next)
    else if(d > 0 && hp - d > 0 && hp - d <= 3 && !(S.guide && S.guide.stage==='t1')) killHint = {state:'close', text:`${Math.ceil(hp-d)} short!`};
  }
  const fx = healthFX(curHealthClamped, e._lastHealth);
  e._lastHealth = curHealthClamped;
  let statuses = '';
  if(e.curDOT) statuses += `<span class="status-chip status-tooltip-target" title="D.O.T. ${e.curDOT}: ${STATUS_DESC.dot}">${iconSpan('dot', e.curDOT)} DOT</span>`;
  if(e.curHOT) statuses += `<span class="status-chip status-tooltip-target" title="H.O.T. ${e.curHOT}: ${STATUS_DESC.hot}">${iconSpan('hot', e.curHOT)} HOT</span>`;
  if(e.curShield) statuses += `<span class="status-chip status-tooltip-target" title="Shield ${e.curShield}: ${STATUS_DESC.shield}">${iconSpan('block', e.curShield)} Shield</span>`;
  // One combined mouseover/long-press tooltip on the health bar itself,
  // listing every status currently affecting this encounter -- so a player
  // can see what Block/D.O.T./H.O.T./etc. actually do without needing a
  // separate hover per status chip.
  const statusTipLines = [];
  if(e.curDOT) statusTipLines.push(`D.O.T. ${e.curDOT}: ${STATUS_DESC.dot}`);
  if(e.curHOT) statusTipLines.push(`H.O.T. ${e.curHOT}: ${STATUS_DESC.hot}`);
  if(e.curShield) statusTipLines.push(`Shield ${e.curShield}: ${STATUS_DESC.shield}`);
  const statusTip = statusTipLines.join('\n');
  // A brand-new room gets a one-shot entrance flourish (see advanceRoute()
  // in logic.js) so stepping into it actually registers, instead of the
  // card just silently having different stats than a moment ago.
  const roomEnterCls = S.newRoomFx ? (S.newRoomFx.boss ? 'room-enter room-enter-boss door-kick' : 'room-enter door-kick') : '';
  if(S.newRoomFx && S.newRoomFx.boss && !PREFS.reducedMotion && /Boss/.test(e.type)) BOSS_DROP_PENDING = true;
  const doorDustHTML = S.newRoomFx ? '<div class="door-dust">'+[0,1,2,3,4,5,6].map(i=>`<i style="--dx:${(i-3)*17}px;--dy:${-10-((i*7)%5)*5}px;--d:${i*28}ms"></i>`).join('')+'</div>' : '';
  const isBoss = e.type==='Boss' || e.type==='Big Boss';
  const art = e.inverse ? ((S.portrait && !S.portrait.placeholder) ? S.portrait.img : null) : ART_WRONG.has(e.name) ? null : MONSTER_ART[e.name]; // the Easter egg wears your own portrait
    // The doorway face-off: your hero on the left, the monster (mirrored to face you) on the
    // right, each with their own health bar underneath. See decorateArch() for the stone frame.
    const tierWord = (e.tier==='elite'||e.tier==='deadly') ? (e.tier==='elite'?'Elite':'Deadly') : '';
    const typeWord = isBoss ? (e.type + '') : [tierWord, e.type!=='Enemy'?e.type:''].filter(Boolean).join(' ');
    const typeTag = typeWord ? `<small class="fo-type${isBoss?' fo-type-inline':''}${e.tier==='deadly'?' fo-type-deadly':''}">${typeWord}</small>` : '';
    const questLine = questSignHTML(e);
    const flipCls = (ENCOUNTER_NO_FLIP.has(e.name) ? '' : 'fo-flip') + (e.inverse ? ' inverse-art' : '');
    const sz = encounterSize(e);
    // a foe wearing an item (only the defeat scene's winner) wraps its picture (ec-wrap takes the footing drop) so the item sits on the body
    const carryOn = !!(art && e.carry && LOOT_ART[e.carry] && !(e.curHealth<=0 && S.resolvingIdx==null));
    const monsterFig = carryOn ? `<span class="ec-wrap" style="--sz:${sz};--drop:${encounterDrop(e)}%;${enemyCarryBoxVars(e, !!flipCls)}">${enemyCarryHTML(e,'back')}<img class="fo-img ${flipCls} enc-art" src="${art}" alt="${e.name}" style="--sz:${sz};--drop:0%"/>${enemyCarryHTML(e)}</span>`
      : art ? `<img class="fo-img ${flipCls} enc-art" src="${art}" alt="${e.name}" style="--sz:${sz};--drop:${encounterDrop(e)}%"/>`
      : `<div class="fo-img ${flipCls} fo-mystery">${mysteryFigureHTML('width:70%; aspect-ratio:1/1;')}</div>`;
    const p = foPlayer || {};
    return `
    <div class="enc-card fo-arch fo-lvl${Math.min(3,(S.floorIdx||0)+1)} ${roomEnterCls}">
      ${hallFxHTML()}
      <svg class="fo-sconce fo-sconce-l" viewBox="0 0 14 32" width="14" height="32" aria-hidden="true"><path d="M5 9.2 Q4.3 18 5.1 30 Q7.2 31.6 9.2 30 Q9.7 19 9 9.2Z" fill="#7a4a22" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/><path d="M1.6 15.4 Q7 13.9 12.4 15.2 Q13 17.6 12.2 19 Q7 20.3 1.8 19 Q1.1 17 1.6 15.4Z" fill="#55555e" stroke="#0c0705" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.2 1.9 Q7 -0.7 12.8 1.7 Q12.2 6.6 9.7 9.7 Q7 10.7 4.4 9.5 Q2 6.6 1.2 1.9Z" fill="#55555e" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/></svg><div class="fo-torch fo-torch-l"></div><svg class="fo-sconce fo-sconce-r" viewBox="0 0 14 32" width="14" height="32" aria-hidden="true"><path d="M5 9.2 Q4.3 18 5.1 30 Q7.2 31.6 9.2 30 Q9.7 19 9 9.2Z" fill="#7a4a22" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/><path d="M1.6 15.4 Q7 13.9 12.4 15.2 Q13 17.6 12.2 19 Q7 20.3 1.8 19 Q1.1 17 1.6 15.4Z" fill="#55555e" stroke="#0c0705" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.2 1.9 Q7 -0.7 12.8 1.7 Q12.2 6.6 9.7 9.7 Q7 10.7 4.4 9.5 Q2 6.6 1.2 1.9Z" fill="#55555e" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/></svg><div class="fo-torch fo-torch-r"></div>
      <div class="fo-hud"></div>
      <!--z1-->${questLine}<!--/z1-->
      <div class="fo-band">
        <!--z2--><div class="fo-side fo-player">
          ${relicStripHTML()}<div class="fo-fig ${p.figCls||''}" title="${S.origin.name} ${S.klass.name}">${p.figHTML||''}</div><div class="fo-floor"></div>
          <div class="fo-hpwrap status-tooltip-target" ${p.tip?`title="${p.tip}"`:''} style="position:relative;"><div class="bar ${p.fxCls||''}">${hpFillHTML('player','hp player',p.hpPct)}${shieldBarHTML(S.playerBlock, S.maxHealth, p.hpPct, 'player')}<span class="bar-num">${S.health}${shieldNumHTML(S.playerBlock)}/${S.maxHealth}</span></div>${p.deltaHTML||''}${tickFloatersHTML('player')}</div>
          <div class="fo-name">${S.charName&&S.charName.trim()?escName(S.charName.trim())+', '+S.origin.name+' '+S.klass.name:S.origin.name+' '+S.klass.name}</div>
          <div class="fo-chips fo-buffs">${hudChips(p.statusHTML)}</div>
        </div><!--/z2-->
        <!--z3--><div class="fo-vs"><span class="fo-vs-txt${(performance.now()-UIFX.vsAt)<3400?' vs-intro':''}" style="animation-delay:-${Math.max(0,Math.round(performance.now()-UIFX.vsAt))}ms">vs</span></div><!--/z3-->
        <!--z4--><div class="fo-side fo-enemy${isBoss?' fo-boss-side':''}">
          ${doorDustHTML}<div class="fo-fig enc-portrait ${bossPhaseCls(e)}${(BOSS_DROP_PENDING&&/Boss/.test(e.type))?'boss-drop-wait ':''}${sz>1.05?'fo-big ':''}${(sz>1.05&&/Boss/.test(e.type))?'fo-bossbig ':''}${(e.curHealth<=0 && S.resolvingIdx==null)?"fo-dead ":""}${fx.cls==='flash-damage'?'dmg-flash':fx.cls==='flash-heal'?'heal-flash':''}" style="--sz:${sz}">${monsterFig}${/heat-cool/.test(bossPhaseCls(e))?'<span class="heat-steam" aria-hidden="true"><i></i><i></i><i></i><i></i></span>':''}</div><div class="fo-floor"></div>
          <div class="fo-hpwrap status-tooltip-target" ${statusTip?`title="${statusTip}"`:''} style="position:relative;">${isBoss ? bossArcBarHTML({hpPct, prevLeft:dmgPreviewLeftPct, prevW:dmgPreviewWidthPct, shieldVal:e.curShield, shieldMax:e.maxHealth, cls:`${fx.cls} ${killHint?'bar-'+killHint.state:''}`, numHTML:`<span class="bar-num">${curHealthClamped.toFixed(0)}${shieldNumHTML(e.curShield)}/${e.maxHealth}</span>`}) : `<div class="bar ${fx.cls} ${killHint?'bar-'+killHint.state:''}">
              ${hpFillHTML('enemy','hp',hpPct)}
              ${dmgPreviewWidthPct>0?`<div class="bar-fill dmg-preview" style="left:${dmgPreviewLeftPct}%; width:${dmgPreviewWidthPct}%;" title="Projected damage from your current path"></div>`:''}
              ${shieldBarHTML(e.curShield, e.maxHealth, hpPct, 'enemy')}<span class="bar-num">${curHealthClamped.toFixed(0)}${shieldNumHTML(e.curShield)}/${e.maxHealth}</span>
            </div>`}${fx.deltaHTML}${tickFloatersHTML('enemy')}<div class="kill-hint fo-hint ${killHint?'kill-hint-'+killHint.state:''}" ${killHint?`data-hint="${killHint.state}"`:''}>${killHint?killHint.text:'&nbsp;'}</div></div>
          <div class="fo-name${e.name.length>34?' fo-name-long':''}" ${e.flavor?`title="${e.flavor.replace(/"/g,'&quot;')}"`:''}>${typeTag}${nbHyphen(e.name)}</div>
          <div class="fo-chips fo-buffs">${hudChips(statuses)}</div>
          <div class="fo-chips fo-next">${nextTurnPlaqueHTML(e)}</div>
          ${foeRulePlaqueHTML(e)}
        </div><!--/z4-->
      </div>
      ${e.flavor?`<div class="fo-flavor">${e.flavor}</div>`:''}
    </div>`;
}

// Tier of the live path total: 0 plain, 1 (8+) glowing, 2 (15+) orange, 3 (25+) red-hot.
// Crossing up a tier plays a sparkle once; the digits roll up to each new total.
let pcfLastTier = 0, pcfLastVal = 0;
function pcfTierFor(v){ return v>=25 ? 3 : v>=15 ? 2 : v>=8 ? 1 : 0; }
function resetPathCounterFx(){ pcfLastTier = 0; pcfLastVal = 0; khLast = ''; }
// Plays a cue only when the kill-hint state changes (render() runs a lot).
let khLast = '';
function killHintFx(){
  const n = document.querySelector('.kill-hint[data-hint]');
  const st = n ? n.dataset.hint : '';
  if(st === khLast) return;
  const prev = khLast; khLast = st;
  if(!st || S.transitioning) return;
  if(st==='close') playTone('closeCall');
  else if(st==='kill' && prev!=='overkill') playTone('tierUp', 1);
  else if(st==='overkill'){ playTone('tierUp', 4); vibrate(20); }
}
function rollPathCounter(){
  const n = document.querySelector('.pcf-num[data-to]');
  if(!n) return;
  const from = parseFloat(n.dataset.from), to = parseFloat(n.dataset.to);
  if(PREFS.reducedMotion || !(from<to)) return;
  const t0 = performance.now(), dur = 180;
  const fmt = v => (to%1 ? v.toFixed(1) : String(Math.round(v)));
  const tick = (now)=>{
    const k = Math.min(1,(now-t0)/dur);
    n.textContent = fmt(from + (to-from)*(1-Math.pow(1-k,3)));
    if(k<1 && n.isConnected) requestAnimationFrame(tick); else if(n.isConnected) n.textContent = fmt(to);
  };
  requestAnimationFrame(tick);
}

function pathCounterHTML(){
  if(!S.path.length){ resetPathCounterFx(); return ''; }
  const preview = computePathEffects(previewPathIdx());
  const val = preview.totalDamage;
  const tier = pcfTierFor(val);
  const fromVal = pcfLastVal;
  if(tier>pcfLastTier && typeof playTone==='function') playTone('tierUp');
  pcfLastTier = tier; pcfLastVal = val;
  // No upper cap anymore -- now that this badge lives outside .tray-wrap's
  // clipped box (see .tray-float-wrap, styles.css), it's free to keep
  // growing and spill out over the tray/card edge as the total climbs,
  // instead of maxing out small and getting visually capped at 44px.
  // Growth tapers (sqrt) past the early numbers so a 30-damage path still
  // reads big without the badge trying to outgrow the whole screen.
  const size = Math.min(46, Math.round(22 + Math.sqrt(Math.max(val,0))*11)); // Nov 11: capped (a 33 used to swallow the tray); the color/glow tiers still escalate
  const big = val>=8;
  const extras = [];
  // Knuckleduster (Dec 7, Jeremy: the beads are the Flurry counter): a bead per plain die; past the first two they score
  if(S.klass && S.klass.flurry && val>0){ const n = flurryPlainCount(S.path), add = Math.max(0, n - FLURRY_FREE);
    if(n){ let b = ''; for(let i=0;i<Math.min(n,10);i++) b += `<i${i>=FLURRY_FREE?' class="on"':''}></i>`; extras.push(`<span class="pcf-beads" title="Flurry: ${n} plain ${n===1?'die':'dice'}${add?', +'+add+' damage on your last hit':' (scores from the third)'}">${b}${add?`<b>+${add}</b>`:''}</span>`); } }
  if(preview.healGain) extras.push(`+${preview.healGain}${iconSpan('heal')}`);
  if(preview.blockGain) extras.push(`+${preview.blockGain}${iconSpan('block')}`);
  if(preview.dotToEncounter) extras.push(`+${preview.dotToEncounter}${iconSpan('dot')}`);
  if(preview.hotToPlayer) extras.push(`+${preview.hotToPlayer}${iconSpan('hot')}`);
  if(preview.selfDot) extras.push(`+${preview.selfDot}${iconSpan('fumble')}`);
  if(preview.nullifyCount) extras.push(iconSpan('nullify'));
  if(preview.freeze) extras.push(foeThawing() ? `<span class="pcf-thawed" title="Thawing: this Freeze does nothing this turn">${iconSpan('freeze')}</span>` : iconSpan('freeze'));
  // Nov 10: a path with no damage but other effects shows just those (a big "0 damage" read as a wasted path)
  for(let k=0;k<extras.length;k++) extras[k] = `<span class="pcf-x">${extras[k]}</span>`; // Nov 11: one element per effect (layout options)
  // Foe rules on the counter (Nov 24): the parity this path has, or the bounty it would collect
  { const st = (typeof foeRuleState==='function') ? foeRuleState() : null;
    if(st && st.rule==='parity'){ const even = S.path.length % 2 === 0, good = even === (st.weak==='even'); extras.push(`<span class="pcf-rule ${good?'good':'bad'}">${even?'Even':'Odd'} &times;${good?'1.25':'0.75'}</span>`); }
    if(st && st.rule==='bounty'){ let live = false; try{ const ctx = questCtxFromEffects(preview); live = (S.encounter.quests||[]).some((q,i)=> !S.encounter.questsDone[i] && questEval(parseQuestSpec(q).cond, ctx).done); }catch(err){}
      if(live) extras.push(`<span class="pcf-rule good">Bounty &times;2</span>`); }
    if(st && st.rule==='mirror' && preview.totalDamage>=2) extras.push(`<span class="pcf-rule bad">Echo +${Math.min(INVERSE_ECHO_CAP, Math.floor(preview.totalDamage/2))} next turn</span>`);
    if(st && st.rule==='zerosum' && preview.blockGain>0) extras.push(`<span class="pcf-rule bad">Heals it +${Math.round(preview.blockGain*2)}</span>`);
    if(st && st.rule==='pythag'){ let d = 0; try{ d = computePathSteps(previewPathIdx()).filter(x=>x.foeDiag).length; }catch(err){} if(d) extras.push(`<span class="pcf-rule good">Diagonal &times;1.5</span>`); }
    // Dec 19 boss rule-breakers
    if(st && /^(loadbearing|herd|brittle|blink|mut)$/.test(st.rule)){ let ss = []; try{ ss = computePathSteps(previewPathIdx()); }catch(err){}
      const bonus = ss.reduce((a,x)=>a+(x.ruleBonus||0),0);
      if(ss.some(x=>x.foeHalf)) extras.push(`<span class="pcf-rule bad">Minions: half</span>`);
      if(bonus>0) extras.push(`<span class="pcf-rule good">Cleared +${bonus}</span>`);
      if(ss.some(x=>x.foeBrittle)) extras.push(`<span class="pcf-rule good">Brittle &times;2</span>`);
      if(st.rule==='mut' && ss.some(x=>x.foeMut)) extras.push(`<span class="pcf-rule good">Mutated &times;1.5</span>`);
      if(st.rule==='blink' && ss.some(x=>x.foeBlink)) extras.push(ss.some(x=>x.foeBlink===1.25) ? `<span class="pcf-rule good">Blink &times;1.25</span>` : `<span class="pcf-rule bad">Blink &times;0.75</span>`); }
    if(st && st.rule==='asymptote'){ let c = false; try{ c = computePathSteps(previewPathIdx()).some(x=>x.foeCapped); }catch(err){} if(c) extras.push(`<span class="pcf-rule bad">Capped at ${ASYMPTOTE_CAP}</span>`); } }
  if(!val && extras.length) return `<div class="path-counter-float pcf-nodmg"><span class="pcf-extra">${extras.join(' ')}</span></div>`;
  return `<div class="path-counter-float ${big?'pcf-big':''} ${tier>=2?'pcf-t'+tier:''}">
      <span class="pcf-main"><span class="pcf-num" data-from="${fromVal}" data-to="${val}" style="font-size:${size}px;">${val%1?val.toFixed(1):val}</span><span class="pcf-lbl">damage</span></span>
      ${extras.length?`<span class="pcf-extra">${extras.join(' ')}</span>`:''}
    </div>`;
}

function tokensRowHTML(){
  const btns = [];
  if(S.nullifyTokens>0) btns.push(`<button id="use-nullify-token" class="token-coin tc-nullify" title="Use a Nullify token">${iconSpan('nullify')}<small>Nullify</small><span class="token-count">${S.nullifyTokens}</span></button>`);
  if(S.freezeTokens>0){ const thaw = foeThawing(), set = !thaw && S.freezeNext; // Dec 22: a second Freeze on the same turn was spent on nothing
    btns.push(`<button id="use-freeze-token" class="token-coin tc-freeze${(thaw||set)?' thawing':''}" ${(thaw||set)?'disabled ':''}title="${thaw?'Thawing: it was frozen last turn, so a Freeze won\'t work now':set?'Already set: it will skip its next action':'Use a Freeze token'}">${iconSpan('freeze')}<small>${set?'Frozen':'Freeze'}</small><span class="token-count">${S.freezeTokens}</span></button>`); }
  if((S.swapTokens||0)>0) btns.push(`<button id="use-swap-token" class="token-coin tc-swap" title="Use a Swap token">${iconSpan('swap')}<small>Swap</small><span class="token-count">${S.swapTokens}</span></button>`);
  if((S.rerollTokens||0)>0) btns.push(`<button id="use-reroll-token" class="token-coin tc-reroll" title="Use a Reroll token">${iconSpan('reroll')}<small>Reroll</small><span class="token-count">${S.rerollTokens}</span></button>`);
  if(S.boostTokenCharges>0) btns.push(`<button id="use-boost-token" class="token-coin tc-boost" title="Use a x${S.boostTokenValue} Boost token" ${S.pendingFreeBoost?'disabled':''}>${iconSpan('boost')}<small>Boost x${S.boostTokenValue}</small><span class="token-count">${S.boostTokenCharges}</span></button>`);
  if(!btns.length) return '';
  // Nov 27 (app-like audit): the tokens are coins spilled out of the pouch; each coin is still the same button (same id)
  return `<div class="token-pouch"><div class="token-coins">${btns.join('')}</div><p class="hint">Tap a token to use it.</p></div>`;
}

function openTokensModal(){
  const overlay = openInfoModal(tokensRowHTML() ? 'Use a Token' : 'Items', tokensRowHTML() || emptyPouchHTML('#5b6f7c', 'Nothing to use yet', 'Quests and shrines pay out Swap and Reroll tokens. They show up here.'));
  const nullifyBtn = overlay.querySelector('#use-nullify-token');
  if(nullifyBtn) nullifyBtn.onclick = ()=>{
    if(S.transitioning || !S.encounter || S.nullifyTokens<=0) return;
    S.nullifyTokens--;
    applyNullify();
    closeModal(overlay, render);
  };
  const freezeBtn = overlay.querySelector('#use-freeze-token');
  if(freezeBtn) freezeBtn.onclick = ()=>{
    if(S.transitioning || !S.encounter || S.freezeTokens<=0 || S.freezeNext || foeThawing()) return;
    S.freezeTokens--;
    S.freezeNext = true;
    logMsg('sys', 'Freeze token used: the enemy skips its next action.');
    closeModal(overlay, render);
  };
  const swapBtn = overlay.querySelector('#use-swap-token');
  if(swapBtn) swapBtn.onclick = ()=>{
    if(S.transitioning || !S.encounter || !(S.swapTokens>0)) return;
    armTrayAct('swap', null, true);
    closeModal(overlay, render);
  };
  const rerollBtn = overlay.querySelector('#use-reroll-token');
  if(rerollBtn) rerollBtn.onclick = ()=>{
    if(S.transitioning || !S.encounter || !(S.rerollTokens>0)) return;
    armTrayAct('reroll', null, true);
    closeModal(overlay, render);
  };
  const boostBtn = overlay.querySelector('#use-boost-token');
  if(boostBtn) boostBtn.onclick = ()=>{
    if(S.transitioning || !S.encounter || S.boostTokenCharges<=0 || S.pendingFreeBoost) return;
    S.boostTokenCharges--;
    S.pendingFreeBoost = S.boostTokenValue;
    logMsg('sys', `Boost token armed: your next path action gets x${S.boostTokenValue}.`);
    closeModal(overlay, render);
  };
}

// Boss phase looks (Dec 6, Jeremy + Kat): a Big Boss in phase 2 gets a dark red rim of light that throbs slowly; the
// Heating Elemental (no rules phase 2) cools below half health: it darkens and steams. The moment either starts it
// gets a jolt and a sound (bossPhaseFx); after a reload it just shows the look.
function bossPhaseCls(e){
  if(!e || !/Boss/.test(e.type||'') || !(e.curHealth>0)) return '';
  return (e.phase===2 ? 'boss-p2 ' : '') + (e.name==='Heating Elemental' && e.curHealth <= e.maxHealth/2 ? 'heat-cool ' : '');
}
const BOSS_PHASE_SEEN = new WeakMap();
function bossPhaseFx(){
  const e = S && S.encounter; if(!e || !/Boss/.test(e.type||'')) return;
  const st = bossPhaseCls(e), prev = BOSS_PHASE_SEEN.get(e); BOSS_PHASE_SEEN.set(e, st);
  if(prev===undefined || prev===st) return; // first sight of this fight (or a resumed save): no fanfare
  const fig = document.querySelector('.fo-enemy .fo-fig.enc-portrait') || document.querySelector('.fo-fig.enc-portrait');
  const reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
  const newly = c=> st.includes(c) && !prev.includes(c);
  if(newly('heat-cool')){ if(typeof playTone==='function') playTone('sizzle');
    if(fig && !reduced){ fig.animate([{ transform:'translateX(0)' },{ transform:'translateX(-3px)' },{ transform:'translateX(3px)' },{ transform:'translateX(-2px)' },{ transform:'translateX(2px)' },{ transform:'translateX(0)' }], { duration:420, easing:'linear' });
      const puff = el('<span class="heat-puff" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'); fig.appendChild(puff); setTimeout(()=>puff.remove(), 1700); } }
  if(newly('boss-p2')){ if(typeof playTone==='function') playTone('bossPhase');
    if(fig && !reduced) fig.animate([{ transform:'scale(1)', filter:'brightness(1)' },{ transform:'scale(1.12)', filter:'brightness(1.8) saturate(1.4)', offset:.25 },{ transform:'scale(.97)', filter:'brightness(.9)', offset:.6 },{ transform:'scale(1)', filter:'brightness(1)' }], { duration:900, easing:'cubic-bezier(.3,1.3,.5,1)' }); }
}

function renderGame(){
  const e = S.encounter;
  const hpPct = S.health/S.maxHealth*100;
  const canExtend = anyMoveAvailable();
  const resolveDisabled = S.path.length===0 && canExtend;
  const emphasizeResolve = !resolveDisabled && !canExtend;
  const playerFx = healthFX(S.health, S._lastPlayerHealth);
  if(playerFx.cls==='flash-damage') vibrate(40);
  S._lastPlayerHealth = S.health;
  const totalTokens = S.nullifyTokens + S.freezeTokens + S.boostTokenCharges + (S.swapTokens||0) + (S.rerollTokens||0);
  // One combined mouseover/long-press tooltip on the health bar, listing
  // every status currently affecting the player -- same idea as the
  // encounter card's health-bar tooltip.
  const playerStatusTipLines = [];
  if(S.playerDOT) playerStatusTipLines.push(`D.O.T. ${S.playerDOT}: ${STATUS_DESC.dot}`);
  if(S.playerHOT) playerStatusTipLines.push(`H.O.T. ${S.playerHOT}: ${STATUS_DESC.hot}`);
  if(S.playerBlock) playerStatusTipLines.push(`Block ${S.playerBlock}: ${STATUS_DESC.block}`);
  const minionCount = (S.tray||[]).filter(c=>c.minion).length; // the minions are on YOUR tray, so the debuff lives under you
  if(minionCount) playerStatusTipLines.push(`Minions ${minionCount}: ${STATUS_DESC.minions}`);
  if(S.pendingFreeBoost) playerStatusTipLines.push(`Boost x${S.pendingFreeBoost} armed: ${STATUS_DESC.boost}`);
  const playerStatusTip = playerStatusTipLines.join('\n');
  { const portrait = S.portrait || { img: GNOME_PORTRAITS[0], placeholder:true };
    foPlayer = { statusHTML:`${S.playerDOT?`<span class="status-chip status-tooltip-target" title="D.O.T. ${S.playerDOT}: ${STATUS_DESC.dot}">${iconSpan('dot', S.playerDOT)} DOT</span>`:''}        ${S.playerHOT?`<span class="status-chip status-tooltip-target" title="H.O.T. ${S.playerHOT}: ${STATUS_DESC.hot}">${iconSpan('hot', S.playerHOT)} HOT</span>`:''}        ${S.playerBlock?`<span class="status-chip status-tooltip-target" title="Block ${S.playerBlock}: ${STATUS_DESC.block}">${iconSpan('block', S.playerBlock)} Block</span>`:''}        ${minionCount?`<span class="status-chip status-tooltip-target" title="Minions ${minionCount}: ${STATUS_DESC.minions}"><span class="chip-minion" aria-hidden="true"><i></i><i></i></span><b class="chip-n">${minionCount}</b></span>`:''}${S.pendingFreeBoost?`<span class="status-chip status-tooltip-target" style="background:var(--gold);color:#241c10;" title="Boost x${S.pendingFreeBoost} armed: ${STATUS_DESC.boost}">${iconSpan('boost')} Boost x${S.pendingFreeBoost} armed</span>`:''}`, fxCls:playerFx.cls, deltaHTML:playerFx.deltaHTML, hpPct, tip:playerStatusTip,
      figCls: playerFx.cls==='flash-damage'?'dmg-flash':playerFx.cls==='flash-heal'?'heal-flash':'',
      figHTML: portrait.placeholder ? mysteryFigureHTML('width:60px; height:60px;') : `${heroGearHTML('back')}<img class="fo-img" src="${portrait.img}" alt="${S.origin.name}">${heroGearHTML()}${classPropHTML()}` }; }
  const html = `
    <!--z0--><div class="panel route-float" style="margin-bottom:8px;">
      ${renderRoute()}
    </div><!--/z0-->
    <div class="panel enc-panel-arch" id="enc-panel" style="margin-bottom:8px;">
      <div class="enc-rail-row">
        <div class="enc-card-col">${e?renderEncounterCard(e,'faceoff'):'<p>No active encounter.</p>'}</div>
      </div>
    </div>
    <div class="panel tray-panel">
      <div class="enc-rail-row">
        <div class="enc-card-col">
          <div class="tray-float-wrap">
            <div class="tray-head"><div class="path-strip" id="path-strip"></div></div>
            <div class="tray-wrap tray-wrap-full">
              <div class="tray ${S.newRoomFx?'tray-room-in':''} ${abilityArmed?'ability-armed':''} ${S.trayAct?'trayact-armed':''}" id="tray" style="--class-color:${S.klass.color||'#ffffff'}; --gd:-${Math.round(performance.now()%4600)}ms"></div>
              <!--z8-->${S.needRoll ? chestLidHTML() : ''}<!--/z8-->
              <!--z6-->${chestTrimHTML()}<!--/z6-->
            </div>
            <!--z7-->${S.transitioning ? `<button class="skip-turn-btn" id="skip-transition-btn">Skip</button>` : pathCounterHTML()}<!--/z7-->
          </div>
        </div>
        <!--z5--><div class="util-rail">
          <div class="util-btn primary-accent rail-go ${(resolveDisabled||S.transitioning||S.needRoll)?'disabled':''} ${(resolveDisabled&&!S.transitioning&&!S.needRoll&&!S.path.length)?'go-idle':''} ${(S.needRoll&&!S.transitioning)?'go-flick':''} ${(emphasizeResolve&&!S.needRoll)?'pulse':''}" id="resolve-btn"><span class="go-word">Go</span><span class="go-hint">pick dice</span><span class="go-flick-txt">Flick the lid to open</span></div>
          <div class="util-btn rail-pocket" id="open-backpocket-btn" title="${S.backPocket.length?'Safety net ready: if you fall to 0 Health, your Back Pocket can save you once (it spends every die in it).':'Back Pocket empty: no safety net until a die lands here.'}">${iconSpan('bag')}<span>Pocket</span>${S.backPocket.length?'<span class="badge pocket-heart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2 C 5.5 15.6 2 12.4 2 8.2 C 2 5.1 4.4 2.8 7.3 2.8 C 9.2 2.8 10.9 3.8 12 5.4 C 13.1 3.8 14.8 2.8 16.7 2.8 C 19.6 2.8 22 5.1 22 8.2 C 22 12.4 18.5 15.6 12 21.2 Z" fill="currentColor"/></svg></span>':''}</div>
          <div class="util-btn rail-item ${(totalTokens&&!S.needRoll)?'':'disabled'}" id="open-tokens-btn">${iconSpan('use')}<span>Item</span>${totalTokens?`<span class="badge">${totalTokens}</span>`:''}</div>
          <div class="util-btn danger-accent rail-clear ${(S.transitioning||S.needRoll)?'disabled':''} ${clearConfirmArmed?'pulse':''}" id="clear-path-btn">${iconSpan('fumble')}<span>${clearConfirmArmed?'Sure?':'Clear'}</span></div>
          ${(S.klass.convertTo || S.klass.skill) ? `<div class="util-btn rail-ability ${(S.classAbilityUsed||S.transitioning||S.needRoll)?'disabled':''} ${abilityArmed?'armed':''} ${(S.coachRun && !S.classAbilityUsed && !S.transitioning && !S.needRoll && !abilityArmed && !(S.encounter && S.encounter.type==='Shrine'))?'pulse coach-pulse':''}" id="ability-btn" style="--class-color:${S.klass.color||'#d4af52'}"><span>${S.classAbilityUsed?'Used':(abilityArmed?'Pick a Die':'Skill')}</span></div>`
            : S.klass.debug ? `<div class="util-btn rail-ability ${(!S.encounter||S.transitioning)?'disabled':''}" id="debug-win-btn"><span>Win</span></div>` : ''}
        </div><!--/z5-->
      </div>
    </div>
  `;
  const fastDOM = patchGameDOM(html);
  if(!fastDOM) app.innerHTML = html;
  { const tw = app.querySelector('.tray-wrap'); if(tw){ tw.classList.remove('tray-shake'); if(S.justScrambled && !cubeRollOn()){ void tw.offsetWidth; tw.classList.add('tray-shake'); } } }
  { // during a fast playback redraw only the dice whose markup changed are swapped (bindTrayDice skips bound ones)
    const tray = document.getElementById('tray'), dice = S.tray.map((c,i)=>renderDie(c,i)), keys = dice.map(zoneNorm), prev = renderGame._dice;
    // Dec 21 (hitch hunt): the chest art and roll layers live inside #tray too (data-morph-keep), so counting all children
    // never matched and every in-place redraw rebuilt all 16 dice and the chest art; only the dice are compared now
    const dn = fastDOM ? [...tray.children].filter(n=> !n.hasAttribute('data-morph-keep')) : [];
    if(fastDOM && prev && prev.length===keys.length && dn.length===keys.length){
      keys.forEach((k,i)=>{ if(k!==prev[i]) morphElement(dn[i], dice[i]); }); // Nov 12: changed dice in place
    } else if(fastDOM){
      const keep = [...tray.children].filter(n=> n.hasAttribute('data-morph-keep'));
      tray.innerHTML = dice.join(''); keep.forEach(n=> tray.appendChild(n));
    } else tray.innerHTML = dice.join('');
    renderGame._dice = keys;
  }
  renderGame._minions = S.tray.filter(c=>c.minion).length; renderGame._tok = `${S.swapTokens||0}|${S.rerollTokens||0}`;
  { const c = document.querySelector('#enc-panel .fo-arch'); if(c && syncRoomFloor._hz) c.style.setProperty('--hz', syncRoomFloor._hz+'px'); }
  // placeVs() runs after the path strip is written (below): reading layout here and writing the strip after it
  // forced a second full layout on every path tap (Oct 12)
  if(S.newRoomFx){
    showRoomCallout(S.newRoomFx);
    playTone(S.newRoomFx.boss ? 'bossRoomEnter' : 'roomEnter');
    if(S.newRoomFx.boss) vibrate([30,40,30]);
    if(S.newRoomFx.boss && typeof screenShake==='function') screenShake('big'); // ordinary rooms: the banner and door burst are enough
    // Quest cue: a bright chime plus a one-time glow on the quest paper, so a
    // room with bonus objectives announces them instead of leaving them as small print.
    if(S.encounter && S.encounter.quests && S.encounter.quests.length){
      const qEl = document.querySelector('.fo-quests-float');
      if(qEl && !PREFS.reducedMotion) setTimeout(()=>{ qEl.classList.add('quest-flash'); setTimeout(()=>qEl.classList.remove('quest-flash'), 1550); }, 350);
      setTimeout(()=> playTone('questStart'), 420);
    }
    maybeShowSymbolIntro();
    if(BOSS_DROP_PENDING && !document.getElementById('room-callout')) setTimeout(bossDropIn, 300);
    S.newRoomFx = null; // consumed -- plays once, on the render right after advanceRoute() set it
  } else maybeShowSymbolIntro();
  if(S.justScrambled){
    const settled = cubeRollOn() ? startCubeRoll() : 0; // ms until the last die has settled (3D roll), 0 for the flip
    const strong = document.querySelectorAll('#tray > .glint-strong').length;
    if(strong && !PREFS.reducedMotion) setTimeout(()=> playTone('glint', Math.min(4, strong-1)), settled ? settled - 150 : 520);
    // each loot-die metal that landed on the tray gets its own soft shimmer cue (once per scramble)
    ['gilded','alloy','magic'].forEach((cat,k)=>{ if(document.querySelector('#tray > .die .sheen-'+cat) && !PREFS.reducedMotion) setTimeout(()=> playTone(cat+'Shine'), (settled || 700) + k*140); });
  }
  S.justScrambled = false;
  S.lastComboRipple = null; // consumed -- plays once, on the render right after runPlayerPathSteps() set it
  S.lastMinionClearIdx = null; // consumed -- plays once, on the render right after runPlayerPathSteps() set it
  S.justConvertedIdx = null; // consumed -- plays once, on the render right after useClassAbility() set it
  S.justRerolledIdx = null; S.justSwappedIdx = null; // consumed (Swap/Reroll flourishes, v1.38.0)
  bindTrayDice();
  document.getElementById('clear-path-btn').onclick = ()=>{
    if(S.transitioning) return;
    // A built-up path is a few taps of work -- require a confirming second
    // tap before discarding it, rather than wiping it on one accidental tap.
    // Nothing to lose (empty path) clears immediately, same as before.
    if(S.path.length>0 && !clearConfirmArmed){
      clearConfirmArmed = true;
      clearConfirmTimeout = setTimeout(()=>{ disarmClearConfirm(); render(); }, 2500);
      render();
      return;
    }
    disarmClearConfirm();
    clearPathAll();
    render();
  };
  if(S.needRoll) bindScrambleFlick(document.getElementById('chest-lid'));
  document.getElementById('resolve-btn').onclick = ()=>{
    if(S.needRoll){ askMotionPermission(); scrambleHint(); return; } // Go waits for the chest to open
    // read the live path: path taps redraw with renderPathOnly(), which doesn't rebuild this handler (Oct 12 fix)
    if(S.transitioning || (S.path.length===0 && anyMoveAvailable())) return;
    if(tipsWanted() && showShortPathNudge()) return; // Dec 27: once per fight, a 1-2 die path while a long one is open
    getAudioCtx(); // warm up/unlock audio inside this user gesture; later queued tones (from setTimeout-driven transition steps) then play fine
    chestLockFxAt = performance.now();
    { const lk=document.querySelector('.chest-lock'); if(lk) lk.classList.add('unlock'); }
    endTurnButton();
  };
  attachLongPressTooltips('.next-plaque');
  attachLongPressTooltips('.status-tooltip-target');
  attachLongPressTooltips('.route-tooltip-target');
  { const kb=document.getElementById('open-key-btn'); if(kb) kb.onclick = ()=> openInfoModal('Action Key', keyCardHTML()); }
  document.getElementById('open-backpocket-btn').onclick = ()=> openInfoModal('Back Pocket', backPocketViewHTML());
  document.getElementById('open-tokens-btn').onclick = ()=>{ if(totalTokens>0 && !S.needRoll) openTokensModal(); };
  const abilityBtn = document.getElementById('ability-btn');
  if(abilityBtn) abilityBtn.onclick = ()=>{
    if(S.transitioning || S.classAbilityUsed || S.needRoll) return;
    if(S.klass.skill==='fetch'){ playTone('skillUse'); useClassAbility(-1); return; } // Ranger: Fetch needs no target
    abilityArmed = !abilityArmed; // tap again to back out before picking a die
    playTone(abilityArmed ? 'skillArm' : 'skillDisarm');
    if(abilityArmed) logMsg('sys', `Tap any die in your zone to convert it, even a blank.`);
    renderTrayFast(); // the zone die tap itself is handled in bindTrayDice (Oct 14: no full redraw per tap)
  };
  const debugWinBtn = document.getElementById('debug-win-btn');
  if(debugWinBtn) debugWinBtn.onclick = ()=>{
    if(!S.encounter || S.transitioning) return;
    debugWinEncounter();
  };
  renderPathStrip();
  if(S.transitioning){
    const skipBtn = document.getElementById('skip-transition-btn');
    if(skipBtn) skipBtn.onclick = skipTransition;
  }

  FACEOFF_FIT_DUE = faceoffFitDue('render');
  if(FACEOFF_FIT_DUE) placeVs(); else faceoffReapply('vcrh');
  syncLethalWarning();
  maybeAbilityCoach();
  updatePathTrail();
  rollPathCounter();
  killHintFx();
  attachRelicStrip();
  // Nov 27 (fuzzer: the Victory chest opened behind a Codex the player had open during the last hit): the game's own
  // pop-ups wait while a menu is open (Settings, Codex, Records, an info window) and open when it closes (closeModal)
  if(!document.querySelector('.menu-overlay:not(.modal-closing)')){
    if(S.lootChoice) renderLootModal();
    if(S.shrineChoice) renderShrineChoiceModal();
    if(S.relicChoice) renderRelicChoiceModal();
    if(S.pendingLootDie) renderSwapModal();
  }
}

// Turn playback fast path (Nov 4, speed pass): a turn redraws the screen ~7 times (one per die, then the enemy's
// beats). While a turn plays back, renderGame builds the same markup as always, but instead of replacing the whole
// screen it updates (in place with morphElement since Nov 12) only the regions whose markup changed (the route, the two fighters' sides, the vs mark, the quest
// sign and the button rail; the tray is always redrawn). Everything outside those regions must match the last
// redraw exactly, or it falls back to the full redraw. Animation phase offsets (negative delays from the clock)
// are ignored when comparing. check.js: playback (same screen as the full redraw after every step).
const GAME_ZONES = ['.route-float', '#enc-panel .fo-quests-float', '#enc-panel .fo-player', '#enc-panel .fo-vs', '#enc-panel .fo-enemy', '.util-rail',
  '.tray-wrap > .chest-lock', '.tray-float-wrap > .path-counter-float, .tray-float-wrap > .skip-turn-btn', '.tray-wrap > #chest-lid'];
// Dec 14 (flicker reports from two players on Android phones: "it feels like it is redrawing the whole scene each time"): a
// turn used to rebuild the whole screen ~4 times (the first playback step, the chest lock, the end of the turn and the
// scramble), recreating every picture. Zones 6-8 (the chest lock, the counter/Skip slot, the chest lid) may come and go,
// so each has a place to go back into; and the in-place path now serves every redraw of the same fight, not only playback.
// A zone that is empty in the markup has no element, but its markers (<!--zN--><!--/zN-->, kept in the page by
// innerHTML) say where it goes: an element that appears is put just before its closing marker.
const ZONE_OPTIONAL = { 7:1, 8:1 };
function zoneEndMarker(app, k){ const w = document.createTreeWalker(app, NodeFilter.SHOW_COMMENT); let n; while((n = w.nextNode())) if(n.nodeValue === '/z'+k) return n; return null; }
// The regions are marked in the markup itself (<!--zN-->...<!--/zN-->, N = index in GAME_ZONES), so a playback redraw
// compares plain strings and parses only the regions that changed -- never the whole screen.
const ZONE_RE = /<!--z(\d)-->([\s\S]*?)<!--\/z\1-->/g;
const zoneNorm = s=>s.replace(/:\s?-[\d.]+ms/g, ':-0ms'); // negative delays are clock-based animation phases (no leading [\w]+: it crawled over image data)
// the opening tag's class list of the first element matching `re` in the markup (the tray and its wrap sit outside the
// zones, and taps update their classes without a redraw; if the live ones differ, the full redraw puts them right)
const openTagClass = (html, re)=>{ const m = html.match(re); return m ? m[1].trim().split(/\s+/).filter(Boolean).sort().join(' ') : null; };
const liveClass = el=> el ? [...el.classList].sort().join(' ') : null;
// A new room's first frame carries one-off entrance effects (the card's door kick, the tray's slide-in, the door dust) that
// the next frame doesn't; the snapshot leaves them out so that next frame still matches and is redrawn in place (Dec 21)
function newRoomSkel(skel){ return skel.replace(/room-enter(?: room-enter-boss)? door-kick/, '').replace('tray-room-in', '').replace(/<div class="door-dust">[\s\S]*?<\/div>/, ''); }
function patchGameDOM(html){
  const app = document.getElementById('app');
  if((typeof window!=='undefined' && window.DS_NO_FASTPLAY) || !app){ renderGame._snap = null; return false; }
  const strs = GAME_ZONES.map(()=>null), raw = GAME_ZONES.map(()=>null);
  let dup = false;
  const skel = zoneNorm(html.replace(ZONE_RE, (m, k, inner)=>{ if(strs[k]!=null) dup = true; raw[k] = inner; strs[k] = zoneNorm(inner); return '§'+k; }));
  const prev = renderGame._snap;
  renderGame._snap = dup ? null : {skel, strs, trans: !!S.transitioning};
  // Dec 21 (Jeremy: the lid throw sometimes flashed the whole screen): a new room's first frame is always a full rebuild,
  // but it now keeps its snapshot like any other full redraw, so the next one (often the first lid throw) is in place
  if(S.newRoomFx){ if(renderGame._snap) renderGame._snap.skel = newRoomSkel(skel); return false; } // the entrance effects are only on this frame
  if(dup || !prev || prev.skel!==skel || !document.querySelector('#enc-panel .fo-arch')) return false;
  // Dec 21 (Jeremy: the portraits popped in late on new turns): the door-kick dust from the room's first frame is not in
  // later markup; left in place it shifted the foe's picture one slot, so the morph replaced the picture (a fresh decode)
  app.querySelectorAll('#enc-panel .door-dust').forEach(n=> n.remove());
  // taps between redraws (path taps, Swap/Reroll, the Skill) change the tray's classes, the counter, Go, the chest lock and
  // the foe's bar without a redraw: outside playback every zone is brought in line with the markup, and the tray's own
  // classes must already match
  const all = !S.transitioning || !prev.trans; // the first playback step follows taps too
  if(all){
    const tw = app.querySelector('.tray-wrap'), tr = document.getElementById('tray');
    if(tr && !S.newRoomFx) tr.classList.remove('tray-room-in'); // the room's slide-in is over by the next redraw (Dec 21: it forced a full rebuild)
    if(liveClass(tr) !== openTagClass(html, /<div class="(tray [^"]*)" id="tray"/)) return false;
    if(tw && (liveClass(tw)||'').replace(/\s*tray-shake/,'') !== openTagClass(html, /<div class="(tray-wrap [^"]*)">/)) return false;
  }
  const live = GAME_ZONES.map(sel=>{ const l = app.querySelectorAll(sel); return l.length===1 ? l[0] : (l.length ? false : null); });
  const want = strs.map(z=> !!(z && z.trim()));
  const ends = GAME_ZONES.map((_,k)=> ZONE_OPTIONAL[k] && !live[k] && want[k] ? zoneEndMarker(app, k) : null);
  if(!live.every((n,k)=> n!==false && (n || !want[k] || ends[k]))) return false; // a missing zone needs its marker
  const zoneNodes = [];
  strs.forEach((z,k)=>{
    const changed = all || z!==prev.strs[k];
    if(!want[k]){ if(live[k] && changed) live[k].remove(); return; }
    if(!live[k]){ const t = document.createElement('template'); t.innerHTML = raw[k]; ends[k].parentNode.insertBefore(t.content, ends[k]); return; }
    // Nov 12 (one redraw path): a changed region is updated in place (morphElement) instead of swapped whole, so the
    // parts of it that didn't change keep their element and running CSS animations
    if(changed) morphElement(live[k], raw[k]);
    const node = changed ? app.querySelector(GAME_ZONES[k]) : live[k];
    if(node) zoneNodes.push(node);
  });
  // either way, drop script-driven animations a full redraw would have dropped with the old element
  // (e.g. the monster's wind-up pose, which holds its last frame); CSS animations carry on.
  // Dec 21 (speed): one document-wide ask instead of one per region: each ask forced a style pass, up to 200 ms a turn on a slow phone
  try{
    SCRIPT_ANIMS.forEach(a=>{
      const t = a.effect && a.effect.target;
      if(!t || !t.isConnected){ SCRIPT_ANIMS.delete(a); return; }
      if(zoneNodes.some(z=> z.contains(t))){ SCRIPT_ANIMS.delete(a); a.cancel(); return; }
      if(a.playState === 'finished'){ const f = a.effect.getTiming && a.effect.getTiming().fill; if(f !== 'forwards' && f !== 'both') SCRIPT_ANIMS.delete(a); }
    });
  }catch(err){}
  // what script added outside the regions, which a full redraw would have rebuilt away: the hit shake on the card
  { const col = app.querySelector('#enc-panel .enc-card-col'); if(col && col.classList.contains('enc-impact')){ col.classList.remove('enc-impact'); ['--impact-scale','--impact-rot','--impact-dur'].forEach(v=>col.style.removeProperty(v)); if(!col.getAttribute('style')) col.removeAttribute('style'); } }
  renderGame._fast = (renderGame._fast||0) + 1;
  return true;
}
// Tray dice: long-press shows the face, a tap builds the path. Shared by renderGame() and renderPathOnly().
// Nov 27 (Jeremy, iPhone: the gold "next move" rings only showed on the Skill-zone dice): Safari doesn't repaint a die
// whose only change is its class unless something else redraws it (the zone dice twitch, so they did). The rings are
// drawn as a fresh layer over the tray after every tray redraw instead: new elements are always painted.
// Nov 27 (iPhone): after an in-place tray redraw, a die whose class changed (or every die, when the tray's own armed state
// changed) is swapped for a fresh copy of itself: Safari may not repaint an element whose only change is its class, and a
// new element is always painted. bindTrayDice() wires the copies (handlers live on the element, not in the markup).
// Only on Apple's WebKit (every iPhone browser, Mac Safari): elsewhere the kept elements keep their animations in step.
// localStorage dungeonScrambleWebkitTest turns it on for tests.
const WEBKIT_REPAINT = (()=>{ try{ return /Apple/.test(navigator.vendor||'') || !!localStorage.getItem('dungeonScrambleWebkitTest'); }catch(e){ return false; } })();
function refreshChangedDice(tray, before, trayClsBefore){
  if(!WEBKIT_REPAINT) return;
  const all = tray.className !== trayClsBefore;
  [...tray.children].forEach((d, i)=>{
    if(!d.classList.contains('die')) return;
    if(all || before[i] !== d.className){ const c = d.cloneNode(true); d.replaceWith(c); }
  });
}
// Dec 2 (speed: a tap cost ~100 ms of style work on a slow phone): the dice never move between path taps, so their boxes are
// measured once per tray element (a full redraw makes a new #tray; a resize clears it) and each tap only writes the layer.
// Reading offsets right after a redraw forces a full style + layout pass, and the old code did it twice a tap.
let reachGeo = null;
window.addEventListener('resize', ()=>{ reachGeo = null; });
function reachBoxes(tray){
  if(reachGeo && reachGeo.tray === tray && reachGeo.n === tray.children.length) return reachGeo.boxes;
  const ox = tray.offsetLeft + tray.clientLeft, oy = tray.offsetTop + tray.clientTop; // the tray's content box inside the wrap
  const boxes = {};
  tray.querySelectorAll(':scope > .die').forEach(d=>{ boxes[d.dataset.idx] = [ox + d.offsetLeft, oy + d.offsetTop, d.offsetWidth, d.offsetHeight]; });
  if(!tray.offsetWidth) return boxes; // not laid out yet: measure again next time
  reachGeo = { tray, n: tray.children.length, boxes };
  return boxes;
}
function syncReachLayer(){
  const tray = document.getElementById('tray'); if(!tray) return;
  const wrap = tray.parentElement; if(!wrap) return;
  const dice = [...tray.querySelectorAll(':scope > .die.reach, :scope > .die.dim-l')];
  const old = wrap.querySelector(':scope > .reach-layer');
  // Dec 21 (Jeremy: "an indication of what fetch will do in a turn"): the dice Pointer will bring once the path ends get a
  // dashed ring and their order (1, 2), from the same petFetchSteps the turn uses, so the marks are exactly what happens
  let fetch = [];
  try{ if(typeof S!=='undefined' && S && S.path && S.path.length && S.klass && (S.klass.pet || S.fetchArmed) && !S._resolvingPath) fetch = petFetchSteps(S.path); }catch(e){ fetch = []; }
  if(!dice.length && !fetch.length){ if(old) old.remove(); return; }
  // Nov 27 (Jeremy: "fix the dimming too"): the dice the path can't reach are darkened by this layer as well (.dim-l turns
  // their own CSS dim off, so Chrome doesn't darken them twice)
  const boxes = reachBoxes(tray);
  const html = dice.map(d=>{ const b = boxes[d.dataset.idx]; if(!b) return ''; const cls = d.classList.contains('reach') ? 'reach-ring' : 'reach-dim';
    return `<i class="${cls}" style="left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px"></i>`; }).join('')
    + fetch.map((i,k)=>{ const b = boxes[i]; if(!b) return ''; return `<i class="fetch-mark" style="left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px"><b>${k+1}</b></i>`; }).join('');
  if(old && old._html === html) return; // nothing changed (the second call of a frame)
  if(old) old.remove();
  // before the chest art, where a full redraw puts it (the chest art is kept by in-place redraws since Dec 21; same paint order)
  const t = document.createElement('template'); t.innerHTML = `<div class="reach-layer" data-morph-keep aria-hidden="true">${html}</div>`;
  const layer = t.content.firstElementChild; layer._html = html;
  wrap.insertBefore(layer, wrap.querySelector(':scope > .chest-art'));
}
// A die as a real cube in the Codex (Dec 4, Jeremy: "the push to hold should still just show info of the shown face...
// perhaps the 3d die could be in the codex"). A die's Codex page shows its six faces on a cube that turns slowly; drag it
// to spin it yourself. Built from the same face tiles as the loot tumble (.tumble-cube / .tc-face).
function cubeFaceHTML(f, cat){ return f.type==='blank' ? `<div class="mini-face mf-${cat} mf-cube-blank"></div>` : // a blank side is the die's own colour, dulled (Dec 4)
 `<div class="mini-face mf-${cat}">${iconSpan(f.type, f.value)}<small>${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}</small></div>`; }
const DIE_SIDE_COLOR = { attack:'#7d151b', maneuver:'#a88c45', origin:'#24482e', alloy:'#5b636a', gilded:'#8a6516', magic:'#563383' }; // a die's side in shade (bevel, cube cores)
// One die as a CSS 3D cube: six faces (blanks dulled) around an outline-black core, so rounded corners never show
// through. The Codex, camp Train and the Pocket save use it; the loot tumble builds its own (it has a picture side).
function dieCubeHTML(faces, cat, size, cls){
  const half = size/2, rot = ['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
  const core = Math.round(size*0.94), ch = core/2, off = (size-core)/2;
  return `<div class="tumble-cube ${cls||''}" style="width:${size}px;height:${size}px;perspective:${size*4}px;--cs:${size}px;"><div class="tc-spin" style="transform:translateZ(${-half}px)">${rot.map(t=>`<div class="tc-core" style="left:${off}px;top:${off}px;width:${core}px;height:${core}px;background:#0c0705;transform:${t} translateZ(${ch}px)"></div>`).join('')}${rot.map((t,k)=>`<div class="tc-face" style="transform:${t} translateZ(${half}px)">${cubeFaceHTML(faces[k] || {type:'blank'}, cat)}</div>`).join('')}</div></div>`;
}
function more3dOn(){ try{ if(/[?&]dice3d=0/.test(location.search) || localStorage.getItem('dungeonScrambleDice3d')==='0') return false; if(typeof navigator!=='undefined' && navigator.webdriver) return /[?&]dice3d=1/.test(location.search) || localStorage.getItem('dungeonScrambleDice3d')==='1'; return true; }catch(e){ return true; } } // camp Train and the Pocket save as cubes: on for everyone since 1.42.187 (Jeremy, Dec 5); tests opt in
// Camp Train as cubes (Dec 5, on since 1.42.187): the three dice rise from their tiles as cubes, spin in toward the new die's tile and knock
// together, and the upgraded die pops out there as a new cube that turns to face you and settles into its tile.
function trainCubes(cat, level, run){
  const name = basic(cat,level).name, newDie = basic(cat, level+1);
  const tiles = [...document.querySelectorAll('.camp-die-tile')].filter(t=>(t.title||'').startsWith(name)).slice(0,3);
  const from = tiles.map(t=> t.getBoundingClientRect());
  run();
  const target = document.querySelector('.camp-die-tile.fuse-flash');
  const tr = target ? target.getBoundingClientRect() : { left:innerWidth/2-28, top:innerHeight/2-28, width:56, height:56 };
  // Dec 5 (Jeremy: too small): big cubes (the Codex cube's size) that meet above the camp; only the finished die shrinks
  // down into its small tile at the end
  const size = 96, half = size/2, mx = innerWidth/2 - half, my = Math.max(80, Math.min(innerHeight*0.42, tr.top - size - 30)) - half + 40;
  const tile = Math.max(30, tr.width), endX = tr.left + tr.width/2 - half, endY = tr.top + tr.height/2 - half, endS = tile/size;
  const stage = el('<div class="tumble-stage" aria-hidden="true"></div>'); document.body.appendChild(stage);
  if(target) target.style.opacity = '0';
  (from.length ? from : [tr,tr,tr]).forEach((r,k)=>{
    const c = el(dieCubeHTML(basic(cat,level).faces, cat, size)); stage.appendChild(c);
    const sp = c.querySelector('.tc-spin'), x0 = r.left + r.width/2 - half, y0 = r.top + r.height/2 - half, s0 = Math.max(30, r.width)/size;
    const ang = (k-1) * 2.1, ox = Math.sin(ang)*size*0.95, oy = -Math.cos(ang)*size*0.55; // three spots in a ring around the meeting point
    c.animate([
      { transform:`translate(${x0}px,${y0}px) scale(${s0})`, opacity:1 },
      { transform:`translate(${mx+ox}px,${my+oy}px) scale(1)`, opacity:1, offset:.55 },
      { transform:`translate(${mx+ox*0.35}px,${my+oy*0.35}px) scale(1)`, opacity:1, offset:.85 },
      { transform:`translate(${mx}px,${my}px) scale(.7)`, opacity:0 },
    ], { duration:1100, delay:k*80, easing:'cubic-bezier(.45,0,.3,1)', fill:'both' });
    sp.animate([{ transform:`translateZ(${-half}px) rotateX(-10deg) rotateY(10deg)` }, { transform:`translateZ(${-half}px) rotateX(${-220-k*40}deg) rotateY(${200+k*90}deg)` }], { duration:1100, delay:k*80, easing:'cubic-bezier(.3,0,.4,1)', fill:'both' });
  });
  setTimeout(()=>{ if(typeof playTone==='function') playTone('equip'); }, 1080);
  const nc = el(dieCubeHTML(newDie.faces, cat, size)); stage.appendChild(nc);
  const nsp = nc.querySelector('.tc-spin');
  nc.animate([
    { transform:`translate(${mx}px,${my}px) scale(.3)`, opacity:0 },
    { transform:`translate(${mx}px,${my-24}px) scale(1.25)`, opacity:1, offset:.22 },
    { transform:`translate(${mx}px,${my}px) scale(1)`, opacity:1, offset:.4 },
    { transform:`translate(${mx}px,${my}px) scale(1)`, opacity:1, offset:.62 },
    { transform:`translate(${endX}px,${endY}px) scale(${endS})`, opacity:1 },
  ], { duration:1500, delay:1100, easing:'cubic-bezier(.3,.8,.3,1)', fill:'both' });
  nsp.animate([{ transform:`translateZ(${-half}px) rotateX(-160deg) rotateY(-250deg)` }, { transform:`translateZ(${-half}px) rotateX(-16deg) rotateY(24deg)`, offset:.4 }, { transform:`translateZ(${-half}px) rotateX(-16deg) rotateY(24deg)`, offset:.62 }, { transform:`translateZ(${-half}px) rotateX(0deg) rotateY(0deg)` }], { duration:1500, delay:1100, easing:'cubic-bezier(.2,.8,.3,1)', fill:'both' });
  setTimeout(()=>{ if(target){ target.style.transition = 'opacity .16s'; target.style.opacity = '1'; } nc.animate([{opacity:1},{opacity:0}], {duration:160, fill:'forwards'}); }, 2600);
  setTimeout(()=>{ stage.remove(); if(target){ target.style.transition = ''; target.style.opacity = ''; } }, 2850);
}
// Pocket save as a cube (Dec 5, on since 1.42.187): the saving die rolls in across the room floor as a cube, a quarter turn at a time,
// lands on the face that saved you, and the Saved! card follows.
function pocketSaveCube(saver, base, then){
  const all = [...BASIC_DICE, ...ALLOY, ...GILDED, ...MAGIC, ...ORIGINS.map(o=>({name:o.die, faces:o.faces, cat:'origin'}))];
  const d = saver && all.find(x=> x.name===saver.name);
  if(!d || !saver.face){ then(); return; }
  const cat = saver.cat || d.cat || 'attack', fi = Math.max(0, d.faces.findIndex(f=> f.type===saver.face.type && (f.value||0)===(saver.face.value||0)));
  const faces = [d.faces[fi], ...d.faces.filter((f,k)=> k!==fi)];
  const r = base.getBoundingClientRect(), size = 72, half = size/2;
  const stage = el('<div class="tumble-stage" aria-hidden="true"></div>'); document.body.appendChild(stage);
  const c = el(dieCubeHTML(faces, cat, size)); stage.appendChild(c);
  const y = r.top + r.height*0.62 - half, x0 = r.left - size, x1 = r.left + r.width/2 - half;
  c.animate([{ transform:`translate(${x0}px,${y}px)` }, { transform:`translate(${x1+12}px,${y}px)`, offset:.86 }, { transform:`translate(${x1}px,${y}px)` }], { duration:900, easing:'cubic-bezier(.3,.6,.3,1)', fill:'both' });
  c.querySelector('.tc-spin').animate([{ transform:`translateZ(${-half}px) rotateX(-16deg) rotateY(-430deg)` }, { transform:`translateZ(${-half}px) rotateX(-16deg) rotateY(30deg)`, offset:.86 }, { transform:`translateZ(${-half}px) rotateX(-16deg) rotateY(20deg)` }], { duration:900, easing:'cubic-bezier(.3,.6,.3,1)', fill:'both' });
  [0,1,2,3].forEach(k=> setTimeout(()=>{ if(typeof playTone==='function') playTone('pathTick', k+1); }, 150 + k*170));
  setTimeout(()=>{ then(); c.animate([{ transform:`translate(${x1}px,${y}px) scale(1)`, opacity:1 }, { transform:`translate(${x1}px,${y-30}px) scale(.7)`, opacity:0 }], { duration:220, delay:0, fill:'forwards' }).onfinish = ()=> stage.remove(); }, 1150); // a beat on the face, then it lifts away as the card arrives
}
// Title dice mockups (Dec 5, Jeremy: "let's see some dice on the title"; off unless ?titledice=a|b|c or localStorage
// dungeonScrambleTitleDice). A: the two dice painted beside the logo become live cubes. B: three dice spill in and
// land in front of the heroes. C: a small die on the New Run button. Every cube turns slowly; tap one to roll it.
function titleDiceMode(){ try{ // D is on for everyone since 1.42.188 (Jeremy, Dec 6); ?titledice=0 turns it off; a|b|c are the old mockups; tests opt in
  const m = (location.search.match(/[?&]titledice=([abcd0])/)||[])[1] || localStorage.getItem('dungeonScrambleTitleDice');
  if(m==='0') return null; if(/^[abcd]$/.test(m||'')) return m;
  if(typeof navigator!=='undefined' && navigator.webdriver) return null; return 'd'; }catch(e){ return null; } }
function spinCube(cubeEl, rest){ // idle turn + tap to roll (lands on a random side, at the rest tilt)
  const spin = cubeEl.querySelector('.tc-spin'), half = parseFloat(cubeEl.style.width)/2;
  let rx = rest[0], ry = rest[1], busy = false, alive = true;
  const draw = ()=>{ spin.style.transform = `translateZ(${-half}px) rotateX(${rx}deg) rotateY(${ry}deg)`; };
  draw();
  const reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
  const tick = ()=>{ if(!cubeEl.isConnected){ alive = false; return; } if(!busy && !reduced){ ry += 0.25; draw(); } requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  cubeEl.style.pointerEvents = 'auto'; cubeEl.style.cursor = 'pointer';
  cubeEl.onclick = ev=>{ ev.stopPropagation(); if(busy) return; busy = true; if(typeof playDiceRollSound==='function') playDiceRollSound();
    const fx = rx, fy = ry, tx = rest[0] + 360*(1+Math.floor(Math.random()*2)), ty = ry + 270 + 90*Math.floor(Math.random()*4), t0 = performance.now();
    const step = t=>{ const k = Math.min(1, (t-t0)/650), e = 1 - Math.pow(1-k, 3); rx = fx + (tx-fx)*e; ry = fy + (ty-fy)*e; draw(); if(k<1) requestAnimationFrame(step); else { rx = rest[0]; busy = false; } };
    requestAnimationFrame(step);
    cubeEl.animate([{ translate:'0 0' }, { translate:'0 -14px' }, { translate:'0 0' }], { duration:650, easing:'cubic-bezier(.3,1.4,.5,1)' }); };
}
// D (Dec 5, Jeremy: "a 3d die over the title dice like A, but more exactly overlaid. Then make them twitch slightly, and
// then if clicked spill out like B"; Dec 6: the game's faces, not pips, and a hole left behind): an Attack die and the
// Dwarf origin die, face-on with the painted tilt, so at
// rest they read as the painting; every few seconds one twitches; a tap knocks both out of their sockets and they tumble
// down to land in front of the heroes (tap again to roll). The painted spot left behind shows as an empty socket.
function mountTitleDiceD(layer, W, A){
  const ax = f=> A.left + A.width*f, ay = f=> A.top + A.height*f, k = A.width/860; // the art is 860 px wide
  const sz = Math.round(61*k); // the painted die, outline included
  const reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
  const lead = f=> [...f.filter(x=>x && x.type!=='blank'), ...f.filter(x=>!x || x.type==='blank')]; // a real face on the front, where the painting shows
  const dice = [ { cat:'attack', faces:()=> lead(basic('attack',3).faces), cx:177, cy:278, tilt:-30, land:0.36 }, { cat:'origin', faces:()=> lead((ORIGINS.find(o=>o.id==='dwarf')||ORIGINS[0]).faces), cx:736, cy:290, tilt:27, land:0.62 } ].map(d=>{
    const x = ax(d.cx/860) - W.left, y = ay(d.cy/1021) - W.top;
    const sock = el(`<div class="title-socket" style="left:${x - sz/2 - 1}px;top:${y - sz/2 - 1}px;width:${sz+2}px;height:${sz+2}px;transform:rotate(${d.tilt}deg)"></div>`);
    // Dec 6 (Jeremy: blurry): built at its landed size and shown at half size on the logo, so it is never scaled up
    const c = el(dieCubeHTML(d.faces(), d.cat, sz*2, 'title-cube face-cube')); c.style.left = (x - sz)+'px'; c.style.top = (y - sz)+'px'; c.style.transform = 'scale(.5)';
    layer.appendChild(sock); layer.appendChild(c);
    return Object.assign(d, { c, sock, x, y, spin:c.querySelector('.tc-spin'), rz:d.tilt, rx:0, ry:0, out:false, busy:false });
  });
  const half = sz;
  const draw = d=>{ d.spin.style.transform = `translateZ(${-half}px) rotateZ(${d.rz}deg) rotateX(${d.rx}deg) rotateY(${d.ry}deg)`; };
  dice.forEach(draw);
  // the twitch: a quick little rattle in its socket, one die at a time, every 2-4 s
  const twitch = ()=>{ if(!layer.isConnected) return; const d = dice[Math.floor(Math.random()*dice.length)];
    if(!d.out && !d.busy && !reduced){ const t0 = performance.now(), ax2 = (Math.random()<.5?-1:1);
      const step = t=>{ if(d.out) return; const u = Math.min(1,(t-t0)/420), w = Math.sin(u*Math.PI*3)*(1-u);
        d.rz = d.tilt + 6*ax2*w; draw(d); d.c.style.translate = `0 ${-2*Math.abs(w)}px`; if(u<1) requestAnimationFrame(step); else d.c.style.translate = ''; };
      requestAnimationFrame(step); if(typeof playSound==='function'){} }
    setTimeout(twitch, 1800 + Math.random()*2200); };
  setTimeout(twitch, 900);
  // the spill: both pop out, arc down past the logo and bounce to a stop in front of the heroes, on a random face
  const below = document.querySelector('.title-content'); // the rank line, then New Run
  const landY = (below && !document.body.classList.contains('pc') ? (below.getBoundingClientRect().top - W.raw.top)/W.z : Math.min(ay(0.9), W.height - 6)) - sz*1.1; // PC: the buttons are in the other column // resting just above the New Run button (Dec 6)
  const spill = d=>{ if(d.out) return; if(typeof playDiceRollSound==='function') playDiceRollSound(); // one die per tap (Dec 6, Jeremy)
    const i = dice.indexOf(d); if(d.pad) d.pad.remove(); { d.out = true; d.busy = true; d.c.style.translate = ''; d.c.classList.add('out');
      const big = 1, tx = W.width*d.land - d.x, ty = landY - d.y, dur = 1150, t0 = performance.now();
      const fx = d.rx, fy = d.ry, fz = d.rz, ex = -22 + 360*(2+i), ey = (i?-1:1)*(30 + 90*Math.floor(Math.random()*4)) + 360*(i?-2:2), ez = 0;
      // keyframes along x: steady; y: up a little, fall, two bounces
      const yAt = u=> u<.62 ? (-0.18 + 1.18*Math.pow(u/.62, 2))*ty - Math.sin(Math.min(1,u/.25)*Math.PI/2)*0 : ty - Math.abs(Math.sin((u-.62)/.38*Math.PI*2))*(1-(u-.62)/.38)*ty*0.12;
      const step = t=>{ const u = Math.max(0, Math.min(1, (t-t0)/dur)), e = 1 - Math.pow(1-Math.min(1,u/.62), 2);
        d.rx = fx + (ex-fx)*Math.min(1, e*1.0 + (u>.62? 0:0)); d.ry = fy + (ey-fy)*e; d.rz = fz + (ez-fz)*e;
        if(u>=.62){ d.rx = ex; d.ry = ey; d.rz = ez; }
        const s = .5 + (big-.5)*Math.min(1,u/.62);
        d.c.style.transform = `translate(${tx*Math.min(1,u/.7)}px, ${yAt(u)}px) scale(${s})`; draw(d);
        if(u<1) requestAnimationFrame(step); else { d.busy = false; d.rx = -22; d.ry = ey % 360; d.rz = 0; draw(d); lie(d); } };
      requestAnimationFrame(step); }
  };
  // Dec 21 (Jeremy: "be able to click the dice more"): a tap is never lost. A tap mid-roll rolls again from where the die
  // is; a tap while it is still spilling out rolls it once it lands; the small die in its socket has a bigger tap pad.
  const roll = d=>{ if(!d.out) return spill(d); if(!d.base){ d.queued = true; return; } // still on its way down
    if(typeof playDiceRollSound==='function') playDiceRollSound();
    d.busy = true; const id = d.rollId = (d.rollId||0) + 1;
    const fx = d.rx, fy = d.ry, tx2 = -22 + 360*(1+Math.floor(Math.random()*2)), ty2 = d.ry + 270 + 90*Math.floor(Math.random()*4), t0 = performance.now();
    const step = t=>{ if(d.rollId!==id) return; const u = Math.min(1,(t-t0)/650), e = 1 - Math.pow(1-u,3); d.rx = fx + (tx2-fx)*e; d.ry = fy + (ty2-fy)*e; draw(d);
      d.c.style.transform = d.base + ` translateY(${-16*Math.sin(u*Math.PI)}px)`; if(u<1) requestAnimationFrame(step); else { d.c.style.transform = d.base; d.rx = -22; d.busy = false; draw(d); } };
    requestAnimationFrame(step); };
  const lie = d=>{ // landed: it now behaves like the other title cubes (tap to roll), at a three-quarter view
    d.base = d.c.style.transform;
    const idle = ()=>{ if(!d.c.isConnected) return; if(!d.busy && !reduced){ d.ry += 0.25; draw(d); } requestAnimationFrame(idle); }; requestAnimationFrame(idle); // only once rolled out does it turn slowly (Dec 6)
    if(d.queued){ d.queued = false; roll(d); }
  };
  const tap = d=> ev=>{ ev.stopPropagation(); askMotionPermission(); roll(d); };
  dice.forEach(d=>{ d.c.style.pointerEvents = 'auto'; d.c.style.cursor = 'pointer'; d.c.onclick = tap(d);
    const pad = Math.max(48, sz*1.9); // the socket die is ~28 px on a phone; this pad is the tap target until it spills
    d.pad = el(`<div class="title-dice-pad" style="left:${d.x - pad/2}px;top:${d.y - pad/2}px;width:${pad}px;height:${pad}px"></div>`);
    d.pad.onclick = ev=>{ ev.stopPropagation(); askMotionPermission(); spill(d); d.pad.remove(); }; layer.appendChild(d.pad); });
  // Dec 21 (Jeremy): shaking the phone rolls the dice that are out, with the same three-jolt shake as the fight's tray
  TITLE_SHAKE.roll = ()=>{ if(!layer.isConnected) return false; const out = dice.filter(d=>d.out); out.forEach(roll); return out.length > 0; };
  window.__titleSpill = k=> k==null ? dice.forEach(spill) : spill(dice[k]); // for the mockup's screenshots
}
// The cover picture as drawn, in the art wrap's own units (PC layout and short phones zoom it; PC crops it with
// object-fit cover). W = the wrap, A = the whole picture (860 x 1021 px of art), so art px x maps to A.left + A.width*x/860.
function titleArtGeom(wrap, art){
  const z = wrap.currentCSSZoom || 1, Wr = wrap.getBoundingClientRect(), Ar = art.getBoundingClientRect();
  const W = { left:0, top:0, width:Wr.width/z, height:Wr.height/z, z, raw:Wr };
  const bw = Ar.width/z, bh = Ar.height/z, fit = getComputedStyle(art).objectFit==='cover' ? Math.max(bw/art.naturalWidth, bh/art.naturalHeight) : bw/art.naturalWidth;
  const dw = art.naturalWidth*fit, dh = art.naturalHeight*fit;
  return { W, A:{ left:(Ar.left - Wr.left)/z + (bw - dw)/2, top:(Ar.top - Wr.top)/z + (bh - dh)/2, width:dw, height:dh } };
}
// Title light (Dec 6, Jeremy: "flicker torches or do something with the light"): warm glows that flicker over the four
// torch flames, each with a faint wash on the stone around it; the doorway's light slowly breathes; the wizard's orb
// pulses with a sparkle now and then. Only glows laid over the picture (screen blend), no repainting; CSS animations,
// all stopped by Reduced motion. Off for webdriver unless localStorage dungeonScrambleTitleLight; ?titlelight=0 turns it off.
function titleLightOn(){ try{ if(/[?&]titlelight=0/.test(location.search) || localStorage.getItem('dungeonScrambleTitleLight')==='0') return false;
  if(typeof navigator!=='undefined' && navigator.webdriver) return /[?&]titlelight=1/.test(location.search) || localStorage.getItem('dungeonScrambleTitleLight')==='1'; return true; }catch(e){ return false; } }
const TITLE_LIGHTS = [ // art px: x, y, size (glow diameter), kind
  { x:146, y:42, r:70, k:'torch', d:'1.9s', o:'-.4s' }, { x:196, y:486, r:110, k:'torch', d:'2.3s', o:'-1.1s' },
  { x:336, y:444, r:80, k:'torch', d:'1.7s', o:'-.7s' }, { x:692, y:478, r:75, k:'torch', d:'2.1s', o:'-1.6s' },
  { x:472, y:490, r:360, k:'door', d:'5.2s', o:'0s' }, { x:728, y:598, r:120, k:'orb', d:'2.8s', o:'-.5s' } ];
function mountTitleLight(){
  const wrap = document.querySelector('.title-art-wrap'), art = document.querySelector('.title-cover-art');
  if(!titleLightOn() || !wrap || !art || wrap.querySelector('.title-light')) return;
  if(!art.complete || !art.naturalWidth){ art.addEventListener('load', ()=> mountTitleLight(), { once:true }); return; }
  const { A } = titleArtGeom(wrap, art), k = A.width/860;
  const html = TITLE_LIGHTS.map(L=>{ const size = L.r*k, x = A.left + L.x*k - size/2, y = A.top + L.y*k - size/2;
    return `<div class="tl tl-${L.k}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px;--tl-d:${L.d};--tl-o:${L.o}">${L.k==='orb'?'<i class="tl-spark"></i>':''}</div>`; }).join('');
  wrap.insertBefore(el(`<div class="title-light" aria-hidden="true">${html}</div>`), wrap.querySelector('.title-art-fade'));
}
try{ addEventListener('resize', ()=>{ clearTimeout(mountTitleDice._t); mountTitleDice._t = setTimeout(()=>{ const l = document.querySelector('.title-art-wrap .title-dice'); if(l){ l.remove(); mountTitleDice(); } const g = document.querySelector('.title-art-wrap .title-light'); if(g){ g.remove(); mountTitleLight(); } }, 200); }); }catch(e){}
function mountTitleDice(){
  const mode = titleDiceMode(); const wrap = document.querySelector('.title-art-wrap'), art = document.querySelector('.title-cover-art');
  if(!mode || !wrap || !art || wrap.querySelector('.title-dice')) return;
  if(!art.complete || !art.naturalWidth){ art.addEventListener('load', ()=> mountTitleDice(), { once:true }); return; }
  const { W, A } = titleArtGeom(wrap, art);
  const layer = el('<div class="title-dice" aria-hidden="true"></div>'); wrap.appendChild(layer);
  const put = (faces, cat, size, cx, cy, rest, extra)=>{ const c = el(dieCubeHTML(faces, cat, size, 'title-cube')); c.style.left = (cx - W.left - size/2)+'px'; c.style.top = (cy - W.top - size/2)+'px'; layer.appendChild(c); spinCube(c, rest); return c; };
  if(mode==='d'){ mountTitleDiceD(layer, W, A); return; }
  const ax = f=> A.left + A.width*f, ay = f=> A.top + A.height*f;
  if(mode==='a'){ // over the painted dice beside the logo (their spots in the cover art)
    const sz = Math.round(A.width*0.118);
    put(basic('attack',3).faces, 'attack', sz, ax(0.205), ay(0.272), [-22, 28]);
    const o = ORIGINS.find(o=>o.id==='dwarf') || ORIGINS[0];
    put(o.faces, 'origin', sz, ax(0.853), ay(0.282), [-22, -28]);
  }
  if(mode==='b'){ // a spill in front of the heroes
    const sz = 58, y = ay(0.825), picks = [[basic('attack',3).faces,'attack'], [basic('maneuver',3).faces,'maneuver'], [(GILDED[0]||{}).faces||basic('attack',2).faces,'gilded']];
    picks.forEach(([f,cat],k)=>{ const x = W.left + W.width*(0.3 + k*0.2); const c = put(f, cat, sz, x, y - (k===1?8:0), [-20, [-30,12,34][k]]);
      c.animate([{ transform:`translateY(${-W.height*0.7}px) rotate(${(k-1)*40}deg)`, opacity:0 }, { transform:'translateY(0) rotate(0)', opacity:1, offset:.75 }, { transform:'translateY(-10px)', offset:.87 }, { transform:'translateY(0)' }], { duration:900, delay:200 + k*140, easing:'cubic-bezier(.4,0,.6,1)', fill:'both' }); });
  }
  if(mode==='c'){ // on the New Run button
    const b = document.getElementById('title-newrun-btn'); if(!b) return;
    const r = b.getBoundingClientRect(), sz = 40; b.style.position = 'relative';
    const c = el(dieCubeHTML(basic('attack',3).faces, 'attack', sz, 'title-cube')); c.style.left = '18px'; c.style.top = ((r.height - sz)/2)+'px'; b.appendChild(c); spinCube(c, [-20, 25]);
    c.onclick = null; b.addEventListener('pointerdown', ()=>{ c.querySelector('.tc-spin').animate([{ transform:`translateZ(-20px) rotateX(-20deg) rotateY(0deg)` }, { transform:`translateZ(-20px) rotateX(340deg) rotateY(450deg)` }], { duration:500, easing:'cubic-bezier(.2,.8,.3,1)' }); }, { once:false });
  }
}

function codexCubeHTML(faces, cat, size){
  size = size || 96;
  return `<div class="cx-cube" aria-hidden="true">${dieCubeHTML(faces, cat, size)}</div>`;
}
function mountCodexCubes(root){
  if(!root) return;
  root.querySelectorAll('.cx-cube').forEach(box=>{
    if(box._spun) return; box._spun = true;
    const cube = box.querySelector('.tumble-cube'), spin = box.querySelector('.tc-spin'), half = parseFloat(cube.style.width)/2;
    // Dec 4 (Jeremy: some angles "look like stickers"): it always comes back to a three-quarter view (a front, a side and
    // the top), drags are limited to angles that keep it looking solid, and the perspective is stronger
    cube.style.perspective = (half*2*3.2) + 'px';
    const REST_X = -24, REST_Y = 32;
    let rx = REST_X, ry = REST_Y, drag = null, settle = null, last = 0;
    const reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
    const draw = ()=>{ spin.style.transform = `translateZ(${-half}px) rotateX(${rx}deg) rotateY(${ry}deg)`; };
    const toRest = ()=>{ const ty = Math.round((ry - REST_Y)/90)*90 + REST_Y; settle = { fx:rx, fy:ry, tx: rx > 0 ? -REST_X : REST_X, ty, t0:performance.now() }; }; // tipped up to show the bottom, it rests showing the bottom (Dec 4)
    const tick = t=>{ if(!box.isConnected) return;
      if(settle){ const k = Math.min(1, (t - settle.t0)/320), e = 1 - Math.pow(1-k, 3); rx = settle.fx + (settle.tx - settle.fx)*e; ry = settle.fy + (settle.ty - settle.fy)*e; draw(); if(k>=1){ settle = null; last = t; } }
      else if(!drag && !reduced && t - last > 900){ ry += 0.4; draw(); }
      requestAnimationFrame(tick); };
    draw(); requestAnimationFrame(tick);
    box.onpointerdown = ev=>{ drag = { x:ev.clientX, y:ev.clientY }; settle = null; try{ box.setPointerCapture(ev.pointerId); }catch(e){} ev.preventDefault(); };
    box.onpointermove = ev=>{ if(!drag) return; ry += (ev.clientX - drag.x) * 1.1; rx = Math.max(-58, Math.min(58, rx - (ev.clientY - drag.y) * 0.9)); drag = { x:ev.clientX, y:ev.clientY }; draw(); };
    box.onpointerup = box.onpointercancel = ()=>{ if(!drag) return; drag = null; toRest(); };
  });
}
function bevelOn(){ try{ return !(/[?&]bevel=0/.test(location.search) || localStorage.getItem('dungeonScrambleBevel')==='0'); }catch(e){ return true; } } // Dec 5: on for everyone (Jeremy); ?bevel=0 turns it off
try{ if(typeof document!=='undefined'){ const bv = ()=>{ if(bevelOn()) document.body.classList.add('bevel3d'); }; if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', bv); else bv(); } }catch(e){} // Dec 26: Playables adds the game script after the page has loaded

function bindTrayDice(){
  syncReachLayer(); requestAnimationFrame(syncReachLayer); // now, and again once the frame's layout settles (Nov 27: the fuzzer once caught the rings missing)
  [...document.getElementById('tray').children].forEach(node=>{
    if(node._dsBound) return; node._dsBound = true; // a die kept by a playback redraw already has its handlers
    const idx = parseInt(node.dataset.idx);
    let pressTimer = null;
    let longPressed = false;
    let pressTimerWasActive = false;
    const cancelPress = ()=>{
      if(pressTimer){ clearTimeout(pressTimer); pressTimer = null; }
      // only dismiss a bubble this die itself raised -- a plain pointerleave must not kill other tooltips (e.g. the enemy flavor bubble)
      if(longPressed || pressTimerWasActive) hideFaceTooltip();
      pressTimerWasActive = false;
      // Leave `longPressed` as-is here: pointerup fires just before the
      // synthetic click, and the click handler is what needs to see it was
      // a long-press (to swallow the click) before it gets cleared.
    };
    node.addEventListener('pointerdown', (ev)=>{
      if(S.transitioning) return;
      longPressed = false; pressTimerWasActive = true;
      const rect = node.getBoundingClientRect();
      pressTimer = setTimeout(()=>{
        longPressed = true;
        const cell = S.tray[idx];
        if(cell.minion){
          showFaceTooltip(rect, `<strong>Minion</strong>It clogs this space. Every point of damage you deal clears one, or Leap clean over it.`, 'minion');
          return;
        }
        const f = classFace(cell.forcedFace || currentFace(cell));
        showFaceTooltip(rect, `<strong>${f.type==='blank' ? 'Blank' : LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}</strong>${FACE_DESC[f.type]||''}${cell.forcedFace && cell.forcedFace.printed ? ' <i>Printed: it keeps this face for the whole fight.</i>' : ''}${(typeof petNear==='function' && petNear(idx)) ? ' <i>+1 from Pointer, right beside it.</i>' : (S.klass && S.klass.pet && S.petIdx===idx ? ' <i>Pointer is sitting here.</i>' : '')}`, (f.type==='blank' || !ICON_SVG[f.type]) ? null : f.type);
      }, 420);
    });
    ['pointerup','pointerleave','pointercancel'].forEach(evt=> node.addEventListener(evt, cancelPress));
    node.onclick = ()=> {
      if(S.transitioning) return;
      if(longPressed){ longPressed = false; return; } // long-press consumed this interaction
      if(abilityArmed){ // Skill armed: a zone die converts (and is not added to the path); any other die backs out and taps normally
        abilityArmed = false;
        if((inZone(idx) || S.klass.skill==='print') && !S.classAbilityUsed && !S.path.includes(idx)){ playTone('skillUse'); useClassAbility(idx); return; } // a die already in the path can't be converted (Nov 25)
        playTone('skillDisarm');
      }
      if(node.classList.contains('used') && !node.classList.contains('undoable')) return;
      toggleSelect(idx);
    };
  });
}
function renderPathStrip(){
  { // Path as a rightward-growing stack of overlapping coins, one per move (latest on top).
    // Oct 31: each coin sits in a flex slot that shrinks when the strip runs out of room (CSS, .path-slot), so the coins
    // spread out as far as the path total allows and overlap more as the path grows, with no measuring mid-render
    // (measuring here forced an extra layout on every redraw).
    const ta = S.trayAct;
    if(ta){ document.getElementById('path-strip').innerHTML = `<span class="trayact-hint">${iconSpan(ta.kind)} ${ta.kind==='swap' ? (ta.token ? (ta.first==null ? 'Tap the first die to swap' : 'Tap the second die') : 'Tap a die to trade places') : ta.kind==='print' ? 'Now tap a die in your zone' : 'Tap a die to reroll'}</span>`; } // Dec 27: Print said "reroll"
    else morphHTML(document.getElementById('path-strip'), S.path.map((idx,k)=>{ // coins already laid stay put (Nov 12)
      const f = classFace(getFaceForIdx(idx));
      const tip = `${k+1}. ${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?(' '+f.value):''}`;
      return `<span class="path-slot" style="z-index:${k+1}"><span class="path-coin" title="${tip}">${iconSpan(f.type, f.value)}</span></span>`;
    }).join(''));
  }
}
// Fast update for a plain path tap (Oct 12, performance): only what a path step changes is redrawn -- the dice,
// the path coins, the damage counter, Go, the chest lock and the enemy health bar's preview -- instead of the
// whole screen. Anything unusual falls back to the full render().
// Class-ability coach (Oct 13, Jeremy): the first fight with each class explains its Skill once, in plain words,
// placed high so the tray and its zone stay visible below it. Remembered per class in META.coachSeen.
const ABILITY_COACH = {
  // Nov 25: the five unlockable classes
  medic:'Once every turn, tap <b>Skill</b>, then any die in your dashed zone (the bottom row) to turn it into a Heal (1). <b>Blanks too!</b> And half of any healing past your full health becomes Block, so heal even when you are nearly full.',
  alchemist:'Once every turn, tap <b>Skill</b>, then any die in your dashed zone (the center 2x2) to turn it into a D.O.T. (2). <b>Blanks too!</b> Every D.O.T. face you play is 1 stronger, so poison early: it ticks every turn.',
  engineer:'Once every turn, tap <b>Skill</b>, then <b>any</b> die to copy its face, then a die in your dashed zone (the left column) to print it there. A printed die keeps that face for the <b>whole fight</b>, so build up your column turn by turn.',
  trickster:'Once every turn, tap <b>Skill</b>, then a die in your dashed zone (the four corners), then any other die: they swap places. Pull a strong die into reach of your path, or move a Blank out of the way.',
  ranger:'Meet <b>Pointer</b>! Your dog lands on a die each turn, and the four dice beside it get <b>+1</b>. Every turn Pointer plays <b>Fetch!</b>: after your path, Pointer adds the die it sits on and one <b>+1</b> die beside it (heading toward the end of your path). End your path on a Boost to multiply them.',
  knuckleduster:'Always on: <b>Flurry</b>. Your last damaging die deals <b>+1 for every plain Attack or Maneuver die</b> in your path past the first two (the beads on the counter keep score). Loot dice don\'t count. And <b>Dedication</b>: at camp you can Rest <b>and</b> Train.',
  armsmaster:'Once every turn, tap <b>Skill</b>, then any die in your dashed zone (the right column) to turn it into a Hit (2). <b>Blanks too!</b> A blank in your zone is a free Hit 2 waiting. Use it every turn: it is free damage.',
  guard:'Once every turn, tap <b>Skill</b>, then any die in your dashed zone (the 2x2 square, middle right) to turn it into a Block (1). <b>Blanks too!</b> A blank in your zone becomes a Block. Use it every turn: Block stops damage before it lands.',
  dungeoneer:'Always on: your dashed zone is the left and right edges, and your path can wrap from one edge straight to the other on any row. Each wrap adds +1 damage to your next attacking die. Look for long paths that cross the sides.',
  arcanist:'Always on: your dashed zone is both diagonals. Once your path is on the X, it may step diagonally to another square of the X. And every Boost you play is 1 stronger (x2 becomes x3). Look for paths that run along the X.',
};
function maybeAbilityCoach(){
  if(!S || S.screen!=='game' || !S.encounter || S.encounter.type==='Shrine' || S.transitioning) return;
  if(typeof firstGame==='function' && firstGame() && S.routeStep<=FIRST_BIG_TURN_STEP) return; // Dec 31 (walkthrough): fight 2 is the big turn's; the Skill card waits for the next fight
  if(typeof navigator!=='undefined' && navigator.webdriver) return; // automated tests and the balance bot
  const id = S.klass && S.klass.id; if(!ABILITY_COACH[id]) return;
  if(!META.coachSeen) META.coachSeen = {};
  if(META.coachSeen[id] || document.querySelector('.coach-overlay') || S.lootChoice || S.shrineChoice || S.relicChoice) return;
  // wait for the room banner ("You scramble into...") to be tapped away first
  // Dec 31 (first-game walkthrough): nor over a finished fight's fork doors or Equip window, whose layers took the Got it tap
  if(document.getElementById('room-callout') || document.querySelector('.modal-overlay') || (S.guide && S.guide.stage!=='done') || S.forkChoice || S.pendingLootDie || S.encounter.curHealth<=0){ clearTimeout(maybeAbilityCoach._t); maybeAbilityCoach._t = setTimeout(maybeAbilityCoach, 400); return; } // the guided first fight goes first
  META.coachSeen[id] = Date.now(); saveMeta();
  const overlay = el(`<div class="modal-overlay coach-overlay"><div class="modal coach-card" style="text-align:center; max-width:320px; --class-color:${S.klass.color||'#d4af52'}">
      <h2 style="margin-top:0;">${S.klass.name} Skill</h2>
      <p style="text-align:left;">${ABILITY_COACH[id]}</p>
      <button class="primary" id="coach-ok">Got it</button>
    </div></div>`);
  openModal(overlay);
  const done = ()=> closeModal(overlay);
  overlay.querySelector('#coach-ok').onclick = done;
  overlay.onclick = (ev)=>{ if(ev.target===overlay) done(); };
}

// Lethal warning on your HP bar (Oct 13): a red pulse and a skull tag when the enemy's next turn plus your
// D.O.T. would finish you (playerLethalRisk, logic.js). Absolutely placed, so the card never grows.
function syncLethalWarning(){
  const pw = document.querySelector('#enc-panel .fo-player .fo-hpwrap'); if(!pw) return;
  const L = (!S.transitioning && S.resolvingIdx==null) ? playerLethalRisk() : null;
  pw.classList.toggle('lethal', !!L);
  const old = pw.querySelector('.lethal-tag'); if(old) old.remove();
  if(L){
    const tip = `Lethal: hit ${L.hit}${L.block?` - Block ${L.block}`:''}${L.dot?` + D.O.T. ${L.dot}`:''}${L.hot?` - H.O.T. ${L.hot}`:''} vs your ${L.hp} HP. Block, heal, Freeze, Nullify, or kill it this turn.`;
    pw.insertAdjacentHTML('beforeend', `<span class="lethal-tag" title="${tip}">${MARK_SKULL} Lethal next turn</span>`);
  }
}
// Fast update for Swap/Reroll and class-Skill taps (Oct 14): same idea as renderPathOnly, plus the tray's armed
// classes, the Skill button and the one-shot flip/convert flourishes. Token use, a changed Minion count or anything
// unusual falls back to render().
function renderTrayFast(){
  const tray = document.getElementById('tray');
  if(!S || S.screen!=='game' || !S.encounter || S.transitioning || S.newRoomFx || !tray
     || S.lootChoice || S.shrineChoice || S.relicChoice || S.pendingLootDie
     || (S.trayAct && S.trayAct.token)
     || S.tray.filter(c=>c.minion).length !== renderGame._minions
     || `${S.swapTokens||0}|${S.rerollTokens||0}` !== renderGame._tok) return render();
  hideFaceTooltip();
  const before = [...tray.children].map(d=>d.className), trayCls = tray.className;
  tray.classList.toggle('ability-armed', abilityArmed);
  tray.classList.toggle('trayact-armed', !!S.trayAct);
  // Nov 12 (one redraw path): in place, like path taps. The one-shot flourish classes (just-swapped/rerolled/converted)
  // are in the markup for this redraw only, so they're added fresh to the kept die and their animation plays.
  const dice = S.tray.map((c,i)=>renderDie(c,i)); morphHTML(tray, dice.join('')); renderGame._dice = dice.map(zoneNorm);
  refreshChangedDice(tray, before, trayCls);
  bindTrayDice();
  renderPathStrip();
  const ab = document.getElementById('ability-btn');
  if(ab){
    ab.classList.toggle('disabled', !!(S.classAbilityUsed||S.transitioning));
    ab.classList.toggle('armed', abilityArmed);
    const coach = !!(S.coachRun && !S.classAbilityUsed && !S.transitioning && !S.needRoll && !abilityArmed && !(S.encounter && S.encounter.type==='Shrine')); // no Skill nudge at shrines (Jeremy, Oct 30) or while the lid is on (Oct 31)
    ab.classList.toggle('pulse', coach); ab.classList.toggle('coach-pulse', coach);
    const sp = ab.querySelector('span'); if(sp) sp.textContent = S.classAbilityUsed ? 'Used' : (abilityArmed ? 'Pick a Die' : 'Skill');
  }
  S.justConvertedIdx = null; S.justRerolledIdx = null; S.justSwappedIdx = null; // one-shot flourishes, as in renderGame
  refreshPathBits();
}

function renderPathOnly(){
  const tray = document.getElementById('tray');
  if(!S || S.screen!=='game' || !S.encounter || S.transitioning || S.trayAct || abilityArmed || S.newRoomFx || !tray
     || S.lootChoice || S.shrineChoice || S.relicChoice || S.pendingLootDie) return render();
  const minions = S.tray.filter(c=>c.minion).length;
  if(minions !== renderGame._minions) return render(); // a step uncovered a Minion: the scene's Minion chip changes too
  hideFaceTooltip();
  // Nov 12 (one redraw path): the dice update in place, so a die the tap didn't change keeps its element, handlers and
  // running animations; the playback redraw's per-die cache stays valid (it used to be dropped, forcing a full tray rebuild)
  const before = [...tray.children].map(d=>d.className), trayCls = tray.className;
  const dice = S.tray.map((c,i)=>renderDie(c,i)); morphHTML(tray, dice.join('')); renderGame._dice = dice.map(zoneNorm);
  refreshChangedDice(tray, before, trayCls);
  bindTrayDice();
  renderPathStrip();
  refreshPathBits(); // the counter updates in place and bumps on every tap (Dec 19)
}
// What a path change redraws besides the dice and coins: counter, Go, chest lock, enemy hp-bar preview, lethal tag.
function refreshPathBits(){
  const wrap = document.querySelector('.tray-float-wrap');
  if(wrap){ // Dec 19 (Kat's flashing): an existing counter is updated in place and bumps (transform only, its own layer);
    // only a counter that wasn't there yet is inserted (and pops in). Rebuilding it every tap blinked it out and back in.
    const olds = [...wrap.querySelectorAll('.path-counter-float')], html = pathCounterHTML().trim();
    if(olds.length===1 && html){ const old = olds[0]; morphElement(old, html);
      const now = wrap.querySelector('.path-counter-float');
      if(now===old && !PREFS.reducedMotion && old.animate) old.animate([{transform:'scale(1.14)'},{transform:'scale(1)'}], {duration:170, easing:'ease-out'}); }
    else { olds.forEach(n=>n.remove()); const end = zoneEndMarker(wrap, 7), t = document.createElement('template'); t.innerHTML = html; wrap.insertBefore(t.content, end && end.parentNode===wrap ? end : null); } } // inside its zone's markers (Dec 14)
  const go = document.getElementById('resolve-btn');
  if(go){ const canExtend = anyMoveAvailable(), disabled = S.path.length===0 && canExtend;
    go.classList.toggle('disabled', disabled); go.classList.toggle('go-idle', disabled && !S.transitioning && !S.needRoll); go.classList.toggle('pulse', !disabled && !canExtend); }
  const lock = document.querySelector('.chest-lock');
  if(lock){ let ready = false; try{ if(S.path.length) ready = pcfTierFor(computePathEffects(previewPathIdx()).totalDamage) >= 2; }catch(e){} lock.classList.toggle('ready', ready); }
  // enemy health bar (damage preview + Lethal/Overkill hint): rebuilt from the card markup, only that node swapped
  const old = document.querySelector('#enc-panel .fo-enemy .fo-hpwrap');
  if(old){ const t = document.createElement('div'); t.innerHTML = renderEncounterCard(S.encounter,'faceoff');
    const nw = t.querySelector('.fo-enemy .fo-hpwrap'); if(nw) morphElement(old, nw.outerHTML); // Dec 19: in place (replacing restarted its animations)
    const np = document.querySelector('#enc-panel .fo-next'), nn = t.querySelector('.fo-next'); if(np && nn) morphElement(np, nn.outerHTML); // the plaque counts this path's Block (Dec 22)
    if(faceoffFitDue('tap')) fitFoeRule(); else faceoffReapply('r'); }
  // the quest sign's live count (Nov 4)
  const sign = document.querySelector('#enc-panel .fo-quests-float');
  if(sign){ const h = questSignHTML(S.encounter); if(h && h.trim()) morphElement(sign, h); } // Dec 19: in place (its lights' flicker restarted every tap)
  syncLethalWarning();
  updatePathTrail();
  rollPathCounter();
  killHintFx();
}

function pickPreviewFace(dieFaces){
  const nonBlank = dieFaces.filter(f=>f.type!=='blank');
  if(!nonBlank.length) return {type:'blank'};
  return nonBlank.reduce((best,f)=> (f.value||0) > (best.value||0) ? f : best, nonBlank[0]);
}

// Long-press die-face tooltip. A fixed-position bubble anchored to the
// pressed die's on-screen position, so it never participates in layout
// (no height impact) and works on touch, unlike a native `title` attribute.
let faceTooltipEl = null;
// Oct 31 (Jeremy, T1): a toy bubble with a tail toward what was pressed; dice get their face icon in a little tile.
function showFaceTooltip(anchorRect, text, icon){
  hideFaceTooltip();
  const ic = icon ? `<span class="ft-ic">${icon==='minion' ? '<b>?</b>' : iconSpanSolid(icon)}</span>` : '';
  const bubble = el(`<div class="face-tooltip${icon?' ft-has-ic':''}">${ic}<div class="ft-txt">${text}</div><i class="ft-tail"></i></div>`);
  document.body.appendChild(bubble);
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  let left = anchorRect.left + anchorRect.width/2 - bw/2;
  left = Math.max(6, Math.min(left, window.innerWidth - bw - 6));
  let top = anchorRect.top - bh - 12;
  if(top < 6){ top = anchorRect.bottom + 12; bubble.classList.add('ft-below'); }
  bubble.style.setProperty('--tx', Math.max(16, Math.min(bw-16, anchorRect.left + anchorRect.width/2 - left))+'px');
  bubble.style.left = `${left}px`;
  bubble.style.top = `${top}px`;
  requestAnimationFrame(()=> bubble.classList.add('show'));
  faceTooltipEl = bubble;
}
function hideFaceTooltip(){
  if(faceTooltipEl && faceTooltipEl.parentNode) faceTooltipEl.parentNode.removeChild(faceTooltipEl);
  faceTooltipEl = null;
}

// Long-press support for any small info badge that already carries a
// native `title` (desktop hover already works for free via the browser's
// own tooltip -- this just adds the touch equivalent, reusing the same
// fixed-position bubble as the die-face tooltip). Call after the elements
// matching `selector` exist in the DOM.
// Oct 31 (Jeremy): no more (i) dots. infoDot() leaves a hidden note in a label; the label itself gets a dotted
// underline and tapping it shows the note.
document.addEventListener('click', ev=>{
  let n = ev.target, d = null;
  for(let k=0; n && n.querySelector && k<4; k++, n=n.parentElement){ d = n.querySelector(':scope > .info-tap'); if(d) break; }
  if(!d || (ev.target.closest && ev.target.closest('button, input, a'))) return;
  ev.stopImmediatePropagation();
  showFaceTooltip(n.getBoundingClientRect(), d.dataset.tip);
  clearTimeout(window._infoTapT); window._infoTapT = setTimeout(hideFaceTooltip, 5000);
}, true);
// Tap a status chip or enemy action badge -> a small popup about it (same idea as the relic strip's list).
// Oct 31 (Jeremy, E1): a parchment note pinned next to the chip instead of a full modal: icon and number, when it
// comes, then the plain rule (no flavor line: Jeremy, Oct 31). Any tap closes it.
let actionNoteEl = null;
function closeActionNote(){ if(actionNoteEl){ actionNoteEl.remove(); actionNoteEl = null; } }
document.addEventListener('pointerdown', ev=>{ if(actionNoteEl && !(ev.target.closest && ev.target.closest('.action-note'))) closeActionNote(); }, true);
document.addEventListener('click', ev=>{
  const chip = ev.target && ev.target.closest ? ev.target.closest('.status-chip[title], .next-plaque[title]') : null;
  if(!chip){ if(ev.target.closest && ev.target.closest('.action-note')) closeActionNote(); return; }
  if(actionNoteEl && actionNoteEl._chip === chip){ closeActionNote(); return; }
  closeActionNote(); hideFaceTooltip();
  const t = chip.getAttribute('title') || '';
  const i = t.indexOf(': ');
  let head = i>0 ? t.slice(0,i) : chip.textContent.trim();
  const body = i>0 ? t.slice(i+2) : t;
  let when = '';
  const hm = head.match(/^(.*?)\s*\((heavy turn[^)]*)\)$/i); if(hm){ head = hm[1]; when = hm[2]; }
  if(chip.dataset.when) when = chip.dataset.when; // the plaque: phase, wind-up, turns to the next heavy one
  const num = (head.match(/(\d+)\s*$/)||[])[1];
  const name = num ? head.replace(/\s*\d+\s*$/,'') : head;
  const icon = chip.querySelector('.icon-svg');
  const hot = chip.classList.contains('next-plaque');
  const bodyTxt = body.replace(/(\w)-(\w)/g, '$1\u2011$2'); // Nov 4: never break a line inside "damage-over-time"
  const n = el(`<div class="action-note${hot?'':' an-status'}" role="dialog"><div class="an-h">${icon?`<span class="an-ic">${icon.outerHTML}</span>`:''}<div><div class="an-t${name.length>11?' an-long':''}">${name}${num?`<b>${num}</b>`:''}</div>${when?`<div class="an-w">${when}</div>`:''}</div></div><div class="an-b">${bodyTxt}</div><i class="an-tail"></i></div>`);
  document.body.appendChild(n); n._chip = chip; actionNoteEl = n;
  const r = chip.getBoundingClientRect(), w = n.offsetWidth, h = n.offsetHeight;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width/2 - w/2));
  let top = r.top - h - 16;
  if(top < 8){ top = r.bottom + 16; n.classList.add('an-below'); }
  n.style.left = left+'px'; n.style.top = top+'px';
  n.style.setProperty('--tx', Math.max(20, Math.min(w-20, r.left + r.width/2 - left))+'px');
}, false);
// Poke animations run through the Web Animations API on the individual translate/rotate properties, so they never
// replace the element's own CSS animation (which would replay its entrance when the class came off).
function pokeAnim(el, kind){
  if(!el || !el.animate || (typeof PREFS!=='undefined' && PREFS.reducedMotion)) return;
  const shake = [ {translate:'0 0',rotate:'0deg'}, {translate:'-5px 0',rotate:'-3deg',offset:.15}, {translate:'4px 0',rotate:'2deg',offset:.3}, {translate:'-3px 0',rotate:'-2deg',offset:.45}, {translate:'3px 0',rotate:'1deg',offset:.6}, {translate:'-1px 0',rotate:'0deg',offset:.8}, {translate:'0 0',rotate:'0deg'} ];
  const jerk = [ {translate:'0 0',rotate:'0deg'}, {translate:'5px -2px',rotate:'4deg',offset:.12}, {translate:'-6px 1px',rotate:'-5deg',offset:.26}, {translate:'4px -1px',rotate:'3deg',offset:.42}, {translate:'-3px 0',rotate:'-2deg',offset:.58}, {translate:'2px 0',rotate:'1deg',offset:.75}, {translate:'0 0',rotate:'0deg'} ];
  try{ el.animate(kind==='jerk'?jerk:shake, kind==='jerk' ? {duration:420, easing:'steps(7,end)'} : {duration:450, easing:'ease'}); }catch(e){}
}
// Touch rewards (Nov 26, Jeremy: lots of little things to touch, like the portraits that wiggle, without hurting what the
// screen says): only decoration reacts -- torches, the vines, the class objects, Pointer, the campfire, achievement coins.
// Short (under ~0.7 s), a few small particles and a quiet sound; nothing during turn playback or under a pop-up; Reduced
// motion keeps only the sound. Never on dice, buttons or anything that changes the game.
// Visible Fetch (Dec 6, Jeremy): at Go, Pointer runs from its die to each die it brings, leaving a dashed trail, under a
// "Fetch!" tag (Dec 11: Fetch is automatic, so it only shows when Pointer brings something). Drawn on <body> in screen px, never takes taps.
function fetchShow(steps){
  try{
    const tray = document.getElementById('tray'); if(!tray || !S || S.petIdx==null) return;
    const home = tray.querySelector(`.die[data-idx="${S.petIdx}"]`); if(!home) return;
    const tok = home.querySelector('.pet-token'), r0 = (tok||home).getBoundingClientRect();
    const tag = document.createElement('div'); tag.className = 'fetch-tag' + (steps.length ? '' : ' fetch-none');
    tag.textContent = steps.length ? 'Fetch!' : 'Nothing to fetch';
    tag.style.left = (r0.left + r0.width/2) + 'px'; tag.style.top = (r0.top - 4) + 'px';
    document.body.appendChild(tag); setTimeout(()=> tag.remove(), 1500);
    if(typeof playTone==='function') playTone('bark');
    if(!steps.length){ if(tok && !PREFS.reducedMotion) try{ tok.animate([{transform:'rotate(0)'},{transform:'rotate(-16deg)'},{transform:'rotate(14deg)'},{transform:'rotate(-10deg)'},{transform:'rotate(0)'}], {duration:520, easing:'ease-in-out'}); }catch(e){} return; }
    const pts = [[r0.left + r0.width/2, r0.top + r0.height/2]];
    steps.forEach(i=>{ const d = tray.querySelector(`.die[data-idx="${i}"]`); if(!d) return; const r = d.getBoundingClientRect(); pts.push([r.left + r.width/2, r.top + r.height/2]); });
    if(pts.length < 2 || PREFS.reducedMotion) return;
    let len = 0; for(let k=1;k<pts.length;k++) len += Math.hypot(pts[k][0]-pts[k-1][0], pts[k][1]-pts[k-1][1]);
    const dur = Math.min(900, 260 + len*1.6), P = pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ');
    // a dashed trail, drawn on behind the running dog: the dashes sit under a mask whose solid line grows along the run
    const svg = el(`<svg class="fetch-trail" width="${innerWidth}" height="${innerHeight}" aria-hidden="true"><defs><mask id="fetch-mask" maskUnits="userSpaceOnUse"><polyline points="${P}" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${len.toFixed(1)}"/></mask></defs><polyline class="ft-line" points="${P}" mask="url(#fetch-mask)"/></svg>`);
    document.body.appendChild(svg);
    try{ svg.querySelector('mask polyline').animate([{strokeDashoffset: len}, {strokeDashoffset: 0}], {duration: dur, easing:'ease-in-out', fill:'forwards'}); }catch(e){}
    const dog = document.createElement('div'); dog.className = 'fetch-dog'; dog.innerHTML = PET_TOKEN_SVG; document.body.appendChild(dog);
    let acc = 0; const frames = pts.map((p,k)=>{ if(k) acc += Math.hypot(p[0]-pts[k-1][0], p[1]-pts[k-1][1]); return { transform:`translate(${p[0]}px, ${p[1]}px) translate(-50%,-50%) rotate(${k%2? -8 : 8}deg)`, offset: len ? acc/len : k/(pts.length-1) }; });
    try{ dog.animate(frames, {duration: dur, easing:'ease-in-out', fill:'forwards'}).onfinish = ()=>{ touchSprinkle(pts[pts.length-1][0], pts[pts.length-1][1]-10, ['#ff7a8a','#ffb3bd'], 3, 26, 'heart'); dog.animate([{opacity:1},{opacity:0}], {duration:260, fill:'forwards'}).onfinish = ()=> dog.remove(); }; }catch(e){ dog.remove(); }
    setTimeout(()=>{ try{ svg.animate([{opacity:1},{opacity:0}], {duration:400, fill:'forwards'}).onfinish = ()=> svg.remove(); }catch(e){ svg.remove(); } }, dur + 500);
  }catch(e){}
}
function touchSprinkle(x, y, palette, n, spread, shape){
  if(PREFS.reducedMotion) return;
  for(let i=0;i<(n||5);i++){
    const d = document.createElement('div'); d.className = 'touch-bit' + (shape ? ' tb-'+shape : '');
    d.style.left = x+'px'; d.style.top = y+'px'; d.style.background = shape==='heart' ? 'none' : palette[i % palette.length]; if(shape==='heart') d.style.color = palette[i % palette.length];
    if(shape==='heart') d.textContent = '\u2665';
    document.body.appendChild(d);
    const a = (shape==='leaf' ? Math.PI/2 : -Math.PI/2) + (Math.random()-.5)*(shape==='leaf' ? 1.2 : 1.9), dist = (spread||26)*(0.6+Math.random()*0.6);
    const dx = Math.cos(a)*dist, dy = Math.sin(a)*dist;
    try{ d.animate([{ transform:'translate(-50%,-50%) scale(1) rotate(0deg)', opacity:1 }, { transform:`translate(calc(-50% + ${dx.toFixed(0)}px), calc(-50% + ${dy.toFixed(0)}px)) scale(.4) rotate(${shape==='leaf'?(Math.random()*240-120).toFixed(0):0}deg)`, opacity:0 }],
      { duration: shape==='leaf' ? 900 : 600, easing:'cubic-bezier(.2,.7,.4,1)' }).onfinish = ()=> d.remove(); }catch(e){ d.remove(); }
  }
}
// a soft fire crackle from filtered noise (no game sound means 'fire'; 'fuse' is the camp's dice fusing)
function touchCrackle(){ try{ if(!PREFS.sound) return; const ctx = getAudioCtx(); if(!ctx) return; const t0 = ctx.currentTime;
  for(let i=0;i<4;i++) playNoiseBurst(ctx, t0 + i*0.045 + Math.random()*0.03, 0.035, 0.06, 'bandpass', 1800 + Math.random()*1600, 1.2); }catch(e){} }
function touchWiggle(el, frames, ms){ if(!el || !el.animate || PREFS.reducedMotion) return; try{ el.animate(frames, { duration:ms||500, easing:'ease-out' }); }catch(e){} }
let _touchAt = 0;
function touchReward(ev){
  if(!S || S.transitioning || document.querySelector('.modal-overlay, .coach-overlay')) return false;
  const t = ev.target; if(!t || !t.closest) return false;
  const now = performance.now(); if(now - _touchAt < 180) return false; // no machine-gunning
  const snd = k=>{ try{ playTone(k); }catch(e){} };
  const x = ev.clientX, y = ev.clientY;
  // the class objects (and Pointer)
  const cp = t.closest('.class-prop');
  if(cp){ _touchAt = now; const id = (cp.className.match(/cp-([a-z]+)/)||[])[1];
    if(id==='ranger'){ touchWiggle(cp, [{rotate:'0deg'},{rotate:'-7deg'},{rotate:'6deg'},{rotate:'-4deg'},{rotate:'0deg'}], 520); touchSprinkle(x, y-10, ['#ff7a8a','#ffb3bd'], 3, 30, 'heart'); snd('whistle'); }
    else if(id==='alchemist'){ touchWiggle(cp, [{scale:'1'},{scale:'1.08 .92'},{scale:'.96 1.05'},{scale:'1'}], 420); touchSprinkle(x, y-8, ['#9be36e','#c9f7a8','#7ad04f'], 6, 30); snd('glass'); }
    else if(id==='engineer'){ touchWiggle(cp, [{translate:'0 0'},{translate:'-2px 0'},{translate:'2px 0'},{translate:'-1px 0'},{translate:'0 0'}], 380); touchSprinkle(x, y-12, ['#9fd0ff','#c7902c'], 3, 34); snd('woodKnock'); }
    else if(id==='medic'){ touchWiggle(cp, [{translate:'0 0'},{translate:'0 -7px'},{translate:'0 0'},{translate:'0 -2px'},{translate:'0 0'}], 460); touchSprinkle(x, y-10, ['#d0565a','#f3a3a0'], 3, 28, 'heart'); snd('woodKnock'); }
    else if(id==='knuckleduster'){ touchWiggle(cp, [{translate:'0 0'},{translate:'3px 0'},{translate:'-3px 0'},{translate:'1px 0'},{translate:'0 0'}], 360); touchSprinkle(x, y-10, ['#f2c14e','#5b7a99'], 3, 26); snd('woodKnock'); }
    else if(id==='trickster'){ touchWiggle(cp, [{rotate:'0deg'},{rotate:'-10deg'},{rotate:'8deg'},{rotate:'0deg'}], 480); touchSprinkle(x, y-8, ['#f2c14e','#3d7fd0'], 4, 26); snd('glass'); }
    return true; }
  const dog = t.closest('.camp-dog'); if(dog){ _touchAt = now; petCampDog(dog, x, y); return true; }
  // the campfire at camp: a burst of sparks
  const fire = t.closest('.camp-fire-wrap');
  if(fire){ _touchAt = now; const g = fire.querySelector('.campfire-glow'); touchWiggle(g || fire, [{scale:'1'},{scale:'1.18'},{scale:'1'}], 600); touchSprinkle(x, y-6, ['#ffb347','#ffd76a','#ff7a3a'], 7, 44); touchCrackle(); return true; }
  // achievement coins spin
  const coin = t.closest('.achv-coin'); if(coin){ touchWiggle(coin, [{transform:'rotateY(0deg)'},{transform:'rotateY(360deg)'}], 600); snd('glint'); return false; } // the medal still shows its text
  if(S.screen!=='game' && S.screen!=='shrine') return false;
  const arch = t.closest('.fo-arch'); if(!arch || t.closest('button, .die, .status-chip, .fo-hpwrap, .fo-fig, .fo-quests-float, .foe-rule, .fo-chips')) return false;
  // torches: a tap near one makes it flare
  for(const tor of arch.querySelectorAll('.fo-torch')){ const r = tor.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
    if(Math.hypot(x - cx, y - cy) < 26){ _touchAt = now; touchWiggle(tor, [{scale:'1'},{scale:'1.6'},{scale:'1'}], 520); touchSprinkle(cx, cy - 6, ['#ffb347','#ffd76a','#ff7a3a'], 5, 30); touchCrackle(); return true; } }
  // the vines at the arch's shoulders rustle and drop a leaf
  const ar = arch.getBoundingClientRect(), fx = (x - ar.left) / ar.width, fy = (y - ar.top) / ar.height;
  if(fy < 0.55 && (fx < 0.2 || fx > 0.8)){ const v = arch.querySelector('.fo-vines'); _touchAt = now;
    touchWiggle(v, [{translate:'0 0'},{translate:'2px 1px'},{translate:'-2px 0'},{translate:'1px 0'},{translate:'0 0'}], 520); touchSprinkle(x, y, ['#4a7430','#6f9a46','#8cbf5a'], 2, 40, 'leaf'); return true; } // silent: a rustle needs no sound
  return false;
}
// Poke the portraits: the hero gives a little shake; the enemy shows its flavor text for a few seconds.
document.addEventListener('click', ev=>{
  const hero = ev.target && ev.target.closest ? ev.target.closest('.camp-hero') : null;
  if(hero){ pokeAnim(hero,'shake'); return; }
  // Nov 25 (Dylan's notes): a big foe's art can sit over the Wanted sign, so a tap anywhere inside the sign's outline opens
  // the quest poster, even through the portraits (a tap on the sign itself is its own onclick).
  if(S && S.screen==='game' && ev.target && ev.target.closest && !ev.target.closest('.fo-quests-float, button, .die, .status-chip, .fo-hpwrap, .modal-overlay')){
    const qs = document.querySelector('#enc-panel .fo-quests-float:not(.shrine-boon-float)');
    if(qs){ const r = qs.getBoundingClientRect(); if(ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom){ openQuestPoster(); return; } } }
  if(touchReward(ev)) return; // Nov 26: torches, vines, class objects, campfire, coins
  const fig = ev.target && ev.target.closest ? ev.target.closest('.fo-arch .fo-fig') : null;
  if(!fig || !S || (S.screen!=='game' && S.screen!=='shrine')) return; // shrines too (Jeremy, Oct 16)
  if(fig.closest('.fo-player')){
    pokeAnim(fig,'shake');
  } else if(fig.closest('.fo-enemy')){
    pokeAnim(fig,'jerk');
    if(!(S.encounter && S.encounter.flavor)) return;
    const imgEl = fig.querySelector('.fo-img') || fig;
    const r = imgEl.getBoundingClientRect();
    showFaceTooltip(r, `<em>${S.encounter.flavor}</em>`);
    // sit the bubble directly over the portrait, centered on it
    if(faceTooltipEl){
      faceTooltipEl.classList.add('flavor-bubble');
      const bw = faceTooltipEl.offsetWidth, bh = faceTooltipEl.offsetHeight;
      const card = fig.closest('.fo-arch'); const cr = card ? card.getBoundingClientRect() : {left:0,width:window.innerWidth};
      faceTooltipEl.style.left = Math.max(6, Math.min(window.innerWidth-bw-6, cr.left + cr.width/2 - bw/2))+'px';
      faceTooltipEl.style.top = Math.max(6, r.top + r.height/2 - bh/2 - 55)+'px';
    }
    clearTimeout(window._flavorT); window._flavorT = setTimeout(hideFaceTooltip, 4500);
  }
}, false);
function attachLongPressTooltips(){ /* superseded by the delegated handler below */ }

// Delegated touch tooltips: press-and-hold ANY element carrying a `title`
// (relics, status chips, action badges, face chips, route nodes, path coins,
// key legend...) and the same bubble used on desktop-hover appears. Lives on
// document so it needs no re-attaching after render(). Dice tiles keep their
// own richer handler (data-idx); buttons are skipped. The bubble stays up
// briefly after release so a thumb isn't covering it, and the click that
// follows a long-press is swallowed.
(function(){
  let timer=null, startX=0, startY=0, hideT=null, swallowUntil=0;
  const target = ev=>{
    const n = ev.target && ev.target.closest ? ev.target.closest('[title]') : null;
    if(!n || n.tagName==='BUTTON' || n.closest('[data-idx]') || !n.getAttribute('title')) return null;
    return n;
  };
  document.addEventListener('pointerdown', ev=>{
    clearTimeout(hideT); clearTimeout(timer);
    hideFaceTooltip(); // any new touch dismisses a lingering bubble
    if(ev.pointerType==='mouse') return;
    const n = target(ev); if(!n) return;
    startX=ev.clientX; startY=ev.clientY;
    timer=setTimeout(()=>{
      timer=null;
      const text = n.getAttribute('title'); if(!text) return;
      swallowUntil = Date.now()+700;
      showFaceTooltip(n.getBoundingClientRect(), text);
    }, 420);
  }, true);
  document.addEventListener('pointermove', ev=>{
    if(timer && Math.hypot(ev.clientX-startX, ev.clientY-startY)>10){ clearTimeout(timer); timer=null; }
  }, true);
  ['pointerup','pointercancel'].forEach(t=> document.addEventListener(t, ()=>{
    if(timer){ clearTimeout(timer); timer=null; return; }
    if(faceTooltipEl && Date.now()<swallowUntil){ clearTimeout(hideT); hideT=setTimeout(hideFaceTooltip, 2200); }
  }, true));
  document.addEventListener('click', ev=>{
    if(Date.now()<swallowUntil){ ev.stopPropagation(); ev.preventDefault(); swallowUntil=0; return; }
    hideFaceTooltip();
  }, true);
  // No native copy/paste/image menu on long-press (inputs/textareas keep theirs).
  document.addEventListener('contextmenu', ev=>{
    const t=ev.target; if(t && t.closest && t.closest('input,textarea')) return;
    ev.preventDefault();
  });
})();

// Shared home for every transient overlay -- toast banners, kill callouts,
// and new-room callouts (see showToast/showKillCallout/showRoomCallout
// below) -- anchored just below the enemy's card/panel rather than each
// picking its own spot (toast used to float here already, but kill-callout
// was dead-center on the whole screen and room-callout was pasted directly
// over the dice tray -- three different places for what's really the same
// kind of "here's what just happened" moment). Recomputed on every call
// since the panel's own height changes (statuses, cycle rows, etc.), and
// this stack lives outside the templated app.innerHTML so it survives the
// re-renders that happen between toasts during per-die playback. Falls back
// to the shrine screen's bare .enc-card (no #enc-panel / dice tray there).
function ensureFxStack(){
  let stack = document.getElementById('fx-stack');
  if(!stack){
    stack = el(`<div id="fx-stack"></div>`);
    document.body.appendChild(stack);
  }
  // Pulled up to slightly overlap the bottom edge of the enemy panel
  // (rather than sitting clear below it) so it reads as closer to "right
  // there" in the gap instead of floating further down toward the tray.
  const anchor = document.getElementById('enc-panel') || document.querySelector('.enc-card');
  if(anchor) stack.style.top = `${anchor.getBoundingClientRect().bottom - 14}px`;
  return stack;
}

// ---- Ribbons: the diagonal banners that replaced plain toasts. Combat messages (damage dealt/taken,
// heals, blocks...) slash across the doorway scene, tilted toward whoever they happened to; everything
// else (equips, relics, upgrades) gets its own smaller gold ribbon higher up, so the two never share a slot.
// Both overlay the scene, so they can't change the screen height. ----
function showToast(text, kind){
  // Plain damage/heal numbers are already shown by the floating numbers + health bars; skip the redundant message.
  if(/^Path dealt|hits you for|takes \d+ D\.O\.T\. damage|You take \d+ D\.O\.T\. damage|You recover \d+ from H\.O\.T\.|heals \d+\./i.test(text)) return;
  if(/Back Pocket saves you/i.test(text)) return; // Nov 11: the Saved! card (pocketSaveFx) says it
  if(S && S.screen==='camp' && /^Rested/i.test(text)) return; // Nov 12: the Rest button says "Healed +N" and the strip hid the health bar filling
  // Oct 31 (Jeremy picked A + B after the banner research): the diagonal ribbons were gone before most messages could be
  // read (~238 words a minute) and covered the fighters. Events about something on screen pop as a short chip right there (A);
  // everything else is a short, level headline strip that stays long enough to read and queues (B). Taps pass through
  // both, so a message never swallows a tap meant for the shrine, a die or a button underneath.
  if(sourceChip(text)) return;
  headlineStrip(text, kind);
}
// A: a 1-3 word chip on the thing the event happened to. Returns false when it has no anchor on screen.
function sourceChip(text){
  const arch = document.querySelector('#enc-panel .fo-arch'); if(!arch) return false;
  let m, sel, label, icon = 'ok', place = 'below';
  if((m = text.match(/^Quest complete: (.+)$/))){ sel = '.fo-quests-float'; label = 'Quest done!'; }
  else if(/Leaped clean over a Minion/i.test(text)){ sel = '#enc-panel .fo-enemy .fo-fig'; label = 'Minion cleared!'; place = 'top'; }
  else if((m = text.match(/^Relics grant (\d+) Block/))){ sel = '#enc-panel .fo-player .fo-hpwrap'; label = `+${m[1]} Block`; icon = 'block'; place = 'above'; }
  else if((m = text.match(/mirrors as (\d+) D\.O\.T\. on it/))){ sel = '#enc-panel .fo-enemy .fo-hpwrap'; label = `+${m[1]} D.O.T.`; icon = 'dot'; place = 'above'; }
  else if((m = text.match(/mirrors as (\d+) H\.O\.T\. for you/))){ sel = '#enc-panel .fo-player .fo-hpwrap'; label = `+${m[1]} H.O.T.`; icon = 'hot'; place = 'above'; }
  else return false;
  const anchor = document.querySelector(sel); if(!anchor) return false;
  if(label==='Quest done!'){ const d = questBeat() - performance.now(); setTimeout(()=>placeSourceChip(sel, label, icon, place), Math.max(0, d)); return true; }
  return placeSourceChip(sel, label, icon, place);
}
function placeSourceChip(sel, label, icon, place){
  const anchor = document.querySelector(sel); if(!anchor) return false;
  const r = anchor.getBoundingClientRect();
  const busy = document.querySelectorAll(`.src-chip[data-sel="${sel}"]`).length; // a second chip on the same spot steps aside
  const ic = icon==='ok' ? `<i class="sc-ic sc-ok">${MARK_CHECK}</i>` : `<i class="sc-ic">${iconSpan(icon)}</i>`;
  const chip = el(`<div class="src-chip" data-sel="${sel}" role="status">${ic}<span>${label}</span></div>`);
  document.body.appendChild(chip);
  const w = chip.offsetWidth, h = chip.offsetHeight;
  const x = Math.max(6, Math.min(window.innerWidth - w - 6, r.left + r.width/2 - w/2));
  const y = place==='below' ? r.bottom + 4 + busy*(h+4) : place==='top' ? r.top + 6 + busy*(h+4) : r.top - h - 4 - busy*(h+4);
  chip.style.left = x + 'px'; chip.style.top = Math.max(4, y) + 'px';
  setTimeout(()=>{ chip.classList.add('sc-out'); setTimeout(()=>chip.remove(), 260); }, 1000 + 300*label.split(/\s+/).length);
  return true;
}
// B: short form of each message -- a bold keyword, then the detail.
function headlineParts(text){
  const R = [
    [/^Relic gained: (.+?) — /, m=>['New relic', m[1]]],
    [/^Equipped (.+?)\.?$/, m=>['Equipped', m[1]]],
    [/^Kept (.+) in your Back Pocket/, m=>['To Back Pocket', m[1]]],
    [/^Upgraded 3 .+? into one (.+?)\.?$/, m=>['Upgraded', m[1]]],
    [/^Rested: (.+)$/, m=>['Rested', m[1]]],
    [/Back Pocket saves you! \(\+(\d+) health\)/i, m=>['Saved!', `+${m[1]} Health, Pocket spent`]],
    [/Desperate roll from the Back Pocket saves you! \(\+(\d+) health\)/i, m=>['Saved!', `+${m[1]} Health`]],
    [/Every die in your Back Pocket came up blank/i, ()=>['Back Pocket', 'all blank']],
    [/A die from the Back Pocket comes up blank/i, ()=>['Back Pocket', 'a blank, die lost']],
    [/^(.+?) joins your tray/, m=>['Joins your tray', m[1]]],
    [/^Swapped (.+?) into your Tray/, m=>['Swapped in', m[1]]],
    [/^Union Dues: the shrine takes (\d+) Health/, m=>['Union Dues', `-${m[1]} HP`]],
    [/^— Floor (\d+) —$/, m=>[`Floor ${m[1]}`, '']],
    [/^(.+?) is locked: (.+?)\.?$/, m=>[`${m[1]} locked`, m[2]]],
  ];
  for(const [re, f] of R){ const m = text.match(re); if(m) return f(m); }
  return [text.replace(/[.!]$/, ''), ''];
}
let HEADLINE_Q = [];
// Nov 25 (Jeremy: lock hints stayed around and stacked, so it wasn't clear which applied to which): a lock hint names
// the thing and replaces any lock hint showing or waiting, instead of queueing behind it.
// Nov 27 (app-like audit): with the tapped button's rect, the hint is a paper tag tied to it (a goal, not an error bar)
function showLockHint(name, hint, rect){
  if(rect){
    document.querySelectorAll('.lock-tag').forEach(n=>n.remove());
    const tag = el(`<div class="lock-tag" role="status"><i class="lt-hole"></i><b>${name}</b><span>${String(hint).replace(/\.$/,'')}</span></div>`);
    document.body.appendChild(tag);
    const w = tag.offsetWidth, x = Math.max(6, Math.min(window.innerWidth - w - 6, rect.left + rect.width/2 - w/2));
    tag.style.left = x + 'px'; tag.style.top = (rect.bottom + 8) + 'px'; tag.style.setProperty('--tx', (rect.left + rect.width/2 - x) + 'px');
    const words = (name + ' ' + hint).split(/\s+/).length;
    clearTimeout(showLockHint._t); showLockHint._t = setTimeout(()=>{ tag.classList.add('lt-out'); setTimeout(()=>tag.remove(), 250); }, Math.min(5000, 1400 + 300*words));
    return;
  }
  HEADLINE_Q = HEADLINE_Q.filter(q=> !q.lock);
  const cur = document.getElementById('headline-strip');
  if(cur && cur.dataset.lock){ cur.remove(); }
  HEADLINE_Q.unshift({ text: `${name} is locked: ${hint}`, kind:'bad', lock:true });
  if(!document.getElementById('headline-strip')) nextHeadline();
}
// Back Pocket save (Nov 11): a gold card over the room naming the die that saved you and the face it rolled. It goes
// away on its own (taps pass through), so it never stalls the turn that carries on underneath.
function pocketSaveFx(saver, hp, spent){
  try{
    const base = document.querySelector('#enc-panel .fo-arch') || document.getElementById('app'); if(!base) return;
    const old = document.getElementById('pocket-save'); if(old) old.remove();
    const r = base.getBoundingClientRect(), f = saver && saver.face;
    const face = f ? `<span class="ps-die dietype-${saver.cat||'attack'}">${iconSpan(f.type, f.value)}</span>` : '';
    const showCard = ()=>{
    const card = el(`<div id="pocket-save" class="pocket-save${(typeof PREFS!=='undefined' && PREFS.reducedMotion)?' ps-still':''}" role="status">
        <div class="ps-title">Saved!</div>
        <div class="ps-row">${face}<span>Your Back Pocket's <b>${saver ? saver.name : 'die'}</b> rolled ${f ? `<b>${LABEL[f.type]||f.type}${f.value?' '+f.value:''}</b>` : 'true'}.</span></div>
        <div class="ps-sub">Back to ${hp} Health &middot; ${spent} spare ${spent===1?'die':'dice'} spent</div>
      </div>`);
    card.style.left = (r.left + r.width/2) + 'px'; card.style.top = (r.top + r.height*0.42) + 'px';
    document.body.appendChild(card);
    if(typeof playTone==='function'){ playTone('bell'); setTimeout(()=>playTone('equip'), 180); }
    if(typeof spawnParticleBurstAtEl==='function' && !(typeof PREFS!=='undefined' && PREFS.reducedMotion)) spawnParticleBurstAtEl('#pocket-save', ['#ffd76a','#fff5d6','#7fd1a0']);
    setTimeout(()=>{ card.classList.add('ps-out'); setTimeout(()=>card.remove(), 400); }, 2400);
    };
    if(more3dOn() && !(typeof PREFS!=='undefined' && PREFS.reducedMotion)) pocketSaveCube(saver, base, showCard); else showCard();
  }catch(e){}
}
function headlineStrip(text, kind){
  HEADLINE_Q.push({text, kind});
  if(!document.getElementById('headline-strip')) nextHeadline();
}
function nextHeadline(){
  const item = HEADLINE_Q.shift(); if(!item) return;
  const [key, detail] = headlineParts(item.text);
  const bad = item.kind==='bad' || /blank|not enough|locked|dues/i.test(item.text);
  const tone = bad ? 'bad' : item.kind==='good' ? 'good' : 'gold';
  const base = document.querySelector('#enc-panel .fo-arch') || document.querySelector('.camp-status-card') || document.getElementById('app') || document.body;
  const r = base.getBoundingClientRect();
  const strip = el(`<div id="headline-strip" class="hl-strip hl-${tone}" role="status"><i class="hl-ic">${bad ? '!' : tone==='good' ? MARK_CHECK : MARK_STAR}</i><span><b>${key}</b>${detail ? ` &middot; ${detail}` : ''}</span></div>`);
  strip.style.left = (r.left + 10) + 'px'; strip.style.width = Math.max(200, r.width - 20) + 'px'; strip.style.top = Math.max(4, r.top + 8) + 'px';
  if(item.lock) strip.dataset.lock = '1';
  document.body.appendChild(strip);
  const words = (key + ' ' + detail).trim().split(/\s+/).length;
  let done = false;
  const close = ()=>{ if(done || !strip.isConnected) return; done = true; // a lock hint replaced early is already gone (showLockHint)
  strip.classList.add('hl-out'); setTimeout(()=>{ strip.remove(); nextHeadline(); }, 220); };
  setTimeout(close, Math.min(5000, 1000 + 300*words));
}

// ---- Kill callout: a brief banner for the two kill moments worth
// distinguishing from an ordinary win -- a Boss/Big Boss going down, and an
// Overkill -- so they register as they happen instead of only as a status
// chip on the loot screen afterward. `lines` is an array of {text, cls}
// (cls picks the visual treatment: 'boss' or 'overkill', plus optional
// 'sub' on a second line so it pops in slightly after the first). Lives in
// the shared #fx-stack (see ensureFxStack() above) rather than its own
// dead-center overlay, so it reads as part of the same "what just happened"
// strip as toasts and room callouts. Purely additive on top of whatever
// renders next (the loot modal, typically). ----
const FLOOR_TITLES = ['The Upper Halls','The Gilded Vaults','The Magic Deep'];
function showFloorCard(num, _name){
  const old = document.getElementById('floor-card');
  if(old) old.remove();
  // Oct 31 (Jeremy, F1): a stairway going down through the room's stone arch, lit by two torches, with a carved stone
  // tablet for the floor and a parchment strip for its name (same pieces and paper texture as the new-room door).
  // Oct 31 (Jeremy): simple stairs: four big steps going down, each a light tread over a dark riser, narrowing and
  // darkening toward the black doorway at the top
  const W = 188, H = 234;
  let st = `<rect width="${W}" height="${H}" fill="#0b0704"/>`;
  const rows = [[H-46, H, 0.98], [H-82, H-46, 0.8], [H-110, H-82, 0.63], [H-132, H-110, 0.48]];
  st += `<path d="M${W/2-W/2*0.98} ${H} L${W/2-W/2*0.48} ${H-132} L${W/2+W/2*0.48} ${H-132} L${W/2+W/2*0.98} ${H} Z" fill="#5a5049" stroke="#120b07" stroke-width="3" stroke-linejoin="round"/>`;
  rows.forEach(([top, bot, w], k)=>{
    const hw = W/2*w, mid = top + (bot-top)*0.55, l = 64 - k*12;
    st += `<rect x="${W/2-hw}" y="${top}" width="${hw*2}" height="${mid-top}" fill="hsl(30 6% ${l}%)" stroke="#120b07" stroke-width="3" stroke-linejoin="round"/>`;
    st += `<rect x="${W/2-hw}" y="${mid}" width="${hw*2}" height="${bot-mid}" fill="hsl(30 6% ${l-22}%)" stroke="#120b07" stroke-width="3" stroke-linejoin="round"/>`;
  });
  const steps = `<svg class="fc-stairs" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${st}</svg>`;
  // Nov 27 (Jeremy): the first time a device reaches Floor II or III, the card says the loot got better (once per floor)
  let note = '';
  if(num >= 2 && FLOORS[num-1] && !(META.floorNotes||[]).includes(num)){
    const tier = FLOORS[num-1].lootName; META.floorNotes = [...(META.floorNotes||[]), num]; saveMeta();
    note = `<div class="fc-note rb-${tier.toLowerCase()}">Deeper now: <b>${tier}</b> dice drop here</div>`;
  }
  const node = el(`<div id="floor-card"><div class="floor-card-box fc-scene" aria-label="Floor ${num}: ${FLOOR_TITLES[num-1]||''}">
      <div class="rc-arch fc-arch"><div class="fc-hole">${steps}<i class="fc-torch l"></i><i class="fc-torch r"></i></div></div>
      <div class="fc-sign"><div class="floor-card-num fc-tablet rb-${(FLOORS[num-1]&&FLOORS[num-1].lootName||'Alloy').toLowerCase()}">Floor ${ROMAN[num]||num}</div><div class="floor-card-name fc-name">${FLOOR_TITLES[num-1]||''}</div>${note}</div>
    </div></div>`);
  document.body.appendChild(node);
  // Dec 21 (Jeremy: "lets let the user tap it first"): the card stays until it is tapped, like the room's door. Automated
  // tests keep the old timed card (it covers the screen), unless localStorage dungeonScrambleFloorTest asks for the tap.
  let timed = false; try{ timed = !!navigator.webdriver && !localStorage.getItem('dungeonScrambleFloorTest'); }catch(e){}
  if(timed){ setTimeout(()=>{ if(node.parentNode) node.parentNode.removeChild(node); }, (PREFS.reducedMotion ? 1100 : 1700) + (note ? 1600 : 0)); return; }
  node.classList.add('fc-hold');
  node.querySelector('.floor-card-box').insertAdjacentHTML('beforeend', '<div class="fc-tap">Tap to go on</div>');
  const shownAt = performance.now();
  node.onclick = ()=>{ if(performance.now() - shownAt < 350 || node.classList.contains('fc-out')) return; // a tap meant for the screen before it isn't eaten by the card
    node.classList.add('fc-out'); if(typeof playTone==='function'){ try{ playTone('uiTick'); }catch(e){} }
    setTimeout(()=>{ if(node.parentNode) node.parentNode.removeChild(node); }, PREFS.reducedMotion ? 0 : 200); };
}

// Soft tick on every button press (not Go / loot cards, which have their own sounds).
document.addEventListener('pointerdown', ev=>{
  const b = ev.target && ev.target.closest && ev.target.closest('button');
  if(!b || b.disabled || b.id==='resolve-btn' || b.classList.contains('loot-chest-btn')) return;
  playTone('uiTick');
}, true);

// Oct 31 (Jeremy, K1): an Overkill is a red wax seal stamped onto the defeated enemy; a boss kill is a wooden plaque
// (the doors' wood and rivets) with the boss's name and a red DEFEATED ribbon, plus the seal on the boss if it was
// also an Overkill. Same 1.4 s as the old text callouts.
const WAX_SEAL_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 4 C58 4 60 10 66 9 C73 8 78 14 82 18 C88 24 90 30 92 36 C96 44 94 52 96 58 C97 66 91 72 87 78 C82 85 76 88 70 92 C62 96 56 95 50 97 C43 98 36 94 30 92 C22 89 17 84 13 78 C8 71 5 64 4 56 C3 48 6 42 8 35 C11 27 15 21 21 16 C28 10 36 6 42 5 C45 4 47 4 50 4Z" fill="#b02a1c" stroke="#120b07" stroke-width="3"/><circle cx="50" cy="50" r="33" fill="none" stroke="#7a1f14" stroke-width="3"/><circle cx="50" cy="50" r="33" fill="none" stroke="#e8746b" stroke-width="1.2" stroke-dasharray="2 5"/></svg>`;
// Clever-play stamps (Nov 23, Jeremy: players should walk away feeling smart): a teal wax seal that names a smart decision
// the moment it pays off. side 'e' = on the foe, 'p' = on the hero. Counted in S.stats.clever for the run summary.
const CLEVER_SEAL_SVG = WAX_SEAL_SVG.replace(/#b02a1c/g, '#1f7a73');
const FOE_SEAL_SVG = WAX_SEAL_SVG.replace(/#b02a1c/g, '#5b3a8a'); // foe-rule callouts: violet
// Foe rules (Nov 24): a plaque under the foe's next move naming its rule for this turn, a callout when it bites
function foeRulePlaqueHTML(e){
  const st = (typeof foeRuleState==='function') ? foeRuleState(e) : null; if(!st) return '';
  const R = FOE_RULES[st.rule];
  return `<div class="foe-rule foe-rule-${st.rule}" title="${R.name}: ${R.tip}"><b>${R.phoneName ? `<i class="frn-long">${R.name}</i><i class="frn-short">${R.phoneName}</i>` : R.name}</b><span class="fr-long">${R.text(st)}</span><span class="fr-short">${R.short(st)}</span></div>`; // fr-short: the phone's one-line plaque
}
function showFoeRuleCallout(text, side){
  const fig = document.querySelector(side==='e' ? '#enc-panel .fo-enemy .fo-img' : '#enc-panel .fo-player .fo-img') || document.querySelector('#enc-panel');
  if(!fig) return; const r = fig.getBoundingClientRect();
  const seal = el(`<div class="kill-seal foe-rule-seal" role="status" aria-label="${text}">${FOE_SEAL_SVG}<b>${text}</b></div>`);
  seal.style.left = (r.left + r.width/2)+'px'; seal.style.top = (r.top + r.height*0.45)+'px';
  document.body.appendChild(seal);
  try{ if(typeof playTone==='function') playTone('clank'); }catch(e){}
  setTimeout(()=>{ if(seal.parentNode) seal.remove(); }, 1300);
}
function showCleverStamp(text, side){
  if(!document.querySelector('#enc-panel')) return;
  S.stats.clever = (S.stats.clever||0) + 1; if(/^Exact/.test(text)) S.stats.exact = (S.stats.exact||0) + 1; // Exact! kills count for their own medals (Nov 25)
  const fig = document.querySelector(side==='e' ? '#enc-panel .fo-enemy .fo-img' : '#enc-panel .fo-player .fo-img') || document.querySelector('#enc-panel');
  const r = fig.getBoundingClientRect();
  const seal = el(`<div class="kill-seal clever-seal" role="status" aria-label="${text}">${CLEVER_SEAL_SVG}<b>${text}</b></div>`);
  seal.style.left = (r.left + r.width/2)+'px'; seal.style.top = (r.top + r.height*0.5)+'px';
  document.body.appendChild(seal);
  try{ if(typeof playTone==='function') playTone('relicProc'); if(typeof vibrate==='function') vibrate([15,25,15]); }catch(e){}
  setTimeout(()=>{ if(seal.parentNode) seal.remove(); }, 1400);
}
function showKillCallout(lines){
  document.querySelectorAll('#kill-callout, .kill-seal').forEach(n=>n.remove());
  const boss = lines.find(l=>/\bboss\b/.test(l.cls||''));
  const overkill = lines.some(l=>/overkill/.test(l.cls||''));
  const nodes = [];
  if(boss){
    const name = String(boss.text).replace(/\s+Defeated$/,'');
    const arch = document.querySelector('#enc-panel .fo-arch'), r = arch ? arch.getBoundingClientRect() : {left:0, width:window.innerWidth, top:0, height:300};
    const pl = el(`<div id="kill-callout" class="kill-plaque" role="status"><div class="kp-board"><span>${name}</span></div><div class="kp-ribbon">Defeated</div></div>`);
    pl.style.left = (r.left + r.width/2)+'px'; pl.style.top = (r.top + r.height*0.8)+'px'; // low in the room, under the seal on the boss
    document.body.appendChild(pl); nodes.push(pl);
  }
  if(overkill){
    const fig = document.querySelector('#enc-panel .fo-enemy .fo-img') || document.querySelector('#enc-panel .fo-enemy .fo-fig');
    const r = fig ? fig.getBoundingClientRect() : null;
    const seal = el(`<div class="kill-seal${boss?' ks-boss':''}" role="status" aria-label="Overkill">${WAX_SEAL_SVG}<b>Overkill!</b></div>`);
    if(r){ seal.style.left = (r.left + r.width/2)+'px'; seal.style.top = (r.top + r.height*0.55)+'px'; }
    else { seal.style.left = '50%'; seal.style.top = '30%'; }
    document.body.appendChild(seal); nodes.push(seal);
  }
  setTimeout(()=> nodes.forEach(n=>{ if(n.parentNode) n.parentNode.removeChild(n); }), 1400);
}

// ---- Room callout: a banner naming whatever's just been stepped into (a
// regular encounter, a boss, or a shrine), now living in the same shared
// #fx-stack as toasts/kill-callouts (the gap between the enemy panel and
// the dice tray) instead of being pasted directly over the tray. It still
// needs to block the board until it's read -- a separate, fully
// transparent #room-callout-scrim covers the whole screen and catches a
// tap anywhere to dismiss it, so the "can't act yet" behavior is unchanged
// even though the banner no longer visually darkens the tray itself. Stays
// up until tapped (rather than timing itself out), so it can't slip by
// unread. Triggered once per room by renderGame()/renderShrineEncounter()
// off the one-shot S.newRoomFx flag set in advanceRoute() (logic.js). ----

/* ---- First-time symbol intros: the first time a new face (or the enemy's Minion summon) turns
   up in play, a small card names it once. Seen-state persists per device; players who already
   had the tutorial before this existed start with everything marked seen. ---- */
const SYMBOLS_SEEN_KEY = 'dungeonScrambleSymbolsSeen_v1';
const SYMBOLS_PRELEARNED = ['hit','blank','dodge','pivot','block','heal']; // obvious or covered by the tutorial
function loadSymbolsSeen(){
  try{
    const raw = localStorage.getItem(SYMBOLS_SEEN_KEY);
    if(raw) return new Set(JSON.parse(raw));
    if(hasSeenTutorial() && localStorage.getItem(TUTORIAL_SEEN_KEY)){
      const all = Object.keys(LABEL).concat(['minion']);
      localStorage.setItem(SYMBOLS_SEEN_KEY, JSON.stringify(all));
      return new Set(all);
    }
  }catch(e){}
  return new Set();
}
let SYMBOLS_SEEN = loadSymbolsSeen();
function markSymbolSeen(k){
  SYMBOLS_SEEN.add(k);
  try{ localStorage.setItem(SYMBOLS_SEEN_KEY, JSON.stringify([...SYMBOLS_SEEN])); }catch(e){}
}
// Park the 'vs' mark at the vertical midpoint between the two health bars.
// v1.39.0: a long boss move name (e.g. "Be Fruitful and Multiply!") can make the
// enemy's chip row wider than its half of the face-off. Instead of clipping,
// shift that row left so it ends at the column edge, spilling into the empty space under the hero.
function fitFoChips(){
  try{
    const rows = [...document.querySelectorAll('.fo-chips')].filter(c=>c.parentElement && c.children.length);
    // a row shifted by an earlier fit (resize) starts from zero; fresh rows have no transform and need no reset
    rows.forEach(c=>{ if(c.style.transform) c.style.transform = ''; });
    const dxs = rows.map(c=> c.getBoundingClientRect().right - c.parentElement.getBoundingClientRect().right); // reads
    rows.forEach((c,i)=>{ if(dxs[i] > 1) c.style.transform = `translateX(${-Math.ceil(dxs[i])}px)`; });     // writes
    FIT_LAST.chips = rows.map(c=>c.style.transform||'');
  }catch(e){}
}
// Dec 20 (Jeremy: the foe-rule plaque belongs under the foe): CSS centres it under the foe's column; a long plaque that
// would cross the room's right edge on a narrow phone is moved left just enough (34 px margin, clear of the arch's mushrooms). Phone layout only.
// Dec 22 (Jeremy: mind how the Next Turn plaque looks with the others): the two signs under the foe are fitted as a pair.
// Both sit centred under it when they fit; when the rule has to move left, the plaque lines up with its right edge.
function fitFoeRule(){
  try{
    const rule = document.querySelector('#enc-panel .foe-rule'), np = document.querySelector('#enc-panel .next-plaque');
    if((!rule && !np) || document.body.classList.contains('pc')) return;
    // refit when a size changes (the title font can land after the first fit and widen it); a transform never resizes it
    [rule, np].forEach(p=>{ if(p && !p._frObs && window.ResizeObserver){ p._frObs = new ResizeObserver(()=>fitFoeRule()); p._frObs.observe(p); } });
    const band = (rule||np).closest('.fo-band') || document.getElementById('app'); if(!band) return;
    const lim = band.getBoundingClientRect().right - (rule ? 34 : 20), z = (rule||np).currentCSSZoom || 1; // Dec 22: 34 px clears the arch's mushrooms, which drew over the plaque's end
    const at = p=> p ? p.getBoundingClientRect().right - (parseFloat(p.style.getPropertyValue('--fr-dx'))||0)*z : 0; // its right edge, unmoved
    const a = at(rule), b = at(np);
    const put = (p, over)=>{ if(!p) return; const v = over > 0.5 ? (-Math.ceil(over / z)) + 'px' : ''; if(p.style.getPropertyValue('--fr-dx') !== v){ if(v) p.style.setProperty('--fr-dx', v); else p.style.removeProperty('--fr-dx'); } };
    put(rule, a - lim); put(np, b - lim);
    FIT_LAST.rule = rule ? rule.style.getPropertyValue('--fr-dx') : ''; FIT_LAST.np = np ? np.style.getPropertyValue('--fr-dx') : '';
  }catch(e){}
}
// Dec 27 (slow-phone profile, CPU x6: the face-off fitters below measured and rewrote the panel on every redraw, every
// playback beat and every die tap; turning them off took a quarter off the main thread's work and most playback freezes
// over 100 ms): they run only when the face-off could have moved. The fingerprint is the viewport, the body's classes and
// zooms, which elements are there (a new element gets a new number) and the panel's text with every number counted by
// its digits (a health of 9 or 7 lays out the same). A skipped fit puts its last results back (faceoffReapply). A picture
// or font that loads later clears every fingerprint, so the next redraw measures again.
let FACEOFF_FIT_DUE = true, FIT_SIGS = {}, FIT_NODE_N = 0, FIT_LAST = {};
// An in-place redraw writes each element's style back from the markup, which drops what the fitters set, so a skipped
// fit puts its last results back (writes only, no measuring).
function faceoffReapply(parts){
  try{
    const p = document.getElementById('enc-panel'); if(!p) return;
    const prop = (el, k, v)=>{ if(!el) return; if((el.style.getPropertyValue(k)||'') !== (v||'')){ if(v) el.style.setProperty(k, v); else el.style.removeProperty(k); } };
    if(/v/.test(parts)){ const t = p.querySelector('.fo-arch .fo-vs .fo-vs-txt'); if(t && FIT_LAST.vs != null && t.style.top !== FIT_LAST.vs) t.style.top = FIT_LAST.vs; }
    if(/c/.test(parts) && FIT_LAST.chips){ [...document.querySelectorAll('.fo-chips')].filter(c=>c.parentElement && c.children.length).forEach((c,i)=>{ const v = FIT_LAST.chips[i]||''; if((c.style.transform||'') !== v) c.style.transform = v; }); }
    if(/r/.test(parts)){ prop(p.querySelector('.foe-rule'), '--fr-dx', FIT_LAST.rule); prop(p.querySelector('.next-plaque'), '--fr-dx', FIT_LAST.np); }
    if(/h/.test(parts)) prop(p.querySelector('.fo-arch'), '--head', FIT_LAST.head);
  }catch(e){}
}
function faceoffFitSig(){
  const p = document.getElementById('enc-panel'); if(!p) return '';
  const id = el=> el ? (el._fitN || (el._fitN = ++FIT_NODE_N)) : 0;
  const ids = ['.fo-arch','.fo-vs-txt','.foe-rule','.next-plaque','.fo-quests-float','.fo-player .fo-hpwrap','.fo-enemy .fo-hpwrap','.fo-player .fo-fig','.fo-enemy .fo-fig']
    .map(q=>id(p.querySelector(q))).join(',') + ';' + [...p.querySelectorAll('.fo-chips')].map(c=>id(c)+':'+c.childElementCount).join(',');
  const b = document.body;
  // left out: the floating damage and tick numbers (placed over the scene, they move nothing), the resolving flag and
  // the cog's own class (decorateArch sets it), which come and go on every beat of a turn
  let txt = p.textContent; p.querySelectorAll('.delta-float, .tick-float').forEach(n=>{ const t = n.textContent; if(t) txt = txt.replace(t, ''); });
  const cls = b.className.replace(/\b(is-resolving|cog-arch)\b/g, '').replace(/\s+/g, ' ').trim();
  return [innerWidth, innerHeight, cls, b.getAttribute('style')||'', p.className, ids, txt.replace(/\d+/g, m=>'0'.repeat(m.length))].join('|');
}
// A fit changes the layout itself (the quest sign locks its size after the arch was measured, a chip row shifts), so a
// new fingerprint is fitted twice: on the redraw where it first shows and on the next one, as every redraw used to be.
// Only from the third redraw with the same fingerprint are the fitters skipped.
function faceoffFitDue(who){
  try{ const sig = faceoffFitSig(); const o = FIT_SIGS[who];
    if(sig && o && o.sig===sig){ if(o.n >= 2) return false; o.n++; return true; }
    FIT_SIGS[who] = {sig, n:1}; }catch(e){}
  return true;
}
if(typeof document!=='undefined'){
  const later = ()=>{ FIT_SIGS = {}; }; // the next redraw measures again (as every redraw did before), never mid-tap
  document.addEventListener('load', ev=>{ const t = ev.target; if(t && t.tagName==='IMG' && t.closest && t.closest('#enc-panel')) later(); }, true);
  try{ if(document.fonts) document.fonts.addEventListener('loadingdone', later); }catch(e){}
}
function placeVs(){
  try{
    const vs = document.querySelector('.fo-arch .fo-vs');
    const pb = document.querySelector('.fo-arch .fo-player .fo-hpwrap');
    const eb = document.querySelector('.fo-arch .fo-enemy .fo-hpwrap');
    if(!vs || !pb || !eb) return;
    const t = vs.querySelector('.fo-vs-txt'); if(!t) return;
    const a = pb.getBoundingClientRect(), b = eb.getBoundingClientRect(), v = vs.getBoundingClientRect();
    const mid = ((a.top + a.height/2) + (b.top + b.height/2)) / 2;
    placeVs._pending = {t, top: (mid - v.top - t.offsetHeight/2) + 'px'};
    if(!placeVs._inRender) flushVs();
  }catch(e){}
}
function flushVs(){ const q = placeVs._pending; placeVs._pending = null; if(q && q.t.isConnected){ q.t.style.top = q.top; FIT_LAST.vs = q.top; } }
window.addEventListener('resize', ()=> placeVs());
// Names never break at their hyphen ("Co-/consul"): keep each hyphenated word on one line (Oct 28, release review).
function nbHyphen(t){ return String(t).replace(/[^\s]*-[^\s]*/g, w=>`<span style="white-space:nowrap">${w}</span>`); }
function maybeShowSymbolIntro(){
  try{
    if(S.guide && (S.guide.stage==='t1' || S.guide.stage==='t2')) return; // the guided first fight talks first; intros follow later
    if(S.needRoll) return; // Oct 31 (Jeremy): no new-face card while the lid is still on -- it shows once the dice are out
    if(document.getElementById('symbol-intro')) return;
    if(document.querySelector('.modal-overlay')) return;
    if(S.screen!=='game' || !S.encounter) return;
    if(!(S.encounter.curHealth>0) || S.lootChoice || S.transitioning) return; // Nov 25: never on the kill (the win lands first); the next room shows it
    if(LESSON_ROOM===lessonRoomKey()) return; // one lesson (New Action card or tip) per room
    let key = null;
    for(const c of S.tray){
      if(c.minion || c.blank) continue;
      const t = c.die.faces[c.faceIdx] && c.die.faces[c.faceIdx].type;
      if(t && !SYMBOLS_PRELEARNED.includes(t) && !SYMBOLS_SEEN.has(t)){ key = t; break; }
    }
    const e = S.encounter;
    if(!key && !SYMBOLS_SEEN.has('minion') && (e.minion>0 || (e.kit && [e.kit, e.kit.phase2].some(k=>k && k.each.concat(...k.specials.map(x=>x.acts)).some(x=>x.type==='minion'))))) key = 'minion';
    if(!key) return;
    if(document.getElementById('tip-bubble')) return; // a lesson tip is up: this card waits for a later turn
    markSymbolSeen(key);
    LESSON_ROOM = lessonRoomKey(); // Dec 31 (walkthrough): claim the room now, so no ordinary tip opens in the delay and gets covered
    const isMinion = key==='minion';
    const name = isMinion ? 'Minions' : LABEL[key];
    const desc = isMinion ? ENEMY_ACTION_DESC.minion : FACE_DESC[key];
    const icon = isMinion ? '<span class="symbol-intro-minion"></span>' : iconSpan(key);
    const delay = S.newRoomFx ? 1700 : 350;
    let tries = 0;
    const showCard = ()=>{
      if(document.getElementById('symbol-intro') || S.screen!=='game' || !S.encounter || !(S.encounter.curHealth>0) || S.lootChoice) return;
      if(document.getElementById('tip-bubble')){ SYMBOLS_SEEN.delete(key); try{ localStorage.setItem(SYMBOLS_SEEN_KEY, JSON.stringify([...SYMBOLS_SEEN])); }catch(e){} return; } // an urgent lesson tip came first: show this card another time
      LESSON_ROOM = lessonRoomKey();
      // wait out the "A new room..." banner (it holds until tapped) and any open modal
      if((document.getElementById('room-callout-scrim') || document.getElementById('room-callout') || document.querySelector('.modal-overlay')) && tries++ < 60){ setTimeout(showCard, 500); return; }
      const card = el(`<div id="symbol-intro" class="symbol-intro" role="status"><div class="symbol-intro-icon">${icon}</div><div class="symbol-intro-text"><div class="symbol-intro-kicker">New Action</div><strong>${name}</strong><span>${desc}</span></div></div>`);
      document.body.appendChild(card);
      try{ playTone('glint'); }catch(e){} // Nov 25 sound audit: a lesson card should be heard, not only seen
      // Oct 28 (release review): sit at the top of the fight scene (over the back wall), never over the dice, the rail
      // buttons, the HP bars or the enemy's next-move chips
      const place = ()=>{ const f = document.querySelector('.fo-side'); const scene = f && f.parentElement; if(!scene || !card.isConnected) return;
        const r = scene.getBoundingClientRect(); styleIf(card, 'top', Math.max(4, Math.round(r.top + 6)) + 'px'); };
      place();
      requestAnimationFrame(()=>{ place(); card.classList.add('show'); });
      let gone = false, watch = 0;
      const outside = ev=>{ if(!card.contains(ev.target)) kill(); };
      const kill = ()=>{ if(gone) return; gone = true; clearInterval(watch); window.removeEventListener('resize', place); document.removeEventListener('pointerdown', outside, true);
        card.classList.remove('show'); setTimeout(()=>card.remove(), 250); };
      card.onclick = kill;
      window.addEventListener('resize', place);
      setTimeout(()=>{ if(!gone) document.addEventListener('pointerdown', outside, true); }, 1500); // a tap elsewhere closes it, once it has been read a moment
      watch = setInterval(()=>{ if(S.screen!=='game' || document.querySelector('.modal-overlay')) kill(); else place(); }, 300); // never over a pop-up or another screen
      setTimeout(kill, 9000);
    };
    setTimeout(showCard, delay);
  }catch(err){}
}

// Oct 28 (Jeremy): once the room banner is gone the boss drops in from above and lands on its straight health bar,
// which sags under the weight (the SMIL animations bossArcBarHTML adds), with a thump, dust and a small shake.
function bossDropIn(){
  if(!BOSS_DROP_PENDING) return;
  BOSS_DROP_PENDING = false;
  const fig = document.querySelector('.fo-enemy .fo-fig.boss-drop-wait');
  if(fig){ fig.classList.remove('boss-drop-wait'); fig.classList.add('boss-drop'); }
  setTimeout(()=>{
    const bar = document.querySelector('.fo-enemy .bar-arc');
    if(bar){ bar.classList.remove('ba-waiting'); bar.classList.add('ba-landed');
      bar.querySelectorAll('animate.ba-drop').forEach(a=>{ try{ a.beginElement(); }catch(err){} }); }
    playTone('bossLand'); playBarBend(); vibrate([40]);
    if(typeof screenShake==='function') screenShake('small');
  }, 330);
}
// The first room of a run (Nov 27): the room starts dark, the torches flare one after the other, the hero walks in.
function runStartWalkIn(){
  if(PREFS.reducedMotion) return;
  const arch = document.querySelector('#enc-panel .fo-arch'); if(!arch) return;
  arch.insertAdjacentHTML('beforeend', '<div class="run-dark" aria-hidden="true"></div>');
  document.body.classList.add('run-walkin');
  if(typeof playTone==='function') setTimeout(()=>{ try{ playTone('uiTick'); }catch(e){} }, 380);
  clearTimeout(runStartWalkIn._t);
  runStartWalkIn._t = setTimeout(()=>{ document.body.classList.remove('run-walkin'); document.querySelectorAll('.run-dark').forEach(n=>n.remove()); try{ updateGuide(); }catch(e){} }, 1500);
}
function showRoomCallout(fx, onDismiss){
  const old = document.getElementById('room-callout');
  if(old && old.parentNode) old.parentNode.removeChild(old);
  const oldScrim = document.getElementById('room-callout-scrim');
  if(oldScrim && oldScrim.parentNode) oldScrim.parentNode.removeChild(oldScrim);
  // Oct 31 (Jeremy, 3A): a dungeon door built from the game's own pieces (the room's stone arch, the dice chest's
  // wood, iron straps and rivets) with the room's name on a pinned plaque and a ribbon for its kind. It swings open on tap.
  const e = S && S.encounter && S.encounter.name===fx.name ? S.encounter : null;
  const tierWord = e && (e.tier==='elite' ? 'Elite' : e.tier==='deadly' ? 'Deadly' : '');
  const kind = fx.boss ? fx.type : (tierWord || fx.type);
  const kindCls = fx.boss ? 'k-boss' : ({Elite:'k-elite', Deadly:'k-deadly', Trap:'k-trap', Shrine:'k-shrine'})[kind] || 'k-enemy';
  const seamless = !!(S && S._forkSeamless); if(S) S._forkSeamless = false; // came from a fork: this door is the one just chosen
  // Nov 27 (Jeremy picked it): the first room of a run gets a beat first -- the Floor I stair card, then the door, then
  // the room lights up and the hero walks in (runStartWalkIn). Once per run (a resumed save doesn't replay it).
  const runStart = !!(S && S.screen==='game' && S.floorIdx===0 && !(S.stats && (S.stats.encountersDefeated || S.stats.shrinesVisited)) && !S.turnNumber
    && S.tele && showRoomCallout._runStart !== S.tele.runId);
  if(runStart){ showRoomCallout._runStart = S.tele.runId; showFloorCard(1, FLOORS[0].name || ''); }
  // Dec 24 (Jeremy, weekly players: new players' first runs end at the Floor 1 boss): until a player has beaten a boss,
  // the boss door says that bosses play by a rule and where to read it
  const bossHint = !!(fx.boss && e && e.rule && FOE_RULES[e.rule] && !(META.lifetime.victories>0) && (META.lifetime.bestFloorReached||0) < 2 && !(S.stats && S.stats.bossesDefeated>0));
  // Dec 31 (Jeremy: "Do 1245", a goal on screen): in the first game each door before the boss counts the rooms left to it
  // (on the door, so the fight screen doesn't grow)
  let goalHint = '';
  if(!fx.boss && typeof firstGame==='function' && firstGame() && S.guide && S.routeStep>1){ // every door after the guided fight's, even when its turn-2 lessons carry into fight 2
    const b = S.route.indexOf('boss'), left = b<0 ? 0 : S.route.slice(S.routeStep, b).filter(x=>x!=='camp').length;
    if(left>0) goalHint = `<div class="rc-hint rc-goal">Goal: beat the Floor ${S.floorIdx+1} boss. ${left===1 ? 'This is the last room before it.' : `${left} rooms left, counting this one.`}</div>`;
  }
  const node = el(`<div id="room-callout" class="${fx.boss?'rc-boss':''}${seamless?' rc-seamless':''}">
      <div class="rc-door ${kindCls}">
        <div class="rc-arch"><div class="rc-leaf"><i class="rc-band b1"></i><i class="rc-band b2"></i>${fx.boss?'<i class="rc-plate p1"></i><i class="rc-plate p2"></i>':''}${fx.boss ? '<svg class="rc-ring rc-skull" viewBox="0 0 40 52" aria-hidden="true"><path d="M20 4c-9 0-15 6-15 14 0 5 2 8 5 10v6h20v-6c3-2 5-5 5-10 0-8-6-14-15-14z" fill="#d9cfc0" stroke="#120b07" stroke-width="3"/><circle cx="14" cy="19" r="4" fill="#120b07"/><circle cx="26" cy="19" r="4" fill="#120b07"/><path d="M18 27l2-4 2 4z" fill="#120b07"/><path d="M15 34v-4M20 34v-4M25 34v-4" stroke="#120b07" stroke-width="2"/><path d="M20 36c-8 0-11 5-11 9 0 4 3 6 11 6s11-2 11-6c0-4-3-9-11-9" fill="none" stroke="#120b07" stroke-width="6"/><path d="M20 36c-8 0-11 5-11 9 0 4 3 6 11 6s11-2 11-6c0-4-3-9-11-9" fill="none" stroke="#8d98a2" stroke-width="2.6"/></svg>' : '<svg class="rc-ring" viewBox="0 0 30 46" aria-hidden="true"><rect x="7" y="2" width="16" height="42" rx="5" fill="#5a646d" stroke="#120b07" stroke-width="2.5"/><circle cx="15" cy="7" r="1.4" fill="#120b07"/><circle cx="15" cy="39" r="1.4" fill="#120b07"/><circle cx="15" cy="17" r="8.5" fill="#d6b25a" stroke="#120b07" stroke-width="2.5"/><circle cx="12.5" cy="14.5" r="2.6" fill="#fff1b8"/><path d="M15 26.5a2.6 2.6 0 0 1 1.3 4.9l1 4.6h-4.6l1-4.6a2.6 2.6 0 0 1 1.3-4.9z" fill="#120b07"/></svg>'}</div></div>
        <div class="rc-sign"><div class="rc-plaque"><span>${fx.name}</span></div><div class="rc-kind">${kind}</div>${bossHint ? '<div class="rc-hint">Every boss has its own rule. Read the purple plaque under it before your first path.</div>' : ''}${goalHint}</div>
      </div>
    </div>`);
  const scrim = el(`<div id="room-callout-scrim"></div>`);
  document.body.appendChild(scrim);
  // Own slot (not the shared #fx-stack toasts/equip notices use): fixed at the vertical middle of the game UI.
  document.body.appendChild(node);
  node.style.top = forkMid()+'px'; // the door's vertical middle matches the fork's, so a picked fork door glides into its place
  pcPlaceDoors();
  const dismiss = ()=>{
    if(scrim.parentNode) scrim.parentNode.removeChild(scrim);
    if(BOSS_DROP_PENDING) setTimeout(bossDropIn, 120);
    // the 'vs' mark plays its short intro once the room banner is out of the way
    UIFX.vsAt = performance.now();
    document.querySelectorAll('.fo-vs-txt').forEach(n=>{ n.classList.remove('vs-intro'); void n.offsetWidth; n.style.animationDelay='0ms'; n.classList.add('vs-intro'); });
    // When there's a follow-up (e.g. a Shrine revealing its boon), run it
    // right away -- it calls render() itself, but this node now lives
    // outside the templated app.innerHTML (in #fx-stack), so render()
    // rebuilding the panel no longer removes it along with it -- remove it
    // explicitly before handing off, and skip the fade-out in that case.
    playDoorCreak(!!fx.boss);
    if(runStart) runStartWalkIn();
    if(onDismiss){ if(node.parentNode) node.parentNode.removeChild(node); onDismiss(); return; }
    node.classList.add('dismissing');
    setTimeout(()=>{ if(node.parentNode) node.parentNode.removeChild(node); }, 140); // Nov 4 (Jeremy): no door swing, a quick fade
  };
  node.addEventListener('click', dismiss);
  scrim.addEventListener('click', dismiss);
  // Nov 25 (Jeremy, feel audit: ~25 extra taps a run) the door opened on its own after a beat. Dec 14 (Jeremy, after a
  // player asked "please let me actually tap that door"): it waits for the tap its sign asks for again. Only the UI fuzzer
  // (webdriver + localStorage dungeonScrambleDoorTest) still has it open by itself.
  let auto = false; try{ if(navigator.webdriver && localStorage.getItem('dungeonScrambleDoorTest')) auto = true; }catch(e){}
  if(auto){ const ms = (fx.boss ? 1900 : seamless ? 700 : 1200) + (runStart ? (PREFS.reducedMotion ? 1100 : 1700) : 0); // the stair card first
    setTimeout(()=>{ if(node.isConnected && !node.classList.contains('dismissing') && scrim.isConnected) dismiss(); }, ms); }
}

// ---- Sound effects: short generated tones via Web Audio, no external
// audio assets. The AudioContext is created lazily and only ever actually
// started from inside a real user-gesture handler (the resolve-btn click,
// or toggling the Sound checkbox itself) to satisfy browser autoplay
// policies; once created it stays alive for the rest of the session, so
// later tones queued from setTimeout-driven turn-transition steps still
// play fine. ----
let audioCtx = null;
// Sound effects bus (Oct 13): every effect plays through one gain node so the Settings slider sets their volume.
let sfxBus = null;
function sfxOut(ctx){
  if(!sfxBus || sfxBus.context!==ctx){ sfxBus = ctx.createGain(); sfxBus.connect(ctx.destination); }
  sfxBus.gain.value = Math.max(0, Math.min(1, PREFS.sfxVol!=null ? PREFS.sfxVol : 1));
  return sfxBus;
}
function getAudioCtx(){
  if(!PREFS.sound || PLATFORM_QUIET) return null;
  if(!audioCtx){
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if(!Ctor) return null;
    try{ audioCtx = new Ctor(); }catch(e){ return null; }
  }
  if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{});
  return audioCtx;
}
// Treasure arpeggio (Oct 14): A D F A, then the Bb C# D "sob" motif, landing on a D major chord (D F# A).
// oct = 1 starts at A3, 2 an octave up. Notes 55 ms apart; the chord rings ~0.6 s.
function lootArp(oct, type, gain, extra){
  const m = oct===2 ? 2 : 1, base = [220, 293.66, 349.23, 440, 466.16, 554.37, 587.33];
  const seq = base.map((f,i)=>({freq:f*m, start:i*0.055, dur:0.14, type, gain:gain*(0.8 + i*0.04)}));
  const t = base.length*0.055;
  [587.33, 739.99, 880].forEach((f,i)=> seq.push({freq:f*m, start:t + i*0.01, dur:0.6, type, gain:gain*0.9}));
  return seq.concat(extra||[]);
}
const TONE_SEQUENCES = {
  // A sword-slash instead of a flat blip: a bright, fast downward sweep
  // (the "swish" of the blade) with sharp metallic ping layered right on
  // top of its tail (the "clang" of it landing) -- see playTone()'s
  // freqTo handling for the sweep.
  hit:       [{freq:880, freqTo:110, start:0,    dur:0.1,  type:'sawtooth', gain:0.2},
              {freq:1109,             start:0.045,dur:0.05, type:'square',   gain:0.14}],
  // Soft tick as each die joins the path (pitch climbs with path length via
  // playTone's pentatonic ladder); a brighter 3-note sparkle when the path's
  // damage badge crosses a tier; and the turn's closing 'tally' chord.
  // Nov 1 (Jeremy, Sound Board): a shine on top so a relic isn't lost among the dice sounds.
  relicProc: [{freq:1175,start:0,    dur:0.09, type:'sine',     gain:0.13},
              {freq:1568,start:0.06, dur:0.12, type:'sine',     gain:0.11},
              {freq:2349,start:0.12, dur:0.45, type:'sine',     gain:0.06},
              {freq:2360,rel:1.006, start:0.125,dur:0.42, type:'sine', gain:0.05},
              {freq:3136,start:0.16, dur:0.35, type:'sine',     gain:0.035},
              {freq:3520,start:0.2,  dur:0.3,  type:'sine',     gain:0.025}],
  fuse:      [{freq:587, start:0,    dur:0.1,  type:'triangle', gain:0.16},
              {freq:698, start:0.09, dur:0.1,  type:'triangle', gain:0.16},
              {freq:880, start:0.18, dur:0.1,  type:'triangle', gain:0.16},
              {freq:1175,start:0.27, dur:0.3,  type:'sine',     gain:0.18}],
  uiTick:    [{freq:1500,start:0,    dur:0.03, type:'sine',     gain:0.05}],
  // Class Skill (Jeremy, Oct 16): arm = a quick rising pair, disarm = the same pair falling, use = a bright upward sweep with a sparkle.
  skillArm:    [{freq:660, start:0,    dur:0.06, type:'triangle', gain:0.12},
                {freq:990, start:0.05, dur:0.09, type:'triangle', gain:0.12}],
  skillDisarm: [{freq:990, start:0,    dur:0.06, type:'triangle', gain:0.1},
                {freq:660, start:0.05, dur:0.09, type:'triangle', gain:0.1}],
  // Nov 1 (Jeremy, Sound Board): Skill and Swap trade sounds.
  skillUse:    [{freq:330, start:0, dur:0.05, type:'triangle', gain:0.14},
                {freq:440, start:0.07, dur:0.06, type:'triangle', gain:0.14}],
  // Nov 1 (Jeremy): more of a shimmer -- a quick run of high notes, each with a slightly detuned twin.
  glint:     [{freq:1760,start:0,    dur:0.22, type:'sine', gain:0.05}, {freq:1770,rel:1.007,start:0.003,dur:0.2, type:'sine', gain:0.04},
              {freq:2349,start:0.05, dur:0.22, type:'sine', gain:0.045},{freq:2360,rel:1.007,start:0.053,dur:0.2, type:'sine', gain:0.035},
              {freq:2637,start:0.1,  dur:0.25, type:'sine', gain:0.04}, {freq:2650,rel:1.007,start:0.103,dur:0.23, type:'sine', gain:0.03},
              {freq:3520,start:0.15, dur:0.3,  type:'sine', gain:0.03}, {freq:3540,rel:1.007,start:0.153,dur:0.28, type:'sine', gain:0.025}],
  closeCall: [{freq:330, start:0,    dur:0.09, type:'sine',     gain:0.1},
              {freq:330, start:0.14, dur:0.12, type:'sine',     gain:0.1}],
  pathTick:  [{freq:440, start:0,    dur:0.07, type:'sine',     gain:0.11},
              {freq:880, start:0.01, dur:0.05, type:'triangle', gain:0.05}],
  tierUp:    [{freq:880, start:0,    dur:0.08, type:'triangle', gain:0.14},
              {freq:1109,start:0.07, dur:0.08, type:'triangle', gain:0.14},
              {freq:1319,start:0.14, dur:0.16, type:'triangle', gain:0.14}],
  // Nov 1 (Jeremy: too negative): a quick upward run that lands home (A C# E, then up to D), not a held chord.
  tally:     [{freq:440, start:0,    dur:0.1,  type:'triangle', gain:0.14},
              {freq:554, start:0.05, dur:0.1,  type:'triangle', gain:0.14},
              {freq:659, start:0.1,  dur:0.1,  type:'triangle', gain:0.14},
              {freq:1175,start:0.16, dur:0.32, type:'sine',     gain:0.17},
              {freq:587, start:0.16, dur:0.32, type:'triangle', gain:0.1}],
  heal:      [{freq:659, start:0,    dur:0.12, type:'sine',     gain:0.14},
              {freq:880, start:0.09, dur:0.16, type:'sine',     gain:0.14}],
  defeat:    [{freq:220, start:0,    dur:0.2,  type:'sawtooth', gain:0.16},
              {freq:175, start:0.18, dur:0.34, type:'sawtooth', gain:0.16}],
  heartbeat: [{freq:80,  start:0,    dur:0.1,  type:'sine',     gain:0.24},
              {freq:70,  start:0.16, dur:0.12, type:'sine',     gain:0.2}],
  // A short rising fanfare for a Boss/Big Boss kill -- bigger than the flat
  // one-note 'hit' tone every regular kill would otherwise share, but
  // shorter than the full 4-note 'victory' sting reserved for winning the
  // whole run.
  bossKill:  [{freq:294, start:0,    dur:0.12, type:'triangle', gain:0.22},
              {freq:440, start:0.11, dur:0.12, type:'triangle', gain:0.22},
              {freq:587, start:0.22, dur:0.30, type:'triangle', gain:0.24}],
  // A light, bright two-note chime for winning a plain (non-Boss,
  // non-Overkill) encounter -- every kill now gets a distinct "you won"
  // cue of its own, instead of only the per-die 'hit' sound from whichever
  // die happened to land the final blow.
  encounterKill: [{freq:587, start:0,    dur:0.1,  type:'square',   gain:0.16},
                  {freq:1175,start:0.08, dur:0.2,  type:'triangle', gain:0.18}], // Nov 1 (Jeremy): a full octave, not a fifth
  // A sharp thump+ding "crunch" for an Overkill -- distinct from a normal
  // kill so the bonus-loot-option moment actually registers as it happens,
  // not just as a chip on the next screen.
  overkill:  [{freq:150, start:0,    dur:0.08, type:'sawtooth', gain:0.22},
              {freq:900, start:0.02, dur:0.06, type:'square',   gain:0.16},
              {freq:1300,start:0.09, dur:0.14, type:'square',   gain:0.16}],
  // A short "door creaks open" cue for stepping into a new room -- a soft
  // rising two-note knock, quieter and gentler than any combat tone so it
  // doesn't compete with the hit/heal sounds that start firing a moment
  // later once the fight actually begins.
  roomEnter: [{freq:220, start:0,    dur:0.1,  type:'sine',     gain:0.14},
              {freq:294, start:0.09, dur:0.16, type:'sine',     gain:0.16}],
  // Loot-die shimmer cues (one per metal, played softly when the dice land): gold = bell, alloy = dry metallic tick, magic = rising shimmer
  gildedShine: [{freq:1318, start:0,    dur:0.22, type:'sine',     gain:0.07},
                {freq:1760, start:0.05, dur:0.3,  type:'sine',     gain:0.05}],
  alloyShine:  [{freq:2200, start:0,    dur:0.05, type:'square',   gain:0.03},
                {freq:1480, start:0.04, dur:0.07, type:'triangle', gain:0.05}],
  magicShine:  [{freq:392,  freqTo:880, start:0,    dur:0.4,  type:'sine', gain:0.06},
                {freq:1175, start:0.18, dur:0.3,  type:'sine', gain:0.04}],
  // Quest cue: a bright three-note flourish (rising triad plus a sparkle) so
  // bonus objectives are heard, distinct from the soft door knock.
  // Nov 1 (Jeremy: a question mark, not an exclamation): down, then up to the leading tone and a little upward bend that
  // never resolves -- the way a voice rises at the end of a question.
  questStart: [{freq:880, start:0,    dur:0.1,  type:'triangle', gain:0.15},
               {freq:659, start:0.11, dur:0.1,  type:'triangle', gain:0.15},
               {freq:1109,freqTo:1160, start:0.23, dur:0.3, type:'triangle', gain:0.16}],
  // A heavier, ominous version for a Boss room -- lower and a touch longer,
  // so it reads as a step up in stakes rather than just another door.
  bossRoomEnter: [{freq:110, start:0,    dur:0.16, type:'sawtooth', gain:0.18},
                  {freq:147, start:0.14, dur:0.28, type:'sawtooth', gain:0.2}],
  // Oct 28: the boss lands on its health bar -- a low thump, then a short wooden creak as the bar sags.
  bossLand: [{freq:70, start:0, dur:0.3, type:'sine', gain:0.6}, {freq:55, start:0.02, dur:0.4, type:'triangle', gain:0.45},
             {freq:110, freqTo:60, start:0, dur:0.12, type:'square', gain:0.08},
             {freq:180, start:0.14, dur:0.3, type:'sawtooth', gain:0.07}, {freq:162, start:0.34, dur:0.28, type:'sawtooth', gain:0.055}], // Nov 1: louder
  // Per-die turn-resolution tones (see describeStepFx()/playStepTone()) --
  // a short clink for Block, a light ping for a status effect (D.O.T.,
  // Nullify, Freeze, Boost) -- distinct from 'hit'/'heal' so each kind of
  // die reads as a different sound while a path plays back one at a time.
  block:  [{freq:200, start:0, dur:0.07, type:'square', gain:0.16}],
  status: [{freq:660, start:0, dur:0.08, type:'sine',   gain:0.14}],
  // A bright little "ka-ching" for equipping a new Loot die into the tray
  // (swapInLootDie(), logic.js) -- the moment a run's reward actually pays
  // off, distinct from the plain 'hit'/'heal' combat tones.
  equip:   [{freq:660, start:0,    dur:0.08, type:'square',   gain:0.16},
            {freq:880, start:0.07, dur:0.1,  type:'square',   gain:0.18},
            {freq:1175,start:0.16, dur:0.18, type:'triangle', gain:0.2}],
  // A short ascending sparkle for reaching a new Floor -- celebratory, not
  // combat-weighted, so it reads as "level up" rather than another kill.
  // Nov 1 (Jeremy): going down a floor, so the notes walk down the stairs and land on a low D.
  floorUp: [{freq:880, start:0,    dur:0.12, type:'triangle', gain:0.18},
            {freq:698, start:0.11, dur:0.12, type:'triangle', gain:0.19},
            {freq:554, start:0.22, dur:0.12, type:'triangle', gain:0.2},
            {freq:440, start:0.33, dur:0.12, type:'triangle', gain:0.21},
            {freq:294, start:0.44, dur:0.4,  type:'triangle', gain:0.23}],
  // A soft magical chime for a Shrine actually granting its blessing --
  // gentle high sine notes, deliberately quieter/softer than any combat or
  // reward tone so a Shrine visit reads as a calm moment, not another hit.
  // v1.36.0 shrine ritual: a soft, airy entrance chime and a bright release
  // when the hold completes (the hold itself climbs the pathTick ladder).
  shrineEnter: [{freq:440, start:0,    dur:0.35, type:'sine', gain:0.08},
                {freq:659, start:0.18, dur:0.4,  type:'sine', gain:0.08},
                {freq:932, start:0.38, dur:0.6,  type:'sine', gain:0.07}],
  // Nov 1 (Jeremy): the burst answers the entrance chime. Entrance: A E Bb (rising, unfinished). Burst: Bb falls to A,
  // then C# up to D -- the phrase comes home. Blessing: the home chord (D minor, with the entrance's A on top) blooms.
  shrineBurst: [{freq:932, start:0,    dur:0.1,  type:'sine', gain:0.11},
                {freq:880, start:0.08, dur:0.1,  type:'sine', gain:0.11},
                {freq:1109,start:0.16, dur:0.1,  type:'triangle', gain:0.12},
                {freq:1175,start:0.24, dur:0.5,  type:'sine', gain:0.14},
                {freq:587, start:0.24, dur:0.5,  type:'sine', gain:0.07}],
  blessing: [{freq:294,  start:0,    dur:1.0,  type:'sine', gain:0.09},
             {freq:440,  start:0.04, dur:0.95, type:'sine', gain:0.08},
             {freq:587,  start:0.08, dur:0.9,  type:'sine', gain:0.08},
             {freq:698,  start:0.12, dur:0.85, type:'sine', gain:0.07},
             {freq:880,  start:0.16, dur:0.8,  type:'sine', gain:0.07},
             {freq:1760, start:0.2,  dur:0.6,  type:'sine', gain:0.025}],
  // A bigger, grander flourish for clearing the whole dungeon, replacing
  // the plain 'victory' sting -- plays alongside the new confetti burst as
  // the Victory screen first appears.
  grandVictory: [{freq:294, start:0,    dur:0.16, type:'triangle', gain:0.22},
                 {freq:370, start:0.14, dur:0.16, type:'triangle', gain:0.22},
                 {freq:440, start:0.28, dur:0.16, type:'triangle', gain:0.22},
                 {freq:587, start:0.42, dur:0.45, type:'triangle', gain:0.26}],
  // ---- v1.39.0 sound palette (2026-10-12 study, docs/STUDY_FINDINGS.md s.4):
  // wood, metal and bells, one instrument per action family. Path steps all
  // ride the pentatonic ladder (pitchStep) so a long path keeps climbing.
  woodKnock: [{freq:220, freqTo:175, start:0, dur:0.07, type:'triangle', gain:0.2},
              {freq:420, start:0, dur:0.03, type:'square', gain:0.05}],
  bell:      [{freq:880, start:0, dur:0.5, type:'sine', gain:0.11},
              {freq:1760, start:0, dur:0.3, type:'sine', gain:0.04},
              {freq:2640, start:0.005, dur:0.18, type:'sine', gain:0.02}],
  // Nov 1 (Jeremy: sounded like Block): D.O.T./Leech now sound like a smaller, darker cousin of the hit's slash.
  pluck:     [{freq:587, freqTo:147, start:0, dur:0.09, type:'sawtooth', gain:0.14},
              {freq:740, start:0.04, dur:0.08, type:'triangle', gain:0.08},
              {freq:294, freqTo:220, start:0.05, dur:0.12, type:'triangle', gain:0.09}],
  glass:     [{freq:1760, start:0, dur:0.45, type:'sine', gain:0.07},
              {freq:1780, rel:1.0115, start:0.01, dur:0.4, type:'sine', gain:0.05},
              {freq:2637, start:0.03, dur:0.3, type:'sine', gain:0.04}],
  // Nov 1 (Jeremy): Nullify = a friendly little bell (two soft strikes), Boost = a magical rising sparkle.
  swell:     [{freq:587, start:0,    dur:0.45, type:'sine', gain:0.1}, {freq:1175, start:0, dur:0.25, type:'sine', gain:0.03},
              {freq:880, start:0.09, dur:0.5,  type:'sine', gain:0.09}, {freq:1760, start:0.09, dur:0.25, type:'sine', gain:0.025}],
  // Boost (Nov 1, Jeremy, 2nd note: "more like a charge up, implies a payoff"): a rising sweep under quick pips that
  // climb and get louder, stopping at the top -- energy stored, not released. The next die is the payoff.
  whistle:   [{freq:294, freqTo:1175, start:0, dur:0.3, type:'triangle', gain:0.07},
              {freq:587, start:0,    dur:0.05, type:'sine', gain:0.04},
              {freq:698, start:0.05, dur:0.05, type:'sine', gain:0.055},
              {freq:880, start:0.1,  dur:0.05, type:'sine', gain:0.07},
              {freq:1047,start:0.15, dur:0.05, type:'sine', gain:0.085},
              {freq:1175,start:0.2,  dur:0.05, type:'sine', gain:0.1},
              {freq:1397,start:0.25, dur:0.07, type:'sine', gain:0.12},
              {freq:1760,start:0.25, dur:0.07, type:'triangle', gain:0.05}],
  sour:      [{freq:150, freqTo:110, start:0, dur:0.14, type:'sawtooth', gain:0.08}],
  swapFlip:  [{freq:520, freqTo:1560, start:0, dur:0.13, type:'sine', gain:0.14},
              {freq:2093,start:0.09, dur:0.14, type:'sine',     gain:0.07},
              {freq:1568,start:0.09, dur:0.12, type:'triangle', gain:0.05}],
  // Enemy turn: a low drum as it acts, then what it did.
  // Nov 1 (Jeremy: too quiet, easy to miss): a louder two-beat war drum (da-DUM).
  enemyDrum: [{freq:110, freqTo:70, start:0, dur:0.12, type:'sine', gain:0.3},
              {freq:220, freqTo:110, start:0, dur:0.04, type:'triangle', gain:0.12},
              {freq:95, freqTo:52, start:0.14, dur:0.24, type:'sine', gain:0.5},
              {freq:190, freqTo:95, start:0.14, dur:0.06, type:'triangle', gain:0.16}],
  // Nov 1 (Jeremy): a fully Blocked hit / an enemy Shield sounds like the Block face itself, a touch heavier.
  clank:     [{freq:196, freqTo:156, start:0, dur:0.09, type:'triangle', gain:0.24},
              {freq:392, start:0, dur:0.035, type:'square', gain:0.06}],
  enemyBell: [{freq:440, start:0, dur:0.35, type:'sine', gain:0.09},
              {freq:660, start:0.02, dur:0.25, type:'sine', gain:0.04}],
  squeak:    [{freq:900, freqTo:1500, start:0, dur:0.06, type:'triangle', gain:0.08},
              {freq:1100, freqTo:1700, start:0.08, dur:0.06, type:'triangle', gain:0.07},
              {freq:1000, freqTo:1600, start:0.16, dur:0.06, type:'triangle', gain:0.06}],
  windup:    [{freq:65, freqTo:130, start:0, dur:0.55, type:'sawtooth', gain:0.07},
              {freq:130, freqTo:260, start:0.1, dur:0.45, type:'sine', gain:0.06}],
  restChord: [{freq:294, start:0, dur:0.6, type:'sine', gain:0.09},
              {freq:349, start:0.08, dur:0.55, type:'sine', gain:0.08},
              {freq:440, start:0.16, dur:0.5, type:'sine', gain:0.08}],
  // A bright ascending "item get" twinkle for the instant a Loot die is
  // actually picked on the loot-reveal screen (renderLootModal/
  // pickLootOption) -- a Zelda-ish sparkle, distinct from the later 'equip'
  // ka-ching that plays once the die is actually slotted into the tray.
  // Loot chest burst (music spec "Treasure": a rising arpeggio that quotes the Bb-C#-D motif, ends on a bright D major chord).
  // Each tier keeps its Oct 13 character (Jeremy): Alloy low triangle + metal clink, Gilded an octave up with a bell,
  // Magic glassy sines with a high shimmer. Built by lootArp() below.
  lootBurstAlloy:  lootArp(1, 'triangle', 0.10, [{freq:1760, start:0, dur:0.08, type:'square', gain:0.04}]),
  lootBurstGilded: lootArp(2, 'triangle', 0.09, [{freq:3520, start:0.48, dur:0.5, type:'sine', gain:0.03}, {freq:1760, start:0.48, dur:0.8, type:'sine', gain:0.05}]),
  lootBurstMagic:  lootArp(2, 'sine', 0.08, [{freq:4699, start:0.5, dur:0.6, type:'sine', gain:0.02}, {freq:3520, start:0.56, dur:0.5, type:'sine', gain:0.02}]),
  lootPick: [{freq:659,  start:0,    dur:0.1,  type:'sine',     gain:0.18},
             {freq:880,  start:0.08, dur:0.12, type:'sine',     gain:0.18},
             {freq:1109, start:0.16, dur:0.24, type:'triangle', gain:0.2}],
};
// Sound-effect key (v1.39.5): pitch classes of D harmonic minor (D E F G A Bb C#), the notes of A freygish.
const SFX_KEY_PCS = [2,4,5,7,9,10,1];
// Tones that keep their own pitch: percussion, metal, deliberate dissonance, and the victory's D-major (Picardy) ending.
const SFX_FREE_PITCH = new Set(['squeak','heartbeat','enemyDrum','windup','sour','overkill','alloyShine','grandVictory']);
// The music moves up a key on Floors 2 and 3 (MUSIC_FLOORS in music.js); the sound effects follow it.
function sfxShift(){ return ((typeof MUSIC_FLOORS!=='undefined' && typeof S!=='undefined' && S) ? (MUSIC_FLOORS[Math.max(0,Math.min(2,S.floorIdx||0))].shift||0) : 0) + ((typeof musicLift==='function' && audioCtx) ? musicLift(audioCtx.currentTime) : 0); } // + phase 2's half-step lift (Dec 6)
function sfxInScale(m){ return SFX_KEY_PCS.includes((((m - sfxShift())%12)+12)%12); }
function sfxInKey(freq, step){
  const m0 = 69 + 12*Math.log2(freq/440) + sfxShift(); // transposed into the floor's key first, then snapped
  let m = Math.round(m0);
  if(!sfxInScale(m)){ const up = m+1, dn = m-1; m = sfxInScale(up) && (!sfxInScale(dn) || up-m0 <= m0-dn) ? up : (sfxInScale(dn) ? dn : m+2); }
  for(let k=0;k<step;k++){ do{ m++; } while(!sfxInScale(m)); }
  return 440*Math.pow(2,(m-69)/12);
}
// Pointer's bark (Dec 6): two short 'ruff's, a falling buzzy sweep through a soft low-pass; the happy one is higher and quicker.
function playBark(ctx, happy){
  const now = ctx.currentTime, hi = happy ? 1.25 : 1;
  [0, happy ? 0.11 : 0.15].forEach((t,i)=>{
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1500*hi; f.Q.value = 3;
    const f0 = (i ? 470 : 540)*hi*(0.96+Math.random()*0.08);
    o.frequency.setValueAtTime(f0, now+t); o.frequency.exponentialRampToValueAtTime(f0*0.5, now+t+0.09);
    g.gain.setValueAtTime(0.0001, now+t); g.gain.exponentialRampToValueAtTime(0.16, now+t+0.012); g.gain.exponentialRampToValueAtTime(0.0001, now+t+0.1);
    o.connect(f); f.connect(g); g.connect(ctx.destination); o.start(now+t); o.stop(now+t+0.12);
  });
}
function playTone(kind, pitchStep){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx();
  if(!ctx) return;
  if(kind==='sizzle') return playSizzle(ctx);
  if(kind==='relicJingle'){ const now = ctx.currentTime; [0,0.05,0.11].forEach((t,i)=>{ const o = ctx.createOscillator(), g = ctx.createGain(); o.type='sine'; o.frequency.value = [2637,3136,2794][i]*(0.97+Math.random()*0.06); g.gain.setValueAtTime(0.0001, now+t); g.gain.linearRampToValueAtTime(0.05, now+t+0.004); g.gain.exponentialRampToValueAtTime(0.0001, now+t+0.25); o.connect(g).connect(sfxOut(ctx)); o.start(now+t); o.stop(now+t+0.27); }); return; } // small metal charms knocking (Dec 6)
  if(kind==='bossPhase') return playBossPhase(ctx);
  if(kind==='bark' || kind==='barkHappy') return playBark(ctx, kind==='barkHappy');
  const notes = TONE_SEQUENCES[kind];
  if(!notes) return;
  const now = ctx.currentTime;
  // Each step raises the pitch by 1.5 semitones, capped at 10 steps so a
  // long combo climbs noticeably without ever shrieking into ultrasonic
  // territory. Used for the per-die 'hit' sword tone (see playStepTone()
  // in logic.js) -- every other caller passes no step and plays at its
  // normal fixed pitch.
  // Pitch ladder on a major-pentatonic scale (semitone offsets below), so a
  // run of rising notes always sounds in tune/pleasant instead of drifting
  // chromatically. Index 0 is the base note; capped at the top of the table.
  // v1.39.5 (Jeremy): every pitched sound sits in the music's key, D harmonic minor (= A freygish, the
  // "harmonic minor phrygian" of docs/music/MUSIC_SPEC.md). Each note snaps to the scale, and a ladder step
  // climbs one scale tone, so a growing path plays the freygish scale up from A. Noisy/metal tones keep their pitch.
  const step = pitchStep ? Math.min(Math.max(0, Math.floor(pitchStep)), 14) : 0;
  const keep = SFX_FREE_PITCH.has(kind);
  let first = null;
  notes.forEach(n=>{
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.type;
    let f = keep ? n.freq * Math.pow(2, (step*1.7 + (kind==='grandVictory' ? sfxShift() : 0))/12) : sfxInKey(n.freq, step);
    if(n.rel && first) f = first * n.rel; // a deliberate detune (chorus shimmer) rides on the note before it
    if(first==null) first = f;
    osc.frequency.setValueAtTime(f, now+n.start);
    // Optional downward/upward sweep (e.g. the sword-slash "swish" in
    // 'hit') -- exponentialRamp can't target 0, so freqTo is assumed >0. The sweep keeps its shape.
    if(n.freqTo) osc.frequency.exponentialRampToValueAtTime(n.freqTo*(f/n.freq), now+n.start+n.dur);
    gain.gain.setValueAtTime(0.0001, now+n.start);
    gain.gain.linearRampToValueAtTime(n.gain, now+n.start+0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now+n.start+n.dur);
    osc.connect(gain).connect(sfxOut(ctx));
    osc.start(now+n.start);
    osc.stop(now+n.start+n.dur+0.02);
  });
}

// Nov 1 (Jeremy, Sound Board: v2 "sounds more like a ghost"): a real wooden creak is not a tone but stick-slip
// friction -- the hinge grabs and lets go dozens of times a second. So: a train of tiny clicks whose rate wanders
// (slow catches, a faster groan in the middle, slowing again), each click ringing the door's wooden body (two
// resonant bands), then the door bumps to a stop. Boss doors are lower, slower and longer.
function playDoorCreak(heavy){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const now = ctx.currentTime, out = sfxOut(ctx), dur = heavy ? 1.2 : 0.8, sr = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.floor(sr*dur), sr), d = buf.getChannelData(0);
  let t = 0.02;
  while(t < dur - 0.04){
    const u = t/dur;
    // catch rate (Hz): starts slow and gritty, speeds into a groan, slows as the door swings free
    const rate = (heavy ? 30 : 30) + (heavy ? 52 : 70)*Math.sin(Math.PI*Math.min(1, u*1.15)) * (0.85 + 0.3*Math.sin(t*9));
    const amp = Math.min(1, u*8) * (1 - 0.6*u) * (0.6 + Math.random()*0.6);
    const i0 = Math.floor(t*sr), len = Math.floor(sr*0.004);
    for(let k=0; k<len && i0+k<d.length; k++) d[i0+k] += amp * (Math.random()*2-1) * Math.pow(1-k/len, 2);
    t += (1/rate) * (0.8 + Math.random()*0.4);
  }
  const src = ctx.createBufferSource(); src.buffer = buf;
  // Nov 1 (Jeremy: the boss door was "a bit too farty"): its weight now comes from the length and the bigger thud,
  // not from a low, slow body band -- the creak itself sits only a little lower than a normal door's.
  const body1 = ctx.createBiquadFilter(); body1.type = 'bandpass'; body1.frequency.value = heavy ? 470 : 520; body1.Q.value = 6;
  const body2 = ctx.createBiquadFilter(); body2.type = 'bandpass'; body2.frequency.value = heavy ? 1300 : 1500; body2.Q.value = 8;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = heavy ? 300 : 200;
  const g1 = ctx.createGain(); g1.gain.value = heavy ? 1.0 : 1.3;
  const g2 = ctx.createGain(); g2.gain.value = heavy ? 0.9 : 0.7;
  src.connect(hp);
  hp.connect(body1).connect(g1).connect(out);
  hp.connect(body2).connect(g2).connect(out);
  src.start(now); src.stop(now+dur);
  // the door stops: a dull wooden bump
  const th = ctx.createOscillator(), tg = ctx.createGain(); th.type = 'sine';
  const t0 = now + dur*0.95;
  th.frequency.setValueAtTime(heavy ? 85 : 120, t0); th.frequency.exponentialRampToValueAtTime(heavy ? 50 : 70, t0+0.16);
  tg.gain.setValueAtTime(0.0001, t0); tg.gain.exponentialRampToValueAtTime(heavy ? 0.4 : 0.3, t0+0.01); tg.gain.exponentialRampToValueAtTime(0.0001, t0+0.2);
  th.connect(tg).connect(out); th.start(t0); th.stop(t0+0.22);
  playNoiseBurst(ctx, t0, 0.09, heavy ? 0.24 : 0.18, 'lowpass', 300, 0.7);
}

// A tray scramble gets its own noise-based rattle rather than another
// TONE_SEQUENCES oscillator entry -- a handful of short bandpass-filtered
// noise bursts at randomized pitch/timing reads as actual dice tumbling and
// knocking together, which a clean sine/square blip never could. Trails off
// in both timing and volume like real dice settling after a throw.
// Builds and schedules a single short decaying-noise burst through a
// bandpass/lowpass/highpass filter -- the shared building block behind both
// the dice-rattle and the player-hit crash below, since neither reads
// convincingly from pure oscillator tones the way TONE_SEQUENCES handles
// everything else.
function playNoiseBurst(ctx, startTime, dur, gainPeak, filterType, filterFreq, filterQ){
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate*dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for(let j=0;j<bufferSize;j++) data[j] = (Math.random()*2-1) * Math.pow(1-j/bufferSize, 1.5);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = filterFreq;
  if(filterQ!=null) filter.Q.value = filterQ;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime+dur);
  src.connect(filter).connect(gain).connect(sfxOut(ctx));
  src.start(startTime);
  src.stop(startTime+dur+0.01);
}

// A handful of dice tumbling: a soft low rumble bed (several dice sliding/
// knocking together) under a cluster of short, irregularly-timed knocks at
// varied pitch -- irregular gaps and per-knock randomness read as several
// loose objects colliding, where evenly-spaced identical clicks read as a
// machine. Knocks taper off in both volume and spacing as they "settle".
// Boss phase sounds (Dec 6). Sizzle (Kat's idea: the Heating Elemental cools and hisses at half health): a hiss that
// swells and fades (high-passed noise) with a scatter of tiny pops, like water on a hot pan.
function playSizzle(ctx){
  const now = ctx.currentTime + 0.01, out = sfxOut(ctx), dur = 1.4;
  const len = Math.floor(ctx.sampleRate*dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for(let j=0;j<len;j++){ const u = j/len, env = Math.min(1, u*8) * Math.pow(1-u, 1.4); d[j] = (Math.random()*2-1) * env * (0.55 + 0.45*Math.random()); }
  const src = ctx.createBufferSource(); src.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(5200, now); hp.frequency.linearRampToValueAtTime(3200, now+dur);
  const g = ctx.createGain(); g.gain.value = 0.16;
  src.connect(hp).connect(g).connect(out); src.start(now); src.stop(now+dur+0.02);
  for(let k=0;k<14;k++){ const t = now + 0.04 + Math.pow(Math.random(), 1.6)*1.0; playNoiseBurst(ctx, t, 0.012 + Math.random()*0.02, 0.10 + Math.random()*0.12, 'bandpass', 2500 + Math.random()*4000, 4); }
}
// A Big Boss entering phase 2: a low growl that falls (two detuned saws through a closing low-pass) under a deep thump
// and a dark minor-second clang (D and Eb, in the music's key).
function playBossPhase(ctx){
  const now = ctx.currentTime + 0.01, out = sfxOut(ctx);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1400, now); lp.frequency.exponentialRampToValueAtTime(220, now+1.1); lp.Q.value = 6;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.2, now+0.06); g.gain.exponentialRampToValueAtTime(0.0001, now+1.2);
  lp.connect(g).connect(out);
  [73.4, 75.2].forEach(f=>{ const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f*1.5, now); o.frequency.exponentialRampToValueAtTime(f*0.75, now+1.1); o.connect(lp); o.start(now); o.stop(now+1.25); });
  const th = ctx.createOscillator(), tg = ctx.createGain(); th.type = 'sine'; th.frequency.setValueAtTime(120, now); th.frequency.exponentialRampToValueAtTime(38, now+0.35);
  tg.gain.setValueAtTime(0.35, now); tg.gain.exponentialRampToValueAtTime(0.0001, now+0.4); th.connect(tg).connect(out); th.start(now); th.stop(now+0.45);
  [587.3, 622.3].forEach((f,i)=>{ const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'square'; o.frequency.value = f;
    og.gain.setValueAtTime(0.0001, now+0.05); og.gain.linearRampToValueAtTime(0.05, now+0.06); og.gain.exponentialRampToValueAtTime(0.0001, now+0.9); o.connect(og).connect(out); o.start(now+0.05); o.stop(now+0.95); });
  playNoiseBurst(ctx, now, 0.25, 0.25, 'lowpass', 900, 1);
}

// Kill impact (Nov 14, Jeremy: no sound played at the impact frame of a plain kill): the blow itself, landing with the ink
// panel: a fast downward noise slash, a deep thump and a sharp crack; heavier for bosses and overkills. Plays even when
// Reduce Motion skips the frame (the sound is not motion).
function playKillImpact(big){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const now = ctx.currentTime + 0.005, out = sfxOut(ctx), k = big ? 1.3 : 1;
  // slash: band-passed noise sweeping down
  const len = Math.floor(ctx.sampleRate*0.16), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i] = (Math.random()*2-1) * (1 - i/len);
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), sg = ctx.createGain(); src.buffer = buf;
  bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(4200, now); bp.frequency.exponentialRampToValueAtTime(700, now+0.14);
  sg.gain.setValueAtTime(0.0001, now); sg.gain.exponentialRampToValueAtTime(0.42*k, now+0.012); sg.gain.exponentialRampToValueAtTime(0.0001, now+0.16);
  src.connect(bp).connect(sg).connect(out); src.start(now); src.stop(now+0.17);
  // thump
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(big ? 120 : 140, now+0.02); o.frequency.exponentialRampToValueAtTime(big ? 38 : 48, now+0.24);
  g.gain.setValueAtTime(0.0001, now+0.02); g.gain.exponentialRampToValueAtTime(0.6*k, now+0.03); g.gain.exponentialRampToValueAtTime(0.0001, now+(big ? 0.38 : 0.28));
  o.connect(g).connect(out); o.start(now+0.02); o.stop(now+0.4);
  // crack
  if(typeof playNoiseBurst==='function') playNoiseBurst(ctx, now+0.018, 0.02, 0.32*k, 'highpass', 2600, 0.8);
}
// Nov 14 (Jeremy: a sound for the boss bending its health bar): an iron bar groaning under the weight, timed to the
// bar's sag (bossDropIn's 0.75 s SMIL: dips past rest by ~0.28 s, springs back by ~0.54 s, settles): a low sawtooth
// falling through a narrow band-pass with a fast flutter (the strain), a short rising twang as it springs back, two
// rivet ticks as it settles.
function playBarBend(){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const now = ctx.currentTime + 0.02, out = sfxOut(ctx);
  // the groan
  const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(150, now); o.frequency.exponentialRampToValueAtTime(92, now+0.3); o.frequency.exponentialRampToValueAtTime(104, now+0.5);
  bp.type = 'bandpass'; bp.frequency.setValueAtTime(950, now); bp.frequency.exponentialRampToValueAtTime(620, now+0.3); bp.Q.value = 7;
  lfo.type = 'square'; lfo.frequency.value = 34; lg.gain.value = 0.5; am.gain.value = 0.5; lfo.connect(lg).connect(am.gain);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.32, now+0.05); g.gain.setValueAtTime(0.32, now+0.22); g.gain.exponentialRampToValueAtTime(0.0001, now+0.5);
  o.connect(bp).connect(am).connect(g).connect(out); o.start(now); lfo.start(now); o.stop(now+0.52); lfo.stop(now+0.52);
  // the spring back
  const t = ctx.createOscillator(), tg = ctx.createGain(), t1 = now + 0.3;
  t.type = 'triangle'; t.frequency.setValueAtTime(196, t1); t.frequency.exponentialRampToValueAtTime(262, t1+0.1);
  tg.gain.setValueAtTime(0.0001, t1); tg.gain.exponentialRampToValueAtTime(0.16, t1+0.01); tg.gain.exponentialRampToValueAtTime(0.0001, t1+0.26);
  t.connect(tg).connect(out); t.start(t1); t.stop(t1+0.3);
  // rivets settling
  if(typeof playNoiseBurst==='function'){ playNoiseBurst(ctx, now+0.56, 0.012, 0.16, 'highpass', 3200, 0.7); playNoiseBurst(ctx, now+0.66, 0.01, 0.1, 'highpass', 3800, 0.7); }
}
function playDiceRollSound(){
  // Nov 1 (Jeremy, Sound Board: "sounds more like a deck of cards"): the old soft rumble bed and dense noise bursts
  // read as shuffling. Dice are a few hard, separate objects: each one bounces 3-4 times, its clicks getting closer
  // together and quieter (like a ball bouncing to rest), each click a sharp tap with a short woody ring.
  if(!PREFS.sound) return;
  const ctx = getAudioCtx();
  if(!ctx) return;
  const now = ctx.currentTime, out = sfxOut(ctx);
  const tap = (at, gain, ring)=>{
    playNoiseBurst(ctx, at, 0.012, gain, 'highpass', 2200, 0.7);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(ring, at);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain*0.35, at+0.002); g.gain.exponentialRampToValueAtTime(0.0001, at+0.045);
    o.connect(g).connect(out); o.start(at); o.stop(at+0.06);
  };
  const dice = juiceLow() ? 3 : 5;
  for(let k=0;k<dice;k++){
    let at = now + 0.01 + k*0.045 + Math.random()*0.04, gap = 0.09 + Math.random()*0.05, g = 0.3*(0.8+Math.random()*0.4);
    const ring = 1300 + Math.random()*1400;
    for(let b=0;b<4;b++){ tap(at, g, ring*(1+(Math.random()-0.5)*0.05)); at += gap; gap *= 0.62; g *= 0.55; }
  }
  // Landing click-clacks in the tray's dice materials (v1.39.3), after the bounces. The 3D roll (Nov 13) plays its own,
  // one per landing as each die settles (cubeLandClick), so the magic chime is the magic die touching down.
  if(typeof cubeRollOn==='function' && cubeRollOn()) return;
  const mats = diceMaterials();
  const clacks = juiceLow() ? 2 : 4;
  for(let i=0;i<clacks;i++){
    const at = 0.3 + i*(0.2/clacks) + Math.random()*0.02;
    playMaterialClack(ctx, now+at, mats[i % mats.length], i);
  }
}
// One die of the 3D roll landing, in its own material. Every loot die (magic, gilded, alloy) gets its click; wood
// dice are thinned to a few (4, or 2 on Low Intensity) at least 70 ms apart, so 16 landings never turn into a rattle.
// A Minion-covered die lands as wood: its click must not give away the die underneath.
function cubeLandClick(cell, st){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx(); if(!ctx) return;
  const cat = cell && !cell.minion && cell.die ? cell.die.cat : '';
  const mat = (cat==='magic' || cat==='gilded' || cat==='alloy') ? cat : 'wood';
  const t = performance.now();
  if(mat==='wood'){
    if(st.wood >= (juiceLow() ? 2 : 4) || t - st.lastWood < 70) return;
    st.wood++; st.lastWood = t;
  }
  playMaterialClack(ctx, ctx.currentTime, mat, st.n++ % 4);
}
// Loot tier of each die in the tray, best first, so the most special dice are heard first.
function diceMaterials(){
  const order = {magic:0, gilded:1, alloy:2};
  const m = ((typeof S!=='undefined' && S && S.tray) ? S.tray : []).map(c=>c && c.die && order[c.die.cat]!=null ? c.die.cat : 'wood');
  const special = m.filter(x=>x!=='wood').sort((a,b)=>order[a]-order[b]);
  return special.length ? [...special.slice(0,3), 'wood', 'wood', 'wood'] : ['wood'];
}
// One die landing: wood = a short knock, alloy = a dull metal tick, gilded = a bright ring, magic = a glass chime.
function playMaterialClack(ctx, t, mat, i){
  const ping = (freq, dur, gain, type)=>{
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type||'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t+0.004); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g).connect(sfxOut(ctx)); o.start(t); o.stop(t+dur+0.02);
  };
  const j = 1 + (Math.random()-0.5)*0.08;
  if(mat==='alloy'){ playNoiseBurst(ctx, t, 0.02, 0.12, 'highpass', 3000, 0.7); ping(1700*j, 0.12, 0.05, 'triangle'); ping(2550*j, 0.08, 0.025); }
  else if(mat==='gilded'){ playNoiseBurst(ctx, t, 0.015, 0.1, 'highpass', 4000, 0.7); ping(2350*j, 0.3, 0.05); ping(3520*j, 0.22, 0.03); ping(5900*j, 0.12, 0.015); }
  else if(mat==='magic'){ ping(1568*j, 0.4, 0.045); ping(2349*j, 0.35, 0.03); ping(3136*j, 0.3, 0.02); }
  else playNoiseBurst(ctx, t, 0.03, 0.2, 'highpass', 2400+i*350, 0.7);
}
// v1.39.3: a single Reroll is one die, not the whole tray: two quick tumbles and a landing in that die's material.
function playRerollSound(die){
  // Nov 1 (Jeremy): lower and hollower -- the die tumbles in a cupped hand: two low, round knocks, then it lands.
  if(!PREFS.sound) return;
  const ctx = getAudioCtx();
  if(!ctx) return;
  const now = ctx.currentTime, out = sfxOut(ctx);
  const knock = (at, f, gain)=>{
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f*0.8, at+0.07);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at+0.003); g.gain.exponentialRampToValueAtTime(0.0001, at+0.09);
    o.connect(g).connect(out); o.start(at); o.stop(at+0.1);
    playNoiseBurst(ctx, at, 0.025, gain*0.5, 'bandpass', f*2.2, 2);
  };
  knock(now, 300, 0.22); knock(now+0.08, 360, 0.18);
  const cat = die && die.cat;
  playMaterialClack(ctx, now+0.16, (cat==='alloy'||cat==='gilded'||cat==='magic') ? cat : 'wood', 2);
}

// A sharp, broadband noise "crash" (the breaking/clattering sound of a real
// impact) layered over a low pitch-dropping thump for weight -- carries
// more visceral punch than an oscillator tone alone, and stays pitched well
// below the enemy-facing sword-slash 'hit' tone so the two don't blur.
function playPlayerHitSound(){
  if(!PREFS.sound) return;
  const ctx = getAudioCtx();
  if(!ctx) return;
  const now = ctx.currentTime;
  playNoiseBurst(ctx, now, 0.22, 0.38, 'highpass', 650);
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(55, now+0.16);
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.26, now+0.01);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now+0.18);
  osc.connect(oscGain).connect(sfxOut(ctx));
  osc.start(now);
  osc.stop(now+0.2);
}

// ---- Haptics: a short vibrate on mobile when taking damage or crossing
// into the low-health danger zone. Silently no-ops where unsupported. ----
function vibrate(pattern){
  if(PREFS.vibration===false || PREFS.reducedMotion) return;
  try{ if(navigator.vibrate) navigator.vibrate(pattern); }catch(e){}
}
// Low intensity: smaller shakes, fewer particles, no hit-stop. (Reduce Motion
// still turns movement off entirely.)
function juiceLow(){ return !!PREFS.lowIntensity || SLOW_DEVICE; }
// Slow phones (Nov 25, slow-phone check: at budget-phone speed the dice roll ran at 19 fps with a 317 ms freeze): frames are
// timed while a turn plays or the dice roll; if the median frame is slower than ~35 fps (or 1 in 10 frames freezes), the lighter effects (the same as
// Settings > Gentler effects) switch on by themselves for the rest of the session. Fast devices never change.
let SLOW_DEVICE = false;
// Dec 21 (hitch hunt): the frames timed while a turn plays or the dice roll are also kept per fight and filed with the
// run's play data as a 'frames' event when the fight ends (takeFrameStats, called from teleLog), so real phones can be
// compared from build to build. Timing still runs only while something plays; idle costs nothing.
let FRAME_LOG = [];
function takeFrameStats(){
  const f = FRAME_LOG; FRAME_LOG = [];
  if(f.length < 10) return null;
  const s = f.slice().sort((a,b)=>a-b), q = p=> Math.round(s[Math.min(s.length-1, Math.floor(s.length*p))]);
  const out = { n:f.length, med:q(.5), p95:q(.95), worst:Math.round(s[s.length-1]), over50:f.filter(x=>x>50).length, over100:f.filter(x=>x>100).length, slow:SLOW_DEVICE?1:0 };
  // Dec 24 (frame data: a phone that started smooth got slower through the run and was never switched, since the check
  // below only judges the first few rolls): each fight's frames are judged again when it ends. Slow on average, or more
  // than 1 frame in 20 freezing past 100 ms, turns the lighter effects on (Nick's smooth phone: 1-3%; the slowing one: up to 18%).
  if(!SLOW_DEVICE && out.n >= 60 && (out.med > 28 || out.over100 > out.n*0.05)){ SLOW_DEVICE = true; try{ teleLog('slow_device', {median:out.med, fight:1, over100:out.over100, n:out.n}); }catch(e){} }
  return out;
}
(function(){
  if(typeof window==='undefined' || !window.requestAnimationFrame) return;
  let last = 0, f = [], checks = 0, judged = false;
  const loop = t=>{
    const busy = typeof S!=='undefined' && S && (S.transitioning || document.querySelector('#tray > .roll-layer'));
    if(busy && last && !document.hidden){ const dt = t - last; if(dt > 4 && dt < 1000){ if(FRAME_LOG.length < 4000) FRAME_LOG.push(dt); if(dt < 250) f.push(dt); } }
    if(!busy){ last = 0; setTimeoutRaw(()=>requestAnimationFrame(loop), 400); return; } // idle: check again in a moment, no frame loop (Nov 25)
    last = t;
    if(!judged && f.length >= 90){ const sorted = f.slice().sort((a,b)=>a-b), m = sorted[45], long = f.filter(x=>x>50).length; f = []; checks++;
      // slow on average, or one frame in ten freezing
      if(m > 28 || long >= 9){ SLOW_DEVICE = true; judged = true; try{ teleLog('slow_device', {median:Math.round(m)}); }catch(e){} } // stays on
      else if(checks >= 3) judged = true; } // three good windows: a fast device
    requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();

function applyReducedMotionClass(){
  document.body.classList.toggle('reduced-motion', !!PREFS.reducedMotion);
  document.body.classList.toggle('large-text', !!PREFS.largeText); // Oct 25 (Jeremy): bigger reading text in pop-ups and tooltips
}

// ---- Screen shake: a brief full-viewport shake for the two biggest combat
// moments (Boss kill, Overkill), layered on top of the existing kill-callout
// banner/sound so the impact registers physically, not just visually.
// Re-triggerable back-to-back (forced reflow) since a Boss kill that's also
// an Overkill fires this once at 'big' only -- see onEncounterDefeated.
// A quick punch on the enemy card when a die lands: scale/tilt/brighten, sized by
// how hard the hit was (tier 1-3). Restarts cleanly on back-to-back hits.
function impactPulse(tier){
  if(PREFS.reducedMotion) return;
  const n = document.querySelector('#enc-panel .enc-card-col');
  if(!n) return;
  n.style.setProperty('--impact-scale', [1,1.03,1.05,1.08][tier]);
  n.style.setProperty('--impact-rot', (Math.random()<0.5?-1:1)*[0,0.6,1,1.6][tier]+'deg');
  n.style.setProperty('--impact-dur', [0.18,0.2,0.24,0.3][tier]+'s');
  n.classList.remove('enc-impact'); void n.offsetWidth; n.classList.add('enc-impact');
}

function screenShake(intensity){
  if(RK.el) relicKeysJingle(intensity==='big' ? 7 : 4);
  if(PREFS.reducedMotion) return;
  const wrap = document.querySelector('.wrap');
  if(!wrap) return;
  wrap.classList.remove('screen-shake-big','screen-shake-small');
  void wrap.offsetWidth; // force reflow so re-adding the class restarts the animation
  wrap.classList.add(intensity==='big' && !juiceLow() ? 'screen-shake-big' : 'screen-shake-small');
}

// ---- Transient FX registry (cosmetic only -- never saved; timestamps are performance.now()) ----
const UIFX = {ticks:[], quests:[], flareAt:-1e9, vsAt:-1e9};
function fxTick(side,type,amt){ if(amt>0) UIFX.ticks.push({side,type,amt,t:performance.now()}); }
// Nov 8 (playtest: "never sure whether Fumble or Acid Potion was on me or on the enemy"): when a D.O.T. lands, a label
// floats up over whoever got it, in that side's color (yours blue, the monster's red): "D.O.T. 2 → Filament Bunny" or
// "D.O.T. 1 → You". Lives on <body>, so redraws don't cut it short; several in a row stack upward.
function dotLandFx(side, amt){
  try{
    if(!(amt>0) || !S || !S.encounter) return;
    const fig = document.querySelector(side==='player' ? '#enc-panel .fo-player .fo-fig' : '#enc-panel .fo-enemy .fo-fig');
    if(!fig) return;
    const art = fig.querySelector('img,svg,.fo-img') || fig; // the player's fig box is 0 wide: measure the picture
    let r = art.getBoundingClientRect();
    if(!r.width){ const sideEl = fig.closest('.fo-side') || fig, sr = sideEl.getBoundingClientRect(); r = {left:sr.left, width:sr.width, top:r.height ? r.top : sr.top, height:r.height || 90}; } // picture not decoded yet
    if(!r.width) return;
    const n = document.querySelectorAll('.dot-land.dl-'+side).length;
    const who = side==='player' ? 'You' : S.encounter.name;
    const el = document.createElement('div');
    el.className = 'dot-land dl-'+side + (PREFS.reducedMotion ? ' dl-still' : '');
    el.innerHTML = `${iconSpanSolid('dot')}<b>D.O.T. ${Math.round(amt*10)/10}</b><span class="dl-arrow">→</span><span class="dl-who">${who}</span>`;
    el.style.left = (r.left + r.width/2) + 'px';
    el.style.top = (r.top + r.height*0.35 - n*22) + 'px';
    document.body.appendChild(el);
    setTimeout(()=>{ if(el.parentNode) el.parentNode.removeChild(el); }, 1700);
  }catch(err){}
}
// Nov 12 (E3 crescendo): the turn's total slams onto the monster. On <body>, like dotLandFx, so playback redraws keep it.
function turnTotalStamp(tot, tier){
  try{
    document.querySelectorAll('.turn-total').forEach(n=>n.remove());
    const fig = document.querySelector('#enc-panel .fo-enemy .fo-fig'); if(!fig) return;
    const art = fig.querySelector('img,svg,.fo-img') || fig; let r = art.getBoundingClientRect();
    if(!r.width){ const sr = (fig.closest('.fo-side')||fig).getBoundingClientRect(); r = {left:sr.left, width:sr.width, top:sr.top, height:sr.height||90}; }
    if(!r.width) return;
    const el = document.createElement('div');
    el.className = `turn-total tt-${tier}` + (PREFS.reducedMotion ? ' tt-still' : '');
    el.innerHTML = `<b>${Math.round(tot*10)/10}</b><span>damage</span>`;
    el.style.left = Math.min(window.innerWidth-60, Math.max(60, r.left + r.width/2)) + 'px';
    el.style.top = (r.top + r.height*0.36) + 'px';
    el.style.setProperty('--tt-rot', (tier%2 ? -6 : 5) + 'deg');
    document.body.appendChild(el);
    setTimeout(()=>{ if(el.parentNode) el.parentNode.removeChild(el); }, 1400);
  }catch(err){}
}
function tickFloatersHTML(side){
  const now=performance.now(); UIFX.ticks=UIFX.ticks.filter(x=>now-x.t<1300);
  return UIFX.ticks.filter(x=>x.side===side).map((x,k)=>`<span class="tick-float tf-${x.type}" style="animation-delay:-${Math.round(now-x.t)}ms; --k:${k%3}">${iconSpan(x.type)}${x.type==='block'?`<b>${x.amt}</b>&nbsp;blocked`:`<b>${x.type==='dot'?'-':'+'}${x.amt}</b>`}</span>`).join('');
}
// Oct 31 (Jeremy, weak spots P1): a finished quest gets its own beat at the end of the turn: its stamp and "Quest done!"
// chip land 0.35 s after the damage total, and a second quest 0.35 s after that, instead of everything in one instant.
const QUEST_BEAT = 350;
function questBeat(){ // the "Quest complete" message comes first (sourceChip), then fxQuest: both use the same beat
  const now = performance.now();
  const t = Math.max(now + QUEST_BEAT, (UIFX.lastBeat||0) + QUEST_BEAT);
  UIFX.lastBeat = t; UIFX.pendingBeat = {t};
  return t;
}
function fxQuest(name,i){
  const t = UIFX.pendingBeat ? UIFX.pendingBeat.t : questBeat(); UIFX.pendingBeat = null;
  UIFX.quests.push({name,i,t});
  setTimeout(()=>{ try{ if(!PREFS.reducedMotion) spawnParticleBurstAtEl('.fo-quests-float', ['#ffd76a','#fff5d6','#e0603a']); }catch(e){} }, Math.max(0, t - performance.now()) + 160);
}
function questStampAttrs(name,i){
  const now=performance.now(); UIFX.quests=UIFX.quests.filter(x=>now-x.t<1200);
  const q=UIFX.quests.find(x=>x.name===name&&x.i===i);
  return q ? {cls:'q-stamp', style:` style="--qd:${Math.round(q.t-now)}ms"`} : {cls:'', style:''};
}
// Hit-stop: a brief freeze of every running animation plus a white-hot flash on the target.
function hitStop(ms){
  if(PREFS.reducedMotion || juiceLow()) return;
  document.body.classList.add('hit-stop');
  clearTimeout(hitStop._t);
  hitStop._t = setTimeout(()=>document.body.classList.remove('hit-stop'), ms);
}
// Impact frames on a kill (Nov 4, Jeremy): the comic/anime beat at the moment of the blow. During the hit-stop the
// room flips to a stark ink negative for one frame, then a high-contrast frame with speed lines bursting out of the
// enemy, then snaps back. Bosses get an extra negative frame. Off with Reduce Motion or Low intensity (it flashes).
// Kill impact frame (Nov 4, redone after Jeremy: the flickering negative read as a glitch). A held comic-style panel
// over the doorway: a see-through paper wash, the monster as an ink silhouette punched slightly forward, ink speed lines
// aimed at it (bosses hold it a little longer). Then it eases out instead of cutting. Nothing in the
// room itself is filtered, so the room never flickers.
function impactFrames(big){
  if(PREFS.reducedMotion || juiceLow()) return;
  const fig = document.querySelector('#enc-panel .fo-enemy .fo-fig'), card = document.querySelector('#enc-panel .enc-card');
  if(!fig || !card) return;
  const art = fig.querySelector('img') || fig.querySelector('.fo-img') || fig;
  // everything is measured in the card's own px (the PC layout zooms the room, Nov 14): screen px / zoom
  const z = card.currentCSSZoom || 1, R0 = art.getBoundingClientRect(), C0 = card.getBoundingClientRect();
  const c = { left:0, top:0, width:C0.width/z, height:C0.height/z }, r = { left:(R0.left - C0.left)/z, top:(R0.top - C0.top)/z, width:R0.width/z, height:R0.height/z };
  if(!r.width || !c.width) return;
  const cx = r.left + r.width/2 - c.left, cy = r.top + r.height*0.5 - c.top, R = Math.hypot(c.width, c.height);
  let lines = '';
  for(let i=0;i<22;i++){ // Nov 4 middle ground: fewer, thinner lines that stop short of the monster
    const a = (i/22)*Math.PI*2 + ((i*7)%5-2)*0.03, w = 0.014 + (i%3)*0.008, r0 = Math.max(r.width, r.height)*(0.8 + (i%4)*0.1);
    const p = (ang, rad)=>`${(cx+Math.cos(ang)*rad).toFixed(1)},${(cy+Math.sin(ang)*rad).toFixed(1)}`;
    lines += `<polygon points="${p(a-w, R)} ${p(a+w, R)} ${p(a, r0)}"/>`;
  }
  const ov = document.createElement('div'); ov.className = 'impact-frame';
  // on the phone the frame is fixed over the card; in a zoomed room it lives inside the room panel, so it zooms with it
  const host = z !== 1 && card.offsetParent ? card.offsetParent : null;
  let ox = C0.left, oy = C0.top;
  if(host){ ox = 0; oy = 0; let n = card; while(n && n !== host){ ox += n.offsetLeft; oy += n.offsetTop; n = n.offsetParent; } }
  ov.style.cssText = `${host?'position:absolute;':''}left:${ox}px;top:${oy}px;width:${c.width}px;height:${c.height}px;--ifx:${(cx/c.width*100).toFixed(1)}%;--ify:${(cy/c.height*100).toFixed(1)}%;` + (card.style.clipPath ? `clip-path:${card.style.clipPath};` : '');
  ov.innerHTML = `<svg viewBox="0 0 ${c.width.toFixed(1)} ${c.height.toFixed(1)}" width="100%" height="100%" aria-hidden="true">${lines}</svg>`;
  let sil = null;
  if(art.tagName === 'IMG'){
    sil = art.cloneNode(false); sil.removeAttribute('class'); sil.removeAttribute('style'); sil.className = 'if-sil';
    const flip = /scaleX\(-1\)|matrix\(-1/.test(getComputedStyle(art).transform) || art.classList.contains('fo-flip');
    sil.style.cssText = `left:${r.left-c.left}px;top:${r.top-c.top}px;width:${r.width}px;height:${r.height}px;--flip:${flip?-1:1};`;
    ov.appendChild(sil);
  }
  (host || document.body).appendChild(ov);
  const steps = big ? [['if-a',0],['if-out',190],[null,400]] : [['if-a',0],['if-out',110],[null,300]]; // no reversed frame (too intense, Jeremy Nov 4)
  steps.forEach(([cls,t])=> setTimeout(()=>{
    if(!cls){ if(ov.parentNode) ov.parentNode.removeChild(ov); return; }
    ov.classList.remove('if-a','if-b'); if(cls==='if-out') ov.classList.add(ov.dataset.last||'if-a', 'if-out'); else { ov.classList.add(cls); ov.dataset.last = cls; }
  }, t));
}
// Camp upgrade: clones of the dice being combined fly into the new die's tile.
function flyDiceToFuse(cat, level, run){
  if(more3dOn() && !PREFS.reducedMotion){ try{ trainCubes(cat, level, run); return; }catch(e){} }
  let clones=[];
  try{
    if(!PREFS.reducedMotion){
      const name = basic(cat,level).name;
      const tiles=[...document.querySelectorAll('.camp-die-tile')].filter(t=>(t.title||'').startsWith(name));
      for(let k=0;k<3&&tiles.length;k++){
        const t=tiles[k%tiles.length], r=t.getBoundingClientRect(), c=t.cloneNode(true);
        c.removeAttribute('id'); c.className+=' fuse-fly';
        c.style.cssText=`position:fixed;left:${r.left+(tiles.length<3?(k-1)*10:0)}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:9999;pointer-events:none;`;
        document.body.appendChild(c); clones.push(c);
      }
    }
  }catch(e){}
  run();
  try{
    const target=document.querySelector('.camp-die-tile.fuse-flash');
    const tr=target?target.getBoundingClientRect():{left:innerWidth/2-20,top:innerHeight/2-20,width:40,height:40};
    clones.forEach((c,k)=>{
      const r=c.getBoundingClientRect();
      const dx=(tr.left+tr.width/2)-(r.left+r.width/2), dy=(tr.top+tr.height/2)-(r.top+r.height/2);
      c.style.transition=`transform .34s cubic-bezier(.5,0,.8,.4) ${k*40}ms, opacity .34s ease-in ${k*40}ms`;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{ c.style.transform=`translate(${dx}px,${dy}px) scale(.35) rotate(${(k-1)*40}deg)`; c.style.opacity='.15'; }));
      setTimeout(()=>c.remove(), 520+k*40);
    });
  }catch(e){ clones.forEach(c=>c.remove()); }
}

// Passive doorway atmosphere: warm light breathing around the two torches plus a few dust motes drifting through it.
// Delays are tied to the clock so render() rebuilding the DOM doesn't restart the loops.
function hallFxHTML(){
  const t=performance.now();
  const motes=[0,1,2,3,4,5,6,7,8,9].map(i=>{
    const dur=9000+(i*1370)%7000;
    return `<i style="left:${(i*37+11)%84+8}%;top:${(i*53)%55+30}%;--sz:${(2+(i%3)*0.8).toFixed(1)}px;--dx:${((i%2)?1:-1)*(8+(i*5)%14)}px;animation-duration:${dur}ms;animation-delay:-${Math.round(t%dur)}ms"></i>`;
  }).join('');
  const f1=3100, f2=2300;
  return `<div class="hall-fx" aria-hidden="true"><b class="hf-wall"></b><b class="hf-ledge"></b><b class="hf-glow hf-l" style="animation-delay:-${Math.round(t%f1)}ms"></b><b class="hf-glow hf-r" style="animation-delay:-${Math.round(t%f2)}ms"></b>${motes}</div>`;
}

// ---- Particle burst: a quick radial confetti-style burst of small colored
// chips from a screen point. Pure CSS-transition driven -- each chip is a
// positioned div given a random fly-out vector via custom properties, then
// removed from the DOM once its animation ends.
function spawnParticleBurst(x, y, palette){
  if(PREFS.reducedMotion) return;
  let layer = document.getElementById('particle-layer');
  if(!layer){
    layer = document.createElement('div');
    layer.id = 'particle-layer';
    document.body.appendChild(layer);
  }
  const n = juiceLow() ? 8 : 16;
  for(let i=0;i<n;i++){
    const chip = document.createElement('div');
    chip.className = 'particle-chip';
    const angle = (Math.PI*2*i/n) + Math.random()*0.4;
    const dist = 40 + Math.random()*55;
    const dx = Math.cos(angle)*dist, dy = Math.sin(angle)*dist;
    chip.style.left = x+'px'; chip.style.top = y+'px';
    chip.style.background = palette[i % palette.length];
    chip.style.setProperty('--dx', dx+'px');
    chip.style.setProperty('--dy', dy+'px');
    chip.style.setProperty('--rot', (Math.random()*360-180)+'deg');
    layer.appendChild(chip);
    chip.addEventListener('animationend', ()=> chip.remove());
  }
}

// Anchors a particle burst to wherever the encounter's portrait currently
// sits on screen -- called from onEncounterDefeated (logic.js) before
// render() swaps that portrait out for the loot screen, so the element is
// still there to measure.
function spawnParticleBurstAtPortrait(palette){
  const portrait = document.querySelector('.enc-portrait');
  if(!portrait) return;
  const r = portrait.getBoundingClientRect();
  spawnParticleBurst(r.left+r.width/2, r.top+r.height/2, palette);
}

// Same idea, anchored to an arbitrary element's center -- for juice moments
// that aren't tied to the encounter portrait (equipping a Loot die, a Floor
// transition). Falls back to the viewport center if the element isn't
// found, so a selector miss never throws.
function spawnParticleBurstAtEl(selector, palette){
  const node = document.querySelector(selector);
  const r = node ? node.getBoundingClientRect() : {left:window.innerWidth/2, top:window.innerHeight/2, width:0, height:0};
  spawnParticleBurst(r.left+r.width/2, r.top+r.height/2, palette);
}

// ---- Confetti rain: a bigger, longer, whole-screen celebration reserved
// for the one moment in the game that deserves it -- clearing the whole
// dungeon. Pieces fall from above the viewport with random horizontal
// drift/rotation/timing, over ~2-3s, vs. the quick radial burst used for
// every other juice moment (equip, floor-up, Boss kill, Overkill).
function spawnConfettiRain(){
  if(PREFS.reducedMotion) return;
  let layer = document.getElementById('particle-layer');
  if(!layer){
    layer = document.createElement('div');
    layer.id = 'particle-layer';
    document.body.appendChild(layer);
  }
  const palette = ['#ffd76a','#ff8a3d','#8fd0ff','#9affa0','#ff6ad5','#fff5d6'];
  const n = juiceLow() ? 24 : 50;
  for(let i=0;i<n;i++){
    const chip = document.createElement('div');
    chip.className = 'confetti-chip';
    chip.style.left = (Math.random()*window.innerWidth)+'px';
    chip.style.background = palette[i % palette.length];
    chip.style.animationDelay = (Math.random()*0.6)+'s';
    chip.style.animationDuration = (1.8 + Math.random()*1.2)+'s';
    chip.style.setProperty('--drift', (Math.random()*160-80)+'px');
    chip.style.setProperty('--rot', (Math.random()*720-360)+'deg');
    layer.appendChild(chip);
    chip.addEventListener('animationend', ()=> chip.remove());
  }
}

// Victory loot rain (Dec 6, Jeremy: "a rain of all the portraits of owned items"): every loot die the hero finished with
// (tray and Back Pocket, those with a picture) tumbles down the screen with the confetti, each a few times over, in two
// waves. Big enough to recognise, a dark ink outline like the art's.
function spawnLootRain(){
  if(PREFS.reducedMotion || !S) return;
  const own = [...(S.tray||[]).map(c=>c && !c.minion && c.die), ...(S.backPocket||[])].filter(d=> d && LOOT_ART[d.name] && d.cat!=='attack' && d.cat!=='maneuver');
  const names = [...new Set(own.map(d=>d.name))]; if(!names.length) return;
  let layer = document.getElementById('particle-layer'); if(!layer){ layer = document.createElement('div'); layer.id = 'particle-layer'; document.body.appendChild(layer); }
  const total = Math.max(14, Math.min(juiceLow() ? 16 : 30, names.length*4)), W = window.innerWidth;
  for(let i=0;i<total;i++){
    const name = names[i % names.length], im = document.createElement('img');
    im.className = 'loot-rain'; im.src = LOOT_ART[name]; im.alt = '';
    const size = 40 + Math.random()*26;
    im.style.width = size+'px'; im.style.left = ((i/total)*W + (Math.random()-.5)*W/total*2 - size/2)+'px';
    im.style.animationDelay = (0.25 + (i%2)*1.1 + Math.random()*0.9)+'s'; im.style.animationDuration = (2.6 + Math.random()*1.6)+'s';
    im.style.setProperty('--drift', (Math.random()*120-60)+'px'); im.style.setProperty('--rot', (Math.random()*540-270)+'deg');
    layer.appendChild(im); im.addEventListener('animationend', ()=> im.remove());
  }
}

// Oct 28 (Jeremy picked 8B): Settings' links are toy tiles, an icon over the word, each its own color; no Close tile (the X closes).
// Oct 31 (Jeremy, S1): chunky drawn icons in the toy style (filled, dark outline) instead of thin generic line icons.
const SETTINGS_TILE_ICONS = {
  log:'<rect x="6" y="5" width="20" height="23" rx="3" fill="#f3e3bf"/><path d="M11 12h10M11 17h10M11 22h6" stroke="#8a5a2b"/><rect x="4" y="3" width="24" height="5" rx="2.5" fill="#c9a66b"/>',
  howto:'<rect x="5" y="5" width="22" height="22" rx="6" fill="#fff4dc"/><circle cx="11" cy="11" r="2.4" fill="#120b07" stroke="none"/><circle cx="21" cy="21" r="2.4" fill="#120b07" stroke="none"/><circle cx="16" cy="16" r="2.4" fill="#120b07" stroke="none"/>',
  codex:'<path d="M5 7c4-2 8-2 11 1v18c-3-3-7-3-11-1z" fill="#f3e3bf"/><path d="M27 7c-4-2-8-2-11 1v18c3-3 7-3 11-1z" fill="#e9d2a0"/><path d="M20 12l4-1M20 16l4-1" stroke="#8a5a2b" stroke-width="2"/>',
  records:'<path d="M9 5h14v6a7 7 0 0 1-14 0z" fill="#ffd75e"/><path d="M9 7H5c0 4 2 6 5 6M23 7h4c0 4-2 6-5 6" fill="none"/><path d="M16 18v4M11 27h10l-1-5h-8z" fill="#c99a2e"/>',
  credits:'<path d="M16 27s-10-6.2-10-14a5.5 5.5 0 0 1 10-3.2A5.5 5.5 0 0 1 26 13c0 7.8-10 14-10 14z" fill="#e8746b"/>',
  export:'<rect x="5" y="11" width="22" height="16" rx="3" fill="#a8743f"/><path d="M5 16h22" fill="none"/><path d="M16 3v10M12 9l4 4 4-4" fill="none" stroke-width="2.8"/>',
  menu:'<path d="M8 28V13a8 8 0 0 1 16 0v15z" fill="#a8743f"/><path d="M16 6v22M8 18h16" fill="none" stroke="#6b4423"/><circle cx="20" cy="20" r="1.6" fill="#ffd75e"/><path d="M4 28h24" fill="none"/>',
};
function settingsTileHTML(id, cls, label, icon, title){
  return `<button id="${id}" class="${cls} settings-tile"${title?` title="${title}"`:''}><svg class="toy-ic" viewBox="0 0 32 32" aria-hidden="true">${SETTINGS_TILE_ICONS[icon]}</svg><span>${label}</span></button>`;
}
function settingsSliderRowHTML(id, label, vol){
  const v = Math.round(vol*100);
  return `<label class="settings-toggle-row settings-slider-row" for="${id}">
      <span>${label} <b class="settings-vol" id="${id}-val">${v ? v+'%' : 'Off'}</b></span>
      <input type="range" id="${id}" min="0" max="100" step="5" value="${v}" style="--pct:${v}%">
    </label>`;
}
function settingsSliderLabel(sl){ const b = document.getElementById(sl.id+'-val'); if(b) b.textContent = +sl.value ? sl.value+'%' : 'Off'; sl.style.setProperty('--pct', sl.value+'%'); }
function settingsToggleRowHTML(id, label, checked){
  return `<label class="settings-toggle-row" for="${id}">
      <span>${label}</span>
      <input type="checkbox" id="${id}" ${checked?'checked':''}>
    </label>`;
}

// Keyboard shortcuts only matter with a mouse/trackpad (Oct 28, release review: not shown on phones).
function hasKeyboardPointer(){ try{ return matchMedia('(pointer: fine)').matches; }catch(e){ return true; } }
// Credits (Oct 28, release review).
function openCreditsModal(){
  openInfoModal('Credits', `<div class="credits">
    <p class="credits-big">Dungeon Scramble</p>
    <p>Created by <b>Jeremy and Katlynn Friedman</b>,<br>from the board game they designed together.</p>
    <p class="hint">Typefaces: Metamorphous &copy; Sorkin Type Co; Alegreya &copy; The Alegreya Project Authors. Both used under the SIL Open Font License 1.1.</p>
    <p class="hint">${BUILD.portal && !BUILD.playables ? '<a href="https://dungeonscramble.com" target="_blank" rel="noopener" style="color:inherit">dungeonscramble.com</a>' : 'dungeonscramble.com'} &middot; contact@dungeonscramble.com</p>
    <p class="hint">&copy; 2026 Jeremy and Katlynn Friedman. All rights reserved.</p>
    <p class="hint">Version ${GAME_VERSION}</p>
  </div>`);
}
// Fullscreen (Nov 25, Steam ready): a Settings switch and F11 / Alt+Enter on a computer. Phones and the store app skip it.
// Steam desktop app (Nov 24, steam/): window.DSDesktop (steam/preload.js) runs the real window's fullscreen and Quit.
function desktopApp(){ return typeof window!=='undefined' && window.DSDesktop ? window.DSDesktop : null; }
function isFullscreenNow(){ const d = desktopApp(); return d ? !!d.isFullscreen() : !!document.fullscreenElement; }
function canFullscreen(){ if(desktopApp()) return true; try{ return !!(document.fullscreenEnabled && document.documentElement.requestFullscreen) && !(typeof BUILD!=='undefined' && (BUILD.app || BUILD.portal)) && matchMedia('(pointer: fine)').matches; }catch(e){ return false; } }
function toggleFullscreen(){ const d = desktopApp(); if(d){ d.toggleFullscreen(); return; } try{ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{}); }catch(e){} }
function openSettingsModal(){
  const inRun = !!S;
  const overlay = el(`<div class="modal-overlay"><div class="modal settings-journal" style="text-align:center; max-width:340px;">
      <button class="modal-x-btn" id="settings-x-btn" title="Close">✕</button>
      <h2 style="margin-top:0;">Settings</h2>
      ${inRun ? `<p class="hint">${S.origin.name} ${S.klass.name} · Floor ${S.floorIdx+1}</p>` : ''}
      <div class="settings-toggles">
        ${settingsSliderRowHTML('pref-sound', 'Sound effects', PREFS.sound ? (PREFS.sfxVol!=null?PREFS.sfxVol:1) : 0)}
        ${settingsSliderRowHTML('pref-music', 'Music', PREFS.music!==false ? (PREFS.musicVol!=null?PREFS.musicVol:1) : 0)}
        <div class="settings-pair">${settingsToggleRowHTML('pref-reduced-motion', 'Reduce motion', PREFS.reducedMotion)}${settingsToggleRowHTML('pref-large-text', 'Larger text', PREFS.largeText)}</div>
        ${settingsToggleRowHTML('pref-low-intensity', 'Gentler effects (fewer sparks)', PREFS.lowIntensity)}
        <div class="settings-pair">${settingsToggleRowHTML('pref-fast-turns', 'Fast turns', !!PREFS.fastTurns)}${settingsToggleRowHTML('pref-vibration', 'Vibration (phones)', PREFS.vibration!==false)}</div>
        ${settingsToggleRowHTML('pref-flick-roll', 'Flick or shake to roll each turn', PREFS.flickRoll!==false)}
        ${pcFits() ? settingsToggleRowHTML('pref-pc-layout', 'Wide-screen layout', pcWanted()) : ''}
        ${canFullscreen() ? settingsToggleRowHTML('pref-fullscreen', 'Fullscreen (F11)', isFullscreenNow()) : ''}
        ${pcMode() ? `<p class="hint" id="pc-pad-status" style="text-align:left;margin:2px 0 0;">${pcPadStatusText()}</p>` : ''}
        ${PLAYDATA_URL ? settingsToggleRowHTML('pref-share-data', 'Share play data automatically', shareDataPref()==='yes') : ''}
        ${PLAYDATA_URL && shareDataPref()==='yes' ? `<label class="settings-toggle-row settings-name-row" for="pref-tester-name"><span>Your name for the developer <small>(optional)</small></span><input type="text" id="pref-tester-name" maxlength="20" autocomplete="nickname" placeholder="e.g. Nick" value="${getTesterName()}"></label>` : ''}
      </div>
      ${hasKeyboardPointer() ? `<p class="hint" style="text-align:left;">Keyboard shortcuts ${infoDot('Enter = Go · Backspace = Clear · 1234/qwer/asdf/zxcv tap a tray die (matches its grid position)')}</p>` : ''}
      <div class="settings-btn-grid">
        ${inRun ? settingsTileHTML('settings-log-btn', 'btn-log', 'Log', 'log') : ''}
        ${settingsTileHTML('settings-how-to-play-btn', 'btn-howto', 'How to Play', 'howto')}
        ${settingsTileHTML('settings-codex-btn', 'btn-codex', 'Codex', 'codex', 'Bestiary, Dice, Relics, Key')}
        ${settingsTileHTML('settings-records-btn', 'btn-records', 'Heroes', 'records', 'Hall of Heroes, Run History, Achievements')}
        ${BUILD.release ? settingsTileHTML('settings-credits-btn', 'btn-credits', 'Credits', 'credits') : settingsTileHTML('settings-export-data-btn', 'btn-export', 'Export Data', 'export', 'Export Play Data')}
        ${inRun ? settingsTileHTML('settings-menu-btn', 'btn-mainmenu', 'Main Menu', 'menu', 'Back to the title screen. Your run is saved: Continue Saved Game picks it up.') : ''}
      </div>
      <div class="settings-danger-row">
        ${BUILD.playables ? '' : '<button id="settings-backup-btn" class="settings-backup-btn">Back up progress</button>'}
        ${BUILD.app ? '<button id="settings-unlock-btn" class="btn-records">Full Dungeon</button>' : ''}
        ${inRun ? '<button id="settings-restart-btn" class="danger">Abandon Run</button>' : ''}
        <button id="settings-reset-progress-btn" class="danger-outline">Reset Progress</button>
      </div>
      ${desktopApp() ? '<button id="settings-quit-btn" class="settings-quit-btn">Quit Game</button>' : ''}
      <p class="hint" style="margin:10px 0 0;">v${GAME_VERSION} &middot; Player <span class="settings-pid">${getTelePlayerId()}</span></p>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openModal(overlay);
  const close = ()=> closeModal(overlay);
  overlay.querySelector('#settings-x-btn').onclick = close;
  { const q = overlay.querySelector('#settings-quit-btn'); if(q) q.onclick = ()=> desktopApp().quit(); } // the run in progress is already saved (Continue)
  const logBtn = overlay.querySelector('#settings-log-btn');
  if(logBtn) logBtn.onclick = ()=>{ close(); openInfoModal('Log', logViewHTML()); const j = document.getElementById('log-journal'); if(j) j.scrollTop = j.scrollHeight; };
  overlay.querySelector('#settings-how-to-play-btn').onclick = ()=>{ close(); openTutorialModal(0); };
  { const bb = overlay.querySelector('#settings-backup-btn'); if(bb) bb.onclick = ()=>{ close(); const o = openInfoModal('Back Up Progress', backupPanelHTML()); wireBackupPanel(o.querySelector('#info-modal-body')); }; } // Playables: YouTube keeps the save, and the code needs the clipboard // Nov 27: moved here from Records
  { const ub = overlay.querySelector('#settings-unlock-btn'); if(ub) ub.onclick = ()=>{ close(); openUnlockPanel(); }; } // Dec 9 (Jeremy): buy, restore and check the store from Settings
  overlay.querySelector('#settings-codex-btn').onclick = ()=>{ close(); openCodexModal(); };
  overlay.querySelector('#settings-records-btn').onclick = ()=>{ close(); openRecordsModal(); };
  { const ex = overlay.querySelector('#settings-export-data-btn'); if(ex) ex.onclick = ()=>{ close(); openExportDataModal(); }; }
  { const cr = overlay.querySelector('#settings-credits-btn'); if(cr) cr.onclick = ()=>{ close(); openCreditsModal(); }; }
  { const sh = overlay.querySelector('#pref-share-data'); if(sh) sh.onchange = ()=> { setShareData(sh.checked); const row = overlay.querySelector('.settings-name-row'); if(row) row.hidden = !sh.checked; }; }
  { const nm = overlay.querySelector('#pref-tester-name'); if(nm){ nm.onchange = ()=>{ nm.value = setTesterName(nm.value); }; nm.onkeydown = ev=>{ ev.stopPropagation(); if(ev.key==='Enter') nm.blur(); }; } } // keys type here, not into the game's shortcuts
  overlay.onclick = (ev)=>{ if(ev.target===overlay) close(); };
  // Volume sliders (Oct 13): 0 turns that channel off; the effects slider plays a test tone when you let go.
  const sfxSl = overlay.querySelector('#pref-sound'), musSl = overlay.querySelector('#pref-music');
  sfxSl.oninput = ()=>{ const v = sfxSl.value/100; setPref('sfxVol', v); setPref('sound', v>0); settingsSliderLabel(sfxSl); };
  sfxSl.onchange = ()=>{ if(PREFS.sound) playTone('hit'); };
  musSl.oninput = ()=>{ const v = musSl.value/100; const was = PREFS.music!==false; setPref('musicVol', v); setPref('music', v>0); settingsSliderLabel(musSl); if(was!==(v>0)) musicUpdate(); else musicSetVolume(); };
  overlay.querySelector('#pref-reduced-motion').onchange = (ev)=> setPref('reducedMotion', ev.target.checked);
  { const t = overlay.querySelector('#pref-fast-turns'); if(t) t.onchange = (ev)=> setPref('fastTurns', ev.target.checked); }
  overlay.querySelector('#pref-large-text').onchange = (ev)=> setPref('largeText', ev.target.checked);
  overlay.querySelector('#pref-low-intensity').onchange = (ev)=> setPref('lowIntensity', ev.target.checked);
  { const t = overlay.querySelector('#pref-fullscreen'); if(t) t.onchange = ()=> toggleFullscreen(); }
  { const t = overlay.querySelector('#pref-pc-layout'); if(t) t.onchange = (ev)=>{ try{ localStorage.setItem('dungeonScramblePC', ev.target.checked ? '1' : '0'); }catch(e){} closeModal(overlay, ()=>{ applyPcMode(); render(); }); }; }
  overlay.querySelector('#pref-flick-roll').onchange = (ev)=>{ setPref('flickRoll', ev.target.checked); if(!ev.target.checked && S && S.needRoll && rollNow()) render(); };
  overlay.querySelector('#pref-vibration').onchange = (ev)=>{ setPref('vibration', ev.target.checked); if(ev.target.checked) vibrate(30); };
  // Dec 21 (Jeremy: "There should also be a way back to the main menu from the game"): the run is saved and the title
  // screen's Continue Saved Game resumes it. A turn still playing finishes first, so the save holds its result.
  const menuBtn = overlay.querySelector('#settings-menu-btn');
  if(menuBtn) menuBtn.onclick = ()=>{
    menuBtn.disabled = true;
    const go = ()=>{ if(S && S.transitioning){ setTimeout(go, 150); return; } try{ maybeAutosave(); }catch(e){} closeModal(overlay); backToTitle(); };
    go();
  };
  const restartBtn = overlay.querySelector('#settings-restart-btn');
  if(restartBtn) restartBtn.onclick = ()=>{
    close();
    const confirmOverlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
        <h2>Abandon Run?</h2>
        <p>Your current run (Floor ${S.floorIdx+1}, ${S.health}/${S.maxHealth} HP) will be lost.${S.daily && !S.daily.practice ? ' It counts as your one try at this Daily.' : ''}</p>
        <div class="small-btn-row" style="justify-content:center;">
          <button id="confirm-restart-cancel">Keep Playing</button>
          <button class="danger" id="confirm-restart-go">Abandon Run</button>
        </div>
      </div></div>`);
    openModal(confirmOverlay);
    confirmOverlay.querySelector('#confirm-restart-cancel').onclick = ()=> closeModal(confirmOverlay);
    confirmOverlay.querySelector('#confirm-restart-go').onclick = ()=>{ dailyGiveUp(); try{ teleLog('run_abandon', {hp:S.health, maxHp:S.maxHealth}); finalizeTelemetry('abandoned'); }catch(e){} clearSave(); backToTitle(); }; // play data: a quit point
    confirmOverlay.onclick = (ev)=>{ if(ev.target===confirmOverlay) closeModal(confirmOverlay); };
  };
  // Reset Progress: wipes lifetime stats, Achievements, the Dice
  // Compendium's discovered set, and Run History (resetAllProgress(),
  // logic.js) so a player can play back through the whole unlock curve --
  // locked Origins, Starting Boon tiers, everything -- from scratch. Only
  // sound/reduced-motion prefs and the tutorial-seen flag survive it.
  overlay.querySelector('#settings-reset-progress-btn').onclick = ()=>{
    close();
    const confirmOverlay = el(`<div class="modal-overlay"><div class="modal guild-note gn-contract" style="text-align:center;">
        <h2>Reset Progress?</h2>
        <p>This permanently erases your lifetime stats, Achievements, Dice Compendium discoveries, Hall of Heroes and Run History. Locked Origins and Starting Boon tiers go back to locked. Sound and motion settings are kept.${inRun ? ' Your current run will also be lost.' : ''}</p>
        <div class="small-btn-row" style="justify-content:center;">
          <button id="confirm-reset-cancel">Cancel</button>
          <button class="danger" id="confirm-reset-go">Reset Progress</button>
        </div>
      </div></div>`);
    openModal(confirmOverlay);
    confirmOverlay.querySelector('#confirm-reset-cancel').onclick = ()=> closeModal(confirmOverlay);
    confirmOverlay.querySelector('#confirm-reset-go').onclick = ()=>{ resetAllProgress(); SAVES_CLOSED = true; location.reload(); };
    confirmOverlay.onclick = (ev)=>{ if(ev.target===confirmOverlay) closeModal(confirmOverlay); };
  };
  return overlay;
}

// The first-run walkthrough (TUTORIAL_STEPS, data.js). Re-entrant: called
// with a step index so "How to Play" in Settings can replay it any time,
// not just on a new player's very first game. Re-renders in place (rather
// than closing/reopening a new overlay) so Prev/Next feels like one modal
// paging through, not a stack of separate popups.
// Oct 31 (Jeremy, 4A): a small drawn picture per How to Play page.
function tutorialPicHTML(kind){
  if(!kind) return '';
  const C = {a:'#e8574f', m:'#ffe9a8', s:'#d6b25a', b:'#3a2819'};
  const tray = (path, leaps)=>{
    const cells = ['a','m','s','a', 'm','a','b','m', 's','a','m','a', 'a','b','m','s'];
    const pt = i=>[(i%4)*25+12.5, Math.floor(i/4)*25+12.5];
    let d = '';
    path.forEach((i,k)=>{ const [x,y]=pt(i); if(!k){ d+=`M${x},${y}`; return; } const [px,py]=pt(path[k-1]);
      d += leaps.includes(k) ? ` Q${(px+x)/2},${Math.min(py,y)-16} ${x},${y}` : ` L${x},${y}`; });
    return `<div class="tut-pic tut-tray">${cells.map((c,i)=>{ const k=path.indexOf(i); return `<i style="background:${C[c]}" class="${k>=0?'on':''}">${k>=0?`<b>${k+1}</b>`:''}</i>`; }).join('')}<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" fill="none" stroke="#ffd75e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
  };
  if(kind==='path') return tray([4,5,9,10,14], []);
  if(kind==='leap') return tray([8,10,11,7], [1]);
  if(kind==='route'){
    const door = (inner, cls)=>`<span class="tut-door ${cls||''}">${inner}</span>`;
    return `<div class="tut-pic tut-route">${door(iconSpan('camp'),'done')}${door(MARK_CHECK,'done')}${door('<b>?</b>','now')}${door('<b>?</b>')}${door(iconSpan('camp'))}${door(iconSpan('boss'),'boss')}</div>`;
  }
  if(kind==='codex') return `<div class="tut-pic tut-book"><svg viewBox="0 0 120 80" aria-hidden="true"><path d="M8 14c18-8 36-8 52 4v56c-16-12-34-12-52-4z" fill="#f3e3bf" stroke="#120b07" stroke-width="3.5" stroke-linejoin="round"/><path d="M112 14c-18-8-36-8-52 4v56c16-12 34-12 52-4z" fill="#e9d2a0" stroke="#120b07" stroke-width="3.5" stroke-linejoin="round"/><path d="M34 30l3 7 7-3-3 7 7 3-7 3 3 7-7-3-3 7-3-7-7 3 3-7-7-3 7-3-3-7 7 3z" fill="#e8574f" stroke="#120b07" stroke-width="2.5" stroke-linejoin="round"/><path d="M70 30h28M70 40h28M70 50h20" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"/></svg></div>`;
  return '';
}
function openTutorialModal(stepIdx){
  const n = TUTORIAL_STEPS.length;
  const step = TUTORIAL_STEPS[stepIdx];
  const dots = TUTORIAL_STEPS.map((_,i)=>`<span class="tutorial-dot ${i===stepIdx?'active':''}"></span>`).join('');
  const overlay = el(`<div class="modal-overlay"><div class="modal parchment-page" style="text-align:center; max-width:360px;">
      <h2 style="margin-top:0;">${step.title}</h2>
      ${tutorialPicHTML(step.pic)}
      <p>${step.body}</p>
      <div class="tutorial-dots">${dots}</div>
      <div class="small-btn-row" style="justify-content:center;">
        ${stepIdx>0 ? '<button id="tutorial-prev-btn">Back</button>' : ''}
        <button class="primary" id="tutorial-next-btn">${stepIdx<n-1?'Next':'Got it'}</button>
      </div>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openUniqueOverlay('tutorial', overlay);
  const closeAndAdvance = (next)=>{
    closeModal(overlay, ()=>{ if(next!=null) openTutorialModal(next); });
  };
  const prevBtn = overlay.querySelector('#tutorial-prev-btn');
  if(prevBtn) prevBtn.onclick = ()=> closeAndAdvance(stepIdx-1);
  overlay.querySelector('#tutorial-next-btn').onclick = ()=> closeAndAdvance(stepIdx<n-1 ? stepIdx+1 : null);
  overlay.onclick = (ev)=>{ if(ev.target===overlay) closeAndAdvance(null); };
}

// A persisted log of past runs (see recordRunHistory/getRunHistory in
// logic.js), reachable any time from Settings -- including from the
// Victory/Game Over screens, since the settings gear lives outside #app.
// Oct 29 (Jeremy picked R2): each run is a small card topped with its class color and the result.
function runHistoryHTML(){
  const history = getRunHistory();
  const victories = history.filter(r=>r.outcome==='victory');
  const fastest = victories.length ? Math.min(...victories.map(r=>r.turnsTaken)) : null;
  if(!history.length) return `<div class="empty-pouch"><svg viewBox="0 0 120 90" style="width:150px;height:110px" aria-hidden="true"><rect x="8" y="62" width="104" height="10" rx="3" fill="#8a5a2b" stroke="#120b07" stroke-width="3.5"/><path d="M20 72v12M100 72v12" stroke="#120b07" stroke-width="4" stroke-linecap="round"/><path d="M50 30h20v8a10 10 0 0 1-20 0z M57 48h6v8h-6z M52 60h16" fill="none" stroke="rgba(233,215,174,.45)" stroke-width="3" stroke-dasharray="4 4"/><g class="ep-moth" style="transform-origin:92px 54px"><circle cx="92" cy="54" r="4" fill="#d9cfc0" stroke="#120b07" stroke-width="2.5"/><path d="M88 49q-5-5-10-1M96 49q5-5 10-1" fill="none" stroke="#120b07" stroke-width="2.5" stroke-linecap="round"/></g></svg><div class="ep-big">The trophy shelf is bare</div><p>Finish a run, win or lose, and its card goes up here.</p></div>`;
  const color = k => (CLASSES.find(c=>c.name===k) || {}).color || '#8a6a44';
  const cards = history.map(r=>{
    const dateStr = new Date(r.date).toLocaleDateString(undefined, {month:'short', day:'numeric'});
    const won = r.outcome==='victory';
    return `<div class="rh-card ${won||r.outcome==='demo'?'won':'lost'}" style="--c:${color(r.klass)}" title="${r.damageDealt} damage &middot; ${r.overkills} overkill${r.overkills===1?'':'s'}">
        <span class="rh-date">${dateStr}</span>
        <div class="rh-result">${won ? '&#10004; Conquered' : r.outcome==='demo' ? `&#10004; Cleared the demo` : `&#10005; Fell on Floor ${r.floorReached}`}</div>${(!won && r.killedBy) ? `<div class="rh-killer">to ${r.killedBy}</div>` : ''}
        <div class="rh-who">${r.charName?`${escName(r.charName)}<br>`:''}${r.origin}<br>${r.klass}</div>
        <div class="rh-meta">Depth ${r.depth!=null ? depthLabel(r.depth) : 0} &middot; ${r.turnsTaken} turns</div>
      </div>`;
  }).join('');
  return `<p class="hint">${history.length} run${history.length===1?'':'s'} &middot; ${victories.length} conquered${fastest!=null?` &middot; fastest ${fastest} turns`:''}</p>
    <div class="rh-grid">${cards}</div>
    <div class="small-btn-row" style="justify-content:center;"><button id="run-history-clear-btn" class="danger">Clear History</button></div>`;
}

// Lifetime Achievements (ACHIEVEMENTS, logic.js) -- locked entries show
// grayed-out with just name+desc; unlocked entries show the date earned.
// Reachable from Settings at any time (not just post-run), same as Run
// History and the Dice Compendium.
// Oct 29 (Jeremy picked R2): achievements are medals, gold once earned; tapping one shows how to earn it.
// Oct 31 (Jeremy, 2A): each medal shows its own icon: a dark silhouette until earned, then a gold coin.
const ACH_ICON = { clever_25:'freeze', daily_7:'camp', daily_30:'camp', daily_win:'boss', rank_irrational:'block', rule_breaker:'nullify', first_blood:'hit', first_victory:'boss', all_origins:'dodge', all_classes:'pivot', floor_3:'door', overkill_10:'combo',
  shrines_25:'heal', monster_hunter_100:'boss', veteran_10:'camp', damage_1000:'boost', origin_duo:'leap',
  overkill_50:'combo', overkill_200:'combo', damage_10000:'boost', damage_50000:'boost', monster_hunter_500:'boss', monster_hunter_1500:'boss',
  veteran_50:'camp', veteran_150:'camp', shrines_100:'heal', exact_10:'hit', exact_50:'hit', exact_150:'hit', path_man10:'dodge', path_hit10:'hit',
  path_bc5:'boost', exhaustion:'dot', depth_1:'door', depth_5:'door', depth_10:'door', patron:'heal' };
function achievementsHTML(){
  // Dec 6 (Jeremy): tiered medals sit together, lowest tier first (overkill_10, _50, _200 ...), each family where its first member was.
  const fam = a => a.id==='daily_win' ? 'daily' : a.id.replace(/_\d+$/,''), num = a => +(a.id.match(/_(\d+)$/)||[0,0])[1];
  const RAW = achievementsShown(), first = {}; RAW.forEach((a,i)=>{ const f=fam(a); if(!(f in first)) first[f]=i; });
  const SHOWN = RAW.map((a,i)=>({a,i})).sort((x,y)=> first[fam(x.a)]-first[fam(y.a)] || num(x.a)-num(y.a) || x.i-y.i).map(x=>x.a), unlockedCount = SHOWN.filter(a=>META.achievements[a.id]).length;
  const medals = SHOWN.map(a=>{
    const unlocked = META.achievements[a.id];
    const dateStr = unlocked ? new Date(unlocked.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) : '';
    return `<div class="achv-medal ${unlocked?'on':''} ${a.tier?'tier-'+a.tier:''}" role="button" tabindex="0" data-name="${a.name.replace(/"/g,'&quot;')}" data-desc="${a.desc.replace(/"/g,'&quot;')}" data-date="${dateStr}">
        <span class="achv-coin">${iconSpanSolid(ACH_ICON[a.id]||'combo')}</span><span class="achv-mname">${a.name}</span></div>`;
  }).join('');
  return `<p class="hint">${unlockedCount}/${SHOWN.length} earned &middot; tap a medal to see how to earn it</p>
    <div class="achv-medals">${medals}</div><div class="achv-detail" id="achv-detail"></div>`;
}
// Records (Oct 13): Run History + Achievements in one tabbed window (shorter settings menu).
// Hall of Heroes gallery (Dec 6): each winner's victory picture redrawn from what recordHero kept -- rays in the class
// colour, the hero wearing their gear, the name plinth -- with their trophies and relics under it. Older wins (from
// before the gallery) are listed as plaques. The drawing helpers read S, so a stand-in S is swapped in while drawing.
function heroPortraitImg(h){ const P = h.portrait; if(!P) return null; if(P.img) return P.img; const arr = typeof originPortraitArray==='function' ? originPortraitArray(P.origin) : null; return arr && arr[P.idx] || null; }
function hallCardHTML(h){
  const klass = CLASSES.find(k=>k.id===h.klass) || {}, color = klass.color || '#d4af52', img = heroPortraitImg(h);
  const stand = { tray:(h.dice||[]).map(d=>({ die:d })), backPocket:[], klass, relics:h.relics||[] };
  const real = S; let gearB = '', gearF = '', prop = '';
  try{ S = stand; gearB = heroGearHTML('back'); gearF = heroGearHTML(); prop = classPropHTML(); } finally { S = real; }
  const g = (()=>{ const r = S; try{ S = stand; return heroGear(); } finally { S = r; } })();
  const worn = new Set([g.back, g.float, g.head, ...(g.ground||[])].filter(Boolean).map(x=>x.name));
  const order = {magic:0, gilded:1, alloy:2, origin:3};
  const trophies = (h.dice||[]).filter(d=> d.cat!=='attack' && d.cat!=='maneuver' && !worn.has(d.name)).sort((a,b)=>(order[a.cat]??9)-(order[b.cat]??9));
  const date = new Date(h.date).toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
  const who = (h.name ? escName(h.name) : `${h.originName} ${h.className}`);
  return `<div class="hall-card" style="--rc-class:${color}">
    <div class="vic-stage hall-stage"><div class="vic-rays" aria-hidden="true"></div>
      ${img ? `<div class="vic-hero-wrap">${gearB}<img class="vic-hero" src="${img}" alt="">${gearF}${prop}</div>` : `<div class="vic-hero-wrap">${mysteryFigureHTML('height:70px;width:56px;')}</div>`}
      <div class="vic-plinth"><span>${who}${depthLabel(h.depth||0) ? ` &middot; Depth ${depthLabel(h.depth)}` : ''}</span></div></div>
    <div class="hall-meta">${h.name ? `${h.originName} ${h.className} &middot; ` : ''}${h.turns} turns &middot; ${date}${h.daily?' &middot; Daily':''}</div>
    ${trophies.length || (h.relics||[]).length ? `<div class="hall-loot">${trophies.map(d=>`<img class="hall-trophy t-${d.cat}" src="${LOOT_ART[d.name]}" alt="${d.name}" title="${d.name}">`).join('')}${(h.relics||[]).map(id=>{ const r = relicById(id); return r ? relicBadgeHTML(r, 'hall-gem') : ''; }).join('')}</div>` : ''}
  </div>`;
}
function hallOfHeroesHTML(){
  const heroes = getHeroes(), newest = heroes.length ? heroes[heroes.length-1].date : Infinity;
  const older = getRunHistory().filter(r=> r.outcome==='victory' && r.date < newest - 5000);
  if(!heroes.length && !older.length) return `<div class="hall-empty"><div class="hall-frame-empty" aria-hidden="true">?</div><p>No heroes yet.</p><p class="hint">Conquer the dungeon and your hero's victory portrait hangs here, with the gear and relics they won with.</p></div>`;
  return `<div class="hall">${heroes.map(hallCardHTML).join('')}</div>${older.length ? `<div class="cx-floor"><span>Earlier victories</span></div><div class="hall-plaques">${older.map(r=>`<div class="hall-plaque"><b>${(r.charName||`${r.origin} ${r.klass}`).replace(/</g,'&lt;')}</b><span>${r.charName?`${r.origin} ${r.klass} &middot; `:''}${r.turnsTaken} turns &middot; ${new Date(r.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></div>`).join('')}</div>` : ''}`;
}
function openRecordsModal(tab){
  const overlay = el(`<div class="modal-overlay"><div class="modal codex-modal records-ledger" style="text-align:center; max-width:400px;">
      <button class="modal-x-btn" id="records-x-btn" title="Close">✕</button>
      <h2 style="margin-top:0;">Hall of Heroes</h2>
      <div class="codex-tabs"><button class="codex-tab" data-tab="heroes">Heroes</button><button class="codex-tab" data-tab="rank">Rank</button><button class="codex-tab" data-tab="history">Run History</button><button class="codex-tab" data-tab="achievements">Achievements</button></div>
      <div class="codex-body" id="records-body"></div>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openModal(overlay);
  const body = overlay.querySelector('#records-body');
  const show = t=>{
    overlay.querySelectorAll('.codex-tab').forEach(b=>b.classList.toggle('on', b.dataset.tab===t));
    body.innerHTML = t==='heroes' ? hallOfHeroesHTML() : t==='achievements' ? achievementsHTML() : t==='backup' ? backupPanelHTML() : t==='rank' ? rankLadderHTML() : runHistoryHTML();
    if(t==='backup') wireBackupPanel(body);
    body.querySelectorAll('.achv-medal').forEach(m=> m.onclick = ()=>{
      body.querySelectorAll('.achv-medal').forEach(x=>x.classList.toggle('picked', x===m));
      const d = body.querySelector('#achv-detail');
      if(d) d.innerHTML = `<b>${m.dataset.name}</b> ${m.dataset.desc}${m.dataset.date?` <span class="hint">Earned ${m.dataset.date}.</span>`:''}`;
    });
    const clr = body.querySelector('#run-history-clear-btn');
    // Nov 12: one tap used to wipe every run; now the first tap arms it ("Tap again to clear") for 3 seconds
    if(clr) clr.onclick = ()=>{ if(clr.dataset.armed){ clearRunHistory(); show('history'); return; }
      clr.dataset.armed = '1'; clr.textContent = 'Tap again to clear'; clearTimeout(clr._t);
      clr._t = setTimeout(()=>{ if(clr.isConnected){ delete clr.dataset.armed; clr.textContent = 'Clear History'; } }, 3000); };
  };
  overlay.querySelectorAll('.codex-tab').forEach(b=> b.onclick = ()=> show(b.dataset.tab));
  show(tab || 'heroes');
  const close = ()=> closeModal(overlay);
  overlay.querySelector('#records-x-btn').onclick = close;
  overlay.onclick = (ev)=>{ if(ev.target===overlay) close(); };
}

// A browsable library of every Loot Die in the game (Alloy/Gilded/Magic),
// reachable from Settings. Illustrated dice (LOOT_ART, assets.js) show
// their art; the rest just show their faces -- art coverage is being
// filled in gradually, so no placeholder-watermark spam for the ones that
// don't have it yet (unlike the encounter portraits, which are shown one
// at a time and can afford a loud PLACEHOLDER banner).
function diceCompendiumHTML(){
  const tiers = [
    {label:'Alloy', pool:ALLOY},
    {label:'Gilded', pool:GILDED},
    {label:'Magic', pool:MAGIC},
  ];
  const seen = loadSeen();
  const newDice = new Set();
  tiers.forEach(t=>t.pool.forEach(d=>{ if(DISCOVERED_DICE.has(d.name) && !seen.dice.has(d.name)) newDice.add(d.name); }));
  const totalDice = tiers.reduce((n,t)=>n + t.pool.length, 0);
  const discoveredCount = tiers.reduce((n,t)=>n + t.pool.filter(d=>DISCOVERED_DICE.has(d.name)).length, 0);
  CODEX_PAGES = {};
  const facesHTML = faces => `<div class="cx-faces compendium-faces">${faces.map(f=>`<span>${iconSpan(f.type, f.value)}</span>`).join('')}</div>`;
  const pic = name => LOOT_ART[name] ? `<img src="${LOOT_ART[name]}" alt="" loading="lazy"/>` : '<span class="cx-q">?</span>';
  const page = (id, name, tag, tagCls, faces, note)=>{ const cat = tagCls==='t-origin' ? 'origin' : String(tag).toLowerCase(); CODEX_PAGES[id] = codexPageHTML('Dice', `<div class="cx-die-show">${LOOT_ART[name]?`<img class="cx-big cx-big-die" src="${LOOT_ART[name]}" alt=""/>`:''}${codexCubeHTML(faces, cat)}</div><div class="cx-pname">${name}</div>
      <div><span class="cx-tag ${tagCls}">${tag}</span></div>${facesHTML(faces)}<p class="cx-note">${note}</p>`); };
  // Origin starting dice: always shown (every origin is visible on character select),
  // not counted in the found total (tester feedback Oct 14: couldn't find the Gnomish Mushroom Cap).
  const originCards = ORIGINS.map((o,i)=>{ const id='o'+i; page(id, o.die, 'Origin', 't-origin', o.faces, `${o.name} starting die. ${o.blurb}`);
    return codexCardHTML({page:id, pic:pic(o.die), name:o.die, tag:o.name, tagCls:'t-origin'}); });
  // Basic dice (Dec 6, Jeremy): the Attack and Maneuver dice every hero starts with, shown as small still cubes.
  const ROMAN = ['','I','II','III'];
  const basicNote = d => d.level===1 ? `Every hero starts with these. Train three at a campfire to make a ${d.name.replace(/ I$/,' II')}.`
    : d.level===2 ? `Trained from three ${d.cat==='attack'?'Attack':'Maneuver'} Die I at a campfire. Train three of these for a level III.`
    : `The top level, trained from three ${d.cat==='attack'?'Attack':'Maneuver'} Die II at a campfire.`;
  const basicCards = BASIC_DICE.map((d,i)=>{ const id='bd'+i, tag = d.cat==='attack' ? 'Attack' : 'Maneuver';
    page(id, d.name, tag, 't-'+d.cat, d.faces, basicNote(d));
    const cube = dieCubeHTML(d.faces, d.cat, 40).replace('transform:translateZ(-20px)', 'transform:translateZ(-20px) rotateX(-24deg) rotateY(32deg)');
    return codexCardHTML({page:id, pic:`<span class="cx-mini-cube" aria-hidden="true">${cube}</span>`, name:d.name, tag:`${tag} ${ROMAN[d.level]}`, tagCls:'t-'+d.cat}); });
  const sections = tiers.map(t=>codexSectionHTML(`${t.label} Dice`, t.pool.map((d,i)=>{
    const tagCls = 't-'+t.label.toLowerCase();
    // Spoiler-free until the player has actually found this die in a playthrough.
    if(!DISCOVERED_DICE.has(d.name)) return codexCardHTML({pic:`<span class="cx-die-shadow" aria-hidden="true"><i></i></span>`, name:'???', tag:t.label, tagCls, locked:true});
    const id = t.label[0]+i;
    page(id, d.name, t.label, tagCls, d.faces, isBoonReady(d.name) ? 'Starting Boon ready.' : `Collected ${dieCopies(d.name)}/${BOON_COPIES_NEEDED} for a Starting Boon.`);
    return codexCardHTML({page:id, pic:pic(d.name), name:d.name, tag:t.label, tagCls, isNew:newDice.has(d.name)});
  }))).join('');
  return `${codexSectionHTML('Basic Dice', basicCards)}${codexSectionHTML('Origin Dice', originCards)}<p class="hint">Loot dice: ${discoveredCount}/${totalDice} found. Take a die in a run to reveal it.</p>${sections}`;
}
function markDiceSeen(){ const seen = loadSeen(); DISCOVERED_DICE.forEach(n=> seen.dice.add(n)); saveSeen(seen); } // viewed -- tags clear next visit

function openInfoModal(title, bodyHTML){
  const overlay = el(`<div class="modal-overlay"><div class="modal">
      <button class="modal-x-btn" id="close-info-modal" title="Close">✕</button>
      <h2>${title}</h2>
      <div id="info-modal-body">${bodyHTML}</div>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openModal(overlay);
  overlay.querySelector('#close-info-modal').onclick = ()=> closeModal(overlay);
  overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); };
  return overlay;
}

// One source of truth: every cell shows FACE_DESC (the same text as the die long-press), and a tap shows it
// below the grid -- tooltips never fire on a phone.
const KEY_CELLS = [
  ['dodge','maneuver',1,1],['leap','maneuver',1,2],['pivot','maneuver',1,3],
  ['hit','attack',2,1],['combo','attack',3,1],['dot','attack',2,2],['leech','attack',3,2],
  ['boost','support',4,1],['block','support',4,2],['nullify','support',2,3],['hot','support',3,3],['heal','support',4,3],
  ['freeze','support',2,4],['fumble','support',3,4],['swap','support',4,4],['reroll','support',1,4],
];
function keyCardHTML(){
  return `
    <div class="key-card" style="margin-top:0;">
      <div class="key-grid">
        ${KEY_CELLS.map(([t,blk,c,r])=>`<div class="key-item blk-${blk}" style="grid-column:${c};grid-row:${r};" data-key="${t}" onclick="keyShow(this)"><span class="key-icon">${iconSpan(t)}</span><span class="key-label">${LABEL[t]||t}</span></div>`).join('')}
      </div>
      <div class="key-desc" id="key-desc">Tap an action to see what it does.</div>
    </div>
    ${S && S.klass ? `<p class="hint" style="margin-top:8px;">${S.klass.name} zone highlighted with dashed outline on the Tray. ${S.klass.ability}</p>` : ''}
    ${foeRulesKeyHTML()}
  `;
}
// Nov 25 (Jeremy): the foe rules in the Codex, so they can be looked up after their one-time tip. A rule shows once you've
// met a foe that has it (the Bestiary page of that foe says it too); the others stay hidden.
function foeRulesKeyHTML(){
  const B = META.bestiary || {}, all = [...FLOOR1_ENEMIES, ...FLOOR2_ENEMIES, ...FLOOR3_ENEMIES, ...FLOOR1_BOSSES, ...FLOOR2_BOSSES, ...BIG_BOSSES].filter(e=>e.rule && FOE_RULES[e.rule]).concat(B[INVERSE_NAME] ? [{name:INVERSE_NAME, rule:'mirror'}] : []); // the Easter egg's rule shows only once you've met it
  if(!all.length) return '';
  return `<div class="cx-rules"><div class="cx-floor"><span>Foe rules</span></div>${all.map(e=>{ const R = FOE_RULES[e.rule];
    return B[e.name] ? `<div class="cx-rule"><b>${R.name}</b> <small>(${e.name})</small><span>${R.tip}</span></div>` : `<div class="cx-rule locked"><b>???</b><span>Meet the foe that follows this rule to learn it.</span></div>`; }).join('')}</div>`;
}
function keyShow(cell){
  const t = cell.dataset.key, box = document.getElementById('key-desc'); if(!box) return;
  document.querySelectorAll('.key-item.on').forEach(n=>n.classList.remove('on')); cell.classList.add('on');
  box.innerHTML = `<b>${LABEL[t]||t}:</b> ${FACE_DESC[t]||''}`;
}

// Oct 31 (Jeremy, B1/K1): empty pouches are drawn, with a small joke and one line on how they fill up.
// Small drawn marks for chips and strips (Oct 31: no unicode check marks or arrows).
const MARK_CHECK = '<svg class="mark-svg" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MARK_LEFT = '<svg class="mark-svg" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H5M9.5 5L4.5 10l5 5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MARK_SKULL = '<svg class="mark-svg" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2c-4.3 0-7 2.8-7 6.6 0 2.3 1 3.8 2.5 4.7v2.6h9v-2.6c1.5-.9 2.5-2.4 2.5-4.7 0-3.8-2.7-6.6-7-6.6z" fill="currentColor"/><circle cx="7.2" cy="9.2" r="1.9" fill="#3a0d08"/><circle cx="12.8" cy="9.2" r="1.9" fill="#3a0d08"/><path d="M9.1 13.2l.9-1.7.9 1.7z" fill="#3a0d08"/><path d="M8 16.1v1.7M10 16.1v1.7M12 16.1v1.7" stroke="currentColor" stroke-width="1.4"/></svg>';
const MARK_STAR = '<svg class="mark-svg" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.5l2.2 5 5.3.5-4 3.6 1.2 5.3L10 14.2 5.3 16.9l1.2-5.3-4-3.6 5.3-.5z" fill="currentColor"/></svg>';
function emptyPouchHTML(color, big, line){
  const dark = color==='#8a5a2b' ? '#6b4220' : '#44535d';
  return `<div class="empty-pouch"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 34 C 18 50 16 78 30 88 C 42 96 58 96 70 88 C 84 78 82 50 70 34 Z" fill="${color}" stroke="#120b07" stroke-width="4" stroke-linejoin="round"/><path d="M30 34 C 40 30 60 30 70 34 C 66 26 60 22 50 22 C 40 22 34 26 30 34 Z" fill="${dark}" stroke="#120b07" stroke-width="4" stroke-linejoin="round"/><path d="M33 36 C 44 42 56 42 67 36" fill="none" stroke="#e0b860" stroke-width="4" stroke-linecap="round"/><g class="ep-moth"><circle cx="74" cy="20" r="5" fill="#d9cfc0" stroke="#120b07" stroke-width="3"/><path d="M70 14 q -6 -6 -12 -2 M78 14 q 6 -6 12 -2" fill="none" stroke="#120b07" stroke-width="3" stroke-linecap="round"/></g><path d="M42 64 q 8 6 16 0" fill="none" stroke="#120b07" stroke-width="3" stroke-linecap="round"/></svg><div class="ep-big">${big}</div><p>${line}</p></div>`;
}
function backPocketViewHTML(){
  if(!S.backPocket.length){
    return emptyPouchHTML('#8a5a2b', 'What have I got in my pocket?', 'Nothing, not even a ring. Your safety net is empty. Dice land here when loot replaces one in your Tray or a Shrine upgrades one, and then they can save you once from 0 Health.');
  }
  return `<div class="camp-dice-grid">${S.backPocket.map(d=>`<div class="die dietype-${d.cat} camp-die-tile" style="cursor:default;" title="${d.name}"><span class="camp-die-label">${d.name.replace(/^Maneuver\b/,'Mvr').replace(/^Attack\b/,'Atk')}</span></div>`).join('')}</div>
    <p class="hint" style="margin-top:8px;"><b style="color:#e8746b">&#9829; Safety net ready.</b> If you fall to 0 Health, these dice are rolled until one isn't blank: it saves you at 5 Health, and <b>every</b> die here is spent. ${infoDot('Visit Camp to swap these into your Tray.')}</p>`;
}

// Oct 31 (Jeremy, G1): the Log is a parchment journal: rooms grouped under floor headings, a small colored icon per
// entry, the key word in bold and details on a smaller line. The messages themselves are unchanged (the headline
// strip reads them); they are reworded here, for display only.
function logEntryHTML(t){
  const ic = (bg, h)=>`<span class="lg-i" style="background:${bg}">${h}</span>`;
  const row = (i, main, sub)=>`<div class="lg-e">${i}<div>${main}${sub?`<small>${sub}</small>`:''}</div></div>`;
  let m;
  if((m = t.match(/^A door creaks open: (.+) \((.+)\)$/))) return row(ic('#6b4220', iconSpanSolid('door')), `Entered <b>${m[1]}</b>`, m[2]);
  if((m = t.match(/^Boss Encounter: (.+)$/))) return row(ic('#b02a1c', iconSpanSolid('boss')), `Boss: <b>${m[1]}</b>`);
  if((m = t.match(/^Path dealt ([\d.]+) damage\.?$/))) return row(ic('#e8574f', iconSpanSolid('hit')), `Your path dealt <b>${+(+m[1]).toFixed(1)}</b>`);
  if((m = t.match(/^(.+?) hits you for (.+)$/))) return row(ic('#3a2819', iconSpanSolid('hit')), `${m[1]} hit you for <b>${m[2].replace(/\.$/,'')}</b>`);
  if((m = t.match(/^Relic gained: (.+?) \u2014 (.+)$/))) return row(ic('#d6b25a', MARK_STAR), `New relic: <b>${m[1]}</b>`, m[2]);
  if((m = t.match(/^Quest complete: (.+)$/))) return row(ic('#5f8a3c', MARK_CHECK), `Quest done: <b>${m[1]}</b>`);
  if((m = t.match(/^You take (\d+) D\.O\.T\. damage\.?$/))) return row(ic('#7a1f14', iconSpanSolid('dot')), `D.O.T. hurt you for <b>${m[1]}</b>`);
  if((m = t.match(/^You recover (\d+) from H\.O\.T\.?$/))) return row(ic('#5f8a3c', iconSpanSolid('hot')), `H.O.T. healed <b>${m[1]}</b>`);
  return row(ic('#8a5a2b', '<i class="lg-dot"></i>'), t.replace(/ \u2014 /g, ': ').replace(/\.\.\.$/, '.'));
}
function logViewHTML(){
  let out = '', any = false;
  S.log.slice(-150).forEach(l=>{
    const t = String(l.text||'');
    let m;
    if((m = t.match(/^\u2014 Floor (\d+) \u2014$/))){ out += `<h4>Floor ${ROMAN[+m[1]]||m[1]}</h4>`; return; }
    if((m = t.match(/^A (.+) descends into the dungeon/))){ out += `<h4>Floor I</h4><div class="lg-e"><span class="lg-i" style="background:#6b4220">${iconSpanSolid('camp')}</span><div>Set out as <b>${m[1]}</b></div></div>`; any = true; return; }
    out += logEntryHTML(t); any = true;
  });
  return `<div class="log-journal" id="log-journal">${any ? out : '<p class="hint">Nothing yet.</p>'}</div>`;
}

// A static (non-clickable) preview tile that looks like a real tray die --
// same dietype background, the same arced name-tag, and a representative
// face -- instead of the old plain icon-in-a-box preview, so a loot option
// actually shows what the die will look like once it's in your tray.
function lootPreviewTileHTML(opt, uniqueId, artSrc){
  const pf = pickPreviewFace(opt.faces);
  const label = artSrc ? `<img class="loot-tile-art" src="${artSrc}" alt="${opt.name}"/>` : `<div class="face-val">${iconSpan(pf.type, pf.value)}</div><div class="face-word">${LABEL[pf.type]}${(pf.value && !ICON_VALUE_SLOT.has(pf.type))?(' '+pf.value):''}</div>`;
  return `<div class="die loot-preview-tile dietype-${opt.cat}${opt.inverse?' die-inverse':''}">
      <div class="name-tag">${nameTagSVG(opt.name, uniqueId)}</div>
      ${label}${opt.inverse ? '<span class="die-sheen sheen-inverse"></span><span class="inv-flip"></span><span class="inv-tint"></span>' : ''}
    </div>`;
}

// A state-driven modal (one whose content comes from S.lootChoice/
// S.shrineChoice/S.shrineResult, rendered fresh inside a render() pass
// rather than opened once by a direct user action) can end up rendered
// twice in a row -- e.g. entering a Shrine auto-resolves and renders once
// via applyShrineBoon, then the code path that led there (campLeave,
// continueFromShrine) renders again right after -- and since these
// overlays are appended to document.body rather than being cleared by the
// normal app.innerHTML re-render, a second call would stack a duplicate
// popup on top of the first instead of replacing it. Tagging each with a
// role and removing any existing one with that role first makes them
// idempotent: rendering the same state twice just replaces the popup.
// Every modal mounts/unmounts through these two instead of a bare
// appendChild/removeChild, so it fades+scales in and mirrors that on the way
// out instead of popping into existence and getting yanked out instantly
// (the actual animating is CSS -- modal-overlay/card-in/out, styles.css).
// closeModal() races the CSS animationend against a timeout fallback so a
// stuck or skipped animation (e.g. Reduce Motion, which disables animations
// globally) never leaves the overlay stuck in the DOM.
function openModal(overlay){
  document.body.appendChild(overlay);
  // Oct 17 design fixes (item 16): every pop-up a backdrop tap dismisses gets the same ✕ in the same corner. Added a
  // microtask later, once the caller has set overlay.onclick; the ✕ acts exactly like that backdrop tap.
  Promise.resolve().then(()=>{
    const m = overlay.querySelector('.modal');
    if(!m || m.querySelector('.modal-x-btn') || typeof overlay.onclick!=='function') return;
    const x = el('<button class="modal-x-btn" title="Close" aria-label="Close">✕</button>');
    x.onclick = ev=>{ ev.stopPropagation(); overlay.onclick({target:overlay}); };
    m.insertBefore(x, m.firstChild);
  });
  return overlay;
}
function closeModal(overlay, after){
  hideFaceTooltip();
  if(!overlay || !overlay.parentNode){ if(after) after(); return; }
  if(overlay.classList.contains('modal-closing')){ return; } // already closing
  overlay.classList.add('modal-closing');
  let done = false;
  const finish = ()=>{
    if(done) return;
    done = true;
    if(overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if(after) after();
    // a game pop-up held back by this menu (render) opens now
    if(overlay.classList.contains('menu-overlay') && !after && typeof S!=='undefined' && S && S.screen==='game' && (S.lootChoice || S.shrineChoice || S.relicChoice || S.pendingLootDie)
       && !document.querySelector('.modal-overlay:not(.modal-closing)')) render();
  };
  overlay.addEventListener('animationend', finish, { once:true });
  setTimeout(finish, 200);
}

function openUniqueOverlay(role, overlay){
  document.querySelectorAll(`[data-overlay-role="${role}"]`).forEach(n=>{ if(n.parentNode) n.parentNode.removeChild(n); });
  overlay.dataset.overlayRole = role;
  openModal(overlay);
  return overlay;
}

// Tier accent colors for the loot-reveal screen (silver/gold/purple, keyed
// by the die's own `cat`, same id the ALLOY/GILDED/MAGIC pools are tagged
// with in data.js) -- drives the sunray burst, each card's ambient glow,
// and the Zelda-style pick fanfare below. -color is the solid accent,
// -glow its translucent form for box-shadow/background use (avoids relying
// on CSS color-mix() for browser-safety, matching how --class-color etc.
// are already passed in as plain hex/rgba strings elsewhere).
const LOOT_TIER_ACCENT = {
  alloy:  { color:'#9aa3ab', glow:'rgba(154,163,171,0.5)' },
  gilded: { color:'#d4af52', glow:'rgba(212,175,82,0.55)' },
  magic:  { color:'#8a5fb0', glow:'rgba(138,95,176,0.55)' },
};

// 8 thin comet-style streak lines whooshing outward from a point, each in
// its own static-rotation wrapper around an animated (scaleX) inner div --
// ported from the loot-reveal-animation mockup, which found this read much
// better than round sparkle dots. `delayBase` staggers one card's streaks
// a touch behind the previous card's so a multi-option reveal doesn't pop
// all 16-24 streak lines in the same instant.
function lootStreaksHTML(delayBase){
  let html = '';
  for(let i=0;i<6;i++){
    const rot = Math.round((360/6)*i);
    const delay = (delayBase + i*0.02).toFixed(3)+'s';
    html += `<div class="loot-streak-wrap" style="transform:rotate(${rot}deg);"><div class="loot-streak" style="animation-delay:${delay};"></div></div>`;
  }
  return html;
}

// 8 radiating "ray flare" lines + a beam + a chime ring -- the Zelda
// "item get" fanfare that plays over whichever card was just picked (see
// pickLootOption below), ported from the same mockup.
function lootFanfareHTML(){
  let rays = '';
  for(let i=0;i<6;i++){
    const rot = Math.round((360/6)*i);
    rays += `<div class="loot-fanfare-ray-wrap" style="transform:rotate(${rot}deg);"><div class="loot-fanfare-ray"></div></div>`;
  }
  return `<div class="loot-fanfare">
      <div class="loot-fanfare-beam"></div>
      ${rays}
      <div class="loot-fanfare-ring"></div>
    </div>`;
}

// Hand-built treasure chest for the closed-chest loot phase (renderLootModal):
// wooden body, bands + lock in the loot tier's metal color, soft tier glow.
const LOOT_CHEST_METAL = {
  alloy:  {metal:'#c9ced6', dark:'#8d94a0'},
  gilded: {metal:'#f0c64a', dark:'#b8902a'},
  magic:  {metal:'#b583f0', dark:'#7a4bc0'},
};
function lootChestSVG(tier){
  const c = LOOT_CHEST_METAL[tier] || LOOT_CHEST_METAL.alloy;
  const m=c.metal, d=c.dark, wood='#9a5b26', woodDk='#74421b', woodLt='#b97636';
  return `<svg class="loot-chest-svg" viewBox="0 0 140 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><radialGradient id="lootChestGlow" cx="50%" cy="60%" r="55%"><stop offset="0" stop-color="${m}" stop-opacity=".55"/><stop offset="1" stop-color="${m}" stop-opacity="0"/></radialGradient><clipPath id="lootChestShape"><path d="M20 64 H120 V108 a5 5 0 0 1-5 5 H25 a5 5 0 0 1-5-5 Z"/><path d="M18 64 V50 C18 28 40 18 70 18 C100 18 122 28 122 50 V64 Z"/></clipPath></defs>
<ellipse cx="70" cy="68" rx="68" ry="58" fill="url(#lootChestGlow)"/>
<ellipse cx="70" cy="118" rx="52" ry="6" fill="#000" opacity=".35"/>
<g filter="url(#fx-paper)"><!-- Oct 16 (Jeremy): paper grain on the chest's wood and metal (not the glow) -->
<g stroke="none" clip-path="url(#lootChestShape)">
 <path d="M20 64 H120 V108 a5 5 0 0 1-5 5 H25 a5 5 0 0 1-5-5 Z" fill="${wood}"/>
 <path d="M18 64 V50 C18 28 40 18 70 18 C100 18 122 28 122 50 V64 Z" fill="${woodLt}"/>
 <path d="M38 21 V64 H54 V18 C48 18 42 19 38 21Z" fill="${m}"/>
 <path d="M102 21 V64 H86 V18 C92 18 98 19 102 21Z" fill="${m}"/>
 <path d="M38 64 V113 H54 V64Z" fill="${m}"/>
 <path d="M102 64 V113 H86 V64Z" fill="${m}"/>
 <rect x="58" y="54" width="24" height="26" rx="5" fill="${m}"/>
</g>
<g fill="none" stroke="${woodDk}" stroke-width="2.4" stroke-linecap="round" opacity=".8">
 <path d="M24 82 H34 M106 82 H116 M24 98 H34 M106 98 H116"/>
 <path d="M26 36 Q32 28 38 25 M114 36 Q108 28 102 25"/>
</g>
<g fill="#fff" opacity=".45"><rect x="42" y="26" width="3" height="30" rx="1.5"/><rect x="90" y="26" width="3" height="30" rx="1.5" opacity=".5"/><rect x="62" y="57" width="3" height="10" rx="1.5"/></g>
</g>
<!-- Oct 17 (Jeremy: "the fill is over the outline"): every outline is drawn last, outside the paper filter, at full width -->
<g fill="none" stroke="#0c0705" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <path d="M20 64 H120 V108 a5 5 0 0 1-5 5 H25 a5 5 0 0 1-5-5 Z"/>
 <path d="M18 64 V50 C18 28 40 18 70 18 C100 18 122 28 122 50 V64 Z"/>
 <path d="M18 64 H58 M82 64 H122"/>
 <path d="M38 25 V113 M54 21 V113 M86 21 V113 M102 25 V113"/>
 <rect x="58" y="54" width="24" height="26" rx="5"/>
 <path d="M70 66 V74" stroke-width="3.5"/>
</g>
<circle cx="70" cy="64" r="4" fill="#0c0705"/>
<g fill="${d}" stroke="#0c0705" stroke-width="1.5"><circle cx="46" cy="72" r="2.4"/><circle cx="46" cy="104" r="2.4"/><circle cx="94" cy="72" r="2.4"/><circle cx="94" cy="104" r="2.4"/></g>
</svg>`;
}

// Nov 23: progress toward a Starting Boon right on the loot card (copies collected across runs), so a pick can be a
// step toward a permanent starting die; the pick that completes it says so.
function lootBoonPipsHTML(d){
  if(!d || !d.name || (typeof isBoonReady==='function' && isBoonReady(d.name))) return '';
  const have = dieCopies(d.name), need = BOON_COPIES_NEEDED, done = have + 1 >= need;
  return `<span class="boon-pips${done?' boon-next':''}" title="${done ? 'Take it: this copy makes it a Starting Boon for future runs' : `Collected ${have}/${need} for a Starting Boon`}">${[...Array(need)].map((_,k)=>`<i class="${k<have?'on':''}"></i>`).join('')}${done?'<b>Boon!</b>':''}</span>`;
}
function renderLootModal(){
  const {options, lootName, overkill, fromShrine} = S.lootChoice;
  const fin = !!S.lootChoice.final; // the final boss's chest: the grandest look, and nothing about options
  const tier = fin ? 'magic' : (((options.find(o=>!o.inverse) || options[0]) || {}).cat || 'alloy'); // the Easter egg die doesn't set the window's tier
  const accent = LOOT_TIER_ACCENT[tier] || LOOT_TIER_ACCENT.alloy;
  // Overkill's 3rd option (or a Boss's 3-option draw) gets the bigger,
  // denser burst below -- reads as "bigger haul", not just a recolor.
  const big = options.length >= 3;
  const overlay = el(`<div class="modal-overlay loot-overlay">
      <div class="modal loot-modal ${S.lootChoice.opened?'':'loot-modal-chest'} ${options.length<=2?'loot-modal-n2':''}">
      <div style="display:flex; flex-direction:column; align-items:center; text-align:center; gap:4px;">
        <h2 style="margin:0; width:100%; text-align:center; padding-right:0;">${fromShrine ? (S.lootChoice.title || 'Shrine Boon') : 'Victory!'}</h2>
        ${(overkill && !fin)?'<span class="status-chip" style="background:var(--gold);color:#241c10;">Overkill! +1 option</span>':''}
        ${(!overkill && !fin && S.lootChoice.nearMiss)?`<span class="status-chip near-miss-chip">So close! ${S.lootChoice.nearMiss} short of Overkill</span>`:''}
      </div>
      <div id="loot-body"></div>
    </div></div>`);
  openUniqueOverlay('loot', overlay);
  const body = overlay.querySelector('#loot-body');

  // Phase 2: the dice themselves. `burst` is false when this is a re-render
  // of an already-opened chest (render() can run again while the modal is
  // up), so the shake + sunray only play on the actual opening.
  function reveal(burst){
    if(!S || !S.lootChoice || !overlay.isConnected) return; // the chest's open timer can outlive the pick (Oct 28 tour: page error)
    S.lootChoice.opened = true;
    overlay.querySelector('.modal').classList.remove('loot-modal-chest');
    if(burst){
      overlay.insertAdjacentHTML('afterbegin', `<div class="loot-sunray-burst" style="--sunray-color:${accent.color};">
          <div class="loot-sunray-wheel ${big?'loot-sunray-wheel-big':''}"></div>
        </div>`);
      // (Oct 13, Jeremy: the page shake here made the chest opening lag on phones -- the flip and burst carry it)
      if(typeof playTone==='function') playTone({alloy:'lootBurstAlloy', gilded:'lootBurstGilded', magic:'lootBurstMagic'}[tier] || 'lootBurstAlloy');
    }
    body.innerHTML = `<div class="pick-ribbon" title="Choose one ${lootName} Loot Die to add to your tray">Pick one</div><div class="loot-options" id="loot-options"></div>`;
    const container = body.querySelector('#loot-options');
    let locked = false; // guards against picking a second option once one's chosen
    const sug = fin ? -1 : firstGameSuggest(options.map(o=>dieWorth(o)));
    options.forEach((opt,i)=>{
      const art = LOOT_ART[opt.name];
      const isNew = (S.lootChoice.fresh||[]).includes(opt.name);
      // Nov 4: a die from a deeper floor (the Elite door's extra choice) keeps its own tier color and says where it came from
      const deep = !fin && !opt.inverse && opt.cat && opt.cat!==tier && LOOT_TIER_ACCENT[opt.cat];
      const acc = deep ? LOOT_TIER_ACCENT[opt.cat] : accent;
      const card = el(`<div class="loot-opt loot-opt-reveal${deep?' loot-opt-deeper':''}${i===sug?' first-suggest':''}" style="--loot-tier-color:${acc.color}; --loot-tier-glow:${acc.glow}; animation-delay:${(i*0.1).toFixed(2)}s;">
          ${i===sug?SUGGEST_RIBBON:''}${isNew?'<span class="new-tag new-tag-card">NEW!</span>':''}${deep?`<span class="deeper-tag">Deeper loot</span>`:''}${lootBoonPipsHTML(opt)}
          <div class="loot-opt-streaks">${lootStreaksHTML(0.5+i*0.12)}</div>
          ${lootPreviewTileHTML(opt, `loot-${i}`, art)}
          <div class="faces-tiles">${opt.faces.map(f=>f.type==='blank'
            ? '<div class="mini-face mf-blank"></div>'
            : `<div class="mini-face mf-${opt.cat}" title="${LABEL[f.type]}${f.value?' '+f.value:''}: ${(FACE_DESC[f.type]||'').replace(/"/g,'&quot;')}">${iconSpan(f.type, f.value)}<small>${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}</small></div>`).join('')}</div>
        </div>`);
      card.onclick = ()=>{
        if(locked) return;
        locked = true;
        pickLootOption(overlay, container, card, opt);
      };
      container.appendChild(card);
    });
    // Nov 27 (Jeremy): how to read a face and what the dots mean. Dec 21 (Jeremy): a first-time tip bubble instead of a
    // line in the window (the window no longer grows), shown on the first loot screen only; Settings tips off skips it
    if(!fin && !(META.lootHelpShown>0) && typeof tipsWanted==='function' && tipsWanted() && !TIPS_SEEN.has('loothelp')) setTimeout(()=>showLootHelpTip(overlay), burst ? 900 : 200);
    if(burst && lootTumbleOn()) lootTumble(container, options); // Dec 4 mockup (Jeremy): the dice tumble out as real cubes 
  }

  if(S.lootChoice.opened){ reveal(false); return; }

  // Phase 1: a closed chest to tap. Its glow is the loot's tier color, so the
  // rarity is hinted before it opens. Tapping flips it, then bursts + reveals.
  // One pip per die inside: an Overkill/Boss chest visibly holds more, and
  // the pips light one by one (rising tick) as it opens -- the build-up
  // before the reveal.
  body.innerHTML = `<button type="button" class="loot-chest-btn" aria-label="Open your loot" style="--loot-tier-color:${accent.color}; --loot-tier-glow:${accent.glow};">
      <div class="loot-chest">${lootChestSVG(tier)}</div>
      <div class="loot-tap-hint">Tap to open</div>
    </button>`;
  const chestBtn = body.querySelector('.loot-chest-btn');
  chestBtn.onclick = ()=>{
    if(chestBtn.dataset.opening) return;
    chestBtn.dataset.opening = '1';
    chestBtn.classList.add('opening');
    const reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
    if(S.lootChoice && S.lootChoice.final){ // the last boss: the chest bursts open onto the victory screen, no dice to pick
      if(!reduced) overlay.insertAdjacentHTML('afterbegin', `<div class="loot-sunray-burst" style="--sunray-color:${accent.color};"><div class="loot-sunray-wheel loot-sunray-wheel-big"></div></div>`);
      if(typeof playTone==='function') playTone('encounterKill');
      setTimeout(()=> closeModal(overlay, openFinalChest), reduced ? 150 : 900);
      return;
    }
    if(reduced){ reveal(true); return; }
    const n = options.length;
    for(let i=0;i<n;i++) setTimeout(()=>{ if(typeof playTone==='function') playTone('pathTick', i+1); }, 140 + i*170);
    const total = 480 + n*170;
    setTimeout(()=> reveal(true), total);
  };
}

// Loot tumble (Dec 4, Jeremy: "increase the salience of the dice themselves... hammer home that they are actually cubes";
// on since 1.42.184; tests opt in with ?tumble=1 or localStorage dungeonScrambleTumble = '1'). Each offered die flies up out of the chest as
// a real CSS 3D cube (front: the die's art tile; the other five sides: its faces), spinning, and lands square in its
// card's tile spot showing the front, then hands over to the flat tile. Lives on <body> in screen px; skipped under
// Reduce motion.
function lootTumbleOn(){ try{ if(/[?&]tumble=0/.test(location.search) || localStorage.getItem('dungeonScrambleTumble')==='0') return false; if(typeof navigator!=='undefined' && navigator.webdriver) return /[?&]tumble=1/.test(location.search) || localStorage.getItem('dungeonScrambleTumble')==='1'; return true; }catch(e){ return true; } } // Dec 4: on for everyone (Jeremy); off for webdriver unless asked, ?tumble=0 turns it off
function lootTumble(container, options){
  if(typeof PREFS!=='undefined' && PREFS.reducedMotion) return;
  const tiles = [...container.querySelectorAll('.loot-preview-tile')];
  if(!tiles.length) return;
  const stage = el('<div class="tumble-stage" aria-hidden="true"></div>'); document.body.appendChild(stage);
  const cr = container.getBoundingClientRect(), sx = cr.left + cr.width/2, sy = Math.min(window.innerHeight - 40, cr.bottom + 70); // the chest sat here
  const STEP = 190, FLY = 950, READ = 380, TIP = 320, FADE = 0; // Dec 4 v2 (Jeremy): bigger in flight, lands on a real face, then tips onto its picture
  // the cards are still sliding in (loot-opt-reveal), so measure where each tile will come to rest: take the card's entrance
  // animation off for the read (same frame, nothing is painted) and put it back
  const cards = tiles.map(t=> t.closest('.loot-opt')), keep = cards.map(c=> c ? c.style.animation : '');
  cards.forEach(c=>{ if(c) c.style.animation = 'none'; });
  const rects = tiles.map(t=> t.getBoundingClientRect());
  cards.forEach((c,k)=>{ if(c) c.style.animation = keep[k]; });
  tiles.forEach((tile, i)=>{
    const opt = options[i]; if(!opt) return;
    const r = rects[i], size = Math.round(Math.min(r.width, r.height)), half = size/2;
    tile.style.opacity = '0';
    const top = pickPreviewFace(opt.faces); // the face it lands on: the die's headline face
    const ti = opt.faces.indexOf(top), rest = opt.faces.filter((f,k)=> k!==ti); // the other five faces, blanks included (dulled)
    const side = f=> cubeFaceHTML(f, opt.cat);
    // sides: 0 front = the landing face, 1 right = the side it rolls onto as the tile turns in, 2-5 the others
    const rot = ['rotateY(0deg)','rotateY(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(90deg)','rotateX(-90deg)'];
    const html = [side(top), side(rest[0]||{type:'blank'}), side(rest[1]||{type:'blank'}), side(rest[2]||{type:'blank'}), side(rest[3]||{type:'blank'}), side(rest[4]||{type:'blank'})];
    const cube = el(`<div class="tumble-cube" style="width:${size}px;height:${size}px;perspective:${size*6}px;--cs:${size}px;"><div class="tc-spin">${rot.map(t=>`<div class="tc-core" style="left:${Math.round(size*0.03)}px;top:${Math.round(size*0.03)}px;width:${Math.round(size*0.94)}px;height:${Math.round(size*0.94)}px;background:#0c0705;transform:${t} translateZ(${Math.round(size*0.94)/2}px)"></div>`).join('')}${rot.map((t,k)=>`<div class="tc-face${k===1?' tc-art':''}" style="transform:${t} translateZ(${half}px)">${html[k]}</div>`).join('')}</div></div>`);
    stage.appendChild(cube);
    const ex = r.left + r.width/2 - half, ey = r.top + r.height/2 - half, x0 = sx - half, y0 = sy - half;
    const peak = Math.min(ey, y0) - 110 - i*16, delay = 120 + i*STEP;
    const spinX = 720 + 90*((i+1)%3), spinY = 540 + 90*(i%2);
    cube.animate([
      { transform:`translate(${x0}px,${y0}px) scale(.5)`, opacity:0 },
      { transform:`translate(${(x0+ex)/2}px,${peak}px) scale(1.75)`, opacity:1, offset:.45 },
      { transform:`translate(${ex}px,${ey}px) scale(1)`, offset:.82 },
      { transform:`translate(${ex}px,${ey-8}px) scale(1.04)`, offset:.91 },
      { transform:`translate(${ex}px,${ey}px) scale(1)` },
    ], { duration:FLY, delay, easing:'cubic-bezier(.3,.7,.3,1)', fill:'both' }); // 'both': hidden while it waits its turn (Dec 5: it sat visible in the top-left corner)
    const spin = cube.querySelector('.tc-spin'); const Z = `translateZ(${-half}px) `; // the cube's centre sits half a side back, so the front face is exactly tile-sized and in place
    spin.animate([
      { transform:Z+`rotateX(${spinX}deg) rotateY(${spinY}deg) rotateZ(25deg)` },
      { transform:Z+'rotateX(-14deg) rotateY(18deg) rotateZ(0deg)', offset:.82 },
      { transform:Z+'rotateX(0deg) rotateY(0deg) rotateZ(0deg)' },
    ], { duration:FLY, delay, easing:'cubic-bezier(.2,.8,.3,1)', fill:'both' });
    setTimeout(()=>{ if(typeof playTone==='function') playTone('pathTick', i+2); }, delay + FLY*0.8);
    // a beat to read the face, then the cube rolls a quarter turn and the real flat tile turns in from its side, as the
    // cube's next face (Dec 4, Jeremy: a copy of the tile on the cube never matched the real one exactly, so the picture
    // seemed to resize; now the picture you end on is the tile itself)
    const tipAt = delay + FLY + READ;
    setTimeout(()=>{
      spin.animate([{ transform:Z+'rotateY(0deg)' }, { transform:Z+'rotateY(-90deg)' }], { duration:TIP, easing:'cubic-bezier(.4,0,.2,1)', fill:'forwards' });
      tile.style.opacity = '1';
      const p = size*6, o = `50% 50% ${-half}px`;
      tile.style.transformOrigin = o;
      tile.animate([{ transform:`perspective(${p}px) rotateY(90deg)` }, { transform:`perspective(${p}px) rotateY(0deg)` }], { duration:TIP, easing:'cubic-bezier(.4,0,.2,1)' })
        .onfinish = ()=>{ tile.style.transformOrigin = ''; };
      cube.animate([{ opacity:1 }, { opacity:1, offset:.7 }, { opacity:0 }], { duration:TIP, fill:'forwards' }).onfinish = ()=> cube.remove();
    }, tipAt);
  });
  setTimeout(()=> stage.remove(), 120 + tiles.length*STEP + FLY + READ + TIP + FADE + 400);
}

// Fires the Zelda-style "item get" fanfare over the chosen card, fades the
// others out, then hands off to chooseLoot() (which opens the swap picker)
// once the beat's had a moment to land -- rather than closing the loot
// modal the instant a card is tapped. Ported from the loot-reveal-animation
// mockup; the brief delay here is that mockup's 'chosen' phase.
function pickLootOption(overlay, container, chosenCard, opt){
  { const m = overlay.querySelector('.modal'); if(m) m.classList.add('loot-picking'); }
  Array.from(container.children).forEach(card=>{
    if(card === chosenCard) card.classList.add('loot-chosen');
    else card.classList.add('loot-faded');
  });
  chosenCard.insertAdjacentHTML('beforeend', lootFanfareHTML());
  if(typeof playTone==='function') playTone('lootPick');
  // The 550ms beat lets the fanfare actually land before the modal closes;
  // under Reduce Motion (which skips the fanfare's animations entirely via
  // the CSS above) there's nothing to wait for, so cut it down to just
  // enough to register the pick happened.
  const delay = (typeof PREFS!=='undefined' && PREFS.reducedMotion) ? 120 : 550;
  setTimeout(()=> closeModal(overlay, ()=> chooseLoot(opt)), delay);
}

// ---- Relics UI ----
// ---- Relic gems (Jeremy, Oct 12): each relic is a cut gem. The cut and color say its family, the glyph
// etched on the table says which relic. Glyphs are 24x24 stroke drawings. No art files needed.
const RELIC_FAM = {
  offense:{c:'#c94a3a', d:'#7a241b', l:'#f28b74', pts:[[50,6],[94,86],[6,86]], cy:60, gs:1.15},
  defense:{c:'#467396', d:'#22405a', l:'#9cc6e6', pts:[[14,8],[86,8],[94,16],[94,84],[86,92],[14,92],[6,84],[6,16]]},
  path:   {c:'#4a8a5c', d:'#1f4a2b', l:'#9fd8a8', pts:[[50,4],[92,27],[92,73],[50,96],[8,73],[8,27]]},
  loot:   {c:'#d4a017', d:'#7a5a08', l:'#ffe08a', pts:null},
  origin: {c:'#8a5fb0', d:'#47296a', l:'#d4b3f2', pts:[[50,4],[80,26],[92,52],[50,96],[8,52],[20,26]]},
};
function relicFamily(r){ if(r.origin) return 'origin'; const t=(r.tags||[])[0]; return t==='tempo'?'loot':(RELIC_FAM[t]?t:'loot'); }
const RELIC_GLYPH = {
  whetstone:'<path d="M12 2.5 L15 13 L12 18 L9 13 Z"/><path d="M7 15.5 H17"/><path d="M12 18 V21.5"/>',
  iron_rations:'<circle cx="12" cy="12" r="8.5"/><path d="M12 12 V6.5"/><path d="M12 12 L15.5 14"/>',
  gambeson:'<path d="M12 3 L19.5 6 V12 C19.5 16.5 16 19.5 12 21 C8 19.5 4.5 16.5 4.5 12 V6 Z"/><path d="M8.5 12 H15.5"/>',
  lucky_coin:'<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5 L17 15.5 H7 Z"/><path d="M12 6.5 V15.5"/>',
  kettle:'<path d="M12 3 C9 7 8 9 8 11 A4 4 0 0 0 16 11 C16 9 15 7 12 3 Z"/><path d="M6 17 C6 19 7.5 20.5 9 20.5"/><path d="M18 17 C18 19 16.5 20.5 15 20.5"/>',
  banner:'<path d="M4 16.5 C4 10 7.5 6 12 6 C16.5 6 20 10 20 16.5"/><path d="M2.5 16.5 H21.5"/><path d="M12 6 V11"/>',
  flask:'<path d="M9 21 C3 21 3 11 9 11 C11 11 11.5 9 11.5 7 V4"/><path d="M14.5 4 V7 C14.5 9.5 15 11 17 11.5 C21 12.5 21 21 15 21 H9"/>',
  echo_chime:'<path d="M8 17 V5 L18 3.5 V15"/><circle cx="6" cy="17.5" r="2.4"/><circle cx="16" cy="15.5" r="2.4"/>',
  venom_vial:'<path d="M4 4 C6 15 11 19 20 19.5"/><path d="M4 20 H20"/><circle cx="4" cy="4" r="1.3"/>',
  hungry_blade:'<path d="M12 3 C8.5 8.5 6.5 11.5 6.5 14.5 A5.5 5.5 0 0 0 17.5 14.5 C17.5 11.5 15.5 8.5 12 3 Z"/><path d="M9.5 15 A2.5 2.5 0 0 0 12 17.5"/>',
  tincture:'<path d="M9 4 H15 V9 H20 V15 H15 V20 H9 V15 H4 V9 H9 Z"/>',
  barbed_buckler:'<path d="M5 19 C9 13 13 9 19 5"/><path d="M9 13.5 L7 11"/><path d="M12 10.5 L13 7.5"/><path d="M15 8 L17.5 9.5"/><path d="M7 16 L9.5 17.5"/>',
  overflow_chalice:'<rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5 V8 A3.5 3.5 0 0 1 15.5 8 V10.5"/><path d="M12 14 V16"/>',
  bloodletter:'<path d="M2.5 12 C6 6.5 18 6.5 21.5 12 C18 17.5 6 17.5 2.5 12 Z"/><circle cx="12" cy="12" r="3"/>',
  spite_thorns:'<path d="M3 9 H17"/><path d="M14 6 L17 9 L14 12"/><path d="M21 15 H7"/><path d="M10 12 L7 15 L10 18"/>',
  grave_tally:'<path d="M6 5 V19"/><path d="M10 5 V19"/><path d="M14 5 V19"/><path d="M18 5 V19"/><path d="M3.5 16 L20.5 8"/>',
  dodger_cloak:'<path d="M3 8 H14 A3 3 0 1 0 11 5"/><path d="M3 12.5 H18 A3 3 0 1 1 15 15.5"/><path d="M3 17 H9"/>',
  leaper_spurs:'<path d="M12 3 V19"/><path d="M7 14 L12 19.5 L17 14"/><path d="M6.5 4 V9"/><path d="M17.5 4 V9"/>',
  pivot_compass:'<path d="M4 18 Q12 1 20 18"/><path d="M16.5 16.5 L20 18 L20.8 14.2"/><circle cx="4" cy="18.5" r="1.6"/>',
  frost_charm:'<path d="M12 3 V21"/><path d="M4.2 7.5 L19.8 16.5"/><path d="M4.2 16.5 L19.8 7.5"/><path d="M9.5 4.5 L12 7 L14.5 4.5"/><path d="M9.5 19.5 L12 17 L14.5 19.5"/>',
  warding_bell:'<circle cx="12" cy="12" r="8.5"/><path d="M5 19 L19 5"/>',
  shrine_bell:'<path d="M3 20 H9 V14 H15 V8 H21"/><path d="M15 4 L19 4 M17 2 V6"/>',
  compound_interest:'<path d="M3.5 20.5 H20.5"/><path d="M3.5 20.5 V3.5"/><path d="M5 18 C11 17.5 15 13 18.5 4.5"/><path d="M15 5.5 L18.5 4.5 L19.8 8"/>',
  combo_gauntlet:'<circle cx="5" cy="5" r="1.6"/><circle cx="19" cy="5" r="1.6"/><circle cx="12" cy="12" r="2.4"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/><path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5"/>',
  forgeplate:'<path d="M12 3 L19 7 V15 L12 19 L5 15 V7 Z"/><path d="M12 3 V19"/><path d="M5 7 L19 15"/><path d="M19 7 L5 15"/>',
  spore_satchel:'<path d="M3.5 12 C3.5 6.5 7.5 3.5 12 3.5 C16.5 3.5 20.5 6.5 20.5 12 Z"/><path d="M10 12 V18 C10 20 14 20 14 18 V12"/><path d="M8 20.5 C6 21 4 20 3 18.5 M16 20.5 C18 21 20 20 21 18.5"/>',
  picnic_basket:'<path d="M5 10 H16 V15 C16 18 14 20 10.5 20 C7 20 5 18 5 15 Z"/><path d="M16 11.5 C20 11.5 20 16 16 16"/><path d="M8.5 3.5 C7.5 5 9.5 6 8.5 7.5"/><path d="M12.5 3.5 C11.5 5 13.5 6 12.5 7.5"/>',
  glimmer_dust:'<path d="M12 2.5 L13.8 10.2 L21.5 12 L13.8 13.8 L12 21.5 L10.2 13.8 L2.5 12 L10.2 10.2 Z"/>',
};
function relicGemSVG(r){
  const fam = relicFamily(r), F = RELIC_FAM[fam], cx = 50, cy = F.cy||50, gs = F.gs||1.45;
  let outer, table, facets = '';
  if(F.pts){
    outer = `<polygon points="${F.pts.map(p=>p.join(',')).join(' ')}" fill="url(#rg-${fam})" stroke="#0c0705" stroke-width="9" stroke-linejoin="round"/>`;
    const tb = F.pts.map(([x,y])=>[cx+(x-cx)*0.52, cy+(y-cy)*0.52]);
    table = `<polygon points="${tb.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${F.c}" stroke="${F.d}" stroke-width="2"/>`;
    facets = F.pts.map((p,i)=>`<line x1="${p[0]}" y1="${p[1]}" x2="${tb[i][0].toFixed(1)}" y2="${tb[i][1].toFixed(1)}" stroke="${F.d}" stroke-width="2"/>`).join('');
  } else {
    outer = `<circle cx="50" cy="50" r="45" fill="url(#rg-${fam})" stroke="#0c0705" stroke-width="9"/>`;
    const tb = []; for(let i=0;i<8;i++){ const a=i/8*Math.PI*2+Math.PI/8; tb.push([50+24*Math.cos(a),50+24*Math.sin(a)]); facets+=`<line x1="${tb[i][0].toFixed(1)}" y1="${tb[i][1].toFixed(1)}" x2="${(50+42*Math.cos(a)).toFixed(1)}" y2="${(50+42*Math.sin(a)).toFixed(1)}" stroke="${F.d}" stroke-width="2"/>`; }
    table = `<polygon points="${tb.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${F.c}" stroke="${F.d}" stroke-width="2"/>`;
  }
  return `<svg viewBox="-6 -6 112 112" aria-hidden="true"><defs><radialGradient id="rg-${fam}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${F.l}"/><stop offset=".55" stop-color="${F.c}"/><stop offset="1" stop-color="${F.d}"/></radialGradient></defs>${outer}${facets}${table}<g transform="translate(${cx-12*gs} ${cy-12*gs}) scale(${gs})" fill="none" stroke="#fff1d6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${RELIC_GLYPH[r.id]||''}</g>${relicShine(F)}</svg>`;
}
// Oct 16 (Jeremy: on the triangle relics the shine floated off to the left): the shine follows each gem's own upper-left edge
function relicShine(F){
  let a = [24,26], b = [36,18];
  if(F.pts){
    const P = F.pts, n = P.length, cx = P.reduce((t,p)=>t+p[0],0)/n, cy = P.reduce((t,p)=>t+p[1],0)/n;
    let best = 0, bv = Infinity;
    for(let i=0;i<n;i++){ const p = P[i], q = P[(i+1)%n], v = (p[0]+q[0])/2 + (p[1]+q[1])/2; if(v < bv){ bv = v; best = i; } }
    const p = P[best], q = P[(best+1)%n], at = t=>[p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t];
    const inset = pt=>{ const dx = cx-pt[0], dy = cy-pt[1], L = Math.hypot(dx,dy)||1; return [pt[0]+dx/L*11, pt[1]+dy/L*11]; };
    a = inset(at(.3)); b = inset(at(.55));
  }
  return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
}
function relicBadgeHTML(r, extraCls){
  return `<span data-relic="${r.id}" class="relic-badge relic-gem gem-${relicFamily(r)} ${extraCls||''}" title="${r.name}: ${r.desc}">${relicGemSVG(r)}</span>`;
}

// A compact row of the relics held this run (game board + Camp); tap for details.
// Status chips shown over the doorway are icon + number only (full wording lives in the tooltip).
function hudChips(h){
  // icon + the amount as plain text (the in-icon overlay number is too small to read at chip size); Oct 14: the icon
  // turns solid (no hole) since the number now sits beside it
  return (h||'')
    .replace(/<span class="icon-svg">(<svg[\s\S]*?<\/svg>)<span class="icon-value-overlay">[^<]*<\/span><\/span>/g, (m, svg)=>{ const t = Object.keys(ICON_SVG).find(k=>ICON_SVG[k]===svg); return t ? iconSpanSolid(t) : m; })
    .replace(/(<span class="status-chip[^>]*title="[^"]*? (\d+(?:\.\d+)?):[^"]*"[^>]*>)([\s\S]*?) (?:DOT|HOT|Block|Shield)<\/span>/g, '$1$3<b class="chip-n">$2</b></span>')
    .replace(/ Boost x(\d+) armed<\/span>/g, '<b class="chip-n">x$1</b></span>');
}
function relicStripHTML(){
  if(!S.relics || !S.relics.length) return '';
  return `<div class="relic-strip" title="Tap to see your relics">${S.relics.map(id=>relicBadgeHTML(relicById(id))).join('')}</div>`;
}
function attachRelicStrip(){
  document.querySelectorAll('.relic-strip').forEach(n=>{ n.onclick = n.closest('.fo-player') ? openHeroSheet : openRunRelicsModal; });
  // The fight's gem column stops above the HP bar; extra gems wrap into a second column.
  const col = document.querySelector('.fo-player > .relic-strip'), hp = col && col.parentNode.querySelector('.fo-hpwrap');
  if(col && hp){ const h = hp.getBoundingClientRect().top - col.getBoundingClientRect().top - 4; if(h > 40) col.style.setProperty('--relic-col-h', h+'px'); }
  if(col && !heroSheetDocked()) maybeRelicHint(col);
  consumeRelicPulses();
}
// First relic ever (Oct 31, Jeremy, weak spots R2): the column glows once and a chip says what it is. Once per device.
function maybeRelicHint(col){
  if(META.relicHintSeen || !S.relics.some(id=>{ const r = relicById(id); return r && !r.origin; }) || S.needRoll || S.transitioning || S.relicChoice || S.lootChoice || S.shrineChoice || document.querySelector('.modal-overlay, .coach-overlay, .relic-hint-chip, #symbol-intro')) return;
  META.relicHintSeen = Date.now(); saveMeta();
  setTimeout(()=>{
    const c = document.querySelector('.fo-player > .relic-strip'); if(!c) return;
    c.classList.add('relic-hint');
    const r = c.getBoundingClientRect();
    const chip = el(`<div class="src-chip relic-hint-chip" role="status"><i class="sc-ic sc-ok">${MARK_LEFT}</i><span>Your relics: tap to read</span></div>`);
    chip.style.left = (r.right+6)+'px'; chip.style.top = (r.top+Math.min(r.height,60)/2-14)+'px';
    document.body.appendChild(chip);
    const done = ()=>{ chip.classList.add('sc-out'); setTimeout(()=>chip.remove(), 300); const cc = document.querySelector('.fo-player > .relic-strip'); if(cc) cc.classList.remove('relic-hint'); };
    setTimeout(done, 5200); c.addEventListener('click', done, {once:true});
  }, 500);
}

// A relic just did something: its badge pops and a short label floats up (queued by
// fireRelic(), logic.js). Skipped quietly if the badge isn't on screen.
function consumeRelicPulses(){
  const q = S && S._relicQ;
  if(!q || !q.length) return;
  S._relicQ = [];
  if(PREFS.reducedMotion) return;
  let played = false;
  q.forEach((r,i)=>{
    if(r.die!=null){ // a class passive (Dungeoneer's wrap bonus): the label floats up off the die it boosted
      setTimeout(()=>{
        const d = document.querySelector(`#tray [data-idx="${r.die}"], [data-idx="${r.die}"]`); if(!d) return;
        const rc = d.getBoundingClientRect(), fx = document.createElement('div');
        fx.className = 'relic-fx class-fx'; fx.style.left = (rc.left+rc.width/2)+'px'; fx.style.top = (rc.top+rc.height*0.55)+'px'; /* below the die's corner badge */
        fx.innerHTML = `<span class="relic-float">${r.text}</span>`;
        document.body.appendChild(fx); setTimeout(()=>fx.remove(), 950);
      }, i*120);
      return;
    }
    const gemSel = heroSheetDocked() ? `#hero-sheet [data-relic="${r.id}"]` : RK.el ? `.rk-layer [data-relic="${r.id}"]` : `.relic-strip [data-relic="${r.id}"]`;
    if(RK.el){ const c = RK.charms.find(c=>c.id===r.id); if(c) c.w += (Math.random()<.5?-1:1)*6; }
    if(!document.querySelector(gemSel)) return;
    setTimeout(()=>{
      // Effects live in a body-level fixed layer, not inside the badge: the board
      // re-renders every beat of a turn and would wipe anything attached to it.
      const b = document.querySelector(gemSel);
      if(!b) return;
      const rc = b.getBoundingClientRect();
      const fx = document.createElement('div');
      fx.className = 'relic-fx';
      fx.style.left = (rc.left+rc.width/2)+'px'; fx.style.top = (rc.top+rc.height/2)+'px';
      fx.innerHTML = `<span class="relic-ring"></span><span class="relic-float">${r.text}</span>`;
      // The gem itself joins in (Jeremy, Oct 16): a copy pops out over the real one -- swells, wobbles,
      // brightens -- and settles back onto it, so you can see which relic took part.
      const gem = b.cloneNode(true);
      gem.removeAttribute('data-relic'); gem.removeAttribute('title');
      gem.classList.add('relic-gem-pop');
      gem.style.width = rc.width+'px'; gem.style.height = rc.height+'px';
      gem.style.left = (-rc.width/2)+'px'; gem.style.top = (-rc.height/2)+'px';
      fx.insertBefore(gem, fx.firstChild.nextSibling);
      document.body.appendChild(fx);
      setTimeout(()=>fx.remove(), 950);
    }, i*120);
    if(!played){ played = true; if(typeof playTone==='function') playTone('relicProc'); }
  });
}

// Relic keychain (Dec 6 mockup, Jeremy: "dangle from a keychain type of thing on the chest, and could be swung when
// poked"; off unless ?relickeys=1 or localStorage dungeonScrambleRelicKeys = '1'). A chain droops along the chest's
// front from each side of the padlock, and every relic gem hangs off it on its own link. Each one is a little
// pendulum: a poke or a swipe swings it, it knocks its neighbours, a shake of the screen jingles them all, and a relic
// that fires swings. Tap a gem: it swings and its name shows; tap the name for the relic case. Drawn on a layer over
// the page (the board redraws every beat), placed from the chest's position each frame.
// Relic keychain: on for everyone since 1.42.189 (Dec 6, Jeremy); ?relickeys=0 or localStorage '0' turns it off; off for
// webdriver unless asked, so the picture checks keep the relic strip.
function relicKeysOn(){ try{ const q = /[?&]relickeys=([01])/.exec(location.search), ls = localStorage.getItem('dungeonScrambleRelicKeys');
  if(q) return q[1]==='1'; if(ls==='0' || ls==='1') return ls==='1'; return !navigator.webdriver; }catch(e){ return false; } }
const RK = { el:null, ids:'', charms:[], raf:0, label:null };
function relicKeysSync(){
  const want = relicKeysOn() && S && S.screen==='game' && (S.relics||[]).length && document.querySelector('.tray-wrap .chest-lock');
  document.body.classList.toggle('relic-keys', !!want);
  if(!want){ if(RK.el){ RK.el.remove(); RK.el = null; RK.ids = ''; cancelAnimationFrame(RK.raf); RK.raf = 0; } return; }
  const ids = S.relics.join(',');
  if(!RK.el){ RK.el = el('<div class="rk-layer" aria-label="Relics"><svg class="rk-chain"><defs><mask id="rk-mask" maskUnits="userSpaceOnUse"><rect class="rk-m-all" fill="#fff"/><rect class="rk-m-lock" fill="#000"/></mask></defs><g mask="url(#rk-mask)"><path class="rk-c0"/><path class="rk-c1"/><path class="rk-c0 rk-gold"/><path class="rk-c1 rk-gold"/></g></svg></div>'); document.body.appendChild(RK.el); RK.ids = ''; RK._ck = ''; }
  if(RK.ids !== ids){
    const old = new Map(RK.charms.map(c=>[c.id, c]));
    RK.el.querySelectorAll('.rk-charm').forEach(n=>n.remove());
    RK.charms = S.relics.map((id,i)=>{ const r = relicById(id); if(!r) return null; const o = old.get(id);
      const n = el(`<div class="rk-charm"><i class="rk-link"></i>${relicBadgeHTML(r, 'rk-gem')}</div>`); RK.el.appendChild(n);
      const c = { id, r, n, th: o ? o.th : (Math.random()-.5)*0.4, w: o ? o.w : 0, len: 7 + (i%2)*5 };
      n.querySelector('.rk-gem').onpointerdown = ev=>{ ev.preventDefault(); ev.stopPropagation(); relicKeyPoke(c, ev); };
      n.querySelector('.rk-gem').onclick = ev=>{ ev.stopPropagation(); };
      return c; }).filter(Boolean);
    RK.ids = ids;
  }
  if(!RK.raf) RK.raf = requestAnimationFrame(relicKeysFrame);
}
function relicKeyPoke(c, ev){
  const g = c.n.querySelector('.rk-gem').getBoundingClientRect(), dir = ev && ev.clientX < g.left + g.width/2 ? 1 : -1; // poked on the left side swings it right
  c.w += dir * (5 + Math.random()*2);
  if(typeof playTone==='function') playTone('relicJingle');
  relicKeyLabel(c);
}
function relicKeyLabel(c){
  if(RK.label) RK.label.remove();
  const t = el(`<button class="rk-label" type="button"><b>${c.r.name}</b><span>${c.r.desc}</span></button>`);
  document.body.appendChild(t); RK.label = t; t._c = c;
  t.onclick = ()=>{ t.remove(); RK.label = null; openRunRelicsModal(); };
  clearTimeout(RK._lt); RK._lt = setTimeout(()=>{ if(RK.label===t){ t.classList.add('out'); setTimeout(()=>t.remove(), 250); RK.label = null; } }, 2600);
}
function relicKeysJingle(k){ RK.charms.forEach(c=>{ c.w += (Math.random()-.5) * (k||3); }); }
let RK_SWIPE = null;
try{
  document.addEventListener('pointermove', ev=>{ if(!RK.el || !(ev.buttons&1) && ev.pointerType!=='touch') { RK_SWIPE = null; return; }
    const prev = RK_SWIPE; RK_SWIPE = { x:ev.clientX, y:ev.clientY }; if(!prev) return; const dx = ev.clientX - prev.x;
    RK.charms.forEach(c=>{ const g = c.n.querySelector('.rk-gem').getBoundingClientRect(); if(ev.clientX > g.left-4 && ev.clientX < g.right+4 && ev.clientY > g.top-4 && ev.clientY < g.bottom+4) c.w += Math.max(-6, Math.min(6, dx*0.5)); }); }, { passive:true });
  document.addEventListener('pointerup', ()=>{ RK_SWIPE = null; }, { passive:true });
}catch(e){}
function relicKeysFrame(t){
  RK.raf = 0; if(!RK.el || !RK.el.isConnected) return;
  const wrap = document.querySelector('.tray-wrap'), lock = document.querySelector('.tray-wrap .chest-lock');
  if(!wrap || !lock){ RK.raf = requestAnimationFrame(relicKeysFrame); return; }
  const W = wrap.getBoundingClientRect(), Lr = lock.getBoundingClientRect(), z = Math.max(.6, Lr.width/49); // sizes follow the lock (PC zoom)
  const lx = Lr.left + Lr.width/2, y0 = Lr.top + Lr.height*0.3, xL = W.left + 14*z, xR = W.right - 14*z, sag = 9*z;
  // the chain: two drooping swags, from the chest's corners to the padlock's shackle
  const qy = (a,b,u)=> y0 + 4*sag*u*(1-u); // a gentle sag
  const P0 = `M${xL} ${y0} Q${(xL+lx)/2} ${y0+2*sag} ${lx-8*z} ${y0}`, P1 = `M${lx+8*z} ${y0} Q${(xR+lx)/2} ${y0+2*sag} ${xR} ${y0}`;
  // Dec 21 (Jeremy's chain flicker): write the chain only when it moved. Rewriting the same path, mask and
  // screen-sized SVG every frame repainted it 60 times a second, and Android phones blinked it under the loot window.
  const ck = [innerWidth, innerHeight, P0, P1, z, Lr.left, Lr.top, Lr.width, Lr.height].join('|');
  if(RK._ck !== ck){ RK._ck = ck;
    const svg = RK.el.querySelector('svg'); svg.setAttribute('width', innerWidth); svg.setAttribute('height', innerHeight);
    RK.el.querySelectorAll('.rk-c0').forEach(n=>n.setAttribute('d', P0)); RK.el.querySelectorAll('.rk-c1').forEach(n=>n.setAttribute('d', P1));
    RK.el.style.setProperty('--rk-z', z);
    // Dec 12 (Jeremy): the chain runs behind the padlock: the lock's body is cut out of it
    const a = svg.querySelector('.rk-m-all'), m = svg.querySelector('.rk-m-lock'); a.setAttribute('width', innerWidth); a.setAttribute('height', innerHeight);
    m.setAttribute('x', Lr.left + Lr.width*0.08); m.setAttribute('y', Lr.top + Lr.height*0.12); m.setAttribute('width', Lr.width*0.84); m.setAttribute('height', Lr.height*0.86); m.setAttribute('rx', 6*z); }
  // charms: spread over both swags (left one gets the extra), skipping the padlock
  const n = RK.charms.length, nl = Math.ceil(n/2), nr = n - nl, reduced = typeof PREFS!=='undefined' && PREFS.reducedMotion;
  const at = (k, cnt, a, b)=>{ const u = (k+1)/(cnt+1); return { x: a + (b-a)*u, y: qy(a,b,u) }; };
  const dt = 1/60, K = 38, C = 1.6;
  RK.charms.forEach((c,i)=>{
    const p = i < nl ? at(i, nl, xL, lx-8*z) : at(i-nl, nr, lx+8*z, xR);
    if(!reduced){ const a = -K*Math.sin(c.th) - C*c.w; c.w += a*dt; c.th += c.w*dt; c.th = Math.max(-1.3, Math.min(1.3, c.th)); } else { c.th = 0; c.w = 0; }
    if(Math.abs(c.th) < 1e-3 && Math.abs(c.w) < 1e-3){ c.th = 0; c.w = 0; } // at rest: stop nudging it
    c.x = p.x; c.y = p.y;
    const tf = `translate(${p.x}px, ${p.y}px) rotate(${c.th.toFixed(4)}rad)`, ln = (c.len*z)+'px';
    if(c._tf !== tf){ c._tf = tf; c.n.style.transform = tf; }
    if(c._ln !== ln){ c._ln = ln; c.n.style.setProperty('--rk-len', ln); }
  });
  // neighbours knock: two gems swinging into each other trade some of their swing
  for(let i=1;i<n;i++){ const a = RK.charms[i-1], b = RK.charms[i]; if(i===nl) continue;
    const gap = (b.x + Math.sin(b.th)*20*z) - (a.x + Math.sin(a.th)*20*z);
    if(gap < 16*z && a.w > b.w){ const m = (a.w - b.w)*0.6; a.w -= m; b.w += m; } }
  if(RK.label && RK.label._c){ const g = RK.label._c.n.querySelector('.rk-gem').getBoundingClientRect(); RK.label.style.left = Math.max(8, Math.min(innerWidth - RK.label.offsetWidth - 8, g.left + g.width/2 - RK.label.offsetWidth/2))+'px'; RK.label.style.top = (Lr.top - RK.label.offsetHeight - 8)+'px'; }
  RK.raf = requestAnimationFrame(relicKeysFrame);
}

// Hero sheet (Nov 26, Jeremy: "build both, use the relics sign to open it"). PC layout only: the hero, the class ability,
// every relic with its full text, the Back Pocket and the Guild Rank in one dark-brown panel. On a window with spare width
// beside the fight it stays open on the left (body.hs-dock, pcFitFight decides); otherwise the Relics sign (also Tab, and
// a controller's left bumper) slides it in over the fight. On the phone the Relics sign still opens the relic display case.
function heroSheetHTML(){
  const relics = (S.relics||[]).map(id=>relicById(id)).filter(Boolean);
  const renown = META.renown||0, k = Math.max(0, rankIndexFor(renown)), rk = RANKS[k], nx = RANKS[k+1];
  const pct = nx ? Math.max(0, Math.min(100, Math.round(100*(renown - rk.at)/(nx.at - rk.at)))) : 100;
  const por = S.portrait && !S.portrait.placeholder ? `<img class="hs-por" src="${S.portrait.img}" alt="">` : `<span class="hs-por">${mysteryFigureHTML('width:100%;height:100%;')}</span>`;
  const dep = depthLabel(currentDepth());
  const pocket = S.backPocket.length
    ? `<div class="camp-dice-grid hs-pocket">${S.backPocket.map(d=>`<div class="die dietype-${d.cat} camp-die-tile" title="${d.name}"><span class="camp-die-label">${d.name.replace(/^Maneuver\b/,'Mvr').replace(/^Attack\b/,'Atk')}</span></div>`).join('')}</div><small class="hs-note">Saves you once from 0 Health (spends the whole Pocket).</small>`
    : `<small class="hs-note">Empty: no safety net until a die lands here.</small>`;
  return `<div class="hs-head">${por}<div><div class="hs-name">${S.origin.name} ${S.klass.name}</div><div class="hs-sub">Floor ${S.floorIdx+1}${dep ? ' &middot; Depth '+dep : ''}</div></div></div>
    <div class="hs-sec"><div class="hs-h">${S.klass.name}</div><p>${S.klass.ability}</p></div>
    <div class="hs-sec hs-relics"><div class="hs-h">Relics <span>${relics.length}</span></div>${relics.length ? relics.map(r=>`<div class="hs-relic">${relicBadgeHTML(r)}<div><b>${r.name}</b><small>${r.desc}</small></div></div>`).join('') : '<small class="hs-note">None yet. Relic Shrines offer a choice of three.</small>'}</div>
    <div class="hs-sec"><div class="hs-h">Back Pocket <span>${S.backPocket.length}</span></div>${pocket}</div>
    <div class="hs-sec"><div class="hs-h">Guild Rank</div><div class="hs-rk">${rankBadgeHTML(k)}<div><b>${rk.name}</b><div class="hs-bar"><i style="width:${pct}%"></i></div><small>${renown} renown${nx ? ' &middot; '+nx.name+' at '+nx.at : ''}</small></div></div></div>`;
}
function heroSheetDocked(){ return pcMode() && document.body.classList.contains('hs-dock') && !!document.querySelector('#app > #enc-panel'); }
// The docked sheet lives on <body> (like the stamp), so turn playback and path taps never touch it; placed from the fight's
// measured panels after every draw (pcHoverSync)
function heroSheetSync(){
  let n = document.getElementById('hero-sheet');
  const tray = S && S.screen==='game' && heroSheetDocked() ? document.querySelector('#app > .tray-panel') : null, route = tray && document.querySelector('#app > .route-float');
  if(!tray || !route){ if(n) n.hidden = true; return; }
  if(!n){ n = document.createElement('aside'); n.id = 'hero-sheet'; n.className = 'hero-sheet'; document.body.appendChild(n); }
  const html = heroSheetHTML(); if(n._html !== html){ n._html = html; n.innerHTML = html; }
  const zs = parseFloat(document.body.style.getPropertyValue('--hs-z')) || 1, gap = parseFloat(document.body.style.getPropertyValue('--pc-gap')) || 32;
  // a screen-entry animation still moving the panels (transforms show in measured positions): place again once it ends
  if(!heroSheetSync._wait){ const moving = document.getAnimations().filter(a=> a.playState==='running' && a.effect && a.effect.getTiming().iterations!==Infinity && a.effect.target && a.effect.target.contains && (a.effect.target.contains(tray) || a.effect.target.contains(route)));
    if(moving.length){ heroSheetSync._wait = true; Promise.all(moving.map(a=>a.finished.catch(()=>{}))).then(()=>{ heroSheetSync._wait = false; heroSheetSync(); }); } }
  const t = tray.getBoundingClientRect(), r = route.getBoundingClientRect(), top = Math.min(t.top, r.top), bot = t.bottom;
  n.hidden = false; n.style.zoom = zs; // offsets are in the sheet's own (zoomed) pixels
  n.style.left = ((r.left - gap) / zs - 340) + 'px'; n.style.top = (top / zs) + 'px'; n.style.height = ((bot - top) / zs) + 'px';
}
function openHeroSheet(){
  if(!pcMode()) return openRunRelicsModal();
  if(heroSheetDocked()){ const n = document.getElementById('hero-sheet'); if(n){ n.classList.remove('hs-pulse'); void n.offsetWidth; n.classList.add('hs-pulse'); } return; }
  const ov = document.querySelector('.hero-sheet-overlay'); if(ov){ closeModal(ov); return; }
  const overlay = el(`<div class="modal-overlay hero-sheet-overlay"><div class="modal hero-sheet">${heroSheetHTML()}</div></div>`);
  overlay.onclick = ev=>{ if(ev.target===overlay) closeModal(overlay); };
  openModal(overlay);
}
function openRunRelicsModal(){
  // Oct 31 (Jeremy, R1): a display case -- big gems, name in the title font, two per row.
  const rows = (S.relics||[]).map(id=>{ const r = relicById(id); return `<div class="relic-case-card">${relicBadgeHTML(r, 'relic-badge-lg')}<b>${r.name}</b><span>${r.desc}</span></div>`; }).join('');
  openInfoModal('Your Relics', rows ? `<div class="relic-case">${rows}</div>` : '<p class="hint">No relics yet. Relic Shrines offer a choice of three.</p>');
}

function relicCodexHTML(){
  const found = new Set(META.relicsFound||[]);
  const owned = (typeof S!=='undefined' && S && S.relics) ? S.relics : [];
  const isFound = r => found.has(r.id) || owned.includes(r.id) || (r.origin && (META.lifetime.victoriesByOrigin[r.origin]||0)>=1);
  const seenR = loadSeen();
  CODEX_PAGES = {};
  const card = r=>{
    const originName = r.origin ? ORIGINS.find(o=>o.id===r.origin).name : '';
    if(!isFound(r)) return codexCardHTML({pic:'<span class="relic-badge relic-badge-lg relic-locked">?</span>', name:'???', tag:originName||'Shrine', tagCls:r.origin?'t-origin':'t-shrine', locked:true,
      title: r.origin ? `Win a run as a ${originName} to earn this.` : 'Not found yet. Look for Relic Shrines.'});
    const id = 'r'+r.id;
    CODEX_PAGES[id] = codexPageHTML('Relics', `<div class="cx-big-relic">${relicBadgeHTML(r, 'relic-badge-lg')}</div><div class="cx-pname">${r.name}</div>
      <div><span class="cx-tag ${r.origin?'t-origin':'t-shrine'}">${r.origin?`${originName} relic`:'Shrine relic'}</span></div><p class="cx-flav cx-desc">${r.desc}</p>`);
    return codexCardHTML({page:id, pic:relicBadgeHTML(r, 'relic-badge-lg'), name:r.name, tag:originName||'Shrine', tagCls:r.origin?'t-origin':'t-shrine', isNew:!seenR.relics.has(r.id)});
  };
  // Oct 31 (Jeremy): no stray "Relics ?" line; a count line like the Dice tab's instead
  const shrineR = RELICS.filter(r=>!r.origin);
  return codexSectionHTML('Origin Relics', RELICS.filter(r=>r.origin).map(card))
    + `<p class="hint">Win a run with an Origin and every later run starts with its signature relic. Shrine relics: ${shrineR.filter(isFound).length}/${shrineR.length} found. Relic Shrines offer a choice of three.</p>`
    + codexSectionHTML('Shrine Relics', shrineR.map(card));
}
function markRelicsSeen(){
  const found = new Set(META.relicsFound||[]);
  const owned = (typeof S!=='undefined' && S && S.relics) ? S.relics : [];
  const seenR = loadSeen();
  RELICS.forEach(r=>{ if(found.has(r.id) || owned.includes(r.id) || (r.origin && (META.lifetime.victoriesByOrigin[r.origin]||0)>=1)) seenR.relics.add(r.id); }); saveSeen(seenR);
}

// ---- Codex (Oct 13): one book with tabs, so the settings menu stays short. Bestiary is new: every
// monster, trap and boss you've met (META.bestiary, logic.js); unmet ones show as a silhouette.
// Oct 29 (Jeremy picked X1): the Codex is a monster book: every tab is a grid of cards on parchment, unfound entries
// as silhouettes or locks, and tapping a found card opens its own page (CODEX_PAGES, filled by the tab's HTML function).
let CODEX_PAGES = {};
function codexCardHTML(o){
  return `<div class="cx-card${o.locked?' locked':''}"${o.page?` data-page="${o.page}" role="button" tabindex="0"`:''}${o.title?` title="${o.title}"`:''}>
    <span class="cx-pic">${o.pic}</span><span class="cx-name">${o.name}</span>${o.tag?`<span class="cx-tag ${o.tagCls||''}">${o.tag}</span>`:''}${o.isNew?'<span class="new-tag cx-new">NEW!</span>':''}</div>`;
}
function codexSectionHTML(title, cards){ return `<div class="cx-floor"><span>${title}</span></div><div class="cx-grid">${cards.join('')}</div>`; }
function codexPageHTML(back, inner){ return `<div class="cx-page"><button type="button" class="cx-back">&larr; ${back}</button>${inner}</div>`; }
const CODEX_TABS = [['bestiary','Bestiary'],['dice','Dice'],['relics','Relics'],['key','Key']];
function bestiaryEntries(){
  const out = [];
  FLOORS.forEach((f,fi)=>{
    [...f.enemies, ...f.traps].filter(e=>!e.dreadOnly || (META.bestiary||{})[e.name]).forEach(e=>out.push({e, floor:fi+1}));
    (fi===2 ? BIG_BOSSES : f.bosses).forEach(e=>out.push({e, floor:fi+1}));
  });
  return out;
}
const TIER_ORDER = {easy:0, standard:1, elite:2, deadly:3};
// A monster's quests in the Bestiary (Oct 17), in the same words and reward icons as its quest paper in the fight.
function bestiaryQuestsHTML(e){
  if(!e.quests || !e.quests.length) return '';
  const oneTurn = e.quests.some(q=>!QUEST_ALL_FIGHT.test(parseQuestSpec(q).cond));
  return `<div class="bst-quests"><div class="bst-quests-head">Quests${oneTurn ? ' <span>in one turn</span>' : ''}</div>${e.quests.map(q=>`<div class="bst-quest q-row" title="${questTitle(q)}">${questRowHTML(q, false)}</div>`).join('')}</div>`;
}
function bestiaryHTML(){
  const B = META.bestiary || {};
  const all = bestiaryEntries();
  const metN = all.filter(x=>B[x.e.name]).length;
  CODEX_PAGES = {};
  const card = ({e, floor}, i)=>{
    const b = B[e.name]; const art = ART_WRONG.has(e.name) ? null : MONSTER_ART[e.name];
    const boss = /Boss/.test(e.type);
    const tk = boss ? 'boss' : encounterTier(e);
    const tier = boss ? e.type : ({easy:'Easy',standard:'Standard',elite:'Elite',deadly:'Deadly'})[encounterTier(e)] + (e.type==='Trap'?' Trap':'');
    const pic = art ? `<img src="${art}" alt="" loading="lazy"${b?'':' class="cx-sil"'}/>` : '<span class="cx-q">?</span>';
    if(!b) return codexCardHTML({pic, name:'???', tag:tier, tagCls:'t-'+tk, locked:true});
    const hp = Math.round((e.health||0) * (BASE_HP_MUL[floor-1]||1));
    let moves = '';
    if(boss && BOSS_KITS[e.name]){
      const k = BOSS_KITS[e.name];
      moves = `<div class="bst-moves">${k.specials.map(x=>x.name).join(' &middot; ')}${k.phase2?` <span class="hint">| ${k.phase2.name}: ${k.phase2.specials.map(x=>x.name).join(' &middot; ')}</span>`:''}</div>`;
    } else {
      const acts = [['dmg','hit'],['minion','minion'],['shield','block'],['heal','heal'],['hot','hot'],['dot','dot']].filter(([k])=>e[k]>0).map(([k,ic])=>`<span class="bst-act" title="${LABEL[ic]||ic} ${e[k]}">${iconSpan(ic)}<b>${e[k]}</b></span>`).join(''); // Nov 12: the number sat unreadably inside the icon
      moves = `<div class="bst-moves compendium-faces">${acts}</div>`;
    }
    const id = 'b'+i;
    CODEX_PAGES[id] = codexPageHTML('Bestiary', `${art?`<img class="cx-big" src="${art}" alt=""/>`:''}<div class="cx-pname">${e.name}</div>
      <div><span class="cx-tag t-${tk}">${tier} &middot; Floor ${floor} &middot; ${hp} HP</span></div>${moves}${bestiaryQuestsHTML(e)}${e.rule && FOE_RULES[e.rule] ? `<div class="cx-rule"><b>${FOE_RULES[e.rule].name}</b><span>${FOE_RULES[e.rule].tip}</span></div>` : ''}
      ${e.flavor ? `<p class="cx-flav">${e.flavor}</p>` : ''}
      <div class="cx-tally">Beaten ${b.won||0}${b.lost ? ` &middot; <span class="bst-lost">Beat you ${b.lost}</span>` : ''}</div>`);
    return codexCardHTML({page:id, pic, name:e.name, tag:tier, tagCls:'t-'+tk});
  };
  const sections = [1,2,3].map(fl=>{
    const list = all.map((x,i)=>({x,i})).filter(o=>o.x.floor===fl).sort((a,b)=>(/Boss/.test(a.x.e.type)-/Boss/.test(b.x.e.type)) || ((TIER_ORDER[encounterTier(a.x.e)]||0)-(TIER_ORDER[encounterTier(b.x.e)]||0)));
    return codexSectionHTML(`Floor ${fl}`, list.map(o=>card(o.x, o.i)));
  }).join('');
  return `<p class="hint">${metN}/${all.length} met &middot; tap one to read its page</p>${sections}${secretBestiaryHTML()}<button type="button" class="cx-code-btn" id="cx-code-btn">Have a code?</button>`;
}
// The Deep Kaiju (Dec 12, the ARG in docs/release/social/arg.md): a Bestiary page that only exists once its code is
// entered (Codex > Bestiary > Have a code?). Text: canon from docs/decisions/lore.md only.
const KAIJU_PIC = `<svg class="cx-kaiju-pic" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="#2b1d12"/><path d="M5 34h9l4-9 5 20 5-30 5 34 5-24 4 13 4-6h13" fill="none" stroke="#e9b44c" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
function secretBestiaryHTML(){
  if(!hasSecret('kaiju')) return '';
  CODEX_PAGES.kaiju = codexPageHTML('Bestiary', `<div class="cx-big cx-kaiju-big">${KAIJU_PIC}</div><div class="cx-pname">The Deep Kaiju</div>
    <div><span class="cx-tag t-boss">Calamity &middot; whereabouts unknown</span></div>
    <p class="cx-flav">The old mine was dug too deep, and too greedily. From the planet's core something rose, and the menaces of every rock layer it passed came up with it: the spiders and slimes that always lived down there, crystal horrors from an age of glass, and the forbidden geometries of an earlier time.</p>
    <p class="cx-flav">Shortly before the Guild's proclamation, it left. Nobody saw where it went. Not even the gnomes know.</p>
    <p class="cx-flav"><b>The ground below is still listening.</b></p>`);
  return codexSectionHTML('From the Deep', [codexCardHTML({page:'kaiju', pic:KAIJU_PIC, name:'The Deep Kaiju', tag:'Calamity', tagCls:'t-boss'})]);
}
function openSecretCodeModal(after){
  const o = openInfoModal('Enter a Code', `<div class="code-panel"><p class="hint">Found a code? Type it here.</p>
    <input type="text" id="code-input" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code">
    <div class="small-btn-row" style="justify-content:center;"><button class="primary" id="code-go">Enter</button></div>
    <p class="hint" id="code-msg" style="min-height:1.2em;" aria-live="polite"></p></div>`);
  const b = o.querySelector('#info-modal-body'), inp = b.querySelector('#code-input'), msg = b.querySelector('#code-msg');
  const go = ()=>{ const r = redeemSecret(inp.value);
    if(!r){ msg.textContent = 'Nothing happens. The ground stays quiet.'; playTone('uiTick'); return; }
    msg.textContent = r.fresh ? 'The ground rumbles... A new page is in the Bestiary.' : 'You already know this one.';
    if(r.fresh){ vibrate([40,60,120]); playTone('bossPhase'); }
    setTimeout(()=>{ closeModal(o); if(after) after(); }, r.fresh ? 1400 : 900); };
  b.querySelector('#code-go').onclick = go;
  inp.onkeydown = ev=>{ ev.stopPropagation(); if(ev.key==='Enter') go(); };
  setTimeout(()=>{ try{ inp.focus(); }catch(e){} }, 60);
}
function openCodexModal(tab){
  tab = tab || 'bestiary';
  const overlay = el(`<div class="modal-overlay"><div class="modal codex-modal codex-book" style="text-align:center; max-width:420px;">
      <button class="modal-x-btn" id="codex-x-btn" title="Close">✕</button>
      <h2 style="margin-top:0;">Codex</h2>
      <div class="codex-tabs">${CODEX_TABS.map(([id,l])=>`<button class="codex-tab" data-tab="${id}">${l}</button>`).join('')}</div>
      <div class="codex-spread"><div class="codex-body" id="codex-body"></div><div class="codex-page-pane" id="codex-page" aria-live="polite"></div></div>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openModal(overlay);
  const body = overlay.querySelector('#codex-body'), pane = overlay.querySelector('#codex-page');
  // PC layout (Nov 14): an open book: the list stays on the left page, the chosen entry reads on the right page (the phone
  // swaps the list for the entry and back)
  const paneIdle = ()=>{ pane.innerHTML = `<div class="codex-pane-idle">Pick an entry on the left to read its page.</div>`; };
  paneIdle();
  const show = t=>{
    overlay.querySelectorAll('.codex-tab').forEach(b=>b.classList.toggle('on', b.dataset.tab===t));
    body.innerHTML = t==='dice' ? diceCompendiumHTML() : t==='relics' ? relicCodexHTML() : t==='key' ? keyCardHTML() : bestiaryHTML();
    body.scrollTop = 0; cur = t; paneIdle();
    overlay.querySelector('.codex-spread').classList.toggle('one-page', !body.querySelector('.cx-card[data-page]')); // nothing to open: the list takes the whole book
    if(t==='dice') markDiceSeen(); if(t==='relics') markRelicsSeen();
  };
  let cur = tab, listScroll = 0;
  const openPage = c=>{ const html = CODEX_PAGES[c.dataset.page]; if(!html) return;
    if(pcMode()){ pane.innerHTML = html; pane.scrollTop = 0; body.querySelectorAll('.cx-card.cx-on').forEach(x=>x.classList.remove('cx-on')); c.classList.add('cx-on'); mountCodexCubes(pane); return; }
    listScroll = body.scrollTop; body.innerHTML = html; body.scrollTop = 0; mountCodexCubes(body); };
  body.onclick = ev=>{
    const c = ev.target.closest('.cx-card[data-page]'); if(c){ openPage(c); return; }
    if(ev.target.closest('#cx-code-btn')){ openSecretCodeModal(()=>{ show('bestiary'); const k = body.querySelector('.cx-card[data-page="kaiju"]'); if(k) openPage(k); }); return; }
    if(ev.target.closest('.cx-back')){ const y = listScroll; show(cur); body.scrollTop = y; }
  };
  body.onkeydown = ev=>{ const c = ev.target.closest && ev.target.closest('.cx-card[data-page]'); if(c && (ev.key==='Enter' || ev.key===' ')){ ev.preventDefault(); openPage(c); } };
  overlay.querySelectorAll('.codex-tab').forEach(b=> b.onclick = ()=> show(b.dataset.tab));
  show(tab);
  const close = ()=> closeModal(overlay);
  overlay.querySelector('#codex-x-btn').onclick = close;
  overlay.onclick = (ev)=>{ if(ev.target===overlay) close(); };
}

// Dec 31 (Jeremy: build it; first-run players left at the first 3-way loot pick and the first relic shrine): in a device's
// first game (firstGame(): Floor 1 of the guided run) the loot and relic windows mark one pick as Suggested. Any card can
// still be picked. Loot by face worth (dieWorth, the swap suggester's weights); relics by the Dec 20 census (win-rate
// points vs no relic, STUDY_FINDINGS); a relic not listed counts 0. Nothing is marked when all picks score the same.
const RELIC_SUGGEST = {bloodletter:23, spore_satchel:15, barbed_buckler:14, gambeson:13, venom_vial:10, shrine_bell:-8, hungry_blade:-4, pivot_compass:-3};
const SUGGEST_RIBBON = '<span class="swap-suggest-ribbon first-suggest-ribbon" title="A good pick for a first run. Any of them works.">Suggested</span>';
function firstGameSuggest(scores){
  if(typeof firstGame!=='function' || !firstGame() || scores.length < 2) return -1;
  let best = 0; scores.forEach((v,i)=>{ if(v > scores[best]) best = i; });
  return scores.every(v=>v===scores[best]) ? -1 : best;
}
// Relic Shrine: pick 1 of 3 (S.relicChoice, see runShrineEffect 'relicChoice').
function renderRelicChoiceModal(){
  const {name, options} = S.relicChoice;
  const overlay = el(`<div class="modal-overlay"><div class="modal" style="max-width:360px;">
      <h2 style="text-align:center;">${name}</h2>
      <p style="text-align:center;">${S.relicChoice.patron ? `Your Guild Rank (${RANKS[rankNow()].name}) earns a gift. Choose one of the relics you've found.` : (S.relicChoice.left||1)>1?`Choose ${S.relicChoice.left} Relics, one at a time.`:'Choose a Relic.'} It lasts for the rest of your run.</p>
      <div class="relic-choice-list" id="relic-choice-list"></div>
    </div></div>`);
  openUniqueOverlay('relic-choice', overlay);
  const list = overlay.querySelector('#relic-choice-list');
  const sug = S.relicChoice.patron ? -1 : firstGameSuggest(options.map(id=>RELIC_SUGGEST[id]||0));
  options.forEach((id,i)=>{
    const r = relicById(id);
    const card = el(`<div class="relic-choice-card${i===sug?' first-suggest':''}">${i===sug?SUGGEST_RIBBON:''}${relicBadgeHTML(r, 'relic-badge-lg')}<div><div class="relic-name">${r.name}</div><div class="relic-desc">${r.desc}</div></div></div>`);
    card.onclick = ()=>{
      if(overlay.dataset.picked) return;
      overlay.dataset.picked = '1';
      if(typeof playTone==='function') playTone('lootPick');
      closeModal(overlay, ()=> chooseRelic(id));
    };
    list.appendChild(card);
  });
}

// Each shrine option its own color, matching what it gives (Oct 17 design fixes, item 10).
// Oct 31 (Jeremy, S1): each shrine option is a card: drawn icon (a gold + badge when it adds or upgrades), the effect
// in the title font and one plain line under it. The labels themselves (data.js) are unchanged.
// Oct 31 (Jeremy, S2): the shrine's boon line is a pinned parchment note; the effect words are bold, the joining
// words ("or", "and", "plus", "then") stay plain.
function boonNoteHTML(t){ return '<b>' + String(t||'').replace(/(,? )(or|and|plus|then)( )/g, '</b>$1$2$3<b>') + '</b>'; }
function shrineOptCard(label){
  const l = String(label||''); let m;
  if((m = l.match(/^Heal (\d+)/i))){ // Nov 12: it adds up to N (the old "back up to N" read as "set to N"); flags a heal you can't use
    const room = S ? Math.max(0, S.maxHealth - S.health) : 99;
    return { icon:iconSpanSolid('heal'), bg:'#e8574f', title:`Heal ${m[1]}`, sub: room<=0 ? "You're already at full health" : (room < +m[1] ? `Heals ${room} (you're ${room} below full)` : `Restores ${m[1]} health now`), wasted: room<=0 }; }
  if((m = l.match(/^\+(\d+) Max Health/i))) return { icon:iconSpanSolid('heal'), bg:'#5f8a3c', plus:true, title:`+${m[1]} max health`, sub:'Your health bar grows for the run' };
  if(/^Forge/i.test(l)) return { icon:iconSpanSolid('combo'), bg:'#d6b25a', plus:true, title:'Forge a die', sub:'One of three Gilded dice' };
  if(/Upgrade 2 Attack/i.test(l)) return { icon:iconSpanSolid('hit'), bg:'#e8574f', plus:true, title:'Upgrade 2 Attack', sub:'Two Attack dice go up a level' };
  if(/Upgrade 2 Maneuver/i.test(l)) return { icon:iconSpanSolid('dodge'), bg:'#ffe9a8', fg:'#3a2410', plus:true, title:'Upgrade 2 Maneuver', sub:'Two Maneuver dice go up a level' };
  if((m = l.match(/^Pay (\d+) max health: choose 2 of 4/i))) return { icon:MARK_STAR, bg:'#6a3fb0', title:'2 of 4 relics', sub:`Costs ${m[1]} max health` };
  if((m = l.match(/^Pay (\d+) max health: choose from four/i))) return { icon:MARK_STAR, bg:'#6a3fb0', title:'1 of 4 relics', sub:`Costs ${m[1]} max health` };
  if(/^Skip your next campfire/i.test(l)) return { icon:iconSpanSolid('camp'), bg:'#b0602a', title:'2 relics', sub:'Costs your next campfire' };
  if(/^Walk away/i.test(l)) return { icon:iconSpanSolid('door'), bg:'#5a4a38', title:'Walk away', sub:'Take nothing' };
  return { icon:MARK_STAR, bg:'#8a5a2b', title:l, sub:'' };
}
function shrineOptClass(label){
  const l = String(label||'');
  if(/^Heal/i.test(l)) return 'so-heal';
  if(/Max Health/i.test(l) && !/^Pay/i.test(l)) return 'so-maxhp';
  if(/Relic/i.test(l)) return 'so-relic';
  if(/Attack/i.test(l)) return 'so-attack';
  if(/Maneuver/i.test(l)) return 'so-maneuver';
  if(/Forge|die/i.test(l)) return 'so-forge';
  if(/Walk away/i.test(l)) return 'so-leave';
  return '';
}
function renderShrineChoiceModal(){
  const {name, options} = S.shrineChoice;
  const overlay = el(`<div class="modal-overlay"><div class="modal">
      <h2>${name}</h2>
      <div class="pick-ribbon">Pick one</div>
      <div class="loot-options shrine-pick${options.length>=3?' sp3':''}" id="shrine-options"></div>
    </div></div>`);
  openUniqueOverlay('shrine-choice', overlay);
  const container = overlay.querySelector('#shrine-options');
  options.forEach(opt=>{
    const c = shrineOptCard(opt.label);
    const card = el(`<div class="loot-opt shrine-opt ${shrineOptClass(opt.label)}${c.wasted?' so-wasted':''}" role="button" title="${String(opt.label).replace(/"/g,'&quot;')}"><span class="sp-ic" style="background:${c.bg};color:${c.fg||'#fff6e0'}">${c.icon}${c.plus?'<i>+</i>':''}</span><h4>${c.title}</h4>${c.sub?`<span class="sp-sub">${c.sub}</span>`:''}</div>`);
    card.onclick = ()=> closeModal(overlay, ()=> chooseShrineOption(opt));
    container.appendChild(card);
  });
}

// A pop-up over whatever screen is already showing (the game board, or the
// Shrine card) rather than a full screen of its own -- picking a die to
// replace is a quick, single decision, so swapping away the entire board to
// ask it read as a bigger interruption than it is, and lost the context of
// what tray you were looking at. modal-bottom (styles.css) anchors it near
// the bottom of the viewport instead of the usual vertical-center, since
// this is the one modal a player reaches for mid-run, often one-handed --
// closer to the thumb than requiring a reach up the screen. Triggered
// whenever S.pendingLootDie is set, same pattern as the lootChoice/
// shrineChoice/shrineResult modals (see renderGame()/renderShrineEncounter()).
function diceFacesRowHTML(die, other){
  const incoming = other; // the die being compared against
  const cat = die.cat || 'loot';
  // When `incoming` is given, each face whose type also exists on the incoming die gets a corner arrow:
  // green up = the swap would raise that value, red down = it would lower it.
  const best = {};
  if(incoming) incoming.faces.forEach(f=>{ if(f.type!=='blank') best[f.type] = Math.max(best[f.type]||0, f.value||0); });
  const arrow = f=>{
    if(!incoming || f.type==='blank' || !(f.type in best) || !f.value) return '';
    if(best[f.type] < f.value) return '<span class="face-delta up" title="This face is stronger than your current die\'s">\u25B2</span>';
    if(best[f.type] > f.value) return '<span class="face-delta down" title="This face is weaker than your current die\'s">\u25BC</span>';
    return '';
  };
  return `<div class="faces-tiles">${die.faces.map(f=>f.type==='blank'
    ? '<div class="mini-face mf-blank"></div>'
    : `<div class="mini-face mf-${cat}" title="${LABEL[f.type]}${f.value?' '+f.value:''}">${iconSpan(f.type, f.value, true)}<small>${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}</small>${arrow(f)}</div>`).join('')}</div>`;
}
// Loot "replace which die?" suggestion (Oct 13, Jeremy picked mockup A): the tray die with the lowest face worth
// (same weights as the balance bot's loot scoring) gets a Suggested ribbon and is pre-compared -- but only if the
// player hasn't tapped any die after SWAP_SUGGEST_DELAY_MS (Jeremy: show it only to someone who's stuck).
// Replace still needs a tap, and any other die can be picked.
const SWAP_SUGGEST_DELAY_MS = 10000; // Oct 16 (Jeremy): was 6 s
// Dec 19 (Jeremy): a blank can wall off a path (it ends it), so it counts against a die (-1), which is why Attack dice
// carry more blanks than Maneuver dice; heal values follow what players pick (heal 2, H.O.T. 2.2, Leech 3; were 1 / 1.1 / 2.1).
// With these the suggester takes out Attack Die I before Maneuver Die I (0.08 vs 0.30; it was 0.58 vs 0.47).
const DIE_FACE_WORTH = {hit:1, combo:1.5, dot:1.25, leech:3.0, heal:2.0, hot:2.2, block:1.0, shield:1.0, dodge:0.5, leap:0.6, pivot:0.6, fumble:-1.2, blank:-1, freeze:3.2, nullify:1.6, swap:1.4, reroll:1.4};
function dieWorth(d){
  return d.faces.reduce((a,f)=>{ const w = DIE_FACE_WORTH[f.type]; if(f.type==='boost') return a + Math.max(0,(f.value||2)-1)*1.7;
    if(f.type==='freeze'||f.type==='nullify'||f.type==='swap'||f.type==='reroll') return a + w; return a + (w!=null?w:0.3)*(f.value||1); }, 0) / (d.faces.length||1);
}
// Dec 14 (Reddit feedback: "at no point did I know how many dice I have, or what exchanging a 5-side Maneuver die for a
// 3-side heal die does"): the swap sheet says the Tray holds 16 dice and shows each die's blank faces (a blank does
// nothing and ends a path), with the change when a die is picked.
function swapBlanksHTML(die, vs){
  const n = die.faces.filter(f=>f.type==='blank').length;
  const d = vs ? n - vs.faces.filter(f=>f.type==='blank').length : 0;
  const delta = d>0 ? ` <i class="sb-worse">(+${d})</i>` : d<0 ? ` <i class="sb-better">(${d})</i>` : '';
  return `<span class="swap-blanks" title="Blank faces do nothing, and a blank ends your path">${n} blank${delta}</span>`;
}
function renderSwapModal(){
  const incoming = S.pendingLootDie;
  const overlay = el(`<div class="modal-overlay modal-bottom"><div class="modal">
      <h2>Equip ${incoming.name}</h2>
      <div class="swap-compare" id="swap-compare">
        <div class="swap-compare-row swap-compare-in"><div class="swap-compare-label"><span>New</span> <b>${incoming.name}</b>${swapBlanksHTML(incoming)}</div>${diceFacesRowHTML(incoming)}</div>
        <div class="swap-compare-row swap-compare-out" id="swap-compare-out"><div class="swap-compare-label"><span>Out</span> <b class="swap-out-hint">pick a die in your tray</b>${infoDot('Tap the die you want to replace. It goes to your Back Pocket. Or keep the new die in your Back Pocket and leave your Tray as it is.')}</div><div class="faces-tiles swap-out-slots" aria-hidden="true"><div class="mini-face mf-slot"></div><div class="mini-face mf-slot"></div><div class="mini-face mf-slot"></div><div class="mini-face mf-slot"></div><div class="mini-face mf-slot"></div><div class="mini-face mf-slot"></div></div></div>
      </div>
      <div class="swap-tray-head">Your Tray <span class="swap-tray-count">16 dice</span></div>
      <div class="swap-list swap-tray" id="swap-list"></div>
      <div class="small-btn-row" style="justify-content:center;"><button class="pocket-btn" id="swap-pocket" title="Keep the new die in your Back Pocket; your Tray stays as it is">Keep in Pocket</button><button class="primary swap-suggest-mode" id="swap-go">Suggest</button></div>
    </div></div>`);
  overlay.querySelector('.modal').classList.add('swap-modal');
  openUniqueOverlay('swap', overlay);
  const list = overlay.querySelector('#swap-list');
  // Oct 31 (Jeremy, 1A): the tray shows in its real 4x4 layout, one tile per slot (it used to be a scrolling list of
  // unique dice), so you pick the die where you know it is.
  const groups = S.tray.map((cell,i)=>({ name: cell.die.name, indices: [i] }));
  let chosen = null;
  const goBtn = overlay.querySelector('#swap-go');
  const outHTML0 = overlay.querySelector('#swap-compare-out').innerHTML, inHTML0 = overlay.querySelector('.swap-compare-in').innerHTML;
  let suggestIdx = 0;
  groups.forEach((g,i)=>{ const a = S.tray[g.indices[0]].die, b = S.tray[groups[suggestIdx].indices[0]].die;
    if(dieWorth(a) < dieWorth(b) - 1e-9 || (Math.abs(dieWorth(a)-dieWorth(b))<1e-9 && (a.level||1) < (b.level||1))) suggestIdx = i; });
  let suggestItem = null;
  groups.forEach((g,gi)=>{
    const die = S.tray[g.indices[0]].die;
    const countBadge = g.indices.length>1 ? `<span class="swap-count-badge">${g.indices.length}</span>` : '';
    const item = el(`<div class="swap-item">${lootPreviewTileHTML(die, 'swap-'+g.indices[0])}${countBadge}<div class="swap-item-label">${die.name}</div></div>`);
    if(gi===suggestIdx) suggestItem = item;
    item.onclick = () => {
      if(chosen===g){ // Dec 6 (Jeremy): tapping the picked die again puts it back -- the panes clear and the button says Suggest again
        chosen = null; item.classList.remove('selected');
        overlay.querySelector('#swap-compare-out').innerHTML = outHTML0; overlay.querySelector('.swap-compare-in').innerHTML = inHTML0;
        goBtn.textContent = 'Suggest'; goBtn.classList.add('swap-suggest-mode'); return;
      }
      chosen = g;
      list.querySelectorAll('.swap-item').forEach(n=>n.classList.remove('selected'));
      item.classList.add('selected');
      overlay.querySelector('#swap-compare-out').innerHTML = `<div class="swap-compare-label"><span>Replacing</span> <b>${die.name}</b>${swapBlanksHTML(die)}</div>${diceFacesRowHTML(die)}`;
      overlay.querySelector('.swap-compare-in').innerHTML = `<div class="swap-compare-label"><span>New</span> <b>${incoming.name}</b>${swapBlanksHTML(incoming, die)}</div>${diceFacesRowHTML(incoming, die)}`;
      goBtn.textContent = 'Replace'; goBtn.classList.remove('swap-suggest-mode');
    };
    list.appendChild(item);
  });
  const showSuggest = ()=>{
    if(chosen || !overlay.isConnected || !suggestItem) return; // the player already picked something, or the picker closed
    suggestItem.classList.add('swap-suggest'); suggestItem.title = 'Suggested: your weakest die by face value';
    if(!suggestItem.querySelector('.swap-suggest-ribbon')) suggestItem.insertAdjacentHTML('afterbegin', '<span class="swap-suggest-ribbon">Suggested</span>');
    if(!suggestItem.classList.contains('selected')) suggestItem.onclick(); // pre-compare it
  };
  // Dec 31 (walkthrough: the Equip window was Floor 1's heaviest read): in the first game the Suggested die is picked at once,
  // so Replace is one tap
  if(suggestItem) setTimeout(showSuggest, typeof firstGame==='function' && firstGame() ? 0 : SWAP_SUGGEST_DELAY_MS);
  if(typeof tipsWanted==='function' && tipsWanted() && !TIPS_SEEN.has('lootswap')) setTimeout(()=>showLootSwapTip(overlay), 350);
  overlay.querySelector('#swap-pocket').onclick = () => closeModal(overlay, ()=> pocketLootDie());
  // Oct 31 (Jeremy): until a die is picked the button says Suggest and shows the suggestion on demand; it then says
  // Replace, so a quick double press equips the suggested die
  goBtn.onclick = () => {
    if(!chosen){ showSuggest(); return; }
    const die = S.tray[chosen.indices[0]].die;
    const isBasic = die.cat==='attack' || die.cat==='maneuver';
    // The comparison above already shows exactly what is being traded, so the Replace button is the confirmation.
    closeModal(overlay, ()=> swapInLootDie(chosen.indices[0]));
  };
}

// First loot screen (Dec 21): a one-time bubble over the top of the loot window. It goes away on a tap, or when the
// window closes (a pick).
function showLootHelpTip(overlay){
  if(!overlay || !overlay.isConnected || overlay.classList.contains('modal-closing') || document.getElementById('loot-help-tip')) return;
  const win = overlay.querySelector('.loot-modal'); if(!win || !overlay.querySelector('.loot-opt')) return;
  markTipSeen('loothelp');
  const b = document.createElement('div'); b.id='loot-help-tip'; b.className='guide-bubble tip-bubble loot-tip no-arrow';
  b.innerHTML = `<div class="guide-text"><b>Hold any face</b> to read what it does.<br>The <b>dots</b> count copies: find ${BOON_COPIES_NEEDED} of a die across your runs and you can start a run with it.</div><div class="guide-skip">Got it</div>`;
  document.body.appendChild(b);
  const place = ()=>{ const r = win.getBoundingClientRect(), bw = Math.min(330, innerWidth-24); styleIf(b, 'width', bw+'px'); styleIf(b, 'left', Math.round((innerWidth-bw)/2)+'px');
    const above = r.top - b.offsetHeight - 10; styleIf(b, 'top', Math.round(above >= 8 ? above : Math.min(innerHeight - b.offsetHeight - 8, r.bottom + 10))+'px'); };
  place();
  const kill = ()=>{ clearInterval(iv); b.remove(); };
  const iv = setInterval(()=>{ if(!overlay.isConnected || overlay.classList.contains('modal-closing')) kill(); else place(); }, 300);
  b.onclick = kill;
}
// First loot pick (Nov 8, Jeremy: new players didn't know a loot die replaces one): a one-time bubble above the
// Equip sheet, pointing down at "Your Tray". It goes away on a tap, or when the sheet closes.
function showLootSwapTip(overlay){
  if(!overlay || !overlay.isConnected || overlay.classList.contains('modal-closing') || document.getElementById('loot-tip')) return; // a quick pick already closed the sheet
  const head = overlay.querySelector('.swap-modal'); if(!head) return;
  markTipSeen('lootswap');
  const b = document.createElement('div'); b.id='loot-tip'; b.className='guide-bubble tip-bubble loot-tip';
  b.innerHTML = `<div class="guide-text"><b>New die!</b> It takes the place of one die in your Tray. Tap <b>Replace</b> to swap out the <b>Suggested</b> one, or tap another die first. The old die goes to your <b>Back Pocket</b>.</div><span class="guide-skip">Got it</span>`;
  document.body.appendChild(b);
  const place = ()=>{ const r = head.getBoundingClientRect(), bw = Math.min(330, innerWidth-24);
    styleIf(b, 'width', bw+'px'); styleIf(b, 'left', Math.round((innerWidth-bw)/2)+'px'); styleIf(b, 'top', Math.max(8, Math.round(r.top - b.offsetHeight - 14))+'px'); };
  place();
  const kill = ()=>{ clearInterval(iv); b.remove(); };
  const iv = setInterval(()=>{ if(!overlay.isConnected || overlay.classList.contains('modal-closing')) kill(); else place(); }, 300);
  b.onclick = kill;
}
// ---- Shrine ritual (v1.36.0) ----
// Press and hold the shrine (its figure or the button) for SHRINE_HOLD_MS: the
// art lifts and glows, the pathTick ladder climbs, and on completion the
// shrine bursts and grants its boon. Letting go early cancels.
const SHRINE_HOLD_MS = 700; // the ring around the round Hold button fills over this long (styles.css .shrine-orb)
// The shrine's hold / Continue button floats over the bottom of the shrine scene, just above the tray, like the
// room callout: it no longer takes a row of its own, so the dice stay where they are (Jeremy, Oct 12).
function placeShrineFloat(){
  // Oct 16 (Jeremy): the shrine's round Hold / Continue button sits in the dead center of the screen
  const f = document.getElementById('shrine-float');
  if(!f) return;
  const vw = document.documentElement.clientWidth || window.innerWidth, vh = window.innerHeight;
  f.style.left = (vw/2) + 'px';
  f.style.top = Math.max(8, vh/2 - f.offsetHeight/2) + 'px';
}
window.addEventListener('resize', ()=>{ if(typeof placeShrineFloat==='function') placeShrineFloat(); });
function attachShrineHold(){
  const btn = document.getElementById('shrine-hold-btn');
  if(!btn) return;
  const fig = document.querySelector('.fo-shrine .fo-enemy .fo-fig');
  let timers = [], done = false;
  // Dec 28 (play data: a first-run player left at a shrine): a tap that lets go early used to do nothing you could see,
  // so a quick tap now says to keep holding (and the button gives a small shake).
  const sub = btn.querySelector('.so-label small');
  const cancel = ()=>{ if(done) return; const early = timers.length>0; timers.forEach(clearTimeout); timers = []; btn.classList.remove('charging'); if(fig) fig.classList.remove('shrine-charging');
    if(early && sub){ sub.textContent = 'keep holding it down'; btn.classList.remove('so-nudge'); void btn.offsetWidth; btn.classList.add('so-nudge'); } };
  const start = (ev)=>{
    if(done || timers.length) return;
    if(ev && ev.cancelable) ev.preventDefault();
    btn.classList.add('charging'); if(fig) fig.classList.add('shrine-charging');
    [0,1,2].forEach(k=> timers.push(setTimeout(()=>{ if(typeof playTone==='function') playTone('pathTick', k*2); if(typeof vibrate==='function') vibrate(8+k*8); }, k*SHRINE_HOLD_MS/3)));
    timers.push(setTimeout(()=>{
      done = true;
      if(fig){ fig.classList.remove('shrine-charging'); fig.classList.add('shrine-burst'); }
      if(typeof playTone==='function') playTone('shrineBurst');
      if(typeof vibrate==='function') vibrate([20,30,40]);
      spawnParticleBurstAtEl('.fo-shrine .fo-enemy .fo-fig', ['#ffe9a8','#8fd0ff','#fff5d6','#d4af64']);
      setTimeout(()=> applyShrineBoon(S.encounter), PREFS.reducedMotion ? 0 : 280);
    }, SHRINE_HOLD_MS));
  };
  [btn, fig].forEach(n=>{
    if(!n) return;
    n.addEventListener('pointerdown', start);
    ['pointerup','pointerleave','pointercancel'].forEach(t=> n.addEventListener(t, cancel));
  });
  btn.addEventListener('keydown', ev=>{ if(ev.key==='Enter' || ev.key===' ') start(ev); });
  btn.addEventListener('keyup', cancel);
  btn.addEventListener('contextmenu', ev=> ev.preventDefault());
}

// The reward lands where it lives: a relic flies into the relic strip, health
// stretches the HP bar with a big number, an upgraded die flips on the tray,
// tokens drop onto the Item button. One-shot per grant (S.shrineFx).
function playShrineFx(){
  const fx = S.shrineFx;
  if(!fx || fx._played) return;
  fx._played = true;
  const floatAt = (node, text, cls)=>{
    if(!node) return;
    const r = node.getBoundingClientRect();
    const f = el(`<div class="shrine-float ${cls||''}">${text}</div>`);
    f.style.left = (r.left + r.width/2) + 'px'; f.style.top = (r.top - 6) + 'px';
    document.body.appendChild(f); setTimeout(()=> f.remove(), 1500);
  };
  if(fx.kind==='relic'){
    const target = document.querySelector(`.fo-shrine .relic-strip [data-relic="${fx.id}"]`);
    const src = document.querySelector('.fo-shrine .fo-enemy .fo-fig');
    const r = relicById(fx.id);
    if(target && src && r && !PREFS.reducedMotion){
      const a = src.getBoundingClientRect(), b = target.getBoundingClientRect();
      const ghost = el(`<div class="relic-flyer">${relicBadgeHTML(r,'relic-badge-lg')}</div>`);
      ghost.style.left = (a.left + a.width/2) + 'px'; ghost.style.top = (a.top + a.height/2) + 'px';
      document.body.appendChild(ghost);
      target.style.visibility = 'hidden';
      requestAnimationFrame(()=> requestAnimationFrame(()=>{ ghost.style.transform = `translate(${b.left + b.width/2 - (a.left + a.width/2)}px, ${b.top + b.height/2 - (a.top + a.height/2)}px) translate(-50%,-50%) scale(.55)`; }));
      setTimeout(()=>{ ghost.remove(); target.style.visibility = ''; target.classList.add('relic-arrive'); if(typeof playTone==='function') playTone('lootPick'); }, 720);
    } else if(target){ target.classList.add('relic-arrive'); }
  } else if(fx.kind==='hp' || fx.kind==='heal'){
    const bar = document.querySelector('.fo-shrine .fo-player .bar');
    if(bar){ bar.classList.add('flash-heal'); if(fx.kind==='hp') bar.classList.add('hp-stretch'); }
    floatAt(bar, fx.text, 'heal');
  } else if(fx.kind==='die'){
    const cell = document.querySelectorAll('#tray .die')[fx.idx];
    if(cell){ cell.classList.add('shaking','glint-strong','shrine-die-up'); floatAt(cell, 'Lv 2', 'gold'); }
  } else if(fx.kind==='token'){
    const item = document.querySelector('.fo-shrine') ? document.querySelector('.rail-item') : null;
    if(item){ item.classList.add('shrine-token-pulse'); floatAt(item, fx.text, 'gold'); }
  }
}

function renderShrineEncounter(){
  const e = S.encounter;
  const roomEnterCls = S.newRoomFx ? 'room-enter' : '';
  const art = MONSTER_ART[e.name] || MONSTER_ART[SHRINE_ART_STANDIN[e.name]];
  const portrait = S.portrait || { img: GNOME_PORTRAITS[0], placeholder:true };
  const heroFig = portrait.placeholder ? mysteryFigureHTML('width:60px; height:60px;') : `<img class="fo-img" src="${portrait.img}" alt="${S.origin.name}">`;
  const hpPct = Math.max(0, Math.min(100, S.health/S.maxHealth*100));
  const ssz = encounterSize(e), sflip = SHRINE_FLIP.has(e.name) ? 'fo-flip' : '';
  const shrineFig = art ? `<img class="fo-img ${sflip} enc-art" src="${art}" alt="${e.name}" style="--sz:${ssz};--drop:${encounterDrop(e)}%"/>` : `<div class="fo-img fo-mystery">${mysteryFigureHTML('width:70%; aspect-ratio:1/1;')}</div>`;
  const waiting = !S.shrineResult && !S.shrineChoice && !S.relicChoice && !S.lootChoice && !S.pendingLootDie;
  app.innerHTML = `
    <div class="panel route-float" style="margin-bottom:8px;">
      ${renderRoute()}
    </div>
    <div class="panel enc-panel-arch" id="enc-panel" style="margin-bottom:8px;">
      <div class="enc-rail-row"><div class="enc-card-col">
        <div class="enc-card fo-arch fo-shrine fo-lvl${Math.min(3,(S.floorIdx||0)+1)} ${roomEnterCls} ${S.newRoomFx?'shrine-awaken':''}">
          ${hallFxHTML()}
          <div class="shrine-motes" aria-hidden="true">${[0,1,2,3,4,5,6,7,8].map(i=>`<i style="--x:${8+i*10.5}%;--d:${(i*0.37)%2.4}s;--t:${3.2+(i%3)*0.7}s"></i>`).join('')}</div>
          <svg class="fo-sconce fo-sconce-l" viewBox="0 0 14 32" width="14" height="32" aria-hidden="true"><path d="M5 9.2 Q4.3 18 5.1 30 Q7.2 31.6 9.2 30 Q9.7 19 9 9.2Z" fill="#7a4a22" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/><path d="M1.6 15.4 Q7 13.9 12.4 15.2 Q13 17.6 12.2 19 Q7 20.3 1.8 19 Q1.1 17 1.6 15.4Z" fill="#55555e" stroke="#0c0705" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.2 1.9 Q7 -0.7 12.8 1.7 Q12.2 6.6 9.7 9.7 Q7 10.7 4.4 9.5 Q2 6.6 1.2 1.9Z" fill="#55555e" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/></svg><div class="fo-torch fo-torch-l"></div><svg class="fo-sconce fo-sconce-r" viewBox="0 0 14 32" width="14" height="32" aria-hidden="true"><path d="M5 9.2 Q4.3 18 5.1 30 Q7.2 31.6 9.2 30 Q9.7 19 9 9.2Z" fill="#7a4a22" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/><path d="M1.6 15.4 Q7 13.9 12.4 15.2 Q13 17.6 12.2 19 Q7 20.3 1.8 19 Q1.1 17 1.6 15.4Z" fill="#55555e" stroke="#0c0705" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.2 1.9 Q7 -0.7 12.8 1.7 Q12.2 6.6 9.7 9.7 Q7 10.7 4.4 9.5 Q2 6.6 1.2 1.9Z" fill="#55555e" stroke="#0c0705" stroke-width="1.6" stroke-linejoin="round"/></svg><div class="fo-torch fo-torch-r"></div>
          <div class="fo-hud"></div>
          <div class="fo-quests-float shrine-boon-float" title="What this shrine gives"><i class="fq-body"></i><i class="fq-light" style="animation-delay:-${Math.round(performance.now()%3100)}ms"></i><div class="fo-quests-label">Boon</div><div class="fo-quests"><span class="fo-quest">${boonNoteHTML(e.boon)}</span></div></div>
          <div class="fo-band">
            <div class="fo-side fo-player">
              <div class="fo-fig" title="${S.origin.name} ${S.klass.name}">${heroFig}</div>
              <div class="fo-hpwrap" style="position:relative;"><div class="bar"><div class="bar-fill hp player" style="width:${hpPct}%"></div></div><span class="bar-num">${S.health}/${S.maxHealth}</span></div>
              <div class="fo-name">${S.charName&&S.charName.trim()?escName(S.charName.trim())+', '+S.origin.name+' '+S.klass.name:S.origin.name+' '+S.klass.name}</div>
              <div class="fo-chips fo-buffs">${relicStripHTML()}</div>
            </div>
            <div class="fo-vs">&nbsp;</div>
            <div class="fo-side fo-enemy">
              <div class="fo-fig ${art?'enc-portrait ':''}${ssz>1.05?'fo-big':''}" style="--sz:${ssz}">${shrineFig}</div>
              <div class="fo-name">${nbHyphen(e.name)}</div>
              <small class="fo-type">Shrine</small>
            </div>
          </div>
          ${S.shrineResult ? `<div class="shrine-result-banner"><div class="srb-title">${S.shrineResult.title}</div><div class="srb-text">${S.shrineResult.text}</div></div>` : ''}
        </div>
      </div></div>
    </div>
    ${waiting ? `<div class="shrine-act" id="shrine-float">${S.newRoomFx ? '<p class="hint shrine-float-hint">The shrine stirs…</p>' : '<button class="shrine-orb" id="shrine-hold-btn" aria-label="Hold to receive the boon"><svg class="so-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="so-track" cx="50" cy="50" r="44"/><circle class="so-fill" cx="50" cy="50" r="44" pathLength="100"/></svg><span class="so-label"><b>Hold</b><small>to receive the boon</small></span></button>'}</div>` : ''}
    ${S.shrineResult ? '<div class="shrine-act" id="shrine-float"><button class="shrine-orb so-continue" id="shrine-result-continue"><span class="so-label"><b>Continue</b><small>&#10140;</small></span></button></div>' : ''}
    <div class="panel tray-panel tray-idle">
      <div class="enc-rail-row">
        <div class="enc-card-col">
          <div class="tray-float-wrap">
            <div class="tray-head"><div class="path-strip"></div></div>
            <div class="tray-wrap tray-wrap-full">
              <div class="tray" id="tray" style="--class-color:${S.klass.color||'#ffffff'}"></div>
              ${chestLidHTML().replace('id="chest-lid"', 'id="shrine-lid"').replace(/title="[^"]*"/, '')}
              ${chestTrimHTML()}
            </div>
          </div>
        </div>
        <div class="util-rail rail-shrine" aria-hidden="true">
          <div class="util-btn primary-accent rail-go disabled"><span>Go</span></div>
          <div class="util-btn rail-pocket disabled">${iconSpan('bag')}<span>Pocket</span>${S.backPocket.length?`<span class="badge">${S.backPocket.length}</span>`:''}</div>
          <div class="util-btn rail-item disabled">${iconSpan('use')}<span>Item</span></div>
          <div class="util-btn danger-accent rail-clear disabled">${iconSpan('fumble')}<span>Clear</span></div>
          ${(S.klass.convertTo || S.klass.skill) ? `<div class="util-btn rail-ability disabled" style="--class-color:${S.klass.color||'#d4af52'}"><span>Skill</span></div>` : ''}
        </div>
      </div>
    </div>
  `;
  { const tr = document.getElementById('tray'); if(tr) tr.innerHTML = (S.tray||[]).map((c,i)=>renderDie(c,i)).join(''); }
  attachRelicStrip();
  if(S.lootChoice) renderLootModal();
  if(S.shrineChoice) renderShrineChoiceModal();
  if(S.relicChoice) renderRelicChoiceModal();
  if(S.shrineResult){
    if(!S.shrineResult._logged){ S.shrineResult._logged = true; teleLog('shrine_result', {shrine:S.shrineResult.title, text:String(S.shrineResult.text).replace(/<[^>]+>/g,'').slice(0,160), hp:S.health, maxHp:S.maxHealth}); }
    const cb = document.getElementById('shrine-result-continue');
    if(cb) cb.onclick = ()=>{ S.shrineFx = null; continueFromShrine(); };
    // Oct 16 (Jeremy: the shrine chain felt disjointed): a shrine that also gives a loot pick moves straight on to it
    // once its boon has landed, instead of asking for an extra Continue first.
    if(S.encounter && S.encounter.loot && !S.encounter._shrineLoot && !S.pendingLootDie){
      const enc = S.encounter;
      clearTimeout(renderShrineEncounter._auto);
      renderShrineEncounter._auto = setTimeout(()=>{ if(S && S.encounter===enc && S.shrineResult && !enc._shrineLoot){ S.shrineFx = null; continueFromShrine(); } }, PREFS.reducedMotion ? 400 : 1500);
    }
  }
  if(S.pendingLootDie) renderSwapModal();
  // The ritual (v1.36.0): hold the shrine (or the button) to receive its boon.
  // Also the way forward for a resumed save that lands here with nothing pending.
  attachShrineHold();
  placeShrineFloat();
  playShrineFx();
  attachLongPressTooltips('.route-tooltip-target');
  if(S.newRoomFx){
    // Defer the boon reveal until the player taps past "A new room... Shrine"
    // -- see the comment in advanceRoute()'s Shrine branch (logic.js).
    showRoomCallout(S.newRoomFx, ()=> render()); // the boon now waits for the hold ritual
    if(typeof playTone==='function') playTone('shrineEnter');
    S.newRoomFx = null; // consumed -- plays once, on the render right after advanceRoute() set it
  }
}

// Camp rest: the health bar and number fill gradually instead of snapping. The animation record lives
// in the transient UIFX (never saved) and the loop re-queries the DOM, so a mid-fill re-render is harmless.
function syncCampHeal(){
  try{
    const h = UIFX.campHeal; if(!h) return;
    const dur = h.dur, noAnim = (typeof PREFS!=='undefined' && PREFS.reducedMotion);
    if(noAnim || performance.now()-h.at >= dur){ UIFX.campHeal = null; return; }
    if(h.running) return; h.running = true;
    if(!h.shook){ h.shook = true; setTimeout(()=>{ try{ pokeAnim(document.querySelector('.camp-hero'),'shake'); }catch(e){} }, 120); } // the hero gives a little shake as the rest heal fills in (Jeremy, Oct 13)
    const step = ()=>{
      const fill = document.querySelector('.camp-hp-fill'), num = document.querySelector('.camp-hp-num');
      const k = Math.max(0, Math.min(1, (performance.now()-h.at)/dur));
      if(!fill || !num || S.screen!=='camp' || !UIFX.campHeal){ h.running=false; return; }
      const e = 1-Math.pow(1-k,2);
      const v = h.from + (h.to-h.from)*e;
      fill.style.width = (v/S.maxHealth*100)+'%';
      num.textContent = Math.round(v)+'/'+S.maxHealth;
      if(k<1) requestAnimationFrame(step); else { h.running=false; UIFX.campHeal=null; }
    };
    step();
  }catch(err){ UIFX.campHeal=null; }
}

// ---- Quest paper rows: "do this  ->  get that". The data string is "REWARD: CONDITION"
// (e.g. "5 damage: 3 maneuvers"); the paper shows the condition first, an arrow, then the reward as a badge. ----
// Quest paper wording (Oct 17 audit, approved by Jeremy): counts of dice in one path ("3 Maneuvers", "2 Heal dice"),
// thresholds noun-first ("Damage 10+", "Path 6+", "Block 5+", "Blanks 10+"), rounds as the tray badge shows them ("Reach Round 5").
// Long-press text for a quest row: route goals show their name and rule (Nov 8); others keep the data string.
// Dec 18 (Grangerer read "H.O.T. = D.O.T. -> 10" as "reach 10 H.O.T.", above the H.O.T. cap of 6): the Geometry mirrors
// add up over the whole fight, so their row counts what has been copied so far ("Your H.O.T. 4/10 -> D.O.T.").
function geometryMirrorInfo(q){
  const {rewardText, cond} = parseQuestSpec(q);
  const kind = /adventurer h\.?o\.?t\.? = d\.?o\.?t/.test(cond) ? 'hot' : /encounter d\.?o\.?t\.? = h\.?o\.?t/.test(cond) ? 'dot' : null;
  if(!kind) return null;
  const capM = (rewardText||'').match(/(\d+)/), cap = capM ? +capM[1] : 0;
  const e = S && S.encounter, i = e && e.quests ? e.quests.indexOf(q) : -1;
  const used = i>=0 && e.questMirror ? (e.questMirror[i]||0) : 0;
  const desc = kind==='hot' ? `Mirror: every H.O.T. you gain also lands as that much D.O.T. on it, ${cap} in all. It adds up over the whole fight.`
    : `Mirror: every D.O.T. it takes also gives you that much H.O.T., ${cap} in all. It adds up over the whole fight.`;
  return {kind, cap, used, desc};
}
function questTitle(q){
  const {rewardText, cond} = parseQuestSpec(q); const m = cond.match(/^route (.+)$/); const g = m && ROUTE_GOALS[m[1].trim()];
  const gm = geometryMirrorInfo(q); if(gm) return gm.desc.replace(/"/g,'&quot;');
  return (g ? `${g.name}: ${g.desc} Reward: ${rewardText}.` : q).replace(/"/g,'&quot;');
}
// Dec 18 (Jeremy: some quests, like "Path 1-3", are hard to understand): the poster spells every quest out in a sentence.
function questLongText(cond){
  const c = cond.toLowerCase().trim(); let m; const pl = (n, one, many)=> n==='1' ? one : many;
  if(/^route /.test(c)) return null; // route goals have their own note
  if((m=c.match(/(\d+)\s*maneuvers?/))) return `Play ${m[1]} or more Maneuver ${pl(m[1],'die','dice')} (Sidestep, Leap, Pivot) in one path.`;
  if((m=c.match(/any (\d+) or fewer actions/))) return `Play a short path: ${m[1]} dice or fewer (at least 1).`;
  if((m=c.match(/any (\d+) actions/))) return `Make one path of ${m[1]} or more dice (any faces count).`;
  if((m=c.match(/(\d+)\s*support actions/))) return `Play ${m[1]} or more Support dice (Heal, Block, H.O.T., Boost, Nullify...) in one path.`;
  if((m=c.match(/accumulate (\d+) block/))) return `Have ${m[1]} or more Block at once. Block left over from earlier turns this fight counts.`;
  if((m=c.match(/survive (?:to )?turn (\d+)/))) return `Still be standing at the start of Round ${m[1]} of this fight.`;
  if((m=c.match(/survive (\d+)/))) return `Still be standing at the start of Round ${parseInt(m[1])+1} of this fight.`;
  if((m=c.match(/gain (\d+)\s*hot\b/))) return `Gain ${m[1]} or more H.O.T. in one path.`;
  if((m=c.match(/deal (\d+)\s*dot\b/))) return `Put ${m[1]} or more D.O.T. on it in one path.`;
  if((m=c.match(/(?:deal )?(\d+)\+?\s*damage/))) return `Deal ${m[1]} or more damage to it in one turn.`;
  if(/h\.?o\.?t\.? = d\.?o\.?t|d\.?o\.?t\.? = h\.?o\.?t/.test(c)) return null; // the Geometry mirrors have their own note
  if((m=c.match(/(\d+)\s*blanks?/))) return `End your turn with ${m[1]} or more blank dice in the tray, not counting the dice in your path.`;
  if((m=c.match(/(\d+)\s*heals?\b/))) return `Play ${m[1]} or more Heal ${pl(m[1],'die','dice')} in one path.`;
  if((m=c.match(/(\d+)\s*block\b/))) return `Play ${m[1]} or more Block ${pl(m[1],'die','dice')} in one path.`;
  if((m=c.match(/(\d+)\s*(dodge|leap|pivot|boost|combo)s?\b/))) { const w = m[2]==='dodge' ? 'Sidestep' : m[2].charAt(0).toUpperCase()+m[2].slice(1); return `Play ${m[1]} or more ${w} ${pl(m[1],'die','dice')} in one path.`; }
  if((m=c.match(/(\d+)\s*nullify/))) return `Play ${m[1]} or more Nullify ${pl(m[1],'die','dice')} in one path.`;
  return null;
}
function questCondShort(cond){
  const c = cond.toLowerCase().trim(); let m;
  if((m=c.match(/^route (.+)$/))){ const g = ROUTE_GOALS[m[1].trim()]; return g ? g.short : 'Route goal'; }
  const cap = t=> t.charAt(0).toUpperCase()+t.slice(1);
  const pl = (n, one, many)=> n==='1' ? one : many;
  if((m=c.match(/(\d+)\s*maneuvers?(?: in a single (?:turn|round))?/))) return `${m[1]} ${pl(m[1],'Maneuver','Maneuvers')}`;
  if((m=c.match(/any (\d+) or fewer actions/))) return `${m[1]} dice or fewer`;
  if((m=c.match(/any (\d+) actions/))) return `${m[1]}+ dice in path`;
  if((m=c.match(/(\d+)\s*support actions/))) return `${m[1]} Support dice`;
  if((m=c.match(/accumulate (\d+) block/))) return `Hold ${m[1]}+ Block`;
  if((m=c.match(/survive (?:to )?turn (\d+)/))) return `Reach Round ${m[1]}`;
  if((m=c.match(/survive (\d+)/))) return `Reach Round ${parseInt(m[1])+1}`;
  if((m=c.match(/gain (\d+)\s*hot\b/))) return `Gain ${m[1]}+ H.O.T.`;
  if((m=c.match(/deal (\d+)\s*dot\b/))) return `Deal ${m[1]}+ D.O.T.`;
  if((m=c.match(/(?:deal )?(\d+)\+?\s*damage/))) return `Deal ${m[1]}+ damage`;
  if(/adventurer h\.?o\.?t\.? = d\.?o\.?t/.test(c)) return 'Your H.O.T.';
  if(/encounter d\.?o\.?t\.? = h\.?o\.?t/.test(c)) return 'Its D.O.T.';
  if((m=c.match(/(\d+)\s*blanks?/))) return `Leave ${m[1]}+ blanks`;
  if((m=c.match(/(\d+)\s*heals?\b/))) return `${m[1]} Heal ${pl(m[1],'die','dice')}`;
  if((m=c.match(/(\d+)\s*block\b/))) return `${m[1]} Block ${pl(m[1],'die','dice')}`;
  if((m=c.match(/(\d+)\s*(dodge|leap|pivot|boost|combo)s?\b/))) return `${m[1]} ${m[2]==='dodge'?'Sidestep':cap(m[2])}${m[1]==='1'?'':'s'}`; // Dodge was renamed Sidestep (Nov 8)
  if((m=c.match(/(\d+)\s*nullify/))) return `${m[1]} Nullify dice`;
  return cap(c);
}
const QUEST_ALL_FIGHT = /survive|accumulate|h\.?o\.?t\.? = d\.?o\.?t|d\.?o\.?t\.? = h\.?o\.?t/; // not checked within one turn
function questRewardHTML(rewardText){
  if(!rewardText) return '';
  const t = rewardText.toLowerCase(); const m = t.match(/(\d+(?:\.\d+)?)/); const n = m? m[1] : '';
  let type = 'hit';
  if(t.includes('dot')) type='dot'; else if(t.includes('hot')) type='hot'; else if(t.includes('nullify')) type='nullify'; else if(t.includes('freeze')) type='freeze';
  const num = (type==='nullify' || type==='freeze') ? '' : n; // a Freeze is always one skipped turn
  return `<span class="q-reward q-reward-${type}" title="Reward: ${rewardText}">${iconSpan(type)}${num?`<b>${num}</b>`:''}</span>`;
}
// The quest sign (Nov 4, Jeremy: quests were hard to read for new players). A "Wanted" badge (Nov 7; was "Bonus") says it's optional; while a
// path is being built, each one-turn quest shows its live count ("2/3 Maneuvers"), and when this path would complete
// one, its row lights gold and the heading reads "This path!". Redrawn on every path tap by refreshPathBits().
const QSIGN_H = new WeakMap();
// Measures the quest sign once per fight, while it shows no path (the resting sign), and pins that height.
function lockQuestSign(){
  try{
    const e = S.encounter, el = document.querySelector('#enc-panel .fo-quests-float:not(.shrine-boon-float)');
    if(!e || !el || QSIGN_H.has(e) || el.classList.contains('q-glow') || el.querySelector('.q-count:not(.q-tally)')) return;
    const h = el.offsetHeight; if(!h) return;
    // Nov 7 (Jeremy): the paper must not hang past the line where the wall meets the floor. If it would, it is scaled
    // down (from its top) just enough to clear it; measured once per fight with the size lock, so it never changes mid-fight.
    let fit = 1;
    const card = el.closest('.fo-arch'), hz = card ? parseFloat(card.style.getPropertyValue('--hz')) : NaN;
    if(hz > 0){ const qdy = parseFloat(el.style.getPropertyValue('--qdy')) || 0, top = el.offsetTop + qdy, room = hz - 4 - top;
      if(room > 0 && h > room) fit = Math.max(0.7, Math.floor(room / h * 100) / 100); }
    QSIGN_H.set(e, {h, fit}); el.style.setProperty('--qh', h+'px'); el.style.setProperty('--qfit', fit); el.classList.add('q-locked');
  }catch(err){}
}
function questSignHTML(e){
  if(!e || !e.quests || !e.quests.length) return '';
  let ctx = null;
  if(S.path && S.path.length && !S.transitioning){ try{ ctx = questCtxFromEffects(computePathEffects(previewPathIdx())); }catch(err){ ctx = null; } }
  const oneTurn = e.quests.some(q=>!QUEST_ALL_FIGHT.test(parseQuestSpec(q).cond));
  let anyLive = false;
  const rows = e.quests.map((q,i)=>{
    const qs = questStampAttrs(e.name,i), done = e.questsDone[i];
    let live = null;
    if(ctx && !done){ const cond = parseQuestSpec(q).cond; if(!QUEST_ALL_FIGHT.test(cond)){ live = questEval(cond, ctx); if(live.done) anyLive = true; } }
    return `<span class="fo-quest ${done?'complete':''} ${live&&live.done?'q-live-done':''} ${qs.cls} q-row"${qs.style} title="${questTitle(q)}">${questRowHTML(q, done, live)}</span>`;
  }).join('');
  // Nov 4 (Jeremy: the poster grew as quests progressed): both labels share one grid cell, so swapping them never resizes
  // the sign, and the sign keeps the height it had at the start of the fight (QSIGN_H, measured by lockQuestSign).
  const rest = oneTurn ? 'In one turn' : 'This fight';
  const label = `<span class="q-lbl"><span${anyLive?' class="q-off"':''}>${rest}</span><span class="q-yes${anyLive?'':' q-off'}"><i class="q-seal" aria-hidden="true"></i>This path!</span></span>`;
  const lock = QSIGN_H.get(e), lockH = lock && lock.h;
  const style = questPaperStyle(e), hs = lock ? `--qh:${lock.h}px;--qfit:${lock.fit};` : '';
  const st = !hs ? style : style ? style.replace('style="', 'style="'+hs) : ` style="${hs}"`;
  return `<div class="fo-quests-float${anyLive?' q-glow':''}${lockH?' q-locked':''}"${st} title="Wanted: optional quests, each pays the reward on its right. Tap to read them." onclick="openQuestPoster()"><i class="fq-body"></i><i class="fq-light" style="animation-delay:-${Math.round(performance.now()%3100)}ms"></i><div class="fo-quests-label"><b class="q-bonus-b">Wanted</b> ${label}</div><div class="fo-quests">${rows}</div></div>`;
}
// Nov 25 (Dylan's notes: a big foe's art can cover the sign's lines): tapping the sign opens the quests as a large poster.
function openQuestPoster(){
  const e = S.encounter; if(!e || !e.quests || !e.quests.length || S.transitioning) return;
  try{ playTone('uiTick'); }catch(err){}
  // Nov 25 (Jeremy: make it look like the paper poster itself): the real sign, enlarged -- the same notch-less paper,
  // nails, red Wanted stamp and reward chips -- with each route goal's explanation written on the paper below its rows.
  const notes = e.quests.map(q=>{ const {cond} = parseQuestSpec(q), m = cond.match(/^route (.+)$/), g = m && ROUTE_GOALS[m[1].trim()], gm = geometryMirrorInfo(q);
    if(g) return `<div class="qp-note"><b>${g.name}:</b> ${g.desc}</div>`; if(gm) return `<div class="qp-note"><b>Mirror:</b> ${gm.desc.replace(/^Mirror: /,'')}</div>`;
    const lt = questLongText(cond); return lt ? `<div class="qp-note"><b>${questCondShort(cond)}:</b> ${lt}</div>` : ''; }).join('');
  const raw = questSignHTML(e).replace(' onclick="openQuestPoster()"', '').replace(/ q-locked/, '').replace(/--qh:[^;"]*;?/, '').replace(/--qfit:[^;"]*;?/, '');
  const end = raw.lastIndexOf('</div>'); // the sign's own closing tag: notes and the hint go inside the paper
  const sign = raw.slice(0, end) + `${notes ? `<div class="qp-notes">${notes}</div>` : ''}<div class="qp-hint">Optional. Tap to close.</div>` + raw.slice(end);
  const ov = el(`<div class="modal-overlay quest-poster-overlay" role="dialog" aria-label="Wanted">${sign}</div>`);
  openModal(ov); ov.onclick = ()=> closeModal(ov);
}
function questRowHTML(q, done, live){
  const {rewardText, cond} = parseQuestSpec(q);
  // Geometry mirrors pay D.O.T. on it (Profane) or H.O.T. for you (Sacred), not damage (Oct 17 audit).
  const rt = /adventurer h\.?o\.?t\.? = d\.?o\.?t/.test(cond) ? (rewardText||'').replace(/damage/i,'dot') : /encounter d\.?o\.?t\.? = h\.?o\.?t/.test(cond) ? (rewardText||'').replace(/damage/i,'hot') : rewardText;
  let short = questCondShort(cond);
  const gm = geometryMirrorInfo(q);
  if(gm) return `<span class="q-cond">${short} <b class="q-count q-tally${gm.used>=gm.cap?' q-full':''}">${Math.min(gm.used,gm.cap)}/${gm.cap}</b></span><span class="q-arrow">→</span><span class="q-reward q-reward-${gm.kind==='hot'?'dot':'hot'}" title="${gm.desc}">${iconSpan(gm.kind==='hot'?'dot':'hot')}</span>`;
  // live count while building a path: the target number becomes "have/need" (only the first number, e.g. "2/3 Maneuvers")
  // done: just the goal (Dec 22): the seal says it's met, and "16/16" left no room for it beside the reward
  if(live && live.have!=null && live.need!=null){ const h = Math.min(live.have, live.need); short = short.replace(String(live.need), `<b class="q-count${live.done?' q-full':''}">${live.done?live.need:h+'/'+live.need}</b>`); if(!live.done) short = short.replace(/(\/\d+<\/b>)\+/, '$1'); }
  // Nov 15 (Jeremy): the round shows nowhere else now, so a round quest still open says which round it is
  // written like the live counts above: "Reach Round 3/5"
  if(!done && S && S.turnNumber!=null) short = short.replace(/^Reach Round (\d+)/, (m,n)=> `Reach Round <b class="q-count">${Math.min(S.turnNumber+1, +n)}/${n}</b>`);
  return `<span class="q-cond">${short}</span><span class="q-arrow">→</span>${questRewardHTML(rt)}`;
}
// Oct 31 (Jeremy): in headings and paragraphs the note sits behind a small toy "?" coin (same family as the Train rows'
// "?" buttons); in a short inline label (a <span>) the label itself is underlined and tappable instead.
function infoDot(text){ return `<span class="info-tap" data-tip="${String(text).replace(/"/g,'&quot;')}" role="button" aria-label="More info">?</span>`; }
// If the Camp screen would scroll, fold the Back Pocket down to its first two rows;
// tapping the fold grows the full pocket UP over the Tray rows above it.
function campOverflows(from){
  for(let el=from; el && el!==document.documentElement; el=el.parentElement){
    const oy = getComputedStyle(el).overflowY;
    if((oy==='auto'||oy==='scroll') && el.scrollHeight>el.clientHeight+2) return true;
  }
  const se = document.scrollingElement; return !!se && se.scrollHeight>window.innerHeight+2;
}
function applyPocketCollapse(){
  const body = document.querySelector('.organize-body'), wrap = document.querySelector('.organize-wrap');
  if(!body || !wrap) return;
  const sec = wrap.closest('.camp-section'); sec.style.position='relative';
  const tiles = [...body.querySelectorAll('.camp-die-tile')];
  const bTop = body.getBoundingClientRect().top, z = body.currentCSSZoom || 1; // PC layout: camp is zoomed, so screen px / z = its own px
  // cluster tile tops into rows (stacked tiles are tilted, so their tops differ by a few px)
  const raw = tiles.map(x=>(x.getBoundingClientRect().top - bTop)/z).sort((a,b)=>a-b);
  const tops = []; raw.forEach(v=>{ if(!tops.length || v - tops[tops.length-1] > 16) tops.push(v); });
  const rowOf = x => { const v = (x.getBoundingClientRect().top - bTop)/z; let k=0; tops.forEach((tp,i)=>{ if(v >= tp-16) k=i; }); return k; };
  if(tops.length<3) return;
  if(!S._pocketOpen && !campOverflows(wrap)) return;
  const row2Tiles = tiles.filter(x=>rowOf(x)<=1);
  const h = Math.max(...row2Tiles.map(x=>(x.getBoundingClientRect().bottom - bTop)/z)) + 8;
  const hidden = tiles.filter(x=>rowOf(x)>1).length;
  const more = document.createElement('button');
  more.className='pocket-more'; more.type='button';
  const secCS = getComputedStyle(sec), secBg = secCS.backgroundColor;
  const setOpen = open => {
    S._pocketOpen = open;
    wrap.classList.toggle('organize-open', open);
    more.innerHTML = open ? `${chevronSVG(14)} Fold` : `${chevronSVG(14)} +${hidden} more`;
    more.classList.toggle('up', !open);
    const old = sec.querySelector('.pocket-spacer'); if(old) old.remove();
    const oldT = wrap.querySelector('.organize-title-clone'); if(oldT) oldT.remove();
    if(open){
      const ttl = sec.querySelector('.camp-section-title'); if(ttl){ const c = ttl.cloneNode(true); c.classList.add('organize-title-clone'); c.style.margin='0 0 4px'; wrap.prepend(c); }
      body.style.maxHeight='62vh'; body.style.overflowY='auto'; body.style.webkitMaskImage=body.style.maskImage='none';
      const sp = document.createElement('div'); sp.className='pocket-spacer'; sp.style.height = wrap.dataset.collH+'px'; wrap.before(sp);
      const bw = parseFloat(secCS.borderTopWidth)||0;
      wrap.style.cssText = `position:absolute;left:${-bw}px;right:${-bw}px;bottom:${-bw}px;z-index:6;background:${secBg};padding:${secCS.paddingTop} ${secCS.paddingRight} 4px ${secCS.paddingLeft};border:${secCS.borderTopWidth} ${secCS.borderTopStyle} ${secCS.borderTopColor};border-radius:${secCS.borderTopLeftRadius};box-sizing:border-box;box-shadow:0 -8px 22px rgba(0,0,0,.55);`;
    } else {
      wrap.style.cssText='';
      body.style.maxHeight = h+'px'; body.style.overflow='hidden';
      body.style.webkitMaskImage = body.style.maskImage = 'linear-gradient(#000 82%, transparent)';
    }
  };
  body.style.maxHeight = h+'px'; body.style.overflow='hidden';
  wrap.appendChild(more);
  wrap.dataset.collH = h + more.offsetHeight + 12;
  more.onclick = e=>{ e.stopPropagation(); setOpen(!wrap.classList.contains('organize-open')); };
  setOpen(!!S._pocketOpen);
}

// Campfire choice panel (Oct 14, Jeremy: make the choice clear on the camp screen): Rest OR Train, side by side.
// Train = combining dice in the Upgrade section below (Jeremy: "the upgrading should be the fusing").
function campFusionsReady(){ let n = 0; ['attack','maneuver'].forEach(cat=>{ if(!S.campUpgrades[cat]) [1,2].forEach(lv=>{ if(canUpgrade(cat,lv)) n++; }); }); return n; }
// Oct 17: when nothing can be combined, say the real reason. A combine needs 3 matching dice AND a spare Back Pocket die
// for every Tray slot it empties beyond the first (canUpgrade, logic.js), so 3 matching Tray dice need 2 spare Pocket dice.
// Dec 23: how many more dice (any kind) the Pocket needs before this combine works; the Train button and the row below
// both read it, so they always give the same number. 0 = not the reason (too few matching dice, or it can be done).
function pocketShort(cat, lv){
  const bp = S.backPocket.filter(d=>d.cat===cat && d.level===lv).length, tr = S.tray.filter(c=>c.die.cat===cat && c.die.level===lv).length;
  if(bp + tr < UPGRADE_COST) return 0;
  const used = Math.min(bp, UPGRADE_COST);
  return Math.max(0, UPGRADE_COST - used - 1 - (S.backPocket.length - used));
}
function trainBlockedText(){
  let need = 0;
  ['attack','maneuver'].forEach(cat=>{ if(S.campUpgrades[cat]) return; [1,2].forEach(lv=>{ const n = pocketShort(cat, lv); if(n && (!need || n < need)) need = n; }); });
  return need ? `Needs ${need} more ${need===1?'die':'dice'} in your Pocket` : 'No sets of 3 yet';
}
function campfireChoiceHTML(){
  if(S.campFireOut) return `<div class="campfire-choice out"><div class="cf-label">The campfire is out ${infoDot('Goldman&#39;s Rube Machine took all night: no Rest or upgrades at this Camp.')}</div></div>`;
  const ch = S.campChoice, n = campFusionsReady(), est = restHealEstimate();
  if(dedicated()){ // Dec 7: Training is free for the Knuckleduster, so the fire only offers Rest
    const rs = ch==='rest' ? `Healed +${S.campHealed||0}` : (S.health>=S.maxHealth ? 'Already at full health' : (est>0 ? 'Scramble &amp; heal' : 'Heals nothing here'));
    return `<div class="campfire-choice dedication${ch?' done':''}">
      <div class="cf-label">${ch ? 'Campfire used' : 'Campfire'} ${infoDot('Dedication: your Training doesn\'t use the campfire. Rest here, and combine dice below too (one Attack and one Maneuver per Camp).')}</div>
      <div class="cf-row">
        <button id="rest-btn" class="cf-btn cf-rest${ch==='rest'?' chosen':''}" ${ch?'disabled':''} title="Scramble your Tray's faces, then heal for half the non-blank faces showing"><span class="cf-name">${ch==='rest'?MARK_CHECK+' ':''}Rest</span><small>${rs}</small></button>
        <span class="cf-or">and</span>
        <div class="cf-btn cf-train cf-dedication" title="Dedication: Training doesn't use the campfire"><span class="cf-name">Train</span><small>Dedication: free</small></div>
      </div>
    </div>`;
  }
  // Oct 31 (Jeremy): Rest gets a subtitle like Train's (what it does, still no number: Oct 16 decision)
  const restSub = ch==='rest' ? `Healed +${S.campHealed||0}` : (S.health>=S.maxHealth ? 'Already at full health' : (est>0 ? 'Scramble &amp; heal' : 'Heals nothing here'));
  const trainSub = ch==='train' ? ((S.campUpgrades.attack||S.campUpgrades.maneuver) ? 'Dice combined' : 'Combine dice below') : (n ? 'Unlocks combining below' : trainBlockedText());
  const cls = k => ch ? (ch===k ? ' chosen' : ' skipped') : '';
  return `<div class="campfire-choice${ch?' done':''}">
      <div class="cf-label">${ch ? 'Campfire used' : 'Campfire: choose one'} ${infoDot('Each Camp\'s fire gives you ONE of these. Rest: scramble your Tray and heal half the faces that aren\'t blank. Train: combine 3 matching dice into 1 of the next level (up to one Attack and one Maneuver). Organizing is always free.')}</div>
      <div class="cf-row">
        <button id="rest-btn" class="cf-btn cf-rest${cls('rest')}" ${ch?'disabled':''} title="Scramble your Tray's faces, then heal for half the non-blank faces showing"><span class="cf-name">${ch==='rest'?MARK_CHECK+' ':''}Rest</span>${restSub?`<small>${restSub}</small>`:''}</button>
        <span class="cf-or">or</span>
        <button id="train-btn" class="cf-btn cf-train${cls('train')}" ${(ch||!n)?'disabled':''} title="Combine 3 matching dice in the Upgrade section below"><span class="cf-name">${ch==='train'?MARK_CHECK+' ':''}Train</span><small>${trainSub}</small></button>
      </div>
    </div>`;
}

// Oct 16 (Jeremy): the first Rest or combine at a Camp asks once, briefly, since it uses up the fire's other option.
// Not asked at the base camp (combining is free there) or once the choice is made.
function confirmCampfire(kind, go){
  if(S.campChoice || S.campFireOut || isBaseCamp() || dedicated()) return go(); // Dedication: nothing to give up
  const rest = kind==='rest';
  const overlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
      <h2>${rest ? 'Rest here?' : 'Train here?'}</h2>
      <p>${rest ? "The campfire gives one: if you Rest, you can't combine dice at this Camp." : "The campfire gives one: if you Train (combine dice), you can't Rest at this Camp."}</p>
      <div class="small-btn-row" style="justify-content:center;">
        <button id="cf-confirm-cancel">Not yet</button>
        <button class="${rest ? 'cf-go-rest' : 'cf-go-train'}" id="cf-confirm-go">${rest ? 'Rest' : 'Train'}</button>
      </div>
    </div></div>`);
  openModal(overlay);
  overlay.querySelector('#cf-confirm-cancel').onclick = ()=> closeModal(overlay);
  overlay.querySelector('#cf-confirm-go').onclick = ()=> closeModal(overlay, go);
  overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); };
}

// Combining can use up the last Back Pocket dice, which disarms the safety net (Oct 14 revive rule): warn first.
function pocketLeftAfterUpgrade(cat, level){
  const bpMatches = S.backPocket.filter(d=>d.cat===cat && d.level===level).length;
  const bpUsed = Math.min(bpMatches, 3), trayUsed = 3 - bpUsed;
  return S.backPocket.length - bpUsed - Math.max(0, trayUsed - 1) + (trayUsed===0 ? 1 : 0); // a Pocket-only combine puts the new die in the Pocket
}
function confirmEmptyPocket(go){
  const overlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
      <h2>Empty your Back Pocket?</h2>
      <p>This combine uses your last spare dice, so you'll have <b>no safety net</b> if you fall to 0 Health, until a new die lands in your Pocket.</p>
      <div class="small-btn-row" style="justify-content:center;"><button id="ep-cancel">Keep my safety net</button><button class="danger" id="ep-go">Combine anyway</button></div>
    </div></div>`);
  openModal(overlay);
  overlay.querySelector('#ep-cancel').onclick = ()=> closeModal(overlay);
  overlay.querySelector('#ep-go').onclick = ()=> closeModal(overlay, go);
  overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); };
}

// ---- PC layout (Nov 13, Jeremy's Nov 4 pick: D room left / tray right, G hover panel + key letters, H cursor) ----
// One landscape frame for monitors and the Steam Deck, built from the phone's own components: the fight screen's three
// blocks (route, room, tray) are laid out side by side and enlarged with CSS zoom (sizes computed from the window, vars
// --pc-zroute/--pc-zr/--pc-zt); every other screen is the phone card scaled to the window's height (--pc-zc).
// On by default on a wide landscape window (Nov 13); Settings > Wide-screen layout (localStorage dungeonScramblePC
// '1'/'0') or ?pc=1 / ?pc=0 override it. Bots and checks keep the phone layout unless they ask for it.
function pcWanted(){
  try{
    const q = location.search.match(/[?&]pc=([01])/); if(q) return q[1]==='1';
    const v = localStorage.getItem('dungeonScramblePC'); if(v==='1' || v==='0') return v==='1';
    return !navigator.webdriver;
  }catch(e){ return false; }
}
function pcFits(){ const W = window.innerWidth, H = window.innerHeight; return W>=(BUILD.portal ? 800 : 960) && W/H>=1.25; } // a game portal's frame can be 821x462 (Dec 23)
function pcMode(){ return document.body.classList.contains('pc'); }
// PC layout: a camp that is taller than the window (a big Back Pocket) is scaled down to fit instead of folding the
// pocket like the phone does. The zoom is set on the panel after each draw (a redraw resets it first).
function pcFitCamp(){
  if(!pcMode()) return;
  const p = document.querySelector('#app > .panel:has(> .camp-status-card)'); if(!p) return;
  p.style.removeProperty('zoom');
  // Nov 25 (Steam): grow to fill big windows too (it only shrank before), limited by the window's width
  const r = p.getBoundingClientRect(), z = p.currentCSSZoom || 1, room = window.innerHeight - 16, wroom = window.innerWidth - 48;
  const k = Math.min(room / r.height, wroom / r.width);
  if(Math.abs(k - 1) > 0.02) p.style.zoom = (z * k).toFixed(3);
}
// PC layout: the end screens (victory, defeat, demo end, unlock) keep the phone card, scaled to the window height.
function pcFitCard(again){
  if(!pcMode()){ phoneFitCard(again); return; }
  if(!again){ const scr = S && S.screen; setTimeout(()=>{ if(S && S.screen===scr) pcFitCard(true); }, 300); } // images (portrait, dice) can grow the card after the draw
  const a = document.getElementById('app'), c = a && a.firstElementChild; if(!c) return;
  // measure what the card holds (the card itself stretches to the window height)
  const z = a.currentCSSZoom || 1, top = c.getBoundingClientRect().top, kids = [...c.querySelectorAll(':scope > *, :scope > * > *')].filter(k=>!k.hidden && k.offsetParent);
  const h = (kids.length ? Math.max(...kids.map(k=>k.getBoundingClientRect().bottom)) - top : c.getBoundingClientRect().height) / z + 28;
  const w = Math.max(395, c.getBoundingClientRect().width / z + 16); // two columns on the end screens are wider than the phone card
  a.style.zoom = Math.max(0.6, Math.min(2.2, (window.innerHeight - 8) / h, (window.innerWidth - 48) / w)).toFixed(3);
  // the card sits a little below the top: everything scales from the window's top, so shrink by the overshoot
  const bottom = Math.max(...kids.map(k=>k.getBoundingClientRect().bottom)), room = window.innerHeight - 10;
  if(kids.length && bottom > room) a.style.zoom = Math.max(0.6, parseFloat(a.style.zoom) * room / bottom).toFixed(3);
}
// Phone end screens (Nov 25, Jeremy: the Floor Cleared page scrolls slightly): when the card is taller than the window
// (a short phone, a long run card) it shrinks just enough to fit, never below 80%; otherwise it is left alone.
function phoneFitCard(again){
  if(!again){ const scr = S && S.screen; setTimeout(()=>{ if(S && S.screen===scr) phoneFitCard(true); }, 300); }
  const a = document.getElementById('app'), c = a && a.firstElementChild; if(!c || !c.classList.contains('end-screen')) return;
  c.style.zoom = '';
  const over = document.documentElement.scrollHeight - window.innerHeight;
  if(over > 1){ const h = c.getBoundingClientRect().height; if(h > 0) c.style.zoom = Math.max(0.8, (h - over - 2) / h).toFixed(3); }
}
// PC fight layout (Nov 13): route + room in the left column, the tray in the right, both exactly as tall, and the hover
// caption under both. Heights are measured (offsetHeight is the unzoomed size), so a taller tray (quest rows) or room still
// lines up. Called after each fight draw; only writes when a value changes.
function pcFitFight(){
  if(!pcMode()) return;
  const W = window.innerWidth, H = window.innerHeight, q = s=> document.querySelector('#app > '+s);
  const ro = q('.route-float'), rm = q('#enc-panel'), tr = q('.tray-panel');
  // the tray stretches to the column's height (CSS), so its own height is read with the stretch off for a moment
  let hTray = 381; if(tr){ tr.style.alignSelf = 'start'; hTray = tr.offsetHeight; tr.style.removeProperty('align-self'); }
  const hRoute = ro ? ro.offsetHeight : 51, hRoom = rm ? rm.offsetHeight : 285;
  const pad = Math.round(Math.max(12, H*0.018)), gap = Math.round(Math.max(24, W*0.018)), foot = Math.round(Math.max(80, Math.min(150, H*0.09))); // Nov 25: taller on big windows (Steam 1440p: the caption was tiny) // room for the hover caption at its tallest (a die: name + six faces)
  // left column = (route + room) * zr, right column = tray * zt, equal heights; widths 379 * (zr + zt) + gap fit the window
  const k = hTray / (hRoute + hRoom); // zr = zt * k
  const zt = Math.min((H - 2*pad - foot) / hTray, (W - 48 - gap) / (379 * (1 + k)));
  const zr = zt * k;
  const st = document.body.style, set = (n, v)=>{ if(st.getPropertyValue(n) !== v) st.setProperty(n, v); };
  // the hero sheet docks on the left only when it fits beside the fight at the fight's full size (Nov 26)
  const zs = Math.max(0.8, Math.min(1.6, H / 1080)), hsW = 340 * zs, fightW = 379 * (zt + zr) + gap, dock = W - 48 - fightW >= hsW + gap;
  document.body.classList.toggle('hs-dock', dock); set('--hs-z', zs.toFixed(3)); set('--hs-shift', dock ? Math.round(hsW + gap) + 'px' : '0px');
  set('--pc-zt', zt.toFixed(3)); set('--pc-zr', zr.toFixed(3)); set('--pc-zroute', zr.toFixed(3));
  set('--pc-pad', pad+'px'); set('--pc-gap', gap+'px'); set('--pc-foot', foot+'px'); set('--pc-zh', Math.max(0.8, Math.min(1.75, (foot - 12)/80)).toFixed(3)); // the footer strip is foot - 8 tall, a die's caption ~80 px at zoom 1 // a die's caption is ~80 px tall at zoom 1
  if(document.getElementById('hero-sheet') || dock) requestAnimationFrame(heroSheetSync); // after the new zooms are laid out
}
// Nov 14 (Steam Deck: only the touchscreen worked): say what controller, if any, the browser reports, so a player can
// tell a game problem from a browser/Steam setting. The browser only lists a pad after one of its buttons is pressed.
function pcBrowserNote(){ const m = navigator.userAgent.match(/Chrome\/(\d+)/); return ` Browser: ${m ? 'Chrome '+m[1] : 'not Chrome'}${typeof LEGACY_ZOOM!=='undefined' && LEGACY_ZOOM ? ' (older positions, corrected)' : ''}.`; }
function pcPadStatusText(){
  let pads = []; try{ pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); }catch(e){}
  if(!pads.length) return 'Controller: none seen yet. Press a button on it; if this still says none, the browser is not receiving it.' + pcBrowserNote();
  const g = pads[0]; return `Controller: ${String(g.id||'connected').replace(/</g,'&lt;').slice(0,60)} (${g.mapping==='standard'?'standard layout':'non-standard layout'}).` + pcBrowserNote();
}
window.addEventListener('gamepadconnected', ev=>{
  try{ if(pcMode() && typeof showToast==='function') showToast('Controller connected: ' + String(ev.gamepad && ev.gamepad.id || '').slice(0,40)); }catch(e){}
  const st = document.getElementById('pc-pad-status'); if(st) st.innerHTML = pcPadStatusText();
});
// Nov 14 (Steam Deck, 1024x640: the loot and pick-one windows were tiny): in PC mode each pop-up window is enlarged as far
// as it fits the screen (up to 1.9x), from its own content size; long scrolling windows (Codex, Records) stay at the base
// size. Recomputed when a window opens, when its content changes (the loot chest opening into choices) and on resize.
function pcFitModal(ov){
  if(!pcMode() || !ov || !ov.isConnected) return;
  const m = ov.querySelector(':scope > .modal'); if(!m) return;
  const base = parseFloat(document.body.style.getPropertyValue('--pc-zm')) || 1.6;
  const w = m.offsetWidth, h = m.scrollHeight; if(!w || !h) return;
  const z = Math.max(base, Math.min(1.9, (window.innerHeight - 28) / h * 0.95, (window.innerWidth - 48) / w * 0.95)); // 5% spare: content reflows a little at a new size
  const v = z.toFixed(3); if(ov.style.getPropertyValue('--pc-zm') !== v) ov.style.setProperty('--pc-zm', v);
}
function pcFitModals(){ document.querySelectorAll('body > .modal-overlay').forEach(pcFitModal); }
(function watchModals(){
  const seen = new WeakSet();
  const attach = ov=>{ if(seen.has(ov)) return; seen.add(ov); let q = 0;
    new MutationObserver(()=>{ if(!q) q = requestAnimationFrame(()=>{ q = 0; pcFitModal(ov); }); }).observe(ov, {childList:true, subtree:true});
    requestAnimationFrame(()=> pcFitModal(ov)); };
  new MutationObserver(muts=>{ muts.forEach(mu=> mu.addedNodes.forEach(n=>{ if(n.nodeType===1 && n.classList.contains('modal-overlay')) attach(n); })); }).observe(document.body, {childList:true});
  window.addEventListener('resize', ()=> requestAnimationFrame(pcFitModals));
})();
function applyPcMode(){
  const W = window.innerWidth, H = window.innerHeight;
  const on = pcWanted() && pcFits();
  const was = pcMode();
  document.body.classList.toggle('pc', on);
  if(on){
    const st = document.body.style;
    pcFitFight(); // the fight's zooms come from its blocks' measured heights (first guess here, exact after each draw)
    st.setProperty('--pc-zc', Math.max(1, (H - 16)/785).toFixed(3));
    // landscape title, setup and camp (Nov 13): each laid out in two columns, scaled to fill the window
    st.setProperty('--pc-zti', Math.max(1, Math.min(1.9, H/520, (W - (H-64)*0.843 - 56 - 64)/380)).toFixed(3)); // title buttons beside the full-height art
    st.setProperty('--pc-zsu', Math.max(1, Math.min(2.2, (H - 24)/450, (W - 48)/790)).toFixed(3));
    st.setProperty('--pc-zca', Math.max(1, Math.min(2.2, (H - 24)/415, (W - 48)/790)).toFixed(3));
    st.setProperty('--pc-zm', Math.max(1, Math.min(2, H/640)).toFixed(3)); // pop-up windows, doors and other things floating over the screen
  }
  applyShortFit(on);
  return on !== was;
}
// Short phone screens (Dec 1: the fight is laid out 720 px tall and never shrank, so on a phone showing less, e.g. an
// iPhone SE's 553 px between Safari's bars or a 436x653 Android, the bottom dice row sat below the screen edge; both Play
// players on 436x653 left at turn 0). Below 720 px the whole card is scaled down (zoom on .wrap) to fit the height; pop-ups
// live on <body> and keep their size. Measuring code already divides by currentCSSZoom (the PC layout zooms too).
const SHORT_FIT_H = 720;
function applyShortFit(pc){
  const w = document.querySelector('.wrap'); if(!w) return;
  const H = window.innerHeight, z = (!pc && H < SHORT_FIT_H) ? Math.max(0.62, H / SHORT_FIT_H) : 1;
  document.body.classList.toggle('short-fit', z < 1);
  w.style.zoom = z < 1 ? z.toFixed(3) : '';
}
window.addEventListener('resize', ()=>{ const changed = applyPcMode(); if(changed || pcMode()){ try{ render(); }catch(e){} } });

// Hover panel (mockup G): on a PC nothing can be long-pressed, so whatever the mouse is over is explained in a strip
// under the room: a die (name, its six faces with the one showing marked, what that face does), or anything that
// carries a description (a monster's move, a relic, a quest row, a button). A die under a Minion only says Minion.
const PC_KEYS = ['1','2','3','4','Q','W','E','R','A','S','D','F','Z','X','C','V'];
let pcHoverIdx = null, pcHoverTip = null;
function pcHoverEl(){
  let n = document.getElementById('pc-hover');
  if(!n){ n = document.createElement('div'); n.id = 'pc-hover'; n.hidden = true; n.innerHTML = '<div class="pch-in"></div>'; document.body.appendChild(n); }
  return n;
}
function pcHoverDieHTML(idx){
  const cell = S && S.tray && S.tray[idx]; if(!cell) return '';
  const key = `<span class="pch-key">${PC_KEYS[idx]}</span>`;
  if(cell.minion) return `<div class="pch-main"><div class="pch-head"><b>Minion</b>${key}</div><div class="pch-text">It clogs this space. Every point of damage you deal clears one, or Leap clean over it.</div></div>`;
  const die = cell.die, f = classFace(cell.forcedFace || currentFace(cell));
  const faces = die.faces.map((x,i)=> x.type==='blank'
    ? `<div class="mini-face mf-blank${(!cell.forcedFace && i===cell.faceIdx)?' pch-cur':''}"></div>`
    : `<div class="mini-face mf-${die.cat||'loot'}${(!cell.forcedFace && i===cell.faceIdx)?' pch-cur':''}">${iconSpan(x.type, x.value)}<small>${LABEL[x.type]}${(x.value && !ICON_VALUE_SLOT.has(x.type))?' '+x.value:''}</small></div>`).join('');
  const nm = f.type==='blank' ? 'Blank' : LABEL[f.type] + ((f.value && !ICON_VALUE_SLOT.has(f.type)) ? ' '+f.value : '');
  const notes = [];
  if(cell.forcedFace && cell.forcedFace.printed) notes.push('Printed: it keeps this face for the whole fight.'); // Nov 25: Engineer
  else if(cell.forcedFace) notes.push('Changed for this turn.');
  if(S.klass && S.klass.pet && S.petIdx===idx) notes.push('Pointer is sitting here.');
  else if(typeof petNear==='function' && petNear(idx)) notes.push('+1 from Pointer, right beside it.');
  if(cell.spent) notes.push('Used this turn.');
  const k = S.path ? S.path.indexOf(idx) : -1; if(k>=0) notes.push(`Step ${k+1} of your path.`);
  return `<div class="pch-dice"><div class="pch-head"><b>${die.name}</b>${key}</div><div class="faces-tiles">${faces}</div></div>
    <div class="pch-main"><div class="pch-head"><b>${nm}</b></div><div class="pch-text">${FACE_DESC[f.type]||'No effect this turn.'}${notes.length?` <i>${notes.join(' ')}</i>`:''}</div></div>`;
}
function pcHoverRender(){
  const n = pcHoverEl(), inn = n.firstChild;
  let html = '';
  if(pcHoverIdx!=null && S && S.screen==='game') html = pcHoverDieHTML(pcHoverIdx);
  else if(pcHoverTip){ // "Label: what it does" -> the label as a heading
    const t = String(pcHoverTip).replace(/</g,'&lt;'), m = /^([^:.]{2,40}): (.+)$/s.exec(t);
    html = m ? `<div class="pch-main"><div class="pch-head"><b>${m[1]}</b></div><div class="pch-text">${m[2]}</div></div>` : `<div class="pch-main"><div class="pch-text">${t}</div></div>`; }
  if(!html) html = `<div class="pch-main pch-idle"><div class="pch-text">Point at a die, a monster's move or a relic to read it. ${document.body.classList.contains('pad')
    ? `Controller: <b>D-pad</b> or stick moves the cursor, ${padGlyph('A')} picks (hold it on a Hold button), ${padGlyph('B')} steps back, ${padGlyph('X')} is Skill, ${padGlyph('Y')} is Go${heroSheetDocked() ? '' : ', <b>LB</b> opens your hero sheet'}.`
    : 'Keys: <b>1 2 3 4 / Q W E R / A S D F / Z X C V</b> pick dice, <b>Enter</b> is Go, <b>Backspace</b> is Clear. Or use the <b>arrow keys</b> and <b>Space</b>; <b>Esc</b> steps back' + (heroSheetDocked() ? '.' : '; <b>Tab</b> opens your hero sheet.')}</div></div>`;
  if(inn.innerHTML !== html) inn.innerHTML = html;
}
// Sits under the room, as wide as it; hidden when PC mode is off or the screen has no room.
// PC fight: the gear sits centered in the right end of the hint footer (the top-right corner is the damage counter's).
// Measured from the footer itself; the gear's own zoom scales its offsets, so divide by it. Other screens: reset.
// Controller button glyphs (Nov 25, Steam ready): the face buttons as colored round icons, matching the Go/Skill badges
function padGlyph(k){ return `<i class="pad-glyph pg-${k.toLowerCase()}">${k}</i>`; }
function pcGearReset(){
  const g = document.querySelector('.settings-btn-floating'); if(!g) return;
  const f = pcMode() && document.querySelector('#app > #enc-panel') && document.getElementById('pc-hover');
  if(!f){ g.style.removeProperty('bottom'); g.style.removeProperty('right'); return; }
  const r = f.getBoundingClientRect(), z = g.currentCSSZoom || 1;
  g.style.setProperty('bottom', ((window.innerHeight - (r.top + r.height/2))/z - 16).toFixed(1)+'px', 'important');
  g.style.setProperty('right', ((window.innerWidth - r.right + 14)/z).toFixed(1)+'px', 'important');
}
function pcHoverSync(){
  pcGearReset(); heroSheetSync();
  const n = document.getElementById('pc-hover'); if(!n && !pcMode()) return;
  const el = pcHoverEl(), room = pcMode() ? document.querySelector('#app > #enc-panel') : null, tray = room && document.querySelector('#app > .tray-panel');
  if(!room || !tray){ el.hidden = true; if(el.parentNode !== document.body) document.body.appendChild(el); return; }
  pcPlaceDoors();
  // Nov 14 (Jeremy, Steam Deck: it overlapped the panels): the footer is the fight grid's third row, placed by the browser
  // under both panels (it was positioned from measured screen coordinates, which the Deck's Chrome reported differently)
  const app = room.parentNode;
  if(el.parentNode !== app){ el.setAttribute('data-morph-keep', ''); app.appendChild(el); }
  el.hidden = false; ['left','top','width','height','maxHeight'].forEach(k=> el.style[k] = '');
  pcHoverRender();
}
document.addEventListener('mouseover', ev=>{
  if(!pcMode() || !ev.target || !ev.target.closest) return;
  const die = ev.target.closest('#tray > .die');
  let idx = null, tip = null;
  if(die) idx = parseInt(die.dataset.idx);
  else { const t = ev.target.closest('[title], [data-pc-tip]'); if(t && !t.closest('#pc-hover')) tip = t.getAttribute('data-pc-tip') || t.getAttribute('title'); }
  // the browser's own little tooltip would repeat the panel: park the title while the mouse is over it
  const holder = ev.target.closest('[title]');
  if(holder && holder.getAttribute('title')){ holder.setAttribute('data-pc-tip', holder.getAttribute('title')); holder.removeAttribute('title'); }
  if(idx!==pcHoverIdx || tip!==pcHoverTip){ pcHoverIdx = idx; pcHoverTip = tip; pcHoverRender(); }
}, {passive:true});
document.addEventListener('mouseout', ev=>{
  const t = ev.target && ev.target.closest ? ev.target.closest('[data-pc-tip]') : null;
  if(t && !t.contains(ev.relatedTarget)){ if(!t.getAttribute('title')) t.setAttribute('title', t.getAttribute('data-pc-tip')); t.removeAttribute('data-pc-tip'); }
}, {passive:true});

// ---- One redraw path (Nov 12, polish roadmap A4; camp first) ----
// morphHTML(el, html) makes el's contents match html while keeping every node that is already right: changed text and
// attributes are updated in place, only nodes of a different kind are replaced. Kept nodes keep their running CSS
// animations, loaded images, focus and scroll, and properties set by script (onclick etc. are reassigned by the
// screen's own wiring after each redraw, so handlers must be assigned, or added once with a guard, never stacked).
// The result must equal a fresh innerHTML of the same markup, attribute order included (text comparisons in the
// redraw checks rely on it), except clock-based animation phases (zoneNorm), which a kept element keeps from when it
// was made: check.js 'morph' compares them screen state by state.
// Nodes are matched by position, tag and id. Goal: replace renderPathOnly / patchGameDOM / renderTrayFast with this.
function morphHTML(el, html){
  const t = document.createElement('template'); t.innerHTML = html;
  morphChildren(el, t.content);
}
function morphElement(old, html){ // one element in place (playback regions): same kind -> updated, else replaced
  const t = document.createElement('template'); t.innerHTML = html.trim();
  const n = t.content.firstElementChild; if(!n) return;
  if(morphSameKind(old, n)) morphNode(old, n); else old.replaceWith(n);
}
function morphChildren(from, to){
  const a = [...from.childNodes].filter(n=> !(n.nodeType===1 && n.hasAttribute('data-morph-keep'))), b = [...to.childNodes]; // kept: script-made layers (the dice roll)
  b.forEach((tn, i)=>{
    const fn = a[i];
    if(!fn) from.appendChild(tn);
    else if(morphSameKind(fn, tn)) morphNode(fn, tn);
    else from.replaceChild(tn, fn);
  });
  for(let i=b.length;i<a.length;i++) a[i].remove();
}
function morphSameKind(f, t){
  if(f.nodeType!==t.nodeType) return false;
  if(f.nodeType!==1) return true;
  return f.namespaceURI===t.namespaceURI && f.tagName===t.tagName && (f.id||'')===(t.id||'');
}
function morphNode(f, t){
  if(f.nodeType!==1){ if(f.nodeValue!==t.nodeValue) f.nodeValue = t.nodeValue; return; }
  // a live element whose script-set parts the markup doesn't carry (the figures' idle sway) puts them on the incoming
  // copy first, so the two compare equal and nothing is rewritten (Dec 27)
  if(f._morphKeep){ try{ f._morphKeep(t); }catch(e){} }
  if(f.isEqualNode(t)) return;
  const ta = [...t.attributes], fa = [...f.attributes];
  if(ta.length===fa.length && ta.every((at,i)=>at.name===fa[i].name)){
    // a value that differs only in a clock-based animation phase (e.g. --gd:-919ms) is left alone: rewriting the delay
    // of a running animation would jump it ahead; kept as is, it stays in step with the clock it was created on
    ta.forEach(at=>{ const v = f.getAttribute(at.name); if(v!==at.value && zoneNorm(v)!==zoneNorm(at.value)) f.setAttribute(at.name, at.value); });
  } else { // the attribute set changed: rewrite them in the markup's order, so the result serializes exactly like a fresh draw
    fa.forEach(at=>f.removeAttribute(at.name)); ta.forEach(at=>f.setAttribute(at.name, at.value));
  }
  if(f.tagName==='INPUT' && f.value!==t.value) f.value = t.value;
  morphChildren(f, t);
}

function renderCamp(){
  if(RATE_PENDING){ const w = RATE_PENDING; RATE_PENDING = null; maybeAskRating(w); }
  try{ ensureRoomTextures(); }catch(e){} // the camp scene reuses the dungeon's (paper) wall and floor (Oct 15)
  const baseCamp = S.floorIdx===0 && S.routeStep===0;
  const campFx = healthFX(S.health, S._lastPlayerHealth);
  S._lastPlayerHealth = S.health;
  const organizeSel = S.organizeSelection;
  const upgradeRows = [];
  // Oct 16 (Jeremy): combining is locked (striped cover + lock) until Train is picked at the campfire; Base Camp is free.
  const trainLocked = !baseCamp && !S.campChoice && !S.campFireOut && !dedicated(); // Dedication: always open
  ['attack','maneuver'].forEach(cat=>{
    [1,2].forEach(level=>{
      const count = upgradeAvailability(cat, level);
      if(count<3 && S.campUpgrades[cat]) return; // hide impossible/irrelevant rows once used, keep list short
      if(count===0) return; // nothing of this tier exists yet -- would-be-empty row, pure clutter
      const label = cat.charAt(0).toUpperCase()+cat.slice(1);
      const fireOk = baseCamp || dedicated() || (!S.campFireOut && S.campChoice!=='rest'); // Train and Rest share the campfire
      const eligible = canUpgrade(cat, level) && !S.campUpgrades[cat] && fireOk;
      const locked = eligible && trainLocked; // Oct 16 (Jeremy): pick Train at the top first
      const disabled = !eligible; // a locked one keeps its glow and normal look; its tap is refused in the handler (Oct 16, Jeremy)
      const short = pocketShort(cat, level), blocked = short ? `needs ${short} more in Pocket` : count<UPGRADE_COST ? `${count} of ${UPGRADE_COST} owned` : '';
      const upgradeTitle = short ? `Needs ${short} more ${short===1?'die':'dice'} in your Back Pocket to fill the empty Tray spots` : `Combine 3 ${label} ${ROMAN[level]} into 1 ${label} ${ROMAN[level+1]}`;
      upgradeRows.push(`<div class="upgrade-row upg-${cat}">
          <button class="upgrade-btn${(eligible && !baseCamp)?' upgrade-ready':''}${locked?' upgrade-locked':''}" id="upgrade-${cat}-${level}" ${disabled?'disabled':''}${locked?' aria-disabled="true"':''} title="${locked?'Choose Train at the campfire first':upgradeTitle}"><span class="upg-lbl upg-dice">${upgDie(level)}${upgDie(level)}${upgDie(level)}<span class="upg-arrow">&rarr;</span>${upgDie(level+1, true)}<span class="upg-own">${S.campUpgrades[cat] ? `${label} &middot; done this camp` : blocked ? `${label}<small>${blocked}</small>` : `${label} &middot; ${count} owned`}</span></span></button>
          <button id="preview-${cat}-${level}" class="upgrade-preview-btn" title="Preview the resulting die's faces">?</button>
        </div>`);
    });
  });
  const campHTML = `
    <div class="panel ${baseCamp?'base-camp':''}">
      ${renderRoute()}
      <h2 style="margin-bottom:6px;">${baseCamp?'Base Camp':'Camp'} ${infoDot(baseCamp?'Your adventure begins here. Upgrade or organize your dice if you like.':'Prepare before pressing onward. The campfire gives you one choice: Rest or Train.')}</h2>
      ${baseCamp && S.daily ? `<p class="hint" style="margin:0 0 6px; color:#9fe3dc;">Daily Dungeon #${S.daily.n}${S.daily.practice ? ' (practice: your shared result stays)' : ': the same dungeon for everyone today. One try.'}${rankNow()>0 || (META.lifetime.victoriesByOrigin[S.origin.id]||0)>0 ? ' No Guild Rank gifts or signature relic here.' : ''}</p>` : ''}
      ${baseCamp && !S.daily ? (rankGiftLine() ? `<p class="hint rank-gift-line" style="margin:0 0 6px;">${rankGiftLine()}</p>` : '<p class="hint" style="margin:0 0 6px;">Nothing here is required. Set out whenever you&#39;re ready.</p>') : ''}

      <div class="camp-section camp-status-card">
        <div class="bar-row camp-hp-row" style="position:relative;"><span style="flex:0 0 auto;">Health</span><div class="fo-hpwrap camp-hpwrap" style="position:relative;"><div class="bar ${campFx.cls}"><div class="bar-fill hp player camp-hp-fill" style="width:${S.health/S.maxHealth*100}%"></div></div><span class="bar-num camp-hp-num">${S.health}/${S.maxHealth}</span></div>${campFx.deltaHTML}</div>
        ${relicStripHTML()}
        <div class="camp-fire-wrap ${(performance.now()-UIFX.flareAt)<900?'flare':''}" style="--fl:-${Math.max(0,Math.round(performance.now()-UIFX.flareAt))}ms">
          <div class="camp-hero" title="${S.origin.name} ${S.klass.name}">${(S.portrait&&!S.portrait.placeholder)?`<img src="${S.portrait.img}" alt="${S.origin.name}">`:mysteryFigureHTML('width:56px; height:56px;')}</div>
          <div class="campfire-glow"></div>
          <div class="campfire-logs"></div>
          <div class="campfire-flame flame-back"></div>
          <div class="campfire-flame flame-front"></div>
          ${S.klass && S.klass.pet ? campDogHTML() : ''}
        </div>
        ${baseCamp?'':campfireChoiceHTML()}
        <div class="small-btn-row">
          <button id="leave-btn" class="primary">${baseCamp?'Start Your Adventure':'Break Camp &amp; Continue'}</button>
        </div>
      </div>

      <div class="camp-section">
        <h3 class="camp-section-title" id="camp-upgrade-title">${baseCamp?'Upgrade Dice':'Train: Upgrade Dice'} ${infoDot(baseCamp?'Combine 3 matching Basic dice into 1 of the next tier. You can upgrade 1 Attack and 1 Maneuver die per Camp.':'Combine 3 matching Basic dice into 1 of the next tier (1 Attack and 1 Maneuver per Camp). '+(dedicated()?'Dedication: your Training doesn\'t use the campfire.':'Training uses the campfire, so you can\'t also Rest here.'))}</h3>
        <div class="upgrade-rows-col">${(!baseCamp && !dedicated() && S.campChoice==='rest' && upgradeRows.length) ? '<span class="camp-rows-note">You rested at this fire, so no training here</span>' : (!baseCamp && !dedicated() && S.campFireOut && upgradeRows.length) ? '<span class="camp-rows-note">The campfire is out</span>' : ''}${upgradeRows.length? upgradeRows.join('') : '<span class="hint">No matching sets of 3 Basic dice to combine right now.</span>'}</div>
      </div>

      <div class="camp-section">
        <h3 class="camp-section-title">Organize Dice ${infoDot('Tap a die in your Tray, then one in your Back Pocket, to swap them.')}</h3>
        <div class="organize-wrap"><div class="organize-body">
        <div class="camp-dice-grid ${organizeSel && organizeSel.type==='bp' ? 'organize-target':''} ${organizeSel && organizeSel.type==='tray' ? 'organize-source':''}" id="organize-tray">${campDiceGridHTML(S.tray.map((c,i)=>({die:c.die, idx:i})), 'tray')}</div>
        ${organizeSwapArrowHTML()}
        <div class="camp-pocket ${organizeSel && organizeSel.type==='tray' ? 'organize-target':''} ${organizeSel && organizeSel.type==='bp' ? 'organize-source':''}">
          ${S.backPocket.length ? `<span class="camp-pocket-count" title="Back Pocket">${S.backPocket.length}</span><div class="camp-dice-grid" id="organize-bp">${campDiceGridHTML(S.backPocket.map((d,i)=>({die:d, idx:i})), 'bp')}</div>` : `<p class="hint camp-empty-hint" style="margin:0;">Back Pocket empty ${infoDot('Dice land here when a Loot Die replaces them in your Tray, or a Shrine upgrades one.')}</p>`}
        </div>
        </div></div>
      </div>
    </div>`;
  // Nov 12: camp redraws in place (morphHTML) when camp is already on screen, so the fire, dice and buttons aren't rebuilt
  if(app.querySelector('.camp-status-card')) morphHTML(app, campHTML); else app.innerHTML = campHTML;
  if(S.relicChoice) setTimeout(()=>{ if(S && S.relicChoice && S.screen==='camp') renderRelicChoiceModal(); }, 0); // Guild Rank: Patron's Gift at Base Camp
  const restBtn = document.getElementById('rest-btn');
  if(restBtn) restBtn.onclick = ()=>{ if(!S.campRested) confirmCampfire('rest', campRest); };
  const trainBtn = document.getElementById('train-btn');
  if(trainBtn) trainBtn.onclick = ()=> confirmCampfire('train', ()=>{ // Oct 16: Train is the choice itself; it unlocks combining below
    if(!campFireUsedBy('train')) return;
    render();
    const t = document.getElementById('camp-upgrade-title'); if(!t) return;
    t.scrollIntoView({behavior: PREFS.reducedMotion ? 'auto' : 'smooth', block:'center'});
    const sec = t.closest('.camp-section'); if(sec){ sec.classList.remove('cf-point'); void sec.offsetWidth; sec.classList.add('cf-point'); }
  });
  syncCampHeal();
  document.getElementById('leave-btn').onclick = ()=>{
    if(baseCamp || S.campChoice || S.campFireOut){ campLeave(); return; } // Oct 16 (Jeremy): only ask when the fire is still unused
    const overlay = el(`<div class="modal-overlay"><div class="modal guild-note" style="text-align:center;">
        <h2>Break Camp?</h2>
        <p>${S.campRested ? "You can't come back to upgrade dice until the next Camp." : (dedicated() ? "You haven't Rested at this fire. Leave without it?" : "You haven't used the campfire (Rest or Train). Leave without it?")}</p>
        <div class="small-btn-row" style="justify-content:center;">
          <button id="confirm-leave-cancel">Stay a Moment</button>
          <button class="primary" id="confirm-leave-go">Break Camp</button>
        </div>
      </div></div>`);
    openModal(overlay);
    overlay.querySelector('#confirm-leave-cancel').onclick = ()=> closeModal(overlay);
    overlay.querySelector('#confirm-leave-go').onclick = ()=> closeModal(overlay, campLeave);
    overlay.onclick = (ev)=>{ if(ev.target===overlay) closeModal(overlay); };
  };
  ['attack','maneuver'].forEach(cat=>{
    [1,2].forEach(level=>{
      const btn = document.getElementById(`upgrade-${cat}-${level}`);
      if(btn) btn.onclick = ()=>{
        if(btn.classList.contains('upgrade-locked')){ // not until Train is chosen: nudge the Train button instead
          const tb = document.getElementById('train-btn'); if(tb){ tb.classList.remove('cf-nudge'); void tb.offsetWidth; tb.classList.add('cf-nudge'); }
          return;
        }
        const go = ()=> flyDiceToFuse(cat, level, ()=> campUpgrade(cat, level));
        confirmCampfire('train', ()=>{
          if(!pocketLeftAfterUpgrade(cat, level) && S.backPocket.length) return confirmEmptyPocket(go);
          go();
        });
      };
      if(btn){
        // Hovering (or focusing / touching) an upgrade lights up the dice stacks it would consume.
        const nm = basic(cat,level).name;
        const lit = on => document.querySelectorAll('.camp-die-tile').forEach(t=>{ if((t.title||'').startsWith(nm)) t.classList.toggle('fuse-hint', on); });
        if(!btn._litBound){ btn._litBound = true; // the redraw keeps this button: add its hover hints once
          ['mouseenter','focus','touchstart'].forEach(ev=> btn.addEventListener(ev, ()=>lit(true), {passive:true}));
          ['mouseleave','blur','touchend','touchcancel'].forEach(ev=> btn.addEventListener(ev, ()=>lit(false), {passive:true})); }
      }
      const previewBtn = document.getElementById(`preview-${cat}-${level}`);
      if(previewBtn) previewBtn.onclick = ()=>{
        const resultDie = basic(cat, level+1);
        const label = cat.charAt(0).toUpperCase()+cat.slice(1);
        // Same presentation as a loot option: the die tile plus its faces as mini-face tiles.
        const accent = LOOT_TIER_ACCENT[resultDie.cat] || LOOT_TIER_ACCENT.alloy;
        const facesHTML = resultDie.faces.map(f=>f.type==='blank'
          ? '<div class="mini-face mf-blank"></div>'
          : `<div class="mini-face mf-${resultDie.cat}" title="${LABEL[f.type]}${f.value?' '+f.value:''}">${iconSpan(f.type, f.value)}<small>${LABEL[f.type]}${(f.value && !ICON_VALUE_SLOT.has(f.type))?' '+f.value:''}</small></div>`).join('');
        const pv = openInfoModal(`${label} ${ROMAN[level+1]}`, `<div class="loot-options"><div class="loot-opt" style="--loot-tier-color:${accent.color}; --loot-tier-glow:${accent.glow}; cursor:default;">
            ${lootPreviewTileHTML(resultDie, `upg-${cat}-${level}`, LOOT_ART[resultDie.name])}
            <div class="faces-tiles">${facesHTML}</div>
          </div></div>`);
        pv.querySelector('.modal').classList.add('loot-modal','loot-modal-n2');
      };
    });
  });
  // (the dice grids are part of the markup since Nov 12, so the redraw can keep their tiles)
  applyPocketCollapse();
  [...document.querySelectorAll('.camp-die-tile')].forEach(tile=>{
    tile.onclick = ()=> selectOrganize(tile.dataset.campType, parseInt(tile.dataset.campIdx));
  });
  attachLongPressTooltips('.route-tooltip-target');
  attachRelicStrip();
  if(S._fuseFx){
    const fx = S._fuseFx; S._fuseFx = null;
    const tiles = [...document.querySelectorAll('.camp-die-tile')];
    // Tiles are stacks of identical dice keyed by their first index, so the new die's
    // tile is the same-type tile with the largest first-index at or below its slot.
    const tile = tiles.filter(t=>t.dataset.campType===fx.type && parseInt(t.dataset.campIdx)<=fx.idx)
                      .sort((a,b)=>parseInt(b.dataset.campIdx)-parseInt(a.dataset.campIdx))[0];
    if(tile && !PREFS.reducedMotion){
      tile.classList.add('fuse-flash');
      tile.id = tile.id || 'fuse-target';
      spawnParticleBurstAtEl('#'+tile.id, ['#ffd76a','#8fd0ff','#fff5d6']);
    }
    if(typeof playTone==='function') playTone('fuse');
  }
}

// Run-end tally: the summary chips pop in one by one, each number counting up from
// 0 with a rising tick, then a closing chord. (Final values are already in the DOM,
// so Reduce Motion / a failed script just shows the finished numbers.)
function animateSummary(){
  if(PREFS.reducedMotion) return;
  const chips = [...document.querySelectorAll('.sum-chip')];
  if(!chips.length) return;
  chips.forEach(c=>c.classList.add('sum-pre'));
  chips.forEach((c,i)=>{
    setTimeout(()=>{
      if(!c.isConnected) return;
      c.classList.remove('sum-pre'); c.classList.add('sum-pop');
      if(typeof playTone==='function') playTone('pathTick', i);
      const n = c.querySelector('.sum-count'); if(!n) return;
      const to = parseFloat(n.dataset.to)||0, t0 = performance.now(), dur = 420;
      const tick = (now)=>{ const k=Math.min(1,(now-t0)/dur); n.textContent = Math.round(to*(1-Math.pow(1-k,3))); if(k<1 && n.isConnected) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, 350 + i*260);
  });
  setTimeout(()=>{ if(typeof playTone==='function') playTone('tally', 4); }, 350 + chips.length*260 + 200);
}

// Nov 27 (Jeremy picked it): the biggest turn redrawn on a little 4x4 board -- the dice as they stood, the path drawn
// over them, lighting up step by step once when the screen opens (still with Reduced motion), then the damage.
function bestTurnBoardHTML(st){
  const tray = st && st.bestTurnTray, path = (st && st.bestTurnPath || []).filter(x=> typeof x.i==='number');
  if(!tray || tray.length!==16 || !path.length) return '';
  const step = new Map(path.map((x,k)=>[x.i, k]));
  const cells = tray.map((x,i)=>{
    const k = step.has(i) ? step.get(i) : -1;
    if(x.m) return `<span class="bt-cell bt-minion"></span>`;
    const c = RC_DIE_COLORS[x.c]||RC_DIE_COLORS.alloy, face = x.t==='blank' ? '' : iconSpan(x.t, x.v, true);
    return `<span class="bt-cell${k>=0?' bt-on':''}" style="background:${c[0]};color:${c[1]};${k>=0?`--k:${k}`:''}">${face}${k>=0?`<b class="bt-n">${k+1}</b>`:''}</span>`;
  }).join('');
  // the path line, in cell units (each cell 1 x 1, centers at .5)
  const pts = path.map(x=>`${(x.i%4)+.5},${Math.floor(x.i/4)+.5}`).join(' ');
  const n = path.length, dur = (n*0.22 + 0.3).toFixed(2);
  return `<div class="bt-wrap" style="--bt-n:${n}"><div class="bt-board">${cells}
      <svg class="bt-line" viewBox="0 0 4 4" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" pathLength="1" style="animation-duration:${dur}s"/></svg></div>
    <div class="bt-dmg" style="animation-delay:${dur}s"><b>${st.bestTurn}</b><small>damage</small></div></div>`;
}
// Highlight reel for the run-end screen: the best moments of the run, with a
// gold "New best!" tag where it beat the player's lifetime record.
function runHighlightsHTML(){
  const st = S.stats, pbs = S.personalBests||[];
  const tag = label => pbs.includes(label) ? ' <span class="new-tag">NEW BEST!</span>' : '';
  const rows = [];
  if(st.bestTurn>0) rows.push(['Biggest turn', `${st.bestTurn} damage`, st.bestTurnFoe ? `vs ${st.bestTurnFoe}` : '', 'Biggest turn']);
  if(st.bestOverBy>0) rows.push(['Biggest overkill', `${st.bestOverBy} past dead`, st.bestOverFoe ? `on ${st.bestOverFoe}` : '', 'Biggest overkill']);
  if(st.longestPath>0) rows.push(['Longest path', `${st.longestPath} dice`, '', 'Longest path']);
  if(st.nearMisses>0) rows.push(['Close calls', `${st.nearMisses}`, 'nearly-lethal swings & near-overkills', '']);
  if(!rows.length) return '';
  return `<div class="key-card run-highlights" style="text-align:left;">
    <div class="camp-section-title" style="font-weight:800; text-align:center; margin-bottom:6px;">Highlights</div>
    ${rows.map(r=>`<div class="hl-row"><span class="hl-k">${r[0]}${r[3]?tag(r[3]):''}</span><span class="hl-v"><b>${r[1]}</b>${r[2]?` <small>${r[2]}</small>`:''}</span></div>`).join('')}
    ${(st.bestTurnPath||[]).length ? `<div class="hl-path" title="The dice of your biggest turn, in order">${st.bestTurnPath.map((x,k)=>{ const c = RC_DIE_COLORS[x.c]||RC_DIE_COLORS.alloy; return `${k?'<i class="hl-arrow">›</i>':''}<span class="rc-die" style="background:${c[0]};color:${c[1]}">${x.t==='blank'?'':iconSpan(x.t, x.v, true)}</span>`; }).join('')}</div>` : ''}
  </div>`;
}

// ---- Run card (Oct 13, Jeremy): a compact, shareable summary of the run on the end screens -- who, how it
// ended, four headline numbers, the final tray and the relics. "Save Card" draws the same card on a canvas
// and shares it (phone share sheet) or downloads it as a PNG.
const RC_DIE_COLORS = { attack:['#b33b3b','#fff3e6'], maneuver:['#e4d7ad','#241c10'], origin:['#4a8a5c','#eafbea'], alloy:['#9aa3ab','#1a1410'], gilded:['#d4af52','#241c10'], magic:['#8a5fb0','#f5eaff'] };
// Oct 28 (Jeremy picked D1): the defeat screen names what beat you, how close you got, and one short tip.
const DEFEAT_TIPS = [
  'Combo dice grow with every attacking die next to them.',
  "Rest at a Camp's fire when your Health is low.",
  'Dice in your Back Pocket can save you from a killing blow.',
  'Enemies show their next move. Block when a big hit is coming.',
];
// Nov 24: why you lost, from what actually happened (the killing blow and the fight), so the next run starts smarter
function defeatInsight(){
  const b = S._lastBlow, taken = S._fightTaken||0, blocked = S._fightBlocked||0;
  if(b && b.kind==='dot') return `D.O.T. finished you (${b.amount} a turn). Heal and H.O.T. faces outpace it, and a Nullify clears it.`;
  if(b && b.kind==='heavy') return `${b.special ? `<b>${b.special}</b>` : 'Its heavy turn'} landed for ${b.amount}${b.blocked ? ` (you Blocked ${b.blocked})` : ' with no Block up'}. Big moves are shown a turn early: Freeze cancels them, Block soaks them.`;
  if(taken >= 8 && blocked === 0) return `You took ${taken} damage this fight and Blocked none. One Block die in a path each turn adds up fast.`;
  if(taken >= 8 && blocked > 0 && blocked < taken/4) return `You took ${taken} damage this fight and Blocked ${blocked}. Its next attack is always shown: Block when it's big.`;
  return '';
}
function defeatKillerHTML(){
  const k = S.stats && S.stats.killedByInfo;
  if(!k || !k.name) return '';
  const art = k.name===INVERSE_NAME ? ((S.portrait && !S.portrait.placeholder) ? S.portrait.img : null) : (typeof ART_WRONG!=='undefined' && ART_WRONG.has(k.name)) ? null : MONSTER_ART[k.name];
  const boss = /Boss/.test(k.type||'');
  const close = k.max && k.hp>0 && k.hp/k.max <= 0.25 ? `So close: it had only ${k.hp} Health left. ` : '';
  const tip = defeatInsight() || (boss ? 'Bosses show their next move above them, so you can Block before the big ones.' : DEFEAT_TIPS[(S.stats.turnsTaken||0) % DEFEAT_TIPS.length]);
  return `<div class="dk-killer">${art ? `<img src="${art}" alt="">` : ''}<div><div class="dk-k-kicker">What beat you</div>
    <div class="dk-k-name">${nbHyphen(k.name)}</div><div class="dk-k-tip">${close}${tip}</div></div></div>`;
}
function runCardData(outcome){
  const st = S.stats;
  const name = S.charName && S.charName.trim() ? S.charName.trim() : '';
  const killer = st.killedBy || (S.encounter && S.encounter.curHealth>0 ? S.encounter.name : '');
  return {
    name, who: `${S.origin.name} ${S.klass.name}`, depth: depthLabel(currentDepth()), color: S.klass.color || '#d4af52',
    outcome: outcome==='victory' ? `Conquered the dungeon in ${st.turnsTaken} turns` : outcome==='demo' ? `Cleared Floor 2 in ${st.turnsTaken} turns` : `Fell on Floor ${S.floorIdx+1}${killer?` to ${killer}`:''}`,
    stats: [['Damage', Math.round(st.damageDealt)], ['Best turn', st.bestTurn||0], ['Blocked', st.damageBlocked||0], ['Foes beaten', st.encountersDefeated]],
    dice: S.tray.map(c=>{ const f = pickPreviewFace(c.die.faces); return {cat:c.die.cat, type:f.type, value:f.value, name:c.die.name}; }),
    relics: (S.relics||[]).map(relicById).filter(Boolean),
    portrait: S.portrait && !S.portrait.placeholder ? S.portrait.img : null,
    win: outcome==='victory' || outcome==='demo',
  };
}
function runCardHTML(outcome){
  const d = runCardData(outcome);
  return `<div class="run-card ${d.win?'rc-win':'rc-loss'}" style="--rc-class:${d.color}">
    <div class="rc-top">
      ${d.portrait ? `<img class="rc-portrait" src="${d.portrait}" alt=""/>` : ''}
      <div class="rc-id">
        <div class="rc-name">${d.name ? escName(d.name) : d.who}</div>
        <div class="rc-sub">${d.name ? d.who+' &middot; ' : ''}Depth ${d.depth}</div>
        <div class="rc-outcome">${d.outcome}</div>
      </div>
    </div>
    <div class="rc-stats">${d.stats.map(([k,v])=>`<div class="rc-stat"><b>${v}</b><small>${k}</small></div>`).join('')}</div>
    ${bestTurnBoardHTML(S.stats) ? `<div class="rc-best"><div class="rc-best-k">Biggest turn${S.stats.bestTurnFoe ? ` <small>vs ${nbHyphen(S.stats.bestTurnFoe)}</small>` : ''}</div>${bestTurnBoardHTML(S.stats)}</div>` : `<div class="rc-dice">${d.dice.map(x=>{ const c = RC_DIE_COLORS[x.cat]||RC_DIE_COLORS.alloy; return `<span class="rc-die" title="${x.name}" style="background:${c[0]};color:${c[1]}">${x.type==='blank'?'':iconSpan(x.type, x.value, true)}</span>`; }).join('')}</div>`}
    ${d.relics.length ? `<div class="rc-relics">${d.relics.map(r=>relicBadgeHTML(r,'rc-gem')).join('')}</div>` : ''}
    <div class="rc-foot">Dungeon Scramble v${GAME_VERSION}</div>
  </div>`;
}
function rcLoadImg(src){ return new Promise(res=>{ if(!src) return res(null); const im = new Image(); im.onload = ()=>res(im); im.onerror = ()=>res(null); im.src = src; }); }
function rcSvgImg(svg, color){
  if(!svg) return Promise.resolve(null);
  let t = svg.replace(/currentColor/g, color);
  if(!/xmlns=/.test(t)) t = t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"');
  return rcLoadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t));
}
// Nov 21 (Jeremy: let players recruit): the card opens with a picture of the moment (the defeat scene: the hero down,
// gear scattered, the winner wearing the best piece; or the hero with trophies after a win) and closes with the itch
// link, and the share sheet gets the link too. Drawn with plain canvas images (no DOM capture).
// Dec 3: Steam builds never point to another store. Dec 27: the others share dungeonscramble.com/play, which sends an
// Android phone to Google Play and anything else to the free browser demo (tools/site.js), and shows in itch's referrers.
const SHARE_URL = (BUILD.steam || BUILD.portal) ? 'https://dungeonscramble.com' : 'https://dungeonscramble.com/play';
async function rcScene(g, X, Y, W, H, outcome){
  const grd = g.createLinearGradient(0, Y, 0, Y+H); grd.addColorStop(0, '#24160d'); grd.addColorStop(.55, '#3b2617'); grd.addColorStop(1, '#4a2f1d');
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.fillStyle = grd; g.fillRect(X, Y, W, H);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(X+W/2, Y+H-8, W*.62, 34, 0, 0, Math.PI*2); g.fill(); // floor shadow
  for(let i=0;i<6;i++){ g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X, Y+18+i*16); g.lineTo(X+W, Y+18+i*16); g.stroke(); } // wall courses
  const hero = await rcLoadImg(S.portrait && !S.portrait.placeholder ? S.portrait.img : null);
  const draw = (im, cx, by, h, rot, flip, alpha)=>{ if(!im) return; const w = h*im.width/im.height; g.save(); g.translate(cx, by - h/2); if(rot) g.rotate(rot); if(flip) g.scale(-1,1); if(alpha!=null) g.globalAlpha = alpha; g.drawImage(im, -w/2, -h/2, w, h); g.restore(); };
  const e = S.encounter, won = outcome==='victory' || outcome==='demo';
  if(!won && e && MONSTER_ART[e.name] && !ART_WRONG.has(e.name)){
    if(outcome==='defeat'){ g.fillStyle = 'rgba(150,30,20,.28)'; g.beginPath(); g.ellipse(X+W*.3, Y+H-14, W*.32, 26, 0, 0, Math.PI*2); g.fill(); }
    const gear = heroGear(), best = gear.head || gear.back || gear.float || gear.ground[0] || null;
    const strewn = [gear.back, gear.float, ...gear.ground].filter(x=> x && x!==best).slice(0, 4);
    const foe = await rcLoadImg(MONSTER_ART[e.name]), fh = H*.78, fcx = X+W*.72, fby = Y+H-14;
    draw(foe, fcx, fby, fh, 0, !ENCOUNTER_NO_FLIP.has(e.name));
    if(best){ const im = await rcLoadImg(LOOT_ART[best.name]); const b = (MONSTER_ART_BOX[e.name]||[.1,.1,.9,1]); const fw = foe ? fh*foe.width/foe.height : fh;
      draw(im, fcx, fby - fh*(1-b[1]) + 18, 46, -0.15, false); }
    draw(hero, X+W*.26, Y+H-6, H*.62, -1.43, false, .92); // lying down
    const spots = [[.48,-6,-1.75],[.1,-4,.2],[.56,-26,1.2],[.4,-30,-.35]];
    for(let i=0;i<strewn.length;i++){ const im = await rcLoadImg(LOOT_ART[strewn[i].name]); const [fx, dy, rot] = spots[i]; draw(im, X+W*fx, Y+H+dy, 34, rot, false, .9); }
  } else {
    const rays = g.createRadialGradient(X+W/2, Y+H*.55, 10, X+W/2, Y+H*.55, W*.55); rays.addColorStop(0, 'rgba(255,215,106,.45)'); rays.addColorStop(1, 'rgba(255,215,106,0)');
    g.fillStyle = rays; g.fillRect(X, Y, W, H);
    draw(hero, X+W/2, Y+H-8, H*.86, 0, false);
    const tro = (typeof victoryTrophies==='function' ? victoryTrophies() : []).slice(0, 4);
    const tx = [.16,.3,.7,.84];
    for(let i=0;i<tro.length;i++){ const im = await rcLoadImg(LOOT_ART[tro[i].name]); draw(im, X+W*tx[i], Y+H-12, 52, (i<2?-1:1)*.12, false); }
  }
  g.restore();
}
async function saveRunCard(outcome){
  const d = runCardData(outcome);
  const W = 540, pad = 28, dieS = 52, gap = 10, cols = 4, SC = 190; // SC: the scene's height
  const bt = S.stats && S.stats.bestTurnTray && S.stats.bestTurnTray.length===16 && (S.stats.bestTurnPath||[]).some(x=>typeof x.i==='number') ? S.stats : null; // Nov 27: the biggest turn's board replaces the final tray
  const H = 300 + SC + 4*(dieS+gap) + (d.relics.length ? 70 : 0) + 30 + (bt ? 30 : 0);
  const cv = document.createElement('canvas'); cv.width = W*2; cv.height = H*2;
  const g = cv.getContext('2d'); g.scale(2,2);
  const rr = (x,y,w,h,r)=>{ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
  g.fillStyle = '#1c130c'; g.fillRect(0,0,W,H);
  rr(8,8,W-16,H-16,22); g.fillStyle = '#3a2716'; g.fill(); g.lineWidth = 6; g.strokeStyle = d.color; g.stroke();
  const por = await rcLoadImg(d.portrait);
  let tx = pad+8;
  if(por){ const ph = 120, pw = ph*por.width/por.height; g.drawImage(por, pad+4, 26, pw, ph); tx = pad + 4 + pw + 16; }
  g.fillStyle = '#ffd76a'; g.font = 'bold 30px Alegreya, Georgia, serif'; g.fillText(d.name || d.who, tx, 62, W-tx-pad);
  g.fillStyle = '#fff1d6'; g.font = '18px Alegreya, Georgia, serif'; g.fillText((d.name ? d.who+' · ' : '')+'Depth '+d.depth, tx, 90, W-tx-pad);
  g.fillStyle = d.win ? '#9affa0' : '#ff9a8a'; g.font = 'italic 18px Alegreya, Georgia, serif'; g.fillText(d.outcome, tx, 118, W-tx-pad);
  { g.save(); rr(pad, 148, W-2*pad, SC, 14); g.clip(); await rcScene(g, pad, 148, W-2*pad, SC, outcome); g.restore(); rr(pad, 148, W-2*pad, SC, 14); g.lineWidth = 3; g.strokeStyle = '#0c0705'; g.stroke(); }
  const sw = (W-2*pad-16)/4;
  d.stats.forEach(([k,v],i)=>{ const x = pad+8+i*sw; rr(x+3,166+SC,sw-6,64,12); g.fillStyle = '#2a1c10'; g.fill();
    g.textAlign = 'center'; g.fillStyle = '#ffd76a'; g.font = 'bold 26px Alegreya, Georgia, serif'; g.fillText(String(v), x+sw/2, 200+SC);
    g.fillStyle = '#e9dcc4'; g.font = '13px Alegreya, Georgia, serif'; g.fillText(k, x+sw/2, 220+SC); g.textAlign = 'left'; });
  const gx = (W - (cols*dieS + (cols-1)*gap))/2, gy = 252+SC + (bt ? 30 : 0);
  if(bt){
    // the biggest turn: the tray as it stood, the path's dice bright and numbered, the path drawn over them
    g.textAlign = 'center'; g.fillStyle = '#e9dcc4'; g.font = 'bold 15px Alegreya, Georgia, serif';
    g.fillText(`BIGGEST TURN: ${bt.bestTurn} DAMAGE${bt.bestTurnFoe ? ' vs ' + bt.bestTurnFoe : ''}`, W/2, gy - 12, W-2*pad); g.textAlign = 'left';
    const tray = bt.bestTurnTray, path = bt.bestTurnPath.filter(x=>typeof x.i==='number'), step = new Map(path.map((x,k)=>[x.i,k]));
    const icons = await Promise.all(tray.map(x=>{ if(x.m) return null; const c = RC_DIE_COLORS[x.c]||RC_DIE_COLORS.alloy; return rcSvgImg(x.t==='blank'?'':(ICON_SVG[x.t]||''), c[1]); }));
    const at = i=>[gx+(i%cols)*(dieS+gap), gy+Math.floor(i/cols)*(dieS+gap)];
    tray.forEach((x,i)=>{ const [X,Y] = at(i), on = step.has(i), c = x.m ? ['#3b2a1d','#3b2a1d'] : (RC_DIE_COLORS[x.c]||RC_DIE_COLORS.alloy);
      g.globalAlpha = on ? 1 : .32; rr(X,Y,dieS,dieS,10); g.fillStyle = c[0]; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0c0705'; g.stroke();
      if(icons[i]) g.drawImage(icons[i], X+10, Y+8, dieS-20, dieS-20); g.globalAlpha = 1;
      if(on){ rr(X-2,Y-2,dieS+4,dieS+4,12); g.lineWidth = 3; g.strokeStyle = '#ffd75e'; g.stroke(); } });
    g.lineCap = 'round'; g.lineJoin = 'round';
    [[10,'#0c0705'],[5,'#ffc83a']].forEach(([lw,col])=>{ g.beginPath(); path.forEach((x,k)=>{ const [X,Y] = at(x.i); (k?g.lineTo:g.moveTo).call(g, X+dieS/2, Y+dieS/2); }); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); });
    path.forEach((x,k)=>{ const [X,Y] = at(x.i); g.beginPath(); g.arc(X+4, Y+4, 10, 0, Math.PI*2); g.fillStyle = '#ffd75e'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#0c0705'; g.stroke();
      g.fillStyle = '#241c10'; g.font = 'bold 12px Alegreya, Georgia, serif'; g.textAlign = 'center'; g.fillText(String(k+1), X+4, Y+8); g.textAlign = 'left'; });
  } else {
  const icons = await Promise.all(d.dice.map(x=>{ const c = RC_DIE_COLORS[x.cat]||RC_DIE_COLORS.alloy; return rcSvgImg(x.type==='blank'?'':(ICON_SVG[x.type]||''), c[1]); }));
  d.dice.forEach((x,i)=>{ const c = RC_DIE_COLORS[x.cat]||RC_DIE_COLORS.alloy, X = gx+(i%cols)*(dieS+gap), Y = gy+Math.floor(i/cols)*(dieS+gap);
    rr(X,Y,dieS,dieS,10); g.fillStyle = c[0]; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0c0705'; g.stroke();
    if(icons[i]) g.drawImage(icons[i], X+10, Y+8, dieS-20, dieS-20);
    if(x.value && x.type!=='blank'){ g.fillStyle = c[1]; g.font = 'bold 13px Alegreya, Georgia, serif'; g.textAlign = 'right'; g.fillText(String(x.value), X+dieS-5, Y+dieS-5); g.textAlign = 'left'; } });
  }
  if(d.relics.length){
    const gems = await Promise.all(d.relics.map(r=>rcSvgImg(relicGemSVG(r), '#fff')));
    const gs = 40, ry = gy + 4*(dieS+gap) + 12, rx0 = (W - (d.relics.length*(gs+6)-6))/2;
    gems.forEach((im,i)=>{ if(im) g.drawImage(im, rx0+i*(gs+6), ry, gs, gs); });
  }
  g.textAlign = 'center'; g.fillStyle = '#ffd76a'; g.font = 'bold 17px Alegreya, Georgia, serif'; g.fillText('Draw one path. Every step counts.', W/2, H-46);
  g.fillStyle = '#fff1d6'; g.font = '15px Alegreya, Georgia, serif'; g.fillText(BUILD.steam || BUILD.portal ? 'dungeonscramble.com' : 'Play free: dungeonscramble.com/play', W/2, H-24); g.textAlign = 'left';
  const blob = await new Promise(res=>cv.toBlob(res, 'image/png'));
  const fname = `dungeon-scramble-${outcome}-${Date.now()}.png`;
  try{
    const file = new File([blob], fname, {type:'image/png'});
    const text = (S.daily && !S.daily.practice && dailyResult(S.daily.key)) ? dailyShareText(dailyResult(S.daily.key)) : (d.win ? `${d.outcome} in Dungeon Scramble!` : `${d.outcome} in Dungeon Scramble.`) + ' Play free: ' + SHARE_URL;
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file], title:'Dungeon Scramble run', text}); return; }
  }catch(err){ if(err && err.name==='AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
async function shareText(text){
  try{ if(navigator.share){ await navigator.share({ text }); return; } }catch(err){ if(err && err.name==='AbortError') return; }
  try{ await navigator.clipboard.writeText(text); if(typeof showToast==='function') showToast('Copied: paste it anywhere'); }catch(e){ prompt && prompt('Copy your result:', text); }
}
function rcCanShare(){ try{ return !!(navigator.canShare && navigator.canShare({files:[new File([''], 'x.png', {type:'image/png'})]})); }catch(e){ return false; } }
function wireRunCard(outcome){ const b = document.getElementById('save-run-card-btn'); if(b) b.onclick = ()=>{ b.disabled = true; saveRunCard(outcome).finally(()=>{ b.disabled = false; }); }; wireEndDetails(outcome==='victory'); }

// End screens (Oct 17 design fixes, items 6-7): the run card and [Save Card][Try Again] fit one 769px screen; the
// depth seal, relic, achievements, boons and Run Summary sit behind a Details toggle that swaps places with the card.
// Victory stage (Nov 14, Jeremy: the victory screen needs more juice and a bigger picture of the adventurer): the hero
// large on a stone plinth in front of a turning gold sunburst, and the run's loot dice as a row of trophy portraits that
// pop in one by one. Replaces the one-line lede; the phone card does not grow.
// Loot on the hero (Nov 14, Jeremy picked B + C; in fights and on the victory stage only, not at camp: 'unencumbered'). B: every loot die has a slot (LOOT_SLOT, assets.js): 'back' (weapons:
// drawn behind the hero, peeking over a shoulder), 'ground' (potions, food, boxes: at the feet, one each side) or
// 'float' (charms, cards, gadgets: hovering by the head). The rarest owned item per slot is shown (tray + Back Pocket;
// ground shows up to two). Placed in the figure's own box, so it fits all 48 portraits with no per-portrait work.
const LOOT_RANK = {magic:0, gilded:1, alloy:2, origin:3};
function heroGear(){
  const own = [...(S && S.tray || []).map(c=> c && !c.minion && c.die), ...(S && S.backPocket || [])].filter(d=> d && LOOT_ART[d.name] && LOOT_SLOT[d.name]);
  own.sort((a,b)=> (LOOT_RANK[a.cat]??9) - (LOOT_RANK[b.cat]??9));
  const pick = (slot, n)=>{ const out = [], seen = new Set(); own.forEach(d=>{ if(LOOT_SLOT[d.name]===slot && !seen.has(d.name) && out.length<n){ seen.add(d.name); out.push(d); } }); return out; };
  return { back: pick('back',1)[0], ground: pick('ground',2), float: pick('float',1)[0], head: pick('head',1)[0] };
}
// Nov 25 (Jeremy: signature objects for the unlockable classes; the starting four stay subtle): a companion object at
// the hero's feet, on the wall side, in fights and on the victory screen. Toy-like: chunky dark outlines, flat colors.
const CLASS_PROP_SVG = {
  ranger: `<svg viewBox="0 0 84 84"><path d="M59 66 L67 54" stroke="#0c0705" stroke-width="14" stroke-linecap="round"/><path d="M59 66 L67 54" stroke="#8f949a" stroke-width="5" stroke-linecap="round"/>
    <path d="M23 80 C19 62 25 47 42 45 C59 47 65 62 61 80 Z" fill="#8f949a" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/><path d="M27 60 C30 50 36 47 42 47 C48 47 54 50 57 60" fill="none" stroke="#5d636b" stroke-width="5" stroke-linecap="round"/>
    <rect x="31" y="58" width="9" height="23" rx="4.5" fill="#d9dcdf" stroke="#0c0705" stroke-width="4.5"/><rect x="44" y="58" width="9" height="23" rx="4.5" fill="#d9dcdf" stroke="#0c0705" stroke-width="4.5"/>
    <path d="M29 52 Q42 57 55 52" fill="none" stroke="#0c0705" stroke-width="12.5" stroke-linecap="round"/><path d="M29 52 Q42 57 55 52" fill="none" stroke="#d0565a" stroke-width="3.5" stroke-linecap="round"/><circle cx="42" cy="57" r="3.4" fill="#f2c14e" stroke="#0c0705" stroke-width="4.5"/><path d="M28 17 L16 24 L25 33 Z" fill="#5d636b" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/><path d="M56 17 L68 24 L59 33 Z" fill="#5d636b" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/><path d="M26 23 C26 15 32 12 42 12 C52 12 58 15 58 23 L58 37 C58 45 55 51 50 53 L46 51 L42 54 L38 51 L34 53 C29 51 26 45 26 37 Z" fill="#8f949a" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/><path d="M30.5 31 C30.5 42 33 49 35 50.5 L38 48.5 L42 51.5 L46 48.5 L49 50.5 C51 49 53.5 42 53.5 31 C49 34 35 34 30.5 31 Z" fill="#e3e6e9"/><path d="M42 35 L42 47" stroke="#a3a9af" stroke-width="2.2" stroke-linecap="round"/><path d="M28 21 C32 15 38 16 41 20 L38 23 C35 21 31 21 28 23 Z" fill="#eef0f2"/><path d="M56 21 C52 15 46 16 43 20 L46 23 C49 21 53 21 56 23 Z" fill="#eef0f2"/><circle cx="35" cy="26.5" r="2.7" fill="#0c0705"/><circle cx="49" cy="26.5" r="2.7" fill="#0c0705"/><ellipse cx="42" cy="32" rx="5" ry="3.6" fill="#0c0705"/>
    
    </svg>`,
  engineer: `<svg viewBox="0 0 84 84"><rect x="10" y="22" width="64" height="54" rx="7" fill="#6f7c86" stroke="#0c0705" stroke-width="4.5"/><rect x="18" y="30" width="48" height="34" rx="4" fill="#24313a" stroke="#0c0705" stroke-width="4.5"/>
    <path d="M18 38 h48" stroke="#0c0705" stroke-width="4.5"/><rect x="35" y="36" width="14" height="9" rx="2" fill="#c7902c" stroke="#0c0705" stroke-width="4.5"/><path d="M42 45 v5" stroke="#0c0705" stroke-width="4.5"/>
    <rect x="31" y="51" width="22" height="13" rx="3" fill="#9fd0ff" stroke="#0c0705" stroke-width="4.5"/><path d="M38 51 v13 M46 51 v13 M31 57.5 h22" stroke="#4f8fd6" stroke-width="1.3"/>
    <rect x="16" y="68" width="10" height="4" rx="2" fill="#5fb37a" stroke="#0c0705" stroke-width="4.5"/><circle cx="64" cy="70" r="3" fill="#f2c14e" stroke="#0c0705" stroke-width="4.5"/><path d="M42 22 v-10 M36 12 h12" stroke="#0c0705" stroke-width="4.5" stroke-linecap="round"/></svg>`,
  alchemist: `<svg viewBox="0 0 84 84"><path d="M22 78 l-5 4 M62 78 l5 4" stroke="#0c0705" stroke-width="4.5" stroke-linecap="round"/><path d="M12 40 h60 l-5 28 a12 12 0 0 1 -12 10 h-26 a12 12 0 0 1 -12 -10z" fill="#3b2c20" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M18 52 h48" stroke="#6b5440" stroke-width="4"/><ellipse cx="42" cy="40" rx="31" ry="7.5" fill="#7ad04f" stroke="#0c0705" stroke-width="4.5"/><ellipse cx="34" cy="39" rx="9" ry="2.5" fill="#b6f08a"/>
    <circle cx="32" cy="26" r="7" fill="#c6f59f" stroke="#0c0705" stroke-width="4.5"/><circle cx="50" cy="17" r="5.5" fill="#c6f59f" stroke="#0c0705" stroke-width="4.5"/><circle cx="39" cy="6" r="4" fill="#c6f59f" stroke="#0c0705" stroke-width="4.5"/></svg>`,
  medic: `<svg viewBox="0 0 84 84"><path d="M30 30 v-10 a4 4 0 0 1 4 -4 h16 a4 4 0 0 1 4 4 v10" fill="none" stroke="#0c0705" stroke-width="13.5"/><path d="M30 30 v-10 a4 4 0 0 1 4 -4 h16 a4 4 0 0 1 4 4 v10" fill="none" stroke="#8a5a32" stroke-width="4.5"/>
    <rect x="8" y="28" width="68" height="50" rx="8" fill="#f1e4c3" stroke="#0c0705" stroke-width="4.5"/><path d="M8 40 h68" stroke="#0c0705" stroke-width="4.5"/><rect x="8" y="28" width="68" height="12" rx="6" fill="#d9c7a0" stroke="#0c0705" stroke-width="4.5"/>
    <path d="M42 72 C30 64 25 58 25 51 C25 46 29 43 33.5 43 C37 43 40 45 42 48 C44 45 47 43 50.5 43 C55 43 59 46 59 51 C59 58 54 64 42 72 Z" fill="#d0565a" stroke="#0c0705" stroke-width="4.5" stroke-linejoin="round"/><path d="M31 50 C31 47 33 46 35 46" fill="none" stroke="#f3a3a0" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  knuckleduster: `<svg viewBox="0 0 84 84"><rect x="10" y="20" width="64" height="56" rx="6" fill="none" stroke="#0c0705" stroke-width="13"/><rect x="10" y="20" width="64" height="56" rx="6" fill="none" stroke="#8a5a32" stroke-width="5"/>
    <path d="M14 38 h56 M14 58 h56" stroke="#0c0705" stroke-width="4.5"/>
    <g stroke="#0c0705" stroke-width="4"><circle cx="22" cy="38" r="6" fill="#5b7a99"/><circle cx="34" cy="38" r="6" fill="#5b7a99"/><circle cx="62" cy="38" r="6" fill="#f2c14e"/>
    <circle cx="22" cy="58" r="6" fill="#5b7a99"/><circle cx="50" cy="58" r="6" fill="#f2c14e"/><circle cx="62" cy="58" r="6" fill="#f2c14e"/></g>
    <path d="M18 76 l-4 6 M66 76 l4 6" stroke="#0c0705" stroke-width="4.5" stroke-linecap="round"/><path d="M42 20 C40 12 46 8 50 10" fill="none" stroke="#0c0705" stroke-width="4.5" stroke-linecap="round"/></svg>`,
  trickster: `<svg viewBox="0 0 84 84"><g transform="rotate(-16 30 50)"><rect x="12" y="22" width="34" height="50" rx="6" fill="#f1e4c3" stroke="#0c0705" stroke-width="4.5"/><path d="M29 38 l7 9 l-7 9 l-7 -9z" fill="#d0565a" stroke="#0c0705" stroke-width="4.5"/></g>
    <g transform="rotate(14 54 48)"><rect x="38" y="20" width="34" height="50" rx="6" fill="#3d7fd0" stroke="#0c0705" stroke-width="4.5"/><rect x="43" y="25" width="24" height="40" rx="4" fill="none" stroke="#9fc4f0" stroke-width="3"/><path d="M55 36 l6 9 l-6 9 l-6 -9z" fill="#f2c14e" stroke="#0c0705" stroke-width="4.5"/></g></svg>`,
};
// Pet Pointer at the campfire (Dec 6, Jeremy; tester idea): the Ranger's dog sits by the fire, tail wagging; a tap pets him.
function campDogHTML(){
  const svg = CLASS_PROP_SVG.ranger; if(!svg) return '';
  const tail = '<path d="M59 66 L67 54" stroke="#0c0705" stroke-width="14" stroke-linecap="round"/><path d="M59 66 L67 54" stroke="#8f949a" stroke-width="5" stroke-linecap="round"/>';
  return `<div class="camp-dog" role="button" tabindex="0" title="Pet Pointer" aria-label="Pet Pointer" onclick="void 0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();this.click();}">${svg.replace(tail, `<g class="dog-tail">${tail}</g>`)}</div>`; // onclick: a PC cursor target; the pet itself is touchReward's
}
let _petN = 0, _petAt = 0;
function petCampDog(dog, x, y){
  if(!x && !y){ const r = dog.getBoundingClientRect(); x = r.left + r.width/2; y = r.top + r.height/3; } // a key or pad press
  const now = performance.now(); _petN = now - _petAt < 2500 ? Math.min(_petN + 1, 6) : 1; _petAt = now;
  touchWiggle(dog, [{rotate:'0deg', translate:'0 0'},{rotate:'-6deg', translate:'0 -5px'},{rotate:'5deg', translate:'0 0'},{rotate:'-3deg', translate:'0 -2px'},{rotate:'0deg', translate:'0 0'}], 520);
  touchSprinkle(x, y - 12, ['#ff7a8a','#ffb3bd','#ff5470'], 2 + _petN, 26 + _petN*4, 'heart');
  dog.style.setProperty('--wag', Math.max(0.12, 0.6 - _petN*0.08).toFixed(2) + 's'); dog.classList.add('petted');
  clearTimeout(dog._calm); dog._calm = setTimeout(()=>{ dog.classList.remove('petted'); dog.style.removeProperty('--wag'); _petN = 0; }, 3000);
  try{ playTone(_petN >= 3 ? 'barkHappy' : 'bark'); }catch(e){}
  if(_petN === 1 && S && S.klass && S.klass.pet) teleLog('pet_dog', {floor:(S.floorIdx||0)+1});
}
function classPropHTML(){
  const id = S && S.klass && S.klass.id, svg = id && CLASS_PROP_SVG[id];
  return svg ? `<span class="class-prop cp-${id}" title="${S.klass.pet ? 'Pointer' : S.klass.name}" aria-hidden="true">${svg}</span>` : '';
}
// Two layers by page order: the back item before the portrait (drawn behind it), the rest after (in front).
function heroGearHTML(part){
  if(!S) return '';
  const CAP = {back:.75, ground:.5, float:.6, head:.5};
  const g = heroGear(), img = (d, cls)=> `<img class="hg ${cls}${LOOT_FLIP.has(d.name)?' hg-flip':''}${(LOOT_GEAR_TWEAK[d.name]||{}).flat?' hg-flat':''}${(LOOT_GEAR_TWEAK[d.name]||{}).board?' hg-board':''}" src="${LOOT_ART[d.name]}" alt="" title="${d.name}" style="height:${Math.round(Math.min((LOOT_GEAR_SIZE[d.name]||.3) * (LOOT_SLOT[d.name]==='float' ? 1.3 : 1), CAP[LOOT_SLOT[d.name]]||.5)*((LOOT_GEAR_TWEAK[d.name]||{}).size||1)*100)}%;${(LOOT_GEAR_TWEAK[d.name]||{}).out ? `--hg-out:${LOOT_GEAR_TWEAK[d.name].out};` : ''}${(LOOT_GEAR_TWEAK[d.name]||{}).rot!=null ? `transform:rotate(${LOOT_GEAR_TWEAK[d.name].rot}deg);` : ''}">`;
  if(part==='back') return g.back ? `<span class="hero-gear hg-behind" aria-hidden="true">${(LOOT_HILT_UP[g.back.name]!=null ? img(g.back,'hg-back hg-hilt').replace('style="', `style="transform:rotate(${LOOT_HILT_UP[g.back.name]}deg);`) : img(g.back,'hg-back')).replace(/height:(\d+)%/, (m,h)=>`height:${Math.min(98, Math.round(h*1.35))}%`)}</span>` : ''; // bigger and more central, so it still peeks out (Jeremy)
  if(!g.ground.length && !g.float && !g.head) return '';
  return `<span class="hero-gear${(S.klass && CLASS_PROP_SVG[S.klass.id]) ? ' has-prop' : ''}" aria-hidden="true">${g.ground[0]?img(g.ground[0],'hg-ground hg-gl'):''}${g.ground[1]?img(g.ground[1],'hg-ground hg-gr'):''}${g.float?img(g.float,'hg-float'):''}${g.head?img(g.head,'hg-head'):''}</span>`;
}
// The defeat scene's winner wears the hero's best piece (e.carry, set only while defeatSceneHTML draws the room; foes
// don't carry loot in fights since Nov 18), drawn like the hero's gear but mirrored, since foes face left: back items over its right shoulder, the floating item
// and ground items on the side toward the hero.
function enemyCarryBoxVars(e, flipped){
  const b = MONSTER_ART_BOX[e.name] || [.1,.1,.9,1];
  const x0 = flipped ? 1-b[2] : b[0], x1 = flipped ? 1-b[0] : b[2];
  return `--bx0:${x0.toFixed(3)};--bx1:${x1.toFixed(3)};--by0:${b[1].toFixed(3)};--by1:${b[3].toFixed(3)};`;
}
function enemyCarryHTML(e, part){
  const name = e && e.carry; if(!name || !LOOT_ART[name]) return '';
  const slot = LOOT_SLOT[name] || 'float', t = LOOT_GEAR_TWEAK[name] || {};
  if((part==='back') !== (slot==='back')) return '';
  const CAP = {back:.75, ground:.5, float:.6, head:.5};
  let h = Math.min((LOOT_GEAR_SIZE[name]||.3) * (slot==='float' ? 1.3 : 1), CAP[slot]||.5) * (t.size||1) * 100;
  if(slot==='back') h = Math.min(98, h*1.35);
  const flip = !LOOT_FLIP.has(name); // mirrored relative to the hero (foes face left)
  const cls = slot==='back' ? 'ec-back' : slot==='ground' ? (t.board ? 'ec-ground ec-board' : t.flat ? 'ec-ground ec-flat' : 'ec-ground') : slot==='head' ? 'ec-head' : 'ec-float';
  // sized like the hero's gear (the hero picture's height), so a big boss doesn't get a giant sword: divide by --sz
  return `<span class="hero-gear enemy-carry" aria-hidden="true"><img class="hg ${cls}${flip?' hg-flip':''}" src="${LOOT_ART[name]}" alt="" style="height:calc(${Math.round(h)}% / var(--sz,1));"></span>`;
}
function victoryTrophies(){
  const order = {magic:0, gilded:1, alloy:2, origin:3};
  const all = [...(S.tray||[]).map(c=>c && c.die), ...(S.backPocket||[])].filter(d=> d && LOOT_ART[d.name] && d.cat!=='attack' && d.cat!=='maneuver');
  const seen = new Set(), out = [];
  all.sort((a,b)=>(order[a.cat]??9) - (order[b.cat]??9)).forEach(d=>{ if(!seen.has(d.name)){ seen.add(d.name); out.push(d); } });
  return out.slice(0, 6);
}
function victoryStageHTML(){
  const d = runCardData('victory'), g = heroGear(), worn = new Set([g.back, g.float, ...g.ground].filter(Boolean).map(x=>x.name));
  const tr = victoryTrophies().filter(x=> !worn.has(x.name)); // what the hero wears is not repeated as a trophy
  return `<div class="vic-stage" style="--rc-class:${d.color}">
    <div class="vic-rays" aria-hidden="true"></div>
    ${d.portrait ? `<div class="vic-hero-wrap">${heroGearHTML('back')}<img class="vic-hero" src="${d.portrait}" alt="">${heroGearHTML()}${classPropHTML()}</div>` : ''}
    <div class="vic-plinth"><span>${(d.name || d.who).replace(/</g,'&lt;')} &middot; Depth ${d.depth}</span></div>
    <div class="vic-outcome">${d.outcome}</div>
    ${tr.length ? (()=>{ const t = (x,i)=>`<img class="vic-trophy t-${x.cat}" style="--i:${i}" src="${LOOT_ART[x.name]}" alt="${x.name}" title="${x.name}">`;
      return `<div class="vic-trophies vt-left">${tr.map((x,i)=> i%2 ? '' : t(x,i)).join('')}</div><div class="vic-trophies vt-right">${tr.map((x,i)=> i%2 ? t(x,i) : '').join('')}</div>`; })() : ''}
  </div>`;
}
function endScreenHTML(o){
  const news = [], goal = o.outcome==='defeat' ? '' : winGoalHTML(o.outcome);
  if(o.seal) news.push(S.depthResult && S.depthResult.newClassBest ? 'New best depth' : 'Depth seal');
  if(o.relic) news.push('Origin relic');
  const na = (S.newAchievements||[]).length; if(na) news.push(`${na} achievement${na>1?'s':''}`);
  (S.newClasses||[]).forEach(id=>{ const k = CLASSES.find(c=>c.id===id); if(k) news.unshift('New class: '+k.name); });
  const nb = (S.newBoonDice||[]).filter((n,i,a)=>a.indexOf(n)===i).length; if(nb) news.push(`${nb} Starting Boon${nb>1?'s':''}`);
  if(S.renownGain && S.renownGain.ranksUp.length) news.unshift('Rank up: '+S.renownGain.ranksUp[S.renownGain.ranksUp.length-1]); else if(S.renownGain && S.renownGain.gain) news.unshift('+'+S.renownGain.gain+' renown');
  news.push('Run Summary');
  // a defeat scene (Nov 15) sits under the title on a phone and atop the details column in PC mode (CSS shows one)
  return `<div class="panel end-screen${o.stage?' has-stage':''}${o.scene?' has-scene':''}${goal?' has-goal':''}"><h2>${o.title}</h2>${o.scene ? o.scene.replace('defeat-scene ','defeat-scene ds-phone ') : ''}${o.stage || `<p class="end-lede">${o.lede}</p>`}
    <div class="end-swap">
      <div class="end-main">${runCardHTML(o.outcome)}${o.note||''}${goal}</div>
      <div class="end-details" hidden>${o.scene ? o.scene.replace('defeat-scene ','defeat-scene ds-pc ') : ''}${renownHTML(typeof pcMode==='function' && pcMode())}${o.seal}${o.relic}${newClassesHTML()}${newAchievementsHTML(S.newAchievements)}${newBoonsHTML()}${summaryStatsHTML()}
        ${BUILD.release ? '' : '<button class="btn-export end-send-btn" onclick="openExportDataModal()">Send Play Data</button>'}</div>
    </div>
    <div class="end-actions">${BUILD.playables ? '' : `<button id="save-run-card-btn">${rcCanShare() ? 'Share Card' : 'Save Card'}</button>`}<button id="end-menu-btn" class="end-menu-btn" onclick="backToTitle()" title="Back to the title screen">Menu</button><button class="primary" onclick="playAgain('1')" title="Straight to the character screen">${o.again}</button></div>
    <button id="end-details-btn" class="end-details-btn"><span class="end-details-word">Details</span><small>${(news.length > 4 ? [...news.slice(0, 3), `+${news.length - 3} more`] : news).join(' &middot; ')}</small></button>
    ${shareDataAskHTML()}
  </div>`;
}
function wireEndDetails(countUp){ // countUp: the Run Summary numbers count up (victory only, as before)
  const b = document.getElementById('end-details-btn'); if(!b) return;
  const main = document.querySelector('.end-main'), det = document.querySelector('.end-details');
  let animated = false;
  // PC layout (Nov 14): there is room for both, so the Details sit beside the run card and the button goes away
  if(pcMode()){ det.hidden = false; b.hidden = true; if(countUp && !animated){ animated = true; setTimeout(animateSummary, 500); } return; }
  b.onclick = ()=>{
    const open = det.hidden;
    // the details take the card's place and may use whatever room is left on screen, never growing the page
    if(open){ const kids = [...b.parentNode.children], bottom = Math.max(...kids.map(k=>k.getBoundingClientRect().bottom));
      const z = det.currentCSSZoom || 1; // PC layout: the card is zoomed, screen px / z = its own px
      det.style.maxHeight = Math.max(main.offsetHeight, Math.floor((window.innerHeight - bottom - 22)/z + main.offsetHeight)) + 'px'; }
    det.hidden = !open; main.hidden = open;
    b.classList.toggle('open', open);
    b.querySelector('.end-details-word').textContent = open ? 'Back to run card' : 'Details';
    if(open){ det.scrollTop = 0; if(countUp && !animated){ animated = true; animateSummary(); } }
  };
}

// Victory-only reveal: the first win with an Origin earns its signature relic.
function originRelicEarnedHTML(){
  if(!S.newOriginRelic) return '';
  const r = relicById(S.newOriginRelic), o = ORIGINS.find(x=>x.id===r.origin);
  return `<div class="key-card origin-relic-earned">
    <div class="ore-kicker">Origin Relic Earned!</div>
    <div class="ore-body">${relicBadgeHTML(r, 'relic-badge-lg')}<div style="text-align:left;"><div class="relic-name">${r.name}</div><div class="relic-desc">${r.desc}</div></div></div>
    <div class="hint" style="margin:6px 0 0;">Every future ${o.name} run now starts with it.</div>
  </div>`;
}

// Guild Rank (Nov 23): renown gained this run, the bar toward the next rank, and any rank-up with its gift.
function rankBadgeHTML(k){ return `<span class="rank-sym" aria-hidden="true">${k+1}</span>`; } // the rank's number (the fonts lack the number-system letters)
function renownHTML(compact){
  const g = S.renownGain; if(!g) return '';
  const k = rankIndexFor(g.after), r = RANKS[k], nx = RANKS[k+1];
  const lo = r.at, hi = nx ? nx.at : r.at, pct = nx ? Math.max(0, Math.min(100, (g.after-lo)/(hi-lo)*100)) : 100;
  const pctBefore = nx ? Math.max(0, Math.min(100, (Math.max(lo, g.before)-lo)/(hi-lo)*100)) : 100;
  const ups = g.ranksUp.map(n=>{ const rr = RANKS.find(x=>x.name===n); return `<div class="rank-up">${rankBadgeHTML(RANKS.indexOf(rr))}<div><b>Rank up: ${rr.name}!</b><span>${rr.text||''}</span></div></div>`; }).join('');
  if(compact) return `<div class="renown-box renown-compact">${rankBadgeHTML(k)}<div class="rc-col"><div class="renown-head"><b>${g.ranksUp.length ? 'Rank up: ' : ''}${r.name}</b><span class="renown-gain">+${g.gain} renown</span></div><div class="renown-bar" style="--p0:${pctBefore.toFixed(1)}%;--p1:${pct.toFixed(1)}%"><i></i></div></div></div>`;
  return `<div class="renown-box"><div class="renown-head">${rankBadgeHTML(k)}<b>${r.name}</b><span class="renown-gain">+${g.gain} renown</span></div>
    <div class="renown-bar" style="--p0:${pctBefore.toFixed(1)}%;--p1:${pct.toFixed(1)}%"><i></i></div>
    <div class="renown-next">${nx ? `${hi - g.after} to ${nx.name}: ${nx.text}` : 'Highest rank reached.'}</div>${S.screen==='victory' ? `<div class="renown-next renown-climb">Next challenge: Depth ${depthLabel(currentDepth())+1} earns &times;${(1 + RENOWN.depthMul*(depthLabel(currentDepth())+1)).toFixed(2)} renown.</div>` : ''}${ups}</div>`;
}
// A rank-up is an event: a chime and a sparkle burst on the renown box, once per run (Nov 23)
// Nov 27 (Jeremy: "rank-ups and class unlocks as moments"): before the end screen settles, each one gets its own card over
// it: a rank-up is a guild certificate with the rank's seal stamped on; a new class slides its signature object onto a
// card. One after another, a tap (or a few seconds) moves on. Off for webdriver unless localStorage dungeonScrambleMomentTest.
function endMoments(){
  if(!S || S._momentsDone) return; S._momentsDone = true;
  try{ if(navigator.webdriver && !localStorage.getItem('dungeonScrambleMomentTest')) return; }catch(e){}
  const q = [];
  const g = S.renownGain;
  if(g && g.ranksUp && g.ranksUp.length){ const name = g.ranksUp[g.ranksUp.length-1], k = RANKS.findIndex(r=>r.name===name), r = RANKS[k];
    q.push(`<div class="mo-card mo-rank"><div class="mo-kicker">The Guild of Adventurers</div><div class="mo-title">Rank up</div>
      <div class="mo-name">${name}</div><div class="mo-seal" aria-hidden="true"><span>${k+1}</span></div>
      ${r && r.text ? `<div class="mo-text">${r.text}</div>` : ''}${g.ranksUp.length>1 ? `<div class="mo-sub">${g.ranksUp.length} ranks this run</div>` : ''}</div>`); }
  (S.newClasses||[]).forEach(id=>{ const c = CLASSES.find(x=>x.id===id); if(!c) return;
    q.push(`<div class="mo-card mo-class" style="--class-color:${c.color}"><div class="mo-kicker">New class unlocked</div>
      <div class="mo-prop" aria-hidden="true">${CLASS_PROP_SVG[id]||''}</div><div class="mo-name">${c.name}</div>
      <div class="mo-text">${c.ability}</div><div class="mo-sub">Pick it on the character screen.</div></div>`); });
  // Dec 23 (Jeremy picked C of three mockups): the relic a first win with an origin earns, the one big reward that only
  // showed behind Details. After the rank-up, so the last card is what the next run starts with.
  const rel = S.newOriginRelic && relicById(S.newOriginRelic), ro = rel && ORIGINS.find(x=>x.id===rel.origin);
  if(rel && ro) q.push(`<div class="mo-card mo-class mo-relic" style="--class-color:#ffc83a"><div class="mo-kicker">${ro.name} relic earned</div>
      ${relicBadgeHTML(rel).replace(/rg-/g, 'rgmo-') /* its own gradient: the same gem in the hidden Details would lend it none */}<div class="mo-name">${rel.name}</div><div class="mo-text">${rel.desc}</div>
      <div class="mo-sub">Every future ${ro.name} run starts with it, except the Daily.</div></div>`);
  if(!q.length) return;
  const next = ()=>{
    document.querySelectorAll('.moment-overlay').forEach(n=>n.remove());
    const html = q.shift(); if(!html) return;
    const ov = el(`<div class="moment-overlay" role="dialog" aria-live="polite">${html}<div class="mo-tap">Tap to continue</div></div>`);
    document.body.appendChild(ov);
    try{ playTone(html.includes('mo-rank') ? 'floorUp' : 'relicProc'); }catch(e){}
    if(html.includes('mo-rank') && !PREFS.reducedMotion) setTimeout(()=>{ try{ playTone('woodKnock'); vibrate(30); }catch(e){} }, 520); // the seal lands
    let done = false; const go = ()=>{ if(done) return; done = true; ov.classList.add('mo-out'); setTimeout(next, 220); };
    ov.onclick = go; setTimeout(go, 5200);
  };
  setTimeout(next, 900);
}
function rankUpFx(){
  endMoments();
  if(!S || !S.renownGain || !S.renownGain.ranksUp.length || S._rankFxDone) return; S._rankFxDone = true;
  setTimeout(()=>{ try{ if(typeof playTone==='function') playTone('floorUp');
    if(typeof spawnParticleBurstAtEl==='function' && document.querySelector('.renown-box:not([hidden])')) spawnParticleBurstAtEl('.renown-box', ['#ffd76a','#9affa0','#fff5d6']); }catch(e){} }, 1100);
}
// Base Camp names the rank's gifts this run (Nov 24), so permanent progress is felt at the start of every run
function rankGiftLine(){
  if(!S || (S.klass && S.klass.debug)) return '';
  const g = []; if(hasRankGift('reroll')) g.push('1 Reroll'); if(hasRankGift('swap')) g.push('1 Swap');
  const hp = (hasRankGift('hp3')?3:0) + (hasRankGift('hp3b')?3:0); if(hp) g.push(`+${hp} max health`);
  if(hasRankGift('atk2')) g.push('an Attack II'); if(hasRankGift('man2')) g.push('a Maneuver II');
  if(!g.length) return '';
  const k = rankNow(); return `${rankBadgeHTML(k)} <b>${RANKS[k].name}</b> rank gifts: ${g.join(', ')}.`;
}
function rankLadderHTML(){
  const k = rankNow(), have = META.renown||0;
  return `<div class="rank-ladder"><p class="hint" style="margin:0 0 8px;">Every run earns renown, win or lose: foes and bosses beaten, floors reached, a win, all multiplied by your Depth. Each rank adds a gift to every future run, except the Daily Dungeon.</p>`
    + RANKS.map((r,i)=>`<div class="rank-row ${i<=k?'got':''} ${i===k?'now':''}">${rankBadgeHTML(i)}<div><b>${r.name}</b> <small>${r.at} renown</small><span>${r.text||'Where every adventurer starts.'}</span></div></div>`).join('')
    + `<p class="hint" style="margin:8px 0 0;">You have ${have} renown.</p></div>`;
}
function summaryStatsHTML(){
  const st = S.stats;
  return `
    ${runHighlightsHTML()}
    <div class="key-card" style="text-align:left;">
      <div class="camp-section-title" style="font-weight:800; text-align:center; margin-bottom:8px;">Run Summary</div>
      <div class="sum-grid">
        ${[['Floor reached', S.floorIdx+1, '/3'], ['Turns taken', st.turnsTaken], ['Damage dealt', Math.round(st.damageDealt)], ['Foes defeated', st.encountersDefeated],
           ['Clever plays', st.clever||0], ['Damage blocked', st.damageBlocked||0], ['Overkills', st.overkills], ['Loot dice', st.lootCollected]]
          .map(([k,v,suf])=>`<div class="sum-chip sum-tile"><b><span class="sum-count" data-to="${v}">${v}</span>${suf||''}</b><small>${k}</small></div>`).join('')}
      </div>
      ${(S.relics||[]).length ? `<div class="sum-relics">${S.relics.map(id=>relicBadgeHTML(relicById(id),'rc-gem')).join('')}</div>` : ''}
    </div>`;
}

// Run-end consent ask for automatic play data (Oct 15), on the win and defeat end screens until the player answers;
// only when uploads are set up. Oct 28 (Jeremy): one line, the full explanation behind the info dot.
function shareDataAskHTML(){
  if(!PLAYDATA_URL || shareDataPref()) return '';
  return `<div class="share-ask share-ask-line" id="share-ask">
      <span>The Guild asks: may we keep a record of your runs, to balance the dungeon? ${infoDot('Sends how this run and your future runs go (rooms, dice, what beat you), with a random id for this device, its screen size and any error messages. No names or personal info. You can turn it off in Settings.')}</span>
      <button class="primary sa-seal" onclick="shareDataAnswer(true)">Yes</button><button class="sa-seal sa-no" onclick="shareDataAnswer(false)">No</button>
    </div>`; // Nov 27 (Jeremy picked A): a pinned guild note with wax-seal answers (styles: "End screen: ledger and guild note")
}
// Nov 9 (Jeremy): the same question once mid-run, after the first loot pick, so players who quit before a run ends can
// still be counted (the end-of-run ask only ever reached players who finished a run). Yes covers this run (sent live,
// see sendLiveRun) and future ones; No is final, as at the end of a run. Asked at most once per run while unanswered.
function maybeShareAskMidRun(){
  try{
    if(!PLAYDATA_URL || shareDataPref() || !S || !S.tele || S.tele.shareAsked) return;
    if(BUILD.portal) return; // Dec 31 (Jeremy): portal players are asked only on the end screen (players there leave at pauses)
    if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleShareAskTest')) return;
    if(S.screen!=='game' && S.screen!=='camp' && S.screen!=='shrine') return;
    if((S.tele.events||[]).filter(e=>e.e==='room_win' && e.type!=='Camp' && e.type!=='Shrine').length < 2) return; // Dec 7 (play-data read): ask once fight 2 is won, not after the guided fight (5 of 13 newcomers left within seconds of the question there)
    if(S.pendingLootDie || S.lootChoice || S.forkChoice || S.transitioning || document.querySelector('.modal-overlay, #floor-card, .coach-overlay, #symbol-intro')){ /* wait for any other pop-up. Dec 2 (study A): the closed door of the next room is a calm moment, so the question no longer waits for it to open (it used to land 4-6 s into fight 2, where 3 of 4 early leavers' records end) */ clearTimeout(maybeShareAskMidRun._t); maybeShareAskMidRun._t = setTimeout(maybeShareAskMidRun, 800); return; }
    S.tele.shareAsked = true;
    const overlay = el(`<div class="modal-overlay share-ask-modal"><div class="modal guild-note" style="text-align:center; max-width:320px;">
        <h2 style="margin-top:0;">The Guild asks</h2>
        <p style="text-align:left;">May we keep a record of your runs (rooms, dice, what beat you), to balance the dungeon? A random id for this device, its screen size and any error messages are sent; no names or personal info. You can turn it off in Settings.</p>
        <div class="small-btn-row" style="justify-content:center;"><button class="primary" id="share-mid-yes">Yes</button><button id="share-mid-no">No</button></div>
      </div></div>`);
    openUniqueOverlay('shareask', overlay);
    const answer = on=>{ teleLog('share_ask', {at:'midrun', on}); setShareData(on, null); closeModal(overlay, ()=>{ if(on) sendLiveRun('consent'); if(typeof saveGame==='function') saveGame(); }); };
    overlay.querySelector('#share-mid-yes').onclick = ()=>answer(true);
    overlay.querySelector('#share-mid-no').onclick = ()=>answer(false);
  }catch(e){}
}
function shareDataAnswer(on){
  const last = getTelemetryRuns().slice(-1)[0]; // the run that just ended (the question only shows on its end screen)
  setShareData(on, on && last ? last.runId : null);
  const box = document.getElementById('share-ask');
  if(box) box.innerHTML = `<p class="hint" style="margin:0;">${on ? 'Thanks! This run and your future runs will be sent automatically.' : 'No problem. Nothing will be sent.'}</p>`;
}

// Settings -> Export Play Data: nothing is uploaded; this just packages the
// on-device telemetry (see buildPlayDataExport(), logic.js) as a file to
// download, or as text to copy when downloads are blocked (e.g. inside an
// embedded page).
// Records -> Backup (Oct 21, release prep): copy a code holding this device's progress, or paste one to restore it.
function backupPanelHTML(){
  return `<div class="backup-panel" style="text-align:center;">
      <p class="hint" style="text-align:left;">Your unlocks, dice, Codex, records and any saved run live only on this device. Copy this code somewhere safe (a note or an email to yourself), then paste it here on a new phone or after reinstalling.</p>
      <textarea id="backup-code" class="paper-input" readonly style="width:100%; height:64px; font-size:10px; box-sizing:border-box;"></textarea>
      <div class="small-btn-row" style="justify-content:center;"><button class="btn-backup" id="backup-copy-btn">Copy Code</button></div>
      <p class="hint" style="text-align:left; margin-bottom:4px;">Restore: paste a code. This replaces the progress on this device.</p>
      <textarea id="restore-code" class="paper-input" style="width:100%; height:48px; font-size:10px; box-sizing:border-box;" placeholder="Paste a backup code"></textarea>
      <div class="small-btn-row" style="justify-content:center;"><button id="restore-btn" class="danger-outline">Restore</button></div>
      <p class="hint" id="backup-status" style="min-height:1.2em;"></p>
      <p class="hint" style="text-align:left; margin-top:4px;">Play data id for this device: <strong>${getTelePlayerId()}</strong> (quote it to ask for your shared play data to be deleted).</p>
    </div>`;
}
function wireBackupPanel(root){
  let code = '';
  try{ code = exportProgressCode(); }catch(e){}
  const status = root.querySelector('#backup-status');
  const ta = root.querySelector('#backup-code'); ta.value = code;
  root.querySelector('#backup-copy-btn').onclick = ()=>{
    ta.focus(); ta.select();
    const done = ()=>{ status.textContent = 'Copied.'; };
    try{ navigator.clipboard.writeText(code).then(done, ()=>{ document.execCommand('copy'); done(); }); }
    catch(e){ try{ document.execCommand('copy'); done(); }catch(e2){ status.textContent = 'Select the code and copy it.'; } }
  };
  root.querySelector('#restore-btn').onclick = ()=>{
    try{
      const n = importProgressCode(root.querySelector('#restore-code').value); SAVES_CLOSED = true;
      status.textContent = `Restored (${n} items). Reloading...`;
      setTimeout(()=>location.reload(), 700);
    }catch(e){ status.textContent = e.message || 'That code did not work.'; }
  };
}
function openExportDataModal(){
  const data = buildPlayDataExport();
  let json = JSON.stringify(data, null, 1);
  const runCount = data.runs.length + (data.inProgress ? 1 : 0);
  const overlay = el(`<div class="modal-overlay"><div class="modal" style="text-align:center; max-width:340px;">
      <button class="modal-x-btn" id="export-x-btn" title="Close">✕</button>
      <h2 style="margin-top:0;">Export Play Data</h2>
      <p class="hint" style="text-align:left;">Helps balance the game. This makes a small file of how your runs went (rooms, loot picks, what beat you). It has no personal info, and <strong>nothing is sent anywhere</strong> unless you choose to share the file.</p>
      <p class="hint">${runCount} run${runCount===1?'':'s'} recorded &middot; ${(json.length/1024).toFixed(0)} KB</p>
      <textarea id="export-note" class="paper-input" maxlength="1500" placeholder="Anything to tell the developer? (too hard, confusing, bug, favorite moment...)" style="width:100%; height:64px; font-size:13px; box-sizing:border-box; margin-bottom:8px;"></textarea>
      <div class="small-btn-row" style="justify-content:center; flex-direction:column;">
        <button class="primary" id="export-download-btn">Download File</button>
        <button id="export-copy-btn" class="btn-export">Copy to Clipboard</button>
        <button id="export-close-btn">Close</button>
      </div>
      <p class="hint" id="export-status" style="min-height:1.2em;"></p>
      <textarea id="export-text" class="paper-input" readonly style="display:none; width:100%; height:110px; font-size:10px;"></textarea>
    </div></div>`);
  overlay.classList.add('menu-overlay'); openModal(overlay);
  const close = ()=> closeModal(overlay);
  overlay.querySelector('#export-x-btn').onclick = close;
  overlay.querySelector('#export-close-btn').onclick = close;
  overlay.onclick = (ev)=>{ if(ev.target===overlay) close(); };
  const status = overlay.querySelector('#export-status');
  const ta = overlay.querySelector('#export-text');
  const noteEl = overlay.querySelector('#export-note');
  const refreshJson = ()=>{ data.testerNote = noteEl.value.trim(); json = JSON.stringify(data, null, 1); };
  const showText = (msg)=>{ refreshJson(); ta.style.display='block'; ta.value = json; ta.focus(); ta.select(); status.textContent = msg; };
  overlay.querySelector('#export-download-btn').onclick = ()=>{
    try{
      refreshJson();
      const blob = new Blob([json], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `dungeon-scramble-playdata-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
      // Embedded viewers (e.g. a hosted preview page) silently swallow downloads, so
      // never claim success -- always offer the text for copying alongside.
      showText('If a file didn\'t appear, copy the text below instead.');
    } catch(e){ showText('Downloads are blocked here. Copy the text below instead.'); }
  };
  overlay.querySelector('#export-copy-btn').onclick = ()=>{
    const fallback = ()=> showText('Copy the text below (Select All, then Copy).');
    refreshJson();
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(json).then(()=>{ status.textContent = 'Copied! Paste it into a message to the developer.'; }, fallback);
      } else fallback();
    } catch(e){ fallback(); }
  };
}

function renderVictory(){
  maybeAskRating('victory');
  if(!S.gameOverRecorded){
    S.gameOverRecorded = true;
    recordRunHistory('victory'); recordHero();
    S.newAchievements = recordMetaProgress('victory'); rankUpFx();
    clearSave();
    if(typeof musicSting==='function') musicSting('win'); else playTone('grandVictory'); // Oct 13: the run-win sting
    if(typeof spawnConfettiRain==='function') spawnConfettiRain();
    spawnLootRain();
  }
  app.innerHTML = endScreenHTML({ outcome:'victory', title:'Dungeon Conquered!', lede:'You defeated the Big Boss and cleared all three floors. Well fought, Adventurer.',
    stage:victoryStageHTML(), seal:depthSealHTML(), relic:originRelicEarnedHTML(), again:'Play Again' });
  // the trophies land one by one, each with a chime
  if(!PREFS.reducedMotion && typeof playTone==='function') document.querySelectorAll('.vic-trophy').forEach((t,i)=> setTimeout(()=>{ try{ playTone('glint', Math.min(4,i)); }catch(e){} }, 900 + i*160));
  wireRunCard('victory');
}
// Free demo build (BUILD.demo, `node build.js --demo`): the run ends after the Floor 2 boss (Floor 1 until Nov 8). It is recorded in Records and
// play data as 'demo' (not a win: no depth badge, achievements or origin relic), and the screen points to the full game.
// Store app, end of Floor 1 without the unlock (Oct 26): the run waits here (it is saved) until the player unlocks the
// full dungeon (the same run carries on into Floor 2), restores an earlier purchase, or ends the run here like the demo.
// Settings > Full Dungeon (Dec 9, Jeremy: test the purchase without finishing Floor 1; Dec 10: a player-facing card, the
// tester diagnostics (what Google answered, Check store) are gone; a failed Unlock asks Google again by itself). Store app only.
function openUnlockPanel(){
  const owned = ()=> hasFullGame();
  const body = ()=> `<div class="unlock-panel">
      <p class="up-lede"><strong>${owned() ? 'You have the full dungeon.' : 'Floors 1 and 2 are free.'}</strong></p>
      <p class="hint">${owned() ? 'Thank you for supporting Dungeon Scramble!' : 'The full dungeon adds Floor 3, the three Big Bosses, the Magic loot and its relics, and Depth. One purchase, no ads.'}</p>
      ${owned() ? '' : `<div class="small-btn-row up-row">
        <button class="primary" id="up-buy">Unlock${STORE.price() ? ` &middot; ${STORE.price()}` : ''}</button>
        <button class="btn-records" id="up-restore">Restore purchase</button>
      </div>`}
      <p class="hint" id="up-msg" style="min-height:1.2em;">${STORE.freeTest() && !owned() ? 'Test build: unlocking here is free.' : ''}</p></div>`;
  const o = openInfoModal('Full Dungeon', body());
  const wire = ()=>{ const b = o.querySelector('#info-modal-body'); if(!b) return;
    const msg = t=>{ const m = b.querySelector('#up-msg'); if(m) m.textContent = t; };
    const busy = on=> b.querySelectorAll('button').forEach(x=>x.disabled = on);
    const redraw = t=>{ b.innerHTML = body(); wire(); if(t) msg(t); };
    const buy = b.querySelector('#up-buy');
    if(buy) buy.onclick = ()=>{ const test = STORE.freeTest(); busy(true); msg('Opening '+storeName()+'...');
      STORE.buy().then(ok=>{ if(ok){ grantFullGame(test ? 'test' : 'purchase'); redraw(test ? 'Unlocked (free test unlock).' : ''); }
        else { redraw(STORE.offline ? storeName().replace(/^the /,'The ')+' isn\'t answering right now. Check your connection and try again in a minute.' : window.DSStore && window.DSStore.pending ? 'Your payment is pending; the full dungeon unlocks when '+storeOwner()+' confirms it.' : 'The purchase did not go through. Nothing was charged.'); } }); };
    const rs = b.querySelector('#up-restore');
    if(rs) rs.onclick = ()=>{ busy(true); msg('Checking for an earlier purchase...');
      STORE.restore().then(ok=>{ if(ok){ grantFullGame('restore'); redraw('Purchase restored.'); } else { busy(false); msg(STORE.native() || STORE.hasBilling() ? 'No earlier purchase was found on this '+storeAccount()+'.' : 'No store to restore from here.'); } }); };
  };
  wire();
}
function renderUnlock(){
  // Dec 20: a run saved at the old Floor 1 gate (before Floors 1-2 were free) just carries on into Floor 2
  if(S.floorIdx < FREE_FLOORS-1){ S._unlockFx = false; continueAfterUnlock(); render(); return; }
  if(!S._unlockFx){ S._unlockFx = true; teleLog('unlock_offer', {price: STORE.price(), store: STORE.native()}); /* Dec 10: unlock screens shown vs purchases (teleLog 'unlock') */ if(typeof musicSting==='function') musicSting('win'); else playTone('grandVictory'); if(typeof spawnConfettiRain==='function') spawnConfettiRain(); }
  const price = STORE.price(), test = STORE.freeTest();
  app.innerHTML = `<div class="panel end-screen unlock-screen"><h2>Floor 2 Cleared!</h2>
    <p class="end-lede">Unlock the full dungeon and this run keeps going: Floor 3, the Big Bosses, Magic loot and Depth. One purchase, no ads.</p>
    <div class="end-swap"><div class="end-main">${runCardHTML('demo')}${demoTeaserHTML()}</div></div>
    <div class="unlock-actions">
      <button class="primary unlock-buy" id="unlock-buy-btn">Unlock the full dungeon${price ? ` &middot; ${price}` : ''}</button>
      <div class="unlock-row"><button id="unlock-restore-btn" class="btn-records">Restore purchase</button><button id="unlock-later-btn">End run here</button></div>
      <p class="hint unlock-msg" id="unlock-msg">${test ? 'Test build: unlocking here is free and nothing is charged.' : ''}</p>
    </div></div>`;
  const msg = t=>{ const m = document.getElementById('unlock-msg'); if(m) m.textContent = t; };
  const busy = on=>document.querySelectorAll('.unlock-actions button').forEach(b=>b.disabled = on);
  document.getElementById('unlock-buy-btn').onclick = ()=>{ busy(true); msg('Opening the store...');
    STORE.buy().then(ok=>{ if(ok){ grantFullGame(test ? 'test' : 'purchase'); S._unlockFx = false; continueAfterUnlock(); render(); } else { busy(false); msg(STORE.offline ? storeName().replace(/^the /,'The ')+' isn\'t answering right now. Check your connection and try again in a minute.' : window.DSStore && window.DSStore.pending ? 'Your payment is pending. The full dungeon unlocks as soon as '+storeOwner()+' confirms it (or tap Restore purchase later).' : 'The purchase did not go through. Nothing was charged.'); } }); };
  document.getElementById('unlock-restore-btn').onclick = ()=>{ busy(true); msg('Checking for an earlier purchase...');
    STORE.restore().then(ok=>{ if(ok){ grantFullGame('restore'); S._unlockFx = false; continueAfterUnlock(); render(); } else { busy(false); msg(test ? 'Test build: there is no store to restore from yet.' : 'No earlier purchase was found on this account.'); } }); };
  document.getElementById('unlock-later-btn').onclick = ()=>{ S._unlockFx = false; S.screen = 'demoEnd'; render(); };
}
function renderDemoEnd(){
  if(!S.gameOverRecorded){
    S.gameOverRecorded = true;
    recordRunHistory('demo');
    S.newAchievements = recordMetaProgress('demo'); rankUpFx(); // Dec 1: a demo clear counts as a finished run (run count, lifetime totals, achievements, class unlocks); it used to award renown only
    clearSave();
    if(typeof musicSting==='function') musicSting('win'); else playTone('grandVictory');
    if(typeof spawnConfettiRain==='function') spawnConfettiRain();
  }
  app.innerHTML = endScreenHTML({ outcome:'demo', title:'Floor 2 Cleared!', lede: BUILD.app ? 'Your run ends here. You can unlock the full dungeon any time in Settings.' : 'That is the end of the free demo.',
    seal:'', relic:'', again:'Play Again', note:demoTeaserHTML() });
  wireRunCard('demo');
}
// Demo end teaser (Jeremy, Oct 22): a peek at the Gilded and Magic loot dice the full game holds (one Gilded, two Magic,
// picked from the showiest that have art). Loot dice stay in the demo build, so their art is available here.
const DEMO_TEASER_MAGIC = ['Greatesthammer','Dodecahedron of Future Pasts','Warp Crossbow','N-th Dimensional Printer',"Hospitaler's Merciful Guillotine",'Straw of the Last Lamia','Axiom of Choice','273.15 Kelvin Box'];
function demoTeaserHTML(){
  const pickFrom = (names, pool, n)=>pickN(names.map(nm=>pool.find(d=>d.name===nm)).filter(d=>d && LOOT_ART[d.name]), n);
  const dice = pickFrom(DEMO_TEASER_MAGIC, MAGIC, 3); // the free Floors 1-2 (demo and, since Dec 20, the store app) already show Gilded loot
  const buy = (BUILD.demo && playLinkOn()) ? `<a class="demo-buy-btn" href="${PLAY_URL}" target="_blank" rel="noopener" onclick="teleLog('store_link',{to:'play',from:'demoEnd'})">Get the full game on Google Play</a>` : ''; // Dec 10: the demo's way to buy
  if(!dice.length) return buy ? `<div class="demo-teaser">${buy}</div>` : '';
  return `<div class="demo-teaser">${buy}<div class="demo-teaser-cap">Floor 3 and the Big Bosses wait in the full game, with dice like these:</div>
    <div class="demo-teaser-row">${dice.map((d,i)=>`<div class="demo-teaser-die" title="${d.name}: ${d.faces.map(f=>LABEL[f.type]+(f.value!=null&&f.type!=='blank'?' '+f.value:'')).join(', ')}"><div class="demo-teaser-top"><img class="demo-teaser-art tier-${GILDED.includes(d)?'gilded':'magic'}" src="${LOOT_ART[d.name]}" alt="${d.name}"><div class="demo-teaser-faces">${d.faces.map(f=>`<span class="demo-face${f.type==='blank'?' blank':''}">${f.type==='blank'?'':iconSpan(f.type, f.value)}</span>`).join('')}</div></div><span class="demo-teaser-name tier-${GILDED.includes(d)?'gilded':'magic'}">${d.name}</span></div>`).join('')}</div></div>`;
}
// Defeat scene (Nov 15, Jeremy): the room the hero fell in, drawn by the fight's own renderEncounterCard, without bars,
// signs or chips; the hero lies on the floor with their gear scattered, and the foe that won wears their best piece
// (through the carried-loot drawing, e.carry). Nothing is drawn when the room can't be (no foe, a reload).
function defeatSceneHTML(cls){
  const e = S.encounter; if(!e || !(e.health>0) || !foPlayer || typeof renderEncounterCard!=='function') return '';
  const g = heroGear(), best = g.head || g.back || g.float || g.ground[0] || null;
  const was = e.carry; let card = '';
  try{ e.carry = best ? best.name : null; card = renderEncounterCard(e, 'faceoff'); }catch(err){ card = ''; } finally { e.carry = was; }
  if(!card) return '';
  const strewn = [g.back, g.float, ...g.ground].filter(d=> d && d!==best).slice(0, 4);
  const SPOTS = [[40,64,-100],[54,76,-20],[6,74,12],[64,70,70]]; // left %, top %, turn
  const loot = strewn.map((d,i)=>{ const [x,y,r] = SPOTS[i]; const h = Math.round(Math.min(.5,(LOOT_GEAR_SIZE[d.name]||.3))*100);
    return `<img class="ds-loot" src="${LOOT_ART[d.name]}" alt="" style="left:${x}%;top:${y}%;height:calc(${h}px * var(--dsz));transform:rotate(${r}deg)">`; }).join(''); // sized against the hero (about 100px tall), like worn gear
  return `<div class="defeat-scene ${cls||''}" aria-hidden="true"><div class="ds-room">${card}</div>${loot}<i class="ds-shade"></i></div>`;
}
// Dec 23 (Jeremy picked A of three mockups): a win or a demo clear names the next goal too, in the defeat screen's own line,
// just above Play Again. The nearest thing really left: a signature relic (origins you can pick), then the next Guild
// Rank, then a locked class; nothing when it's all done.
// Dec 23 (Jeremy picked A of three mockups): the demo's ending offers two ways to play on in the goal's place: today's
// Daily and the other origin. The Daily keeps its one scored try: once it's played, the button is a practice run.
const ORIGIN_PITCH = { dwarf:'Block, Boost and Pivot', gnome:'D.O.T., Leech and Sidestep', halfling:'Heal, H.O.T. and Nullify', pixie:'Swap, Leap and Freeze' }; // faces of each origin's die (check.js: demo)
function demoNextHTML(){
  const t = dailyToday(), done = !!dailyResult(t.key), open = ORIGINS.filter(o=> isOriginUnlocked(o.id)), at = open.findIndex(o=> o.id===S.origin.id);
  const o = open[(at+1) % open.length];
  return `<div class="demo-next"><button class="dn-daily" onclick="playAgain('daily')" title="${done ? 'Play today\'s dungeon again for practice' : 'Today\'s dungeon is the same for everyone: one try'}">${done ? `Practice Daily #${t.n}` : `Daily Dungeon #${t.n}`}<small>${done ? 'A new one tomorrow' : 'Same for everyone, one try'}</small></button>${
    o && o.id!==S.origin.id ? `<button class="dn-origin dn-${o.id}" onclick="playAgain('${o.id}')" title="Choose a class for your ${o.name}">Play as a ${o.name}<small>${ORIGIN_PITCH[o.id]}</small></button>` : ''}</div>`;
}
function winGoalHTML(outcome){
  if(outcome==='demo' && BUILD.demo) return demoNextHTML();
  const L = META.lifetime || {}, full = !BUILD.demo && (!BUILD.app || hasFullGame());
  let goal = '';
  if(full && outcome==='victory'){
    const o = ORIGINS.find(x=> isOriginUnlocked(x.id) && !((L.victoriesByOrigin||{})[x.id]>=1) && originRelicFor(x.id));
    if(o) goal = `Win as a ${o.name} to earn its relic, ${originRelicFor(o.id).name}.`;
  }
  if(!goal){ const nx = RANKS[rankNow()+1]; if(nx) goal = `${nx.at - (META.renown||0)} more renown for the ${nx.name} rank: ${nx.short}.`; }
  if(!goal && full){ const id = Object.keys(CLASS_UNLOCKS).find(k=> !isClassUnlocked(k)), k = id && CLASSES.find(c=>c.id===id); if(k) goal = CLASS_UNLOCKS[id].hint.replace('to unlock.', `to unlock the ${k.name}.`); }
  return goal ? `<div class="defeat-goal win-goal"><span class="dg-goal"><span class="dg-k">Next goal</span>${goal}</span></div>` : '';
}
// Nov 12 (polish roadmap E1): a loss is when players decide whether to go again, so name the nearest goal and how this
// run measured up. One line each, plain words; nothing when there's nothing honest to say.
function defeatGoalHTML(){
  const L = META.lifetime || {}, hist = getRunHistory(), prev = hist.slice(1); // [0] is this run (recordRunHistory ran first)
  let goal = '';
  if(BUILD.demo || (BUILD.app && !hasFullGame())){ // Dec 20: the store app's free part is Floors 1-2 too
    if(!prev.some(r=>r.outcome==='demo')) goal = BUILD.demo ? 'Beat the Floor 2 boss to clear the demo.' : 'Beat the Floor 2 boss to clear the free floors.';
  } else if(!(L.victories>=1)){
    goal = 'Your first win unlocks the Halfling, Depth and new relics.';
  } else if(!((L.victoriesByOrigin||{})[S.origin.id]>=1)){
    const r = typeof originRelicFor==='function' ? originRelicFor(S.origin.id) : null;
    if(r) goal = `Win as a ${S.origin.name} to earn its relic, ${r.name}.`;
  }
  const e = S.encounter, won = S.stats.encountersDefeated||0;
  const best = prev.reduce((m,r)=>Math.max(m, r.encountersDefeated||0), 0);
  let prog = '';
  if(e && (e.type==='Boss' || e.type==='Big Boss')) prog = `You reached the Floor ${S.floorIdx+1} boss${prev.length && won>best ? ': your furthest yet' : ''}.`;
  else if(prev.length && won>best && won>0) prog = `Furthest yet: ${won} foe${won>1?'s':''} beaten (best was ${best}).`;
  if(!goal && !prog) return '';
  // spans: it replaces the flavor lede (a <p>), so the screen never grows (360x722 is already full)
  return `<span class="defeat-goal">${goal ? `<span class="dg-goal"><span class="dg-k">Next goal</span>${goal}</span>` : ''}${prog ? `<span class="dg-prog">${prog}</span>` : ''}</span>`;
}
function renderGameOver(){
  if(!S.gameOverRecorded){
    S.gameOverRecorded = true;
    recordRunHistory('defeat');
    S.newAchievements = recordMetaProgress('defeat'); rankUpFx();
    clearSave();
    if(typeof musicSting==='function') musicSting('lose'); else playTone('defeat'); // Oct 13: the defeat sting
  }
  // Before the usual defeat screen, let the player pick one of their
  // current highest-tier dice (see highestTierTrayGroups() in logic.js) to
  // carry into their next run -- a small consolation for a dead run, and a
  // way for repeat attempts to compound a little rather than starting from
  // zero every single time.
  if(S.carryoverOptions && S.carryoverOptions.length && !S.carryoverChosenName){
    // Oct 28 (release review): the moment a player decides whether to go again gets the hero, what beat them and a clear choice
    const rd = runCardData('defeat');
    const dkScene = defeatSceneHTML('ds-keep');
    app.innerHTML = `<div class="panel end-screen defeat-keep"><h2>Defeated</h2>${dkScene}
      <div class="dk-hero">${rd.portrait && !dkScene ? `<img class="dk-portrait" src="${rd.portrait}" alt=""/>` : ''}<div class="dk-id"><div class="dk-name">${(rd.name || rd.who).replace(/</g,'&lt;')}</div><div class="dk-fell">${rd.outcome}</div><div class="dk-sub">${rd.stats.map(([k,v])=>`${v} ${k.toLowerCase()}`).join(' &middot; ')}</div></div></div>
      ${renownHTML(true)}
      <div class="dk-box"><div class="dk-title">Keep one die for your next run</div>
        <p class="dk-hint">${S.carryoverOptions.length>1 ? 'Tap one' : 'Tap it'} to keep it: it joins your tray at the start of your next run.</p>
        <div class="swap-list" id="carryover-list"></div></div>
      ${defeatKillerHTML()}
      </div>`;
    const list = document.getElementById('carryover-list');
    S.carryoverOptions.forEach(g=>{
      const countBadge = g.count>1 ? `<span class="swap-count-badge">${g.count}</span>` : '';
      const item = el(`<div class="swap-item">${lootPreviewTileHTML(g.die, 'carryover-'+g.die.name)}${countBadge}<div class="swap-item-label">${g.die.name}</div></div>`);
      item.onclick = ()=>{
        S.carryoverChosenName = g.die.name;
        saveCarryoverDie(g.die);
        logMsg('sys', `${g.die.name} will carry over to your next run.`);
        render();
      };
      list.appendChild(item);
    });
    return;
  }
  const carryNote = S.carryoverChosenName ? `<p class="hint">${S.carryoverChosenName} will join your tray at the start of your next run.</p>` : '';
  const goalNote = defeatGoalHTML();
  app.innerHTML = endScreenHTML({ outcome:'defeat', title:'Defeated', lede: goalNote || 'Your adventurer limps back to town. The dungeon will be waiting.',
    note:carryNote, seal:'', relic:'', again:'Try Again', scene: defeatSceneHTML() });
  wireRunCard('defeat');
}

// A short "New Achievement" callout block for the post-run screens (shown
// once, right after recordMetaProgress() returns any newly-unlocked
// entries). Plain inline HTML rather than a modal/toast -- the player is
// already looking at a dedicated end-of-run screen, so this just adds to
// it rather than interrupting with another popup.
// Dice that reached BOON_COPIES_NEEDED copies during this run and so can now be chosen as a Starting Boon.
function newBoonsHTML(){
  const names = (S.newBoonDice||[]).filter((n,i,a)=>a.indexOf(n)===i);
  if(!names.length) return '';
  const tiersOpen = unlockedBoonTiers();
  const rows = names.map(n=>{
    const tier = Object.keys(BOON_TIER_POOLS).find(t=>BOON_TIER_POOLS[t].some(d=>d.name===n));
    const open = !tier || tiersOpen.includes(tier);
    return `<div class="achv-unlock-row"><span class="achv-unlock-icon">${MARK_STAR}</span><div>
       <div class="achv-unlock-name">${n}</div>
       <div class="achv-unlock-desc">${open ? 'Now available as a Starting Boon on the setup screen.' : `Collected ${BOON_COPIES_NEEDED} times. It becomes a Starting Boon once the ${BOON_TIER_LABELS[tier]} tier unlocks.`}</div>
     </div></div>`; }).join('');
  return `<div class="achv-unlock-box">
      <div class="achv-unlock-title">Starting Boon${names.length>1?'s':''} unlocked!</div>
      ${rows}
    </div>`;
}
// Nov 25: a class whose goal this run reached (CLASS_UNLOCKS, logic.js)
function newClassesHTML(){
  const ks = (S.newClasses||[]).map(id=>CLASSES.find(c=>c.id===id)).filter(Boolean);
  if(!ks.length) return '';
  return `<div class="achv-unlock-box class-unlock-box"><div class="achv-unlock-title">New Class${ks.length>1?'es':''}!</div>${ks.map(k=>
    `<div class="achv-unlock-row"><span class="achv-unlock-icon class-unlock-dot" style="--class-color:${k.color}"></span><div><div class="achv-unlock-name">${k.name}</div><div class="achv-unlock-desc">${k.ability}</div></div></div>`).join('')}</div>`;
}
// Dec 31 (Jeremy: "Do 1245"): a medal earned mid-run drops in at the top for a moment (medalNow, logic.js). It lives on
// <body> in screen px and takes no taps, so it never covers a control for long. Off for checks unless asked.
function showMedalToast(a){
  try{
    if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleMedalTest')) return;
    const t = el(`<div class="medal-toast" role="status"><span class="medal-toast-coin">${MARK_STAR}</span><div class="medal-toast-text"><small>Medal earned</small><b>${a.name}</b><i>${a.desc}</i></div></div>`);
    const prev = document.querySelectorAll('.medal-toast').length; if(prev) t.style.top = `calc(env(safe-area-inset-top, 0px) + ${10 + prev*64}px)`;
    document.body.appendChild(t);
    if(typeof playTone==='function') playTone('glint');
    setTimeout(()=> t.classList.add('medal-toast-out'), 3200);
    setTimeout(()=> t.remove(), 3700);
  }catch(e){}
}
function newAchievementsHTML(newAchievements){
  if(!newAchievements || !newAchievements.length) return '';
  const rows = newAchievements.map(a=>
    `<div class="achv-unlock-row"><span class="achv-unlock-icon">${MARK_STAR}</span><div>
       <div class="achv-unlock-name">${a.name}</div>
       <div class="achv-unlock-desc">${a.desc}</div>
     </div></div>`).join('');
  return `<div class="achv-unlock-box">
      <div class="achv-unlock-title">New Achievement${newAchievements.length>1?'s':''}!</div>
      ${rows}
    </div>`;
}

// ---- Guided first fight (Oct 22): the speech bubble above the tray and the glowing ring on the next die / Go.
// Both are position:fixed overlays measured from the live layout, so the game card never moves or grows.
// Polled (cheap) so it follows full renders, fast path renders and banners without hooking each one.
/* ---- Scramble flick (Jeremy, Oct 24) ----
   The turn's dice sit in the cup until the player flicks the Scramble button or the tray (a quick drag in any direction),
   or shakes the phone. Dragging rattles the dice and pulls the tray along a little; a slow drag springs back. */
// Closed chest (Jeremy, Oct 24): until the roll a wooden lid covers the tray; the flick throws it off in the flick's
// direction, the lock pops and the dice tumble out.
// Domed lid (Jeremy picked A1, Oct 25): as wide as the chest, rising 26px above it so it covers the top corner brackets.
// Barrel lid (Nov 14, Jeremy): boards run left to right round the dome, each seam arching up (strongly near the top,
// flat at the front) and crowding toward the top; a soft highlight on the upper curve (lid-sheen).
const CHEST_LID_HTML = `<div class="chest-lid" id="chest-lid" title="Flick or double-tap to open (or shake your phone)"><svg class="lid-seams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#0c0705" stroke-opacity=".55" stroke-width="2"><path vector-effect="non-scaling-stroke" d="M0 15.01 Q50 -1.01 100 15.01"/><path vector-effect="non-scaling-stroke" d="M0 20.20 Q50 5.80 100 20.20"/><path vector-effect="non-scaling-stroke" d="M0 26.30 Q50 13.70 100 26.30"/><path vector-effect="non-scaling-stroke" d="M0 33.32 Q50 22.68 100 33.32"/><path vector-effect="non-scaling-stroke" d="M0 41.30 Q50 32.70 100 41.30"/><path vector-effect="non-scaling-stroke" d="M0 50.26 Q50 43.74 100 50.26"/><path vector-effect="non-scaling-stroke" d="M0 60.25 Q50 55.75 100 60.25"/><path vector-effect="non-scaling-stroke" d="M0 71.31 Q50 68.69 100 71.31"/><path vector-effect="non-scaling-stroke" d="M0 84.48 Q50 83.52 100 84.48"/></g></svg><i class="lid-sheen"></i><i class="strap s1"></i><i class="strap s2"></i><i class="rim"></i></div>`;
// Oct 31 (Jeremy): no class crest; instead a gag sticker on the lid, like a well-traveled crate. 4 rooms in 10 get one
// (Nov 14, Jeremy: much more common; was 1 in 10), picked per room (same sticker every turn of that room), never in the guided first fight.
const stkT = (x,y,size,fill,txt,len,font)=>`<text x="${x}" y="${y}" text-anchor="middle" style="font-family:${font==='d'?'var(--font-display)':'var(--font-ui)'};font-weight:${font==='d'?400:800}" font-size="${size}" fill="${fill}"${len?` textLength="${len}" lengthAdjust="spacingAndGlyphs"`:''}>${txt}</text>`;
const LID_STICKERS = [
  // FRAGILE, contents may bite
  `<svg viewBox="0 0 150 100"><rect x="4" y="6" width="142" height="88" rx="8" fill="#f3e3bf" stroke="#120b07" stroke-width="3"/>${stkT(75,40,22,'#7a1f14','FRAGILE',104,'d')}${stkT(75,62,14,'#3a2410','contents may bite',112)}<path d="M28 76h94" stroke="#7a1f14" stroke-width="3" stroke-dasharray="6 5"/></svg>`,
  // THIS SIDE TOWARD ENEMY
  `<svg viewBox="0 0 150 104"><rect x="4" y="4" width="142" height="96" rx="6" fill="#ffd75e" stroke="#120b07" stroke-width="3"/><path d="M75 14l17 18h-10v14h-14v-14h-10z" fill="#120b07"/>${stkT(75,66,15,'#120b07','THIS SIDE',96)}${stkT(75,86,15,'#120b07','TOWARD ENEMY',122)}</svg>`,
  // SHAKE WELL BEFORE USE
  `<svg viewBox="0 0 150 80"><rect x="4" y="4" width="142" height="72" rx="36" fill="#fff6e0" stroke="#120b07" stroke-width="3"/><rect x="10" y="10" width="130" height="60" rx="30" fill="none" stroke="#3d6fa3" stroke-width="2.5"/>${stkT(75,38,16,'#3d6fa3','SHAKE WELL',104)}${stkT(75,58,13,'#3a2410','before use',76)}</svg>`,
  // DO NOT FEED THE MINIONS
  `<svg viewBox="0 0 150 100"><rect x="4" y="4" width="142" height="92" rx="8" fill="#e9f2df" stroke="#120b07" stroke-width="3"/><rect x="58" y="12" width="34" height="34" rx="7" fill="#2a1d13" stroke="#120b07" stroke-width="3"/><ellipse cx="69" cy="28" rx="3" ry="4.5" fill="#ffcf4a"/><ellipse cx="81" cy="28" rx="3" ry="4.5" fill="#ffcf4a"/><path d="M52 50L98 8" stroke="#b02a1c" stroke-width="5" stroke-linecap="round"/>${stkT(75,68,14,'#2d5a2f','DO NOT FEED',100)}${stkT(75,86,14,'#2d5a2f','THE MINIONS',100)}</svg>`,
  // IF FOUND, RETURN TO DUNGEON (luggage tag)
  `<svg viewBox="0 0 160 84"><path d="M30 6h124v72H30L6 42z" fill="#d6b25a" stroke="#120b07" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="42" r="6" fill="#6b4220" stroke="#120b07" stroke-width="2.5"/>${stkT(94,36,13,'#3a2410','IF FOUND, RETURN TO',104)}${stkT(94,58,17,'#7a1f14','the Dungeon',96,'d')}</svg>`,
  // WARNING: CONTAINS PROBABILITY
  `<svg viewBox="0 0 150 96"><defs><pattern id="lid-hz" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="14" fill="#120b07"/></pattern></defs><rect x="4" y="4" width="142" height="88" rx="6" fill="#ffd75e" stroke="#120b07" stroke-width="3"/><rect x="4" y="4" width="142" height="14" fill="url(#lid-hz)"/><rect x="4" y="78" width="142" height="14" fill="url(#lid-hz)"/><rect x="4" y="4" width="142" height="88" rx="6" fill="none" stroke="#120b07" stroke-width="3"/>${stkT(75,42,14,'#120b07','WARNING:',74)}${stkT(75,63,13,'#120b07','CONTAINS PROBABILITY',126)}</svg>`,
];
function lidStickerFor(){
  if(!S || S.coachRun) return '';
  if(!S._stickerSalt) S._stickerSalt = 1 + Math.floor(Math.random()*1e9);
  let h = (S._stickerSalt ^ ((S.floorIdx+1)*2654435761) ^ ((S.routeStep+1)*40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  if(h % 100 >= 40) return '';
  const tilt = ((h >> 8) % 13) - 6;
  return `<div class="lid-sticker" style="--tilt:${tilt}deg" aria-hidden="true">${LID_STICKERS[(h >> 4) % LID_STICKERS.length]}</div>`;
}
function chestLidHTML(){
  const st = lidStickerFor();
  return st ? CHEST_LID_HTML.replace('<i class="rim"></i>', '<i class="rim"></i>'+st) : CHEST_LID_HTML;
}

function scrambleRoll(dx, dy){
  if(!S || !S.needRoll) return;
  const lid = document.getElementById('chest-lid');
  const r = lid && lid.getBoundingClientRect();
  if(!rollNow()) return;
  vibrate([16,30,22]);
  chestLockFxAt = performance.now(); // the padlock pops open with the lid
  // The lid takes off first and the redraw follows a frame later (Oct 25 speed check: a full redraw is ~0.6 s on a slow
  // phone, which held the lid still after the flick). The flight is transform/opacity only, so it keeps moving during the redraw.
  if(r && !PREFS.reducedMotion){
    let vx = dx||0, vy = dy==null ? -1 : dy; const n = Math.hypot(vx, vy) || 1; vx /= n; vy /= n;
    cubeRollDir = Math.abs(vx) > Math.abs(vy) ? [vx<0 ? -1 : 1, 0] : [0, vy>0 ? 1 : -1]; // the dice roll the way the lid flew
    const fly = document.createElement('div');
    fly.className = 'chest-lid lid-fly'; fly.innerHTML = lid.innerHTML;
    Object.assign(fly.style, { left:r.left+'px', top:r.top+'px', width:r.width+'px', height:r.height+'px' });
    document.body.appendChild(fly);
    lid.style.visibility = 'hidden';
    const far = 420 + r.height;
    fly.animate([
      { transform:'translate(0,0) rotate(0deg)', opacity:1 },
      { transform:`translate(${vx*far*0.25}px,${vy*far*0.25 - 18}px) rotate(${vx>=0?8:-8}deg)`, opacity:1, offset:.3 },
      { transform:`translate(${vx*far}px,${vy*far}px) rotate(${vx>=0?28:-28}deg)`, opacity:0 }
    ], { duration:480, easing:'cubic-bezier(.3,.6,.4,1)', fill:'forwards' }).onfinish = ()=> fly.remove();
    requestAnimationFrame(()=> setTimeout(()=>{ if(S && S.screen==='game') render(); }, 0));
  } else render();
}
// Dice roll (Nov 13, Jeremy picked option G of the roll mockups): each die tumbles as a small 3D cube, two or three
// quarter turns through its own real faces, rolling the way the lid was flicked (2 in 5 roll sideways to it), in a wave
// from the edge the flick came from, then lands a touch past its slot, rocks on the edge it rolled over and settles.
// The cube is two faces at a time (the one leaving and the one arriving), drawn with renderDie, so nothing new is
// stored; a Minion-covered die tumbles as its Minion. The cubes live in a layer inside #tray that morphHTML leaves alone
// (data-morph-keep); the real die is hidden while its cube rolls and does the settle itself. Reduced Motion and bots
// (unless localStorage dungeonScrambleRollTest) keep the old flip.
let cubeRollDir = null; // set by scrambleRoll from the flick; null = up
function cubeRollOn(){
  if(PREFS.reducedMotion) return false;
  try{ if(navigator.webdriver && !localStorage.getItem('dungeonScrambleRollTest')) return false; }catch(e){ return false; }
  return true;
}
function cubeRollFace(cell, idx, faceIdx){
  const keep = cell.faceIdx, js = S.justScrambled; cell.faceIdx = faceIdx; S.justScrambled = false;
  let html; try{ html = renderDie(cell, idx); } finally { cell.faceIdx = keep; S.justScrambled = js; }
  const t = document.createElement('template');
  t.innerHTML = html.replace(/\sdata-idx="\d+"/, '').replace(/\stitle="[^"]*"/, '').replace(/\sid="[^"]*"/g, '');
  return t.content.firstElementChild;
}
function startCubeRoll(){
  const tray = document.getElementById('tray'); if(!tray || !S || !S.tray) return 0;
  const gen = startCubeRoll.gen = (startCubeRoll.gen||0) + 1;
  const v = cubeRollDir || [0,-1]; cubeRollDir = null;
  tray.querySelectorAll(':scope > .roll-layer').forEach(n=> n.remove());
  const dice = [...tray.querySelectorAll(':scope > .die[data-idx]')]; if(!dice.length) return 0;
  const layer = document.createElement('div'); layer.className = 'roll-layer'; layer.setAttribute('data-morph-keep', ''); layer.setAttribute('aria-hidden', 'true');
  tray.appendChild(layer);
  const z = tray.currentCSSZoom || 1, tr = tray.getBoundingClientRect(), low = juiceLow();
  let settled = 0, live = 0, flat = 0; const clicks = { wood:0, lastWood:-1e9, n:0 }; // landing clicks (cubeLandClick)
  dice.forEach(el=>{
    const idx = parseInt(el.dataset.idx), cell = S.tray[idx]; if(!cell) return;
    const row = Math.floor(idx/4), col = idx%4;
    const fromEdge = v[1]<0 ? (3-row) : v[1]>0 ? row : v[0]<0 ? (3-col) : col;
    const delay = fromEdge*45 + Math.random()*25, T = 105 + Math.random()*35; // Nov 14 (Jeremy: chill out, end a little faster): tighter wave, quicker turns
    const r = Math.random() < 0.4 ? (Math.random()<0.5 ? [v[1], v[0]] : [-v[1], -v[0]]) : v; // the way it turns
    const ax = r[0] ? 'rotateY' : 'rotateX', turn = r[0] ? (r[0]<0 ? -90 : 90) : (r[1]<0 ? 90 : -90);
    // Dec 24 (slow-phone fix: real phones at ~17 fps; at that speed a cube roll ran ~110 ms a frame, a flat drop ~50, like
    // the idle screen): on a phone judged slow, each die drops in flat from the flick's side on its own face, with its click
    if(SLOW_DEVICE){
      el.animate([{ transform:`translate(${-v[0]*10}px, ${-v[1]*10}px) scale(.92)`, opacity:0 }, { transform:`translate(${v[0]*2}px, ${v[1]*2}px)`, opacity:1, offset:.7 }, { transform:'none', opacity:1 }], { delay, duration:230, easing:'ease-out', fill:'backwards' });
      settled = Math.max(settled, delay + 260);
      setTimeout(()=>{ if(gen===startCubeRoll.gen && el.isConnected) cubeLandClick(cell, clicks); }, delay + 160);
      flat = Math.max(flat, delay + 260);
      if(el.classList.contains('glint-strong')) el.style.setProperty('--glint-delay', Math.round(delay + 240)+'ms');
      return; }
    const turns = low ? 2 : (Math.random() < 0.25 ? 3 : 2);
    const seq = (turns===3 ? [1,3,5,0] : [2,4,0]).map(k=> cubeRollFace(cell, idx, (cell.faceIdx + k) % 6)); // lands on its own face
    const dr = el.getBoundingClientRect(), w = dr.width/z, h = dr.height/z, hz = h/2;
    const cube = document.createElement('div'); cube.className = 'roll-cube';
    Object.assign(cube.style, { left:((dr.left - tr.left)/z - tray.clientLeft)+'px', top:((dr.top - tr.top)/z - tray.clientTop)+'px', width:w+'px', height:h+'px' });
    const sideT = `${ax}(${-turn}deg) translateZ(${hz}px)`;
    cube.innerHTML = `<div class="roll-box"><div class="roll-face" style="transform:translateZ(${hz}px)"><i></i><div class="roll-shade"></div></div><div class="roll-face" style="transform:${sideT}"><i></i><div class="roll-shade"></div></div></div>`;
    const box = cube.firstChild, [f0, f1] = box.children, s0 = f0.lastChild, s1 = f1.lastChild;
    el.animate([{opacity:0},{opacity:0}], { delay, duration:turns*T + 40 }); // hidden while its cube rolls (expires on its own)
    settled = Math.max(settled, delay + turns*T + 220); live++;
    setTimeout(()=>{
      if(gen!==startCubeRoll.gen || !layer.isConnected) return;
      layer.appendChild(cube);
      let k = 0;
      const step = ()=>{
        if(gen!==startCubeRoll.gen || !el.isConnected){ cube.remove(); return; }
        f0.replaceChild(seq[k].cloneNode(true), f0.firstChild); f1.replaceChild(seq[k+1].cloneNode(true), f1.firstChild);
        const travel = (turns-k) * 4;
        const a = box.animate([
          { transform:`translate(${v[0]*travel}px, ${v[1]*travel}px) translateZ(${-hz}px) ${ax}(0deg)` },
          { transform:`translate(${v[0]*(travel-2)}px, ${v[1]*(travel-2) - 3}px) translateZ(${-hz}px) ${ax}(${turn/2}deg)`, offset:.5 },
          { transform:`translate(${v[0]*(travel-4)}px, ${v[1]*(travel-4)}px) translateZ(${-hz}px) ${ax}(${turn}deg)` }], { duration:T, easing:'ease-in-out', fill:'forwards' });
        s0.animate([{opacity:0},{opacity:.6}], { duration:T, easing:'ease-in', fill:'forwards' });
        s1.animate([{opacity:.6},{opacity:0}], { duration:T, easing:'ease-out', fill:'forwards' });
        a.onfinish = ()=>{
          k++;
          if(k < seq.length-1){ step(); return; }
          cube.remove(); if(!--live) layer.remove();
          if(gen!==startCubeRoll.gen || !el.isConnected) return;
          cubeLandClick(cell, clicks);
          // lands a little past its slot (the way you flicked), rocks on the edge it rolled over, then nestles flat
          const sg = turn > 0 ? 1 : -1, tilt = Math.random()*2.4 - 1.2, P = 'perspective(400px)';
          el.animate([
            { transform:`${P} translate(${v[0]*-1.5}px, ${v[1]*-1.5}px) ${ax}(${5*sg}deg) rotate(${tilt}deg)` },
            { transform:`${P} translate(${v[0]*2}px, ${v[1]*2}px) ${ax}(${-2*sg}deg) rotate(${-tilt*.5}deg)`, offset:.4 },
            { transform:`${P} translate(${-v[0]}px, ${-v[1]}px) ${ax}(${sg}deg) rotate(${tilt*.2}deg)`, offset:.72 },
            { transform:`${P} translate(0,0) ${ax}(0deg) rotate(0deg)` }], { duration:220, easing:'ease-out' });
        };
      };
      step();
    }, delay);
    if(el.classList.contains('glint-strong')) el.style.setProperty('--glint-delay', Math.round(delay + turns*T + 200)+'ms');
  });
  if(flat && !live) setTimeout(()=>{ if(gen===startCubeRoll.gen) layer.remove(); }, flat); // no cubes: the layer only marks the roll as playing
  return Math.round(settled);
}
function scrambleHint(){
  const w = document.querySelector('.tray-wrap'); if(!w) return;
  w.classList.remove('shake-rattle'); void w.offsetWidth; w.classList.add('shake-rattle');
  if(!scrambleHint._told){ scrambleHint._told = true; showToast(isTouchUI() ? 'Flick the lid open (or double-tap it), or shake your phone.' : 'Flick the lid open (drag and let go fast), or double-click it.'); }
}
function isTouchUI(){ try{ return matchMedia('(pointer: coarse)').matches; }catch(e){ return false; } }
function askMotionPermission(){ // iPhone asks once, from a tap; Android and desktop need no permission
  if(askMotionPermission._asked) return; askMotionPermission._asked = true;
  try{ if(typeof DeviceMotionEvent!=='undefined' && typeof DeviceMotionEvent.requestPermission==='function') DeviceMotionEvent.requestPermission().catch(()=>{}); }catch(e){}
}
function bindScrambleFlick(el){
  if(!el || el._flickBound) return; el._flickBound = true; // Dec 14: the lid may now be kept between redraws (in-place redraw)
  let on = false, sx = 0, sy = 0, pts = [], lastTap = 0;
  const wrap = ()=> document.querySelector('.tray-wrap');
  const pull = (dx, dy)=>{ const w = wrap(); if(!w) return; const k = v=> Math.max(-18, Math.min(18, v*0.25)); w.style.setProperty('--fx', k(dx)+'px'); w.style.setProperty('--fy', k(dy)+'px'); };
  el.addEventListener('pointerdown', ev=>{
    if(!S.needRoll) return;
    on = true; sx = ev.clientX; sy = ev.clientY; pts = [[sx, sy, performance.now()]];
    try{ el.setPointerCapture(ev.pointerId); }catch(e){}
    const w = wrap(); if(w) w.classList.add('flick-hold');
    if(!PREFS.reducedMotion) playTone('glint', 0);
  });
  el.addEventListener('pointermove', ev=>{
    if(!on) return;
    const t = performance.now(); pts.push([ev.clientX, ev.clientY, t]); while(pts.length > 2 && t - pts[0][2] > 90) pts.shift();
    pull(ev.clientX - sx, ev.clientY - sy);
  });
  const end = ev=>{
    if(!on) return; on = false;
    const w = wrap(); if(w){ w.classList.remove('flick-hold'); w.style.setProperty('--fx', '0px'); w.style.setProperty('--fy', '0px'); }
    const dx = ev.clientX - sx, dy = ev.clientY - sy, dist = Math.hypot(dx, dy);
    const a = pts[0], dt = Math.max(1, performance.now() - a[2]), speed = Math.hypot(ev.clientX - a[0], ev.clientY - a[1]) / dt; // px per ms over the last ~90 ms
    if(ev.type!=='pointerup') return;
    if((dist > 26 && speed > 0.35) || dist > 90){ askMotionPermission(); scrambleRoll(dx, dy); return; }
    if(dist < 10){ // a tap: the second one within 350 ms opens the lid (double-tap / double-click, Jeremy Oct 25)
      const t = performance.now();
      if(t - lastTap < 350){ lastTap = 0; askMotionPermission(); scrambleRoll(0, -1); }
      else { lastTap = t; askMotionPermission(); }
    }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
// Title dice shake (Dec 21): the same three jolts roll the title dice that have spilled out (mountTitleDiceD sets roll).
const TITLE_SHAKE = { roll:null };
(function(){
  if(typeof window==='undefined') return;
  let last = 0, hits = 0;
  window.addEventListener('devicemotion', ev=>{
    if(!TITLE_SHAKE.roll || !document.querySelector('.title-art-wrap .title-dice') || document.querySelector('.modal-overlay')) return;
    let m; const a = ev.acceleration;
    if(a && a.x!=null) m = Math.hypot(a.x, a.y, a.z);
    else { const g = ev.accelerationIncludingGravity; if(!g || g.x==null) return; m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81); }
    if(m < 8) return;
    const t = performance.now(); if(t - last < 120) return;
    hits = (t - last < 650) ? hits + 1 : 1; last = t;
    if(hits >= 3){ hits = 0; TITLE_SHAKE.roll(); }
  });
})();
// Shake to roll: three jolts within a short window (the dice cup feel), only while the dice wait for their roll.
(function(){
  if(typeof window==='undefined') return;
  let last = 0, hits = 0;
  window.addEventListener('devicemotion', ev=>{
    if(typeof S==='undefined' || !S || !S.needRoll || S.screen!=='game' || S.transitioning || document.querySelector('.modal-overlay')) return;
    let m;
    const a = ev.acceleration;
    if(a && a.x!=null) m = Math.hypot(a.x, a.y, a.z);
    else { const g = ev.accelerationIncludingGravity; if(!g || g.x==null) return; m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81); }
    if(m < 8) return; // 8 m/s2 per jolt (Oct 24: 13 was not sensitive enough)
    const t = performance.now();
    if(t - last < 120) return; // one jolt shows up as several samples; count it once
    hits = (t - last < 650) ? hits + 1 : 1; last = t;
    if(hits === 1){ const w = document.querySelector('.tray-wrap'); if(w){ w.classList.remove('shake-rattle'); void w.offsetWidth; w.classList.add('shake-rattle'); } }
    if(hits >= 3){ hits = 0; scrambleRoll(0, -1); } // three jolts (Jeremy, Oct 26: two rolled too easily in play)
  });
})();

const GUIDE_TEXT = {
  t1: ['Tap the <b>glowing die</b>.',
       'Now tap the glowing neighbor. Each die you step on hits, blocks or heals, in order.',
       'One more! A <b>Combo</b> hits harder when it touches Hits.',
       'That number is your path\'s damage. Keep going through more dice, or tap <b>Go</b>!'],
  t2roll: 'New turn! <b>Flick the lid</b> open (or double-tap it) to roll your dice. On a phone, you can shake it instead.',
  t2: 'Your dice re-rolled: <b>build any path</b> and finish the fight! (The sign under the monster shows its <b>next move</b>.)',
};
function guideNudge(idx){
  const d = document.querySelector(`#tray .die[data-idx="${idx}"]`); if(!d) return;
  d.classList.remove('guide-nudge'); void d.offsetWidth; d.classList.add('guide-nudge');
  const r = document.getElementById('guide-ring'); if(r){ r.classList.remove('guide-flash'); void r.offsetWidth; r.classList.add('guide-flash'); }
}
let GUIDE_TOAST_PENDING = false; // the end-of-guide toast waits until the kill, loot and the next door are done (Nov 25)
function guideSkip(){ guideFinish('skip'); updateGuide(); if(typeof saveGame==='function') saveGame(); }
function updateGuide(){
  let b = document.getElementById('guide-bubble'), r = document.getElementById('guide-ring');
  const hide = ()=>{ if(b) b.hidden = true; if(r) r.hidden = true; };
  const calm = ()=> S && S.screen==='game' && S.encounter && S.encounter.curHealth>0 && !S.transitioning && !S.needRoll && !S.lootChoice && !document.querySelector('.modal-overlay, #room-callout, #room-callout-scrim, #symbol-intro');
  if(GUIDE_TOAST_PENDING && calm()){ GUIDE_TOAST_PENDING = false; if(typeof showToast==='function') showToast('Nicely done! Long-press any die to see what its face does.', 'good'); }
  if(typeof S==='undefined' || !S || !S.guide || S.guide.stage==='done' || S.guide.stage==='pending'){ if(b) b.remove(); if(r) r.remove(); return; }
  if(S.screen!=='game' || !S.encounter || S.encounter.curHealth<=0){
    if(b) b.remove(); if(r) r.remove();
    // Nov 25 (Jeremy): a first-turn kill (the path can go past the three guided dice) skipped the turn-2 lessons (flick the
    // lid, the monster's next move): they move to the next fight instead
    if(S.guide.stage==='t1'){ S.guide.stage = 't2'; S.guide.carry = lessonRoomKey(); return; }
    if(S.guide.carry && S.guide.carry===lessonRoomKey()) return; // still the first room (loot, then the next door)
    if(S.guide.carry && S.screen==='game' && S.encounter && S.encounter.curHealth>0) { /* next fight: carry on below */ }
    else { guideFinish('won'); GUIDE_TOAST_PENDING = true; return; }
  }
  const tray = document.getElementById('tray');
  if(!tray || S.transitioning || document.body.classList.contains('run-walkin') || document.querySelector('.modal-overlay') || document.getElementById('room-callout') || document.getElementById('room-callout-scrim')) return hide(); // Nov 27: after the run-start walk-in
  let text = '', target = null;
  if(S.guide.stage==='t1'){
    const n = Math.min(S.path.length, GUIDE_TEXT.t1.length - 1);
    text = GUIDE_TEXT.t1[n];
    // Oct 30 (Jeremy): make Hit vs Combo stand out -- real numbers from this tray, and the dice feeding the Combo glow
    const plan = S.guide.plan, ci = plan[2];
    tray.querySelectorAll('.guide-link').forEach(d=>d.classList.remove('guide-link'));
    try{
      const dmg = path => computePathEffects(path).totalDamage;
      const comboIsCombo = getFaceForIdx(ci).type==='combo';
      if(comboIsCombo && (n===2 || n===3)){
        const nb = attackNeighborIndices(ci), x = dmg([ci]), h = dmg([plan[0]]) + dmg([plan[1]]);
        if(n===2){
          text = `One more! A <b>Hit</b> deals just its number. A <b>Combo</b> grows with every die touching it on the board: this one touches ${nb.length}, so it deals <b>${x}</b>.`;
          nb.forEach(j=>{ const d = tray.querySelector(`.die[data-idx="${j}"]`); if(d) d.classList.add('guide-link'); });
        } else if(S.path.length===plan.length){
          text = `Hits ${h} + Combo ${x} = <b>${dmg(S.path)}</b> damage. Keep going through more dice, or tap <b>Go</b>!`;
        }
      }
    }catch(e){}
    target = S.path.length < S.guide.plan.length ? tray.querySelector(`.die[data-idx="${S.guide.plan[S.path.length]}"]`) : document.getElementById('resolve-btn');
  } else if(S.guide.stage==='t2' && S.needRoll){
    text = GUIDE_TEXT.t2roll;
    target = null; // the bubble sits right above the lid
  } else if(S.guide.stage==='t2'){
    if(S.path.length) return hide();
    text = GUIDE_TEXT.t2;
    target = tray; // Nov 20: ring what to do next (the dice), not the next-move chips, which only open a tooltip when tapped
  }
  if(!b){
    b = document.createElement('div'); b.id = 'guide-bubble'; b.className = 'guide-bubble';
    b.innerHTML = '<div class="guide-text"></div><span class="guide-skip" role="button" tabindex="0">Skip tutorial</span>';
    // Nov 27 (Jeremy): skipping asks once; the players who skipped did worst (one-die paths for whole fights)
    const sk = b.querySelector('.guide-skip');
    sk.onclick = ()=>{
      if(sk.dataset.armed){ guideSkip(); return; }
      sk.dataset.armed = '1'; sk.classList.add('armed');
      sk.innerHTML = 'This fight teaches paths in about a minute. <u>Skip anyway</u>';
      clearTimeout(sk._t); sk._t = setTimeout(()=>{ if(!sk.isConnected) return; delete sk.dataset.armed; sk.classList.remove('armed'); sk.textContent = 'Skip tutorial'; }, 5000);
    };
    document.body.appendChild(b);
  }
  if(!r){ r = document.createElement('div'); r.id = 'guide-ring'; r.className = 'guide-ring'; document.body.appendChild(r); }
  const t = b.querySelector('.guide-text'); if(t.innerHTML !== text) t.innerHTML = text;
  // Left two-thirds above the tray: the enemy's next-move chips (right side) stay visible.
  const tr = tray.getBoundingClientRect(), bw = Math.round(tr.width * 0.66);
  b.hidden = false;
  b.style.left = Math.round(tr.left) + 'px'; b.style.width = bw + 'px';
  b.style.top = Math.round(tr.top - b.offsetHeight - 12) + 'px';
  const q = target ? target.getBoundingClientRect() : null;
  const pointsDown = !!(q && q.top >= tr.top - 2 && target!==tray); // the whole tray as target: no arrow
  b.classList.toggle('no-arrow', !pointsDown);
  if(!pointsDown) b.style.setProperty('--tail', '0px');
  if(pointsDown) pointBubbleAt(b, bw, q, tr.top - b.offsetHeight - 12);
  if(target){
    r.hidden = false;
    r.style.left = Math.round(q.left - 5) + 'px'; r.style.top = Math.round(q.top - 5) + 'px';
    r.style.width = Math.round(q.width + 10) + 'px'; r.style.height = Math.round(q.height + 10) + 'px';
  } else r.hidden = true;
}
if(typeof window!=='undefined') setInterval(()=>{ try{ updateGuide(); }catch(e){} }, 150);
// Nov 25 (Jeremy: the bubbles don't point at what they talk about): a bubble above the tray slides sideways to sit over
// its target (clamped to the screen), its arrow sits right above the target, and a dotted line runs from the arrow down
// to the ring when the target is further down (a die in a lower row, the Go or Skill button on the rail).
function pointBubbleAt(b, bw, q, topY){
  const left = Math.max(8, Math.min(innerWidth - bw - 8, q.left + q.width/2 - bw/2));
  styleIf(b, 'left', Math.round(left) + 'px'); styleIf(b, 'top', Math.round(topY) + 'px');
  if(b.classList.contains('no-arrow')) b.classList.remove('no-arrow');
  styleVarIf(b, '--arrow-x', Math.max(16, Math.min(bw - 16, q.left + q.width/2 - left)) + 'px');
  const tail = (q.top - 7) - (topY + b.offsetHeight + 8);
  styleVarIf(b, '--tail', Math.max(0, Math.round(tail)) + 'px');
}

/* ---- Floor tips (Jeremy, Oct 26): one-line lessons the first time a situation comes up ----
   The "New Action" cards say what a face is; these say when it matters, on the turn it matters, with the guide's bubble
   and ring on the die or chip in question. Each tip shows once per device, one at a time, never during the guided fight,
   a room banner, a pop-up or a New Action card, and goes away on a tap, when the path changes, or after 9 s. */
const TIPS_KEY = 'dungeonScrambleTips_v1';
let TIPS_SEEN = (()=>{ try{ return new Set(JSON.parse(localStorage.getItem(TIPS_KEY)||'[]')); }catch(e){ return new Set(); } })();
function tipsWanted(){
  try{ if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleTipsTest')) return false; }catch(e){ return false; }
  return true;
}
function markTipSeen(k){ TIPS_SEEN.add(k); try{ localStorage.setItem(TIPS_KEY, JSON.stringify([...TIPS_SEEN])); }catch(e){} teleLog('tip', {k}); }
const TIP_TEXT = {
  combo: n=>`This <b>Combo</b> touches ${n} attacking dice, so it hits harder. The glow grows with every Hit, Combo, Block, H.O.T. or D.O.T. beside it.`,
  leap: ()=>'A <b>Leap</b> jumps over the next die in a straight line, so a Blank or Minion in the way doesn\'t have to end your path.',
  shortpath: how=> how==='extend'
    ? '<b>Short path!</b> Every die in a path acts, so a longer one hits much harder. Add a <b>neighbor</b> to this die and keep going, or tap <b>Go</b> again to send it.'
    : '<b>Short path!</b> This one can\'t grow, but a longer path is open on your Tray. Tap <b>Clear</b> to start over, or <b>Go</b> again to send it.',
  chain: ()=>'<b>Grow your path!</b> Tap this die, then a <b>neighbor</b> to add it, and keep going. <b>Every</b> die in the path acts, in order, so a longer path hits much harder.',
  maneuver: n=>`<b>Cream</b> dice are <b>Maneuvers</b>. They do no damage, but they bend your path: this <b>${n}</b> can reach a red die that doesn\'t touch it.`,
  windup: a=>`<b>Big hit next turn!</b> ${a.name} hits for <b>${a.sp}</b>${a.dmg>a.sp ? `, <b>${a.dmg}</b> with its usual attack` : ''}. Put <b>Block</b> faces in this path to soak it, use a <b>Freeze</b> to skip it, or hit hard enough to win first.`,
  heavy: ()=>'A <b>heavy turn</b> is coming: this monster hits harder next turn. Block faces in this path will soak it.',
  minion: ()=>'<b>Minion</b> dice clog your Tray. Every point of damage you deal clears one, and a Leap clears any it jumps over.',
  overkill: n=>`This path wins the fight. Deal ${n} more for an <b>Overkill</b>: an extra loot choice.`,
  // Nov 8 (We Playtest Games session: the tester thought Dodge defends, never worked out D.O.T. targets or the Skill,
  // and wondered whether longer paths are worth anything)
  sidestep: ()=>'A <b>Sidestep</b> doesn\'t block anything: it lets your path\'s next step go <b>diagonally</b>.',
  dot: who=>`<b>D.O.T.</b> (damage over time) is on ${who}: it deals its number in damage at the end of each turn, then drops by 1. <b>Blue</b> chips are on you, <b>red</b> chips on the monster.`,
  skill: k=>{ const c = k && k.convertTo; const zone = ({armsmaster:'the right column', guard:'the 2x2 square, middle right'})[k && k.id] || 'your dashed zone';
    return `Your <b>Skill</b>: tap it, then tap any die in ${zone} (dashed), <b>even a blank</b>, to turn it into a <b>${c ? (LABEL[c.type]||c.type)+' '+c.value : 'better face'}</b>. Once every turn.`; },
  skillblank: c=>`That <b>blank</b> is in your Skill zone: tap <b>Skill</b>, then the blank, and it becomes a <b>${c ? (LABEL[c.type]||c.type)+' '+c.value : 'better face'}</b>. Blanks are the best dice to convert.`,
  longpath: ()=>'Longer Paths add up: each die you step on takes effect, in order, and each <b>Combo</b> grows with the attacking dice beside it.',
  // Nov 4 (Jeremy): quests were hard to understand. Name this fight's own quest and reward so the lesson is concrete.
  // Nov 25: the first meeting with each foe rule points at its plaque
  rule_null: ()=>'This foe tests a <b>Null Hypothesis</b>: one face type does <b>no damage</b> to it this turn (marked on your dice). It changes every turn, so route around it.',
  rule_parity: ()=>'<b>Odd Permutation</b>: count your path! The right length (odd or even) deals <b>25% more</b>, the wrong one 25% less. It flips every turn; the counter shows which you have.',
  rule_mirror: ()=>`<b>Mirror Image</b>: half the damage you deal it this turn (up to ${INVERSE_ECHO_CAP}) is added to its <b>next</b> attack. Block the echo, or finish it fast.`,
  rule_zerosum: ()=>'<b>Zero-Sum Game</b>: every point of <b>Block</b> you gain this turn heals this foe 2. Hit hard instead of hiding.',
  rule_pythag: ()=>'<b>Pythagorean Theorem</b>: dice you step onto <b>diagonally</b> deal 50% more to this foe. Sidesteps, Pivots and the Arcanist\'s X shine here.',
  rule_asymptote: ()=>`<b>Asymptote</b>: your path deals it at most <b>${ASYMPTOTE_CAP}</b> a turn, however big. <b>D.O.T.</b> ticks ignore the limit, so stack it.`,
  rule_bounty: ()=>'<b>Most Wanted</b>: finish one of its <b>Wanted</b> posters and your whole path hits <b>twice</b>. The counter says "Bounty" when your path will collect.',
  quest: q=>{ const {rewardText, cond} = parseQuestSpec(q); const allFight = QUEST_ALL_FIGHT.test(cond);
    const rw = rewardText ? ` (here: <b>${rewardText.toLowerCase()}</b>)` : '';
    return `<b>Wanted!</b> Do what the poster says ${allFight ? 'during this fight' : 'in a single turn'} (${questCondShort(cond)}) to earn the reward on its right${rw}. It's optional.`; },
};
let _tip = null; // {k, pathLen, at, targetSel}
// Nov 25 (Jeremy, feel audit: ~5 tips in the first minute, two back to back): at most one lesson per room, a floor tip or
// a New Action card; the rest wait for later rooms (each still shows the first time its situation comes up again).
let LESSON_ROOM = null;
function lessonRoomKey(){ return S ? `${S.floorIdx}-${S.routeStep}-${S.encounter ? S.encounter.name : ''}` : ''; }
function tipTargets(){
  const e = S.encounter, tray = document.getElementById('tray'); if(!tray || !e) return null;
  const at = i=> `#tray .die[data-idx="${i}"]`;
  if(!S.path.length){
    // Nov 25 (play data): after a one-die turn that could have been longer, point at a die with a neighbor to add.
    // Allowed even if this room already had a lesson (urgent): it's the core of the game.
    if(!TIPS_SEEN.has('chain') && (S._singleDieTurns||0) >= 1){
      for(let i=0;i<16;i++){ const c = S.tray[i]; if(!c || c.minion || c.spent || c.blank) continue; const f = currentFace(c); if(!f || !/^(hit|combo)$/.test(f.type)) continue;
        if(!canSelect(i)) continue; const keep = S.path; S.path = [i]; let ok = false; try{ ok = [...Array(16).keys()].some(j=> j!==i && canSelect(j)); }catch(err){} S.path = keep;
        if(ok) return {k:'chain', el:at(i), arg:null, urgent:true}; } }
    // Dec 24: a foe's rule comes first (a boss's rule is its whole fight); the wind-up below may still follow in the same room
    if(e.rule && !TIPS_SEEN.has('rule_'+e.rule) && document.querySelector('#enc-panel .foe-rule')) return {k:'rule_'+e.rule, el:'#enc-panel .foe-rule', arg:null};
    // first in line: it only matters on the turn before the hit lands. Nov 25 (Floor 1 boss study: the Rogue Golemancer's wind-up was the newcomers' wall): the first time a boss's big
    // special is next, name it and its damage, and say how to answer it
    if(!TIPS_SEEN.has('windup') && e.kit){ try{ const pv = enemyNextTurnPreview(e); if(pv.heavy && pv.special && document.querySelector('#enc-panel .fo-enemy .next-plaque')) { const sp = (pv.special.acts||[]).filter(a=>a.type==='dmg').reduce((t,a)=>t+(a.value||0),0) + (typeof zealBonus==='function' ? zealBonus(true) : 0);
      return {k:'windup', el:'#enc-panel .fo-enemy .next-plaque', arg:{name:pv.special.name, sp, dmg:pv.dmg}, urgent:true}; } }catch(err){} }
    // Dec 22 (Jeremy: one short first bubble): Maneuvers are explained the first time one can do something a plain step can't
    // Dec 31 (lesson per fight): in the first game the Maneuver tip waits for its set fight, and points at the set Leap
    const LS = (typeof firstGame==='function' && firstGame() && S.guide.lessons) || {};
    if(!TIPS_SEEN.has('maneuver') && LS.leap && LS.leap.cell>=0 && LS.leap.at===S.routeStep && S.turnNumber===0 && canSelect(LS.leap.cell)) return {k:'maneuver', el:at(LS.leap.cell), arg:'Leap', urgent:true};
    if(!TIPS_SEEN.has('minion') && LS.minion && LS.minion.cell>=0 && LS.minion.at===S.routeStep && S.tray[LS.minion.cell] && S.tray[LS.minion.cell].minion) return {k:'minion', el:at(LS.minion.cell), arg:null, urgent:true};
    if(!TIPS_SEEN.has('maneuver') && !(typeof firstGame==='function' && firstGame() && !LS.leap)){ const face = i=>{ const c = S.tray[i]; return c && !c.minion && !c.spent && !c.blank ? getFaceForIdx(i) : null; };
      for(let i=0;i<16;i++){ const f = face(i); if(!f || !/^(dodge|leap|pivot)$/.test(f.type) || !canSelect(i)) continue;
        const keep = S.path; S.path = [i]; let ok = false; try{ ok = [...Array(16).keys()].some(j=>{ const g = face(j); return g && /^(hit|combo)$/.test(g.type) && Math.abs((j>>2)-(i>>2)) + Math.abs(j%4-i%4) > 1 && canSelect(j); }); }catch(err){} finally{ S.path = keep; }
        if(ok) return {k:'maneuver', el:at(i), arg:LABEL[f.type]}; } }
    if(!TIPS_SEEN.has('dot') && (e.curDOT>0 || S.playerDOT>0)){
      const side = e.curDOT>0 ? 'fo-enemy' : 'fo-player', sel = `#enc-panel .${side} .fo-buffs .status-chip[title^="D.O.T."]`;
      if(document.querySelector(sel)) return {k:'dot', el:sel, arg: e.curDOT>0 ? 'the monster' : 'you'}; }
    if(!TIPS_SEEN.has('skillblank') && S.klass && S.klass.convertTo && !S.classAbilityUsed && document.querySelector('#ability-btn:not(.disabled)')){ // Nov 8 (Jeremy): blanks convert too
      const i = S.tray.findIndex((c,j)=>inZone(j) && !c.minion && !c.spent && !c.forcedFace && currentFace(c).type==='blank'); if(i>=0) return {k:'skillblank', el:at(i), arg:S.klass.convertTo}; }
    if(!TIPS_SEEN.has('skill') && S.klass && S.klass.convertTo && !S.classAbilityUsed && S.turnNumber>=1 && document.querySelector('#ability-btn:not(.disabled)'))
      return {k:'skill', el:'#ability-btn', arg:S.klass};
    if(!TIPS_SEEN.has('sidestep')){ const i = S.tray.findIndex(c=>!c.minion && !c.blank && !c.spent && currentFace(c).type==='dodge'); if(i>=0) return {k:'sidestep', el:at(i), arg:null}; }
    if(!TIPS_SEEN.has('quest') && e.quests && e.quests.length && !e.questsDone.some(Boolean) && document.querySelector('#enc-panel .fo-quests-float')){
      const qi = e.quests.findIndex(q=>!QUEST_ALL_FIGHT.test(parseQuestSpec(q).cond)); return {k:'quest', el:'#enc-panel .fo-quests-float', arg:e.quests[qi>=0?qi:0]}; }
    if(!TIPS_SEEN.has('minion')){ const i = S.tray.findIndex(c=>c.minion); if(i>=0) return {k:'minion', el:at(i), arg:null}; }
    if(!TIPS_SEEN.has('heavy')){ try{ if(enemyNextTurnPreview(e).heavy){ if(document.querySelector('#enc-panel .fo-enemy .next-plaque')) return {k:'heavy', el:'#enc-panel .fo-enemy .next-plaque', arg:null}; } }catch(err){} }
    if(!TIPS_SEEN.has('combo')){ for(let i=0;i<16;i++){ const c=S.tray[i]; if(c.minion||c.blank) continue; const f=currentFace(c); if(f.type==='combo'){ const n=attackNeighborsCount(i); if(n>=2) return {k:'combo', el:at(i), arg:n}; } } }
    if(!TIPS_SEEN.has('leap')){ for(let i=0;i<16;i++){ const c=S.tray[i]; if(c.minion||c.blank) continue; if(currentFace(c).type!=='leap') continue;
      const r=Math.floor(i/4), q=i%4; const blocked=[[0,1],[0,-1],[1,0],[-1,0]].some(([dr,dc])=>{ const rr=r+dr, cc=q+dc, r2=r+2*dr, c2=q+2*dc; if(rr<0||rr>3||cc<0||cc>3||r2<0||r2>3||c2<0||c2>3) return false; const mid=S.tray[rr*4+cc]; return mid.minion || currentFace(mid).type==='blank'; });
      if(blocked) return {k:'leap', el:at(i), arg:null}; } }
  } else if(!TIPS_SEEN.has('longpath') && S.path.length>=4 && document.querySelector('.tray-float-wrap .path-counter-float')){
    return {k:'longpath', el:'.tray-float-wrap .path-counter-float', arg:null};
  } else if(!TIPS_SEEN.has('overkill') && !(typeof depthRank==='function' && depthRank('slim'))){
    try{ const pv=computePathEffects(previewPathIdx()); const d=Math.max(0,pv.totalDamage-(e.curShield||0)), hp=e.curHealth, thr=(typeof hasRelic==='function' && hasRelic('hungry_blade'))?4:9;
      if(hp>0 && d>=hp && d<=hp+thr){ const more=Math.floor(hp+thr)+1-d; if(more<=6) return {k:'overkill', el:'#enc-panel .fo-enemy .fo-hpwrap', arg:more}; } }catch(err){}
  }
  return null;
}
// Dec 27 (play data: new players sent one-die paths for whole fights): the first Go of a fight on a 1-2 die path, while a
// 4-die path is open, shows this instead of playing the turn; Go again sends it. Rides the tip bubble (updateTips moves it,
// and hides it when the path changes or after 9 s).
function showShortPathNudge(){
  const how = shortPathNudge(); if(!how) return false;
  S.encounter.nudged = true; teleLog('nudge_short', {len:S.path.length, how});
  hideTip();
  const el = how==='extend' ? `#tray .die[data-idx="${S.path[S.path.length-1]}"]` : '#clear-path-btn';
  if(!document.querySelector(el)) return false;
  _tip = {k:'shortpath', pathLen:S.path.length, at:performance.now(), el};
  const b = document.createElement('div'); b.id='tip-bubble'; b.className='guide-bubble tip-bubble';
  b.innerHTML = `<div class="guide-text">${TIP_TEXT.shortpath(how)}</div>`; b.onclick = hideTip; document.body.appendChild(b);
  const r = document.createElement('div'); r.id='tip-ring'; r.className='guide-ring'; document.body.appendChild(r);
  try{ playTone('uiTick'); }catch(e){}
  updateTips();
  return true;
}
function hideTip(){ const b=document.getElementById('tip-bubble'), r=document.getElementById('tip-ring'); if(b) b.remove(); if(r) r.remove(); _tip=null; }
function updateTips(){
  if(typeof S==='undefined' || !S || S.screen!=='game' || !S.encounter || !tipsWanted()) return hideTip();
  const busy = S.transitioning || S.needRoll || S.encounter.curHealth<=0 || (S.guide && S.guide.stage!=='done') || document.querySelector('.modal-overlay, .coach-overlay, #symbol-intro, #room-callout, #room-callout-scrim, #guide-bubble');
  if(_tip){
    if(busy || S.path.length!==_tip.pathLen || performance.now()-_tip.at>9000){
      // Dec 31 (walkthrough): a tip covered by a pop-up within 1.5 s was never read: it can come back later
      if(busy && performance.now()-_tip.at<1500 && _tip.k!=='shortpath'){ TIPS_SEEN.delete(_tip.k); try{ localStorage.setItem(TIPS_KEY, JSON.stringify([...TIPS_SEEN])); }catch(e){} if(LESSON_ROOM===lessonRoomKey()) LESSON_ROOM = null; }
      return hideTip(); }
  } else {
    if(busy) return;
    const t = tipTargets(); if(!t || !t.el || !document.querySelector(t.el)) return;
    if(LESSON_ROOM===lessonRoomKey() && !t.urgent) return;
    markTipSeen(t.k); LESSON_ROOM = lessonRoomKey();
    _tip = {k:t.k, pathLen:S.path.length, at:performance.now(), el:t.el};
    const b = document.createElement('div'); b.id='tip-bubble'; b.className='guide-bubble tip-bubble';
    const rk = /^rule_/.test(t.k) && FOE_RULES[t.k.slice(5)]; // Dec 19: boss rules have no TIP_TEXT line; their Codex tip is the lesson
    b.innerHTML = `<div class="guide-text">${TIP_TEXT[t.k] ? TIP_TEXT[t.k](t.arg) : rk ? `<b>${rk.name}</b>: ${rk.tip}` : ''}</div>`; b.onclick = hideTip; document.body.appendChild(b); try{ playTone('uiTick'); }catch(e){}
    const r = document.createElement('div'); r.id='tip-ring'; r.className='guide-ring'; document.body.appendChild(r);
  }
  const b=document.getElementById('tip-bubble'), r=document.getElementById('tip-ring'), tray=document.getElementById('tray');
  const tel = _tip && document.querySelector(_tip.el);
  if(!b || !r || !tray || !tel){ hideTip(); return; }
  const tr=tray.getBoundingClientRect(), q=tel.getBoundingClientRect(), bw=Math.round(tr.width*0.72);
  styleIf(b, 'width', bw+'px');
  const inTray = q.top >= tr.top-2;
  if(inTray){ pointBubbleAt(b, bw, q, tr.top-b.offsetHeight-12); }
  else if(_tip.k==='quest'){ // the quest sign hangs near the top of the room: the bubble sits just under it, the ring says where
    const left = Math.max(8, Math.min(innerWidth-bw-8, q.left+q.width/2-bw/2));
    styleIf(b, 'left', Math.round(left)+'px'); styleIf(b, 'top', Math.round(q.bottom+12)+'px'); b.classList.add('no-arrow'); styleVarIf(b, '--tail', '0px'); }
  else { // a chip or HP bar up in the room: the bubble sits above it, pointing down at it (it may cover the art for a moment, never the dice)
    const left = Math.max(8, Math.min(innerWidth-bw-8, q.left+q.width/2-bw/2));
    styleIf(b, 'left', Math.round(left)+'px'); styleIf(b, 'top', Math.round(Math.max(4, q.top-b.offsetHeight-12))+'px'); b.classList.remove('no-arrow');
    styleVarIf(b, '--arrow-x', Math.max(14, Math.min(bw-14, q.left+q.width/2-left))+'px'); styleVarIf(b, '--tail', '0px'); }
  styleIf(r, 'left', Math.round(q.left-5)+'px'); styleIf(r, 'top', Math.round(q.top-5)+'px'); styleIf(r, 'width', Math.round(q.width+10)+'px'); styleIf(r, 'height', Math.round(q.height+10)+'px');
}
if(typeof window!=='undefined') setInterval(()=>{ try{ updateTips(); }catch(e){} }, 300);

