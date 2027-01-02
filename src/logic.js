
/* =========================================================================
   STATE
   ========================================================================= */
let S = null;

// Renamed content (Oct 21, 1.41.75-76: names that borrowed other games' trademarks). Saves, dice copies, the Codex,
// run history and play data store names as JSON strings, so swap the quoted old name for the new one in every
// dungeonScramble* key, once per load, before anything reads storage.
const RENAMED = { 'Domesticated Displacer':'Trained Transposer', 'Displacer Kitty':'Transposer Kitty', 'Displacer Lair':'Transposer Lair', "Goldberg's Rube Machine":"Goldman's Rube Machine" };
(function migrateRenamed(){
  try{
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(!k || k.indexOf('dungeonScramble') !== 0) continue;
      const v = localStorage.getItem(k); if(!v || (v.indexOf('Displacer') < 0 && v.indexOf('Goldberg') < 0)) continue;
      let out = v;
      for(const [a, b] of Object.entries(RENAMED)) out = out.split(JSON.stringify(a)).join(JSON.stringify(b));
      if(out !== v) localStorage.setItem(k, out);
    }
  } catch(e){ /* storage unavailable: nothing to migrate */ }
})();

const SAVE_KEY = 'dungeonScrambleSave_v1';

// Builds a plain, JSON-safe snapshot of S. klass/origin are stored as ids
// (they carry a live zone() function that can't survive JSON) and rebuilt
// on load; usedCards/usedLootNames (both Sets) are stored as arrays.
// Save format version (Oct 21, release prep). Bump when the saved run's shape changes and add a step to migrateSave(),
// so a saved run survives an app update instead of failing to load.
const SAVE_VERSION = 1;
function migrateSave(data){
  if(!data.saveVersion) data.saveVersion = 1; // saves written before versioning have the v1 shape
  // future: if(data.saveVersion < 2){ ...; data.saveVersion = 2; }
  return data;
}

// ---- What a save keeps (Nov 12, polish roadmap A2) ----
// Every field of S is either RUN data (the run itself: saved, restored on Continue) or SCREEN state (animations, open
// pop-ups, timers, the turn being played back: never saved, rebuilt by the screen). A save writes RUN fields only, and a
// load keeps RUN fields only, so a stray animation clock or half-played turn can't come back from a save. The resume
// bugs of Nov 12 (loot chest, mid-turn) both came from deciding this field by field. check.js 'savefields' fails if S
// gets a field that is in neither list: put a new field in one of them (when unsure, RUN: that's what used to happen).
const RUN_FIELDS = [
  // who and where
  'screen','charName','origin','klass','portrait','depth','depthMods','floorIdx','routeStep','route','encounter','turnNumber','guide','coachRun','daily',
  'inverseFloor','inverseMet', // Nov 25 Easter egg: the fountain's reflection waits on this floor
  // you
  'health','maxHealth','playerDOT','playerHOT','playerBlock','tray','backPocket','relics','path','classAbilityUsed','freezeNext','_lastBlow','_fightTaken','_fightBlocked',
  'nullifyTokens','freezeTokens','swapTokens','rerollTokens','boostTokenCharges','boostTokenValue','pendingFreeBoost','swapLog','trayAct',
  'needRoll','_pendingMinions','_reveals','_abilityReveal','committedTurn','_lw','petIdx','fetchArmed',
  // choices waiting on you (a shrine choice holds functions: maybeAutosave never saves while one is open)
  'lootChoice','pendingLootDie','relicChoice','shrineChoice','shrineResult','forkChoice','forkPick',
  // camp and route bookkeeping
  'campOpen','campChoice','campFireOut','campRested','campHealed','campUpgrades','skipNextRest','segmentShrineUsed','segmentTrapUsed',
  'usedCards','usedLootNames','newBoonDice','_stickerSalt','medalsRun',
  // records of the run
  'log','stats','tele','_roomStartedAt','classesAtStart','saveVersion',
];
const SCREEN_FIELDS = [
  // turn playback
  'transitioning','resolveTotal','resolvingIdx','resolvingFx','_advance','_singleDieTurns','_pendingTimeout','_skipAll','_resolvingPath','_hitStreak',
  '_heavyHit','_wardHalf','_downBeat','_foeNullShown','_specialName','lastComboRipple','lastMinionClearIdx','_relicQ',
  // one-shot animations and highlights
  '_roll','_ghost','_shieldFx','_lastPlayerHealth','justConvertedIdx','justRerolledIdx','justScrambled','justSwappedIdx',
  'newRoomFx','shrineFx','_fuseFx','_forkSeamless','_mascotFloor','_mascotLeft','_enemySoundN','_enemySoundReset','_unlockFx','_forceTier',
  // open panels
  'organizeSelection','_pocketOpen',
  // end-of-run screens (never autosaved: the save is cleared when a run ends)
  'gameOverRecorded','carryoverOptions','carryoverChosenName','depthResult','newAchievements','newClasses','newOriginRelic','personalBests','renownGain','_rankFxDone','_momentsDone',
];
const RUN_FIELD_SET = new Set(RUN_FIELDS), SCREEN_FIELD_SET = new Set(SCREEN_FIELDS);
function unclassifiedStateFields(st){ return Object.keys(st||{}).filter(k=>!RUN_FIELD_SET.has(k) && !SCREEN_FIELD_SET.has(k)); }

function serializeState(){
  const rest = {};
  for(const k of RUN_FIELDS) if(k in S) rest[k] = S[k];
  delete rest.klass; delete rest.origin; // saved as ids below
  // The portrait picture itself (~265 KB of base64 in the single-file build) is rebuilt on load from origin + idx + tone
  // by refreshSavedPortrait(), so the save keeps only those (Oct 21: saves and backup codes ~40x smaller).
  const p = rest.portrait;
  if(p && !p.placeholder && p.idx!=null && p.origin && originPortraitArray(p.origin) && originPortraitArray(p.origin)[p.idx]) rest.portrait = { ...p, img: null };
  return { ...rest, saveVersion: SAVE_VERSION, classId: S.klass.id, originId: S.origin.id, usedCards: [...S.usedCards], usedLootNames: [...S.usedLootNames] };
}

// Set once a backup is restored, progress is reset or a run is abandoned: the page is about to reload, and a turn still
// playing out behind the menu must not write the old run and progress back over it (Dec 23).
let SAVES_CLOSED = false;
function escName(t){ return String(t||'').replace(/&/g,'&amp;').replace(/</g,'&lt;'); } // the hero's typed name, on its way into a page
function saveGame(){
  if(SAVES_CLOSED) return;
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(serializeState())); }
  catch(e){ /* storage unavailable/full -- saving is a bonus, fail silently */ }
}

function hasSave(){
  try{ return !!localStorage.getItem(SAVE_KEY); } catch(e){ return false; }
}

function clearSave(){
  try{ localStorage.removeItem(SAVE_KEY); } catch(e){}
}

// ---- Carryover die -- on a true Game Over (see onPlayerDefeated()), the
// player picks one of their current highest-tier dice to start their next
// run with (see renderGameOver()'s choice screen). Stored separately from
// SAVE_KEY since it needs to survive past this run actually ending, and
// consumed (one-shot) the next time newGame() runs. ----
const CARRYOVER_KEY = 'dungeonScrambleCarryover_v1';
function saveCarryoverDie(die){
  try{ localStorage.setItem(CARRYOVER_KEY, JSON.stringify({name:die.name, faces:die.faces, cat:die.cat, level:die.level})); }
  catch(e){ /* storage unavailable/full -- fail silently, same as saveGame() */ }
}
function takeCarryoverDie(){
  try{
    const raw = localStorage.getItem(CARRYOVER_KEY);
    if(!raw) return null;
    localStorage.removeItem(CARRYOVER_KEY); // one-shot
    return JSON.parse(raw);
  } catch(e){ return null; }
}
// Basic < Origin < Alloy < Gilded < Magic, matching the floor loot
// progression (see FLOORS in data.js) -- used to find a player's single
// best-tier die at the moment they're defeated.
const DIE_TIER_RANK = {attack:0, maneuver:0, origin:1, alloy:2, gilded:3, magic:4};
function dieTierRank(die){ return DIE_TIER_RANK[die.cat] ?? 0; }
// Every die currently in the tray at the highest tier present, collapsed to
// one entry per distinct die name (same grouping idea as the swap screen) --
// what the Game Over carryover choice offers.
function highestTierTrayGroups(){
  let maxRank = -1;
  S.tray.forEach(c=>{ const r = dieTierRank(c.die); if(r>maxRank) maxRank=r; });
  const groups = [];
  const byName = new Map();
  S.tray.forEach(c=>{
    if(dieTierRank(c.die)!==maxRank) return;
    const key = c.die.name;
    if(!byName.has(key)){ const g = {die:c.die, count:0}; byName.set(key,g); groups.push(g); }
    byName.get(key).count++;
  });
  return groups;
}

// ---- Relics (definitions in data.js). S.relics is a list of relic ids. ----
function hasRelic(id){ return !!(S && S.relics && S.relics.includes(id)); }

function grantRelic(id, opts){
  const r = relicById(id);
  if(!r || hasRelic(id)) return false;
  if(!S.relics) S.relics = [];
  S.relics.push(id);
  if(id==='flask'){ S.maxHealth += 10; S.health = cap(S.health+10, S.maxHealth); } // Dec 18: was 8 (minor relic buffs)
  markRelicFound(id);
  teleLog('relic_gain', {relic:id, via:(opts&&opts.via)||'shrine'});
  if(!(opts&&opts.silent)) logMsg('sys', `Relic gained: ${r.name} — ${r.desc}`, 'good');
  return true;
}

// Relics that change a path's numbers. Mutates the per-die `steps` that
// computePathSteps() builds, so the live preview (computePathEffects), the
// step-by-step playback, and the final totals all agree.
// A step that crosses the Dungeoneer's seam (edge to edge), by the same rule canSelect() uses: both squares in the zone,
// opposite edge columns, and the previous face's own move valid across the seam. (Oct 17: a FTLeporter teleport between
// the edges used to count as a wrap.)
function isWrapStep(prevIdx, idx, prevType){
  if(!S.klass || !S.klass.wrap || !inZone(prevIdx) || !inZone(idx)) return false;
  const a = trayRC(prevIdx), b = trayRC(idx);
  if(!adjWrapCols(a,b)) return false;
  const vb = {r:b.r, c: b.c > a.c ? a.c - 1 : a.c + 1};
  if(prevType==='dodge') return adjDiag(a,vb);
  if(prevType==='leap') return adjLeap(a,vb);
  if(prevType==='pivot') return adjPivot(a,vb);
  return adjNormal(a,vb);
}
// Class passives on path steps (Oct 16, Jeremy, from the Dungeoneer study): each wrap crossing (a step from one edge
// column straight to the other) adds seamDamage to the next damaging die, the one landed on included; crossings stack.
function applyClassToSteps(steps){
  const K = (S && S.klass) || {}, amt = K.seamDamage;
  if(amt){
    let carry = 0;
    steps.forEach((s,i)=>{
      if(i>0 && isWrapStep(steps[i-1].idx, s.idx, steps[i-1].type)) carry += amt;
      if(s.dmg>0 && carry){ s.dmg += carry; s.seamBonus = carry; carry = 0; }
    });
  }
  // Knuckleduster's Flurry (Dec 7, Jeremy): the last damaging die gets +1 per plain Attack/Maneuver die in the path past the first two
  if(K.flurry){ const add = flurryBonus(steps.map(s=>s.idx)); let last = null; steps.forEach(s=>{ if(s.dmg>0) last = s; }); if(add>0 && last){ last.dmg += add; last.flurryBonus = add; } }
  return steps;
}
// Knuckleduster (Dec 7): plain dice = the basic Attack and Maneuver dice (any level); loot, origin and magic dice don't count
const FLURRY_FREE = 2;
function flurryPlainCount(idxs){ const seen = new Set(); let n = 0; (idxs||[]).forEach(i=>{ if(seen.has(i)) return; seen.add(i); const c = S.tray[i], d = c && c.die; if(d && (d.cat==='attack' || d.cat==='maneuver')) n++; }); return n; }
function flurryBonus(idxs){ return Math.max(0, flurryPlainCount(idxs) - FLURRY_FREE); }
// Dedication (Dec 7, Jeremy): the Knuckleduster's Training doesn't use the campfire, so it can Rest and Train at one Camp
function dedicated(){ return !!(S && S.klass && S.klass.dedication); }
function applyRelicsToSteps(steps, path){
  if(!S.relics || !S.relics.length) return steps;
  const lastDmgStep = ()=>{ for(let i=steps.length-1;i>=0;i--) if(steps[i].dmg>0) return steps[i]; return null; };
  // tag() records which relic changed a step, so playback can pulse that relic's badge.
  const tag = (s,id,text)=>{ (s.relicFx = s.relicFx||[]).push({id,text}); };
  if(hasRelic('compound_interest')) steps.forEach(s=>{ if(s.ciChain) tag(s,'compound_interest','x'+s.ciChain); }); // Dec 19: Boosts in a row multiply
  if(hasRelic('whetstone')){
    const first = steps.find(s=>s.type==='hit');
    if(first){ first.dmg += 2; tag(first,'whetstone','+2'); }
  }
  steps.forEach(s=>{
    if(hasRelic('venom_vial') && s.dotToEncounter>0){ s.dotToEncounter += 2; tag(s,'venom_vial','+2 DOT'); } // Dec 18: was +1
    if(hasRelic('tincture') && s.type==='heal'){ s.healGain += 2; tag(s,'tincture','+2'); } // Dec 18: was +1
    if(hasRelic('picnic_basket')){
      const cb = relicById('picnic_basket');
      if(s.type==='heal' && cb.heal){ s.healGain += cb.heal; tag(s,'picnic_basket','+'+cb.heal); }
      if(s.type==='hot' && cb.hot){ s.hotToPlayer += cb.hot; tag(s,'picnic_basket','+'+cb.hot); }
    }
    if(hasRelic('spore_satchel') && s.type==='leech'){ s.dotToEncounter += 2; s.hotToPlayer += 1; tag(s,'spore_satchel','+2 DOT'); }
  });
  // v1.36.0 relics
  if(hasRelic('barbed_buckler') || hasRelic('dodger_cloak') || hasRelic('leaper_spurs')){
    let spur = 0;
    steps.forEach(s=>{
      if(s.type==='dodge' && hasRelic('dodger_cloak')){ s.blockGain += 1; tag(s,'dodger_cloak','+1 Block'); }
      if(s.blockGain>0 && hasRelic('barbed_buckler')){ s.dmg += s.blockGain; tag(s,'barbed_buckler','+'+s.blockGain); }
      if(s.type==='leap' && hasRelic('leaper_spurs')) spur++;
      else if(s.dmg>0 && spur){ s.dmg += spur; tag(s,'leaper_spurs','+'+spur); spur = 0; }
    });
  }
  // Path-rule relics (Oct 16): they change where the path may go rather than a number, so tag the step they made possible.
  if(hasRelic('combo_gauntlet')) steps.forEach(s=>{
    if(s.type!=='combo' || !(s.dmg>0)) return;
    const {r,c} = trayRC(s.idx);
    const diag = [[r-1,c-1],[r-1,c+1],[r+1,c-1],[r+1,c+1]].filter(([rr,cc])=>inBounds(rr,cc) && COMBO_NEIGHBOR_TYPES.has(getFaceForIdx(trayIdx(rr,cc)).type)).length;
    if(diag) tag(s,'combo_gauntlet','+'+Math.round(s.dmg*diag/(1+attackNeighborsCount(s.idx))));
  });
  if(hasRelic('pivot_compass')) steps.forEach((s,i)=>{
    if(!i || steps[i-1].type!=='pivot') return;
    const a = trayRC(steps[i-1].idx), b = trayRC(s.idx);
    if(!adjPivot(a,b) && !isWrapStep(steps[i-1].idx, s.idx, 'pivot')) tag(s,'pivot_compass','Teleport');
  });
  if(hasRelic('echo_chime') && steps.length>=5){ const t = lastDmgStep(); if(t){ t.dmg += 3; tag(t,'echo_chime','+3'); } }
  if(hasRelic('glimmer_dust')){
    const m = Math.min(relicById('glimmer_dust').cap, steps.filter(s=>s.type==='dodge'||s.type==='leap'||s.type==='pivot').length);
    const t = lastDmgStep(); if(m>0 && t){ t.dmg += m; tag(t,'glimmer_dust','+'+m); }
  }
  return steps;
}

// Queue a badge pulse + floating text for a relic that just did something; the
// next render consumes it (consumeRelicPulses, render.js).
function fireRelic(id, text){
  if(!S._relicQ) S._relicQ = [];
  if(S._relicQ.length < 12) S._relicQ.push({id, text});
}

function applyRelicsOnRoomStart(){
  let block = 0;
  if(hasRelic('banner')){ block += 3; fireRelic('banner','+3 Block'); }
  if(hasRelic('forgeplate')){ const a = relicById('forgeplate').amt; block += a; fireRelic('forgeplate','+'+a+' Block'); }
  if(block>0){ S.playerBlock += block; logMsg('sys', `Relics grant ${block} Block.`, 'good'); }
}

// ---- Relic discovery (Relic Codex shows a relic's details only once the
// player has found it for themselves, same idea as the Dice Compendium) ----
function markRelicFound(id){
  try{
    if(!Array.isArray(META.relicsFound)) META.relicsFound = [];
    if(!META.relicsFound.includes(id)){ META.relicsFound.push(id); saveMeta(); }
  } catch(e){}
}

// ---- Play telemetry -- an anonymous, on-device log of how each run
// actually went (rooms, turns, loot offered vs. picked, what ended the run),
// so playtest sessions can be turned into balance data. Finished runs pile up
// in localStorage; they leave the device only through Settings -> Export Play
// Data (a file the player sends by hand, render.js) or, if the player opts in,
// the automatic upload below. Deliberately excludes the player's typed character name;
// the only identifier is a random per-device id so several files from one
// tester can be grouped. Best-effort throughout -- never allowed to throw
// into gameplay. ----
const TELE_KEY = 'dungeonScrambleTelemetry_v1';
const TELE_PLAYER_KEY = 'dungeonScrambleTelePlayer_v1';
const MAX_TELE_RUNS = 40;
const MAX_TELE_EVENTS = 2500;

function getTelePlayerId(){
  try{
    let id = localStorage.getItem(TELE_PLAYER_KEY);
    if(!id){
      id = 'p-' + Math.random().toString(36).slice(2,10) + Date.now().toString(36).slice(-4);
      localStorage.setItem(TELE_PLAYER_KEY, id);
    }
    return id;
  } catch(e){ return 'p-unknown'; }
}

// Tester name (Dec 7, Jeremy): an optional name typed in Settings, sent with shared play data so the play data can say
// who is who (device ids had to be guessed). Letters, digits, spaces and a few marks; at most 20 characters.
const TELE_NICK_KEY = 'dungeonScrambleTesterName_v1';
function cleanTesterName(v){ return String(v||'').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20); }
function getTesterName(){ try{ return cleanTesterName(localStorage.getItem(TELE_NICK_KEY)); }catch(e){ return ''; } }
function setTesterName(v){ try{ const n = cleanTesterName(v); if(n) localStorage.setItem(TELE_NICK_KEY, n); else localStorage.removeItem(TELE_NICK_KEY); return n; }catch(e){ return ''; } }
function getTelemetryRuns(){
  try{ return JSON.parse(localStorage.getItem(TELE_KEY)) || []; }
  catch(e){ return []; }
}

function newTelemetry(){
  return { runId: 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), startedAt: Date.now(), version: (typeof GAME_VERSION!=='undefined'?GAME_VERSION:''), events: [] };
}

// One event: {t: ms since run start, f: floor, s: route step, e: type, ...data}
// Active play time in ms: wall-clock gaps longer than IDLE_GAP_MS (tab hidden, phone asleep, walked away) are not counted,
// so per-fight durations mean "time actually playing" instead of "time the app sat open".
const IDLE_GAP_MS = 45000;
function teleActiveMs(){
  try{
    if(!S.tele) S.tele = newTelemetry();
    const now = Date.now(), tl = S.tele;
    if(tl._last==null) tl._last = now;
    const gap = now - tl._last;
    if(gap>0 && gap<=IDLE_GAP_MS && !(typeof document!=='undefined' && document.hidden)) tl.active = (tl.active||0) + gap;
    tl._last = now;
    return tl.active||0;
  }catch(e){ return 0; }
}
function teleLog(type, data){
  try{
    if(typeof S==='undefined' || !S) return;
    if(!S.tele) S.tele = newTelemetry(); // older saves that predate telemetry
    if(S.tele.events.length >= MAX_TELE_EVENTS) return;
    // Dec 21 (hitch hunt): how smoothly the fight's turns played on this device (render.js takeFrameStats)
    if((type==='room_win' || type==='run_end') && typeof takeFrameStats==='function'){ const fs = takeFrameStats(); if(fs) S.tele.events.push({ t: teleActiveMs(), f: S.floorIdx+1, s: S.routeStep, e: 'frames', ...fs }); }
    S.tele.events.push({ t: teleActiveMs(), f: S.floorIdx+1, s: S.routeStep, e: type, ...(data||{}) });
    if(BUILD.playables) portalFunnel(type, data||{});
    if(type==='room_start' && typeof sendLiveRun==='function') sendLiveRun('room'); // Nov 9: live copy for consenting players
    if(type==='room_win' && typeof sendLiveRun==='function') sendLiveRun('fight'); // Dec 2: also when a fight ends, so a quit point is known to the fight
  } catch(err){ /* telemetry must never break the game */ }
}

// Dec 30: Playgama shows only "reached the title" and "30 s after it", so the Playgama build also sends how far a run
// got: run started (guided or not), first move, each fight won or lost, the guide finished, the run's end. Bounded names
// and values only (Playgama's telemetry rules); the wrapper (tools/playables/web.js) drops them when Bridge isn't ready.
function portalFunnel(type, d){
  const P = (typeof window!=='undefined') && window.DSPlatform; if(!P || !P.event) return;
  const f = S.floorIdx+1, step = S.routeStep|0, guided = !!S.guide;
  const min = Math.min(120, Math.floor((typeof teleActiveMs==='function' ? teleActiveMs() : 0) / 60000)); // minutes of play this run
  const at = {floor:f, step_index:step, minute:min, guided};
  // Dec 31 (boss check: path length decides a first game): each fight's dice per path, and its one- or two-die turns
  const PS = portalFunnel.ps || (portalFunnel.ps = {n:0, dice:0, short:0});
  if(type==='room_start'){ PS.n = 0; PS.dice = 0; PS.short = 0; }
  if(type==='turn'){ const L = d.len|0; PS.n++; PS.dice += L; if(L<=2) PS.short++; }
  const paths = ()=>({avg_path: PS.n ? Math.round(PS.dice/PS.n*10)/10 : 0, short_turns:Math.min(PS.short, 99)});
  // Dec 31 (Jeremy: build it): the first five minutes in finer steps: each fight's start, the loot window, the shrine
  if(type==='room_start'){ if(d.type==='Shrine') P.event('progression_started', {step_id:'shrine', ...at}); else if(d.type!=='Camp') P.event('progression_started', {step_id:'fight', ...at}); }
  else if(type==='loot_offer') P.event('progression_started', {step_id:'loot', options:Math.min((d.offered||[]).length, 6), ...at});
  else if(type==='loot_pick' && !d.shrine) P.event('progression_completed', {step_id:'loot', ...at});
  else if(type==='shrine_choice' || type==='relic_pick') P.event('progression_completed', {step_id:'shrine', ...at});
  else if(type==='run_start') P.event('progression_started', {step_id:'run', guided, run_no:Math.min(d.runNo|0, 20), daily:!!S.daily});
  else if(type==='turn' && d.n===1 && !window.__pgFirstMove){ window.__pgFirstMove = true; /* once per page visit */ P.event('progression_started', {step_id:'first_move', guided}); }
  else if(type==='room_win') P.event('progression_completed', {step_id:'fight', ...at, turns:Math.min(d.turns|0, 99), boss:d.type==='Boss' || d.type==='Big Boss', ...paths()});
  else if(type==='player_down') P.event('progression_failed', {step_id:'fight', ...at, turns:Math.min((S.turnNumber|0)+1, 99), ...paths()});
  else if(type==='guide_end') P.event('tutorial_completed', {how:String(d.how||'').slice(0,16)});
  else if(type==='run_end') P.event(d.outcome==='victory' || d.outcome==='demo' ? 'progression_completed' : 'progression_failed', {step_id:'run', ...at, outcome:String(d.outcome||'').slice(0,16)});
}
// Nov 25 (Jeremy: do Google Play testers' runs reach the play data sheet? yes): which build a run came from, so the sheet
// can tell the Play app ('app') from the playtest site ('tester'), the itch demo ('demo') and the Steam app ('steam').
function buildFlavour(){ return BUILD.app ? 'app' : BUILD.steam ? 'steam' : BUILD.portal ? 'portal' : BUILD.demo ? 'demo' : BUILD.release ? 'release' : 'tester'; }
function finalizeTelemetry(outcome){
  try{
    if(outcome==='abandoned' && META && META.lifetime && META.lifetime.winStreak){ META.lifetime.winStreak = 0; try{ saveMeta(); }catch(e){} } // giving up ends a streak too
    if(!S.tele) S.tele = newTelemetry();
    teleLog('run_end', {outcome});
    const rec = {
      runId: S.tele.runId, startedAt: S.tele.startedAt, endedAt: Date.now(), version: S.tele.version, build: buildFlavour(),
      origin: S.origin.name, klass: S.klass.name, outcome, floorReached: S.floorIdx+1,
      runNo: ((S.tele.events.find(e=>e.e==='run_start')||{}).runNo) || null, depth: (typeof currentDepth==='function') ? currentDepth() : 1,
      stats: {...S.stats, damageDealt: Math.round(S.stats.damageDealt)},
      relics: (S.relics||[]).slice(),
      events: S.tele.events,
    };
    const list = getTelemetryRuns();
    list.push(rec);
    while(list.length > MAX_TELE_RUNS) list.shift();
    localStorage.setItem(TELE_KEY, JSON.stringify(list));
    queueRunUpload(rec); flushRunUploads();
  } catch(e){ /* storage full/unavailable */ }
}

// ---- Automatic play data (Oct 15, Jeremy): with the player's consent, each finished run is posted to a Google
// Apps Script web app that files it in Jeremy's "Dungeon Scramble Play Data" Sheet (tools/playdata/apps_script.gs).
// Off until PLAYDATA_URL is set. Same record as Export Play Data: no names, only the random per-device id.
// Runs wait in a queue (localStorage) and are retried on the next launch when the phone is offline.
const PLAYDATA_URL = BUILD.playables ? '' : 'https://script.google.com/macros/s/AKfycbws5ueTvJMc1mg7L2wANbdWtYDJDHIXiSwl90iqsJZ7KzEEhOwzV-UYOMe6nVjnYKwa/exec'; // Dec 26: YouTube Playables allows no calls to outside servers, so that build neither asks nor sends
const SHARE_KEY = 'dungeonScrambleShareData_v1';      // 'yes' | 'no' | missing (not asked yet)
const UPLOAD_QUEUE_KEY = 'dungeonScrambleUploadQueue_v1';
const UPLOADED_KEY = 'dungeonScrambleUploaded_v1';
function shareDataPref(){ try{ return localStorage.getItem(SHARE_KEY); }catch(e){ return null; } }
function setShareData(on, alsoRunId){
  try{ localStorage.setItem(SHARE_KEY, on ? 'yes' : 'no'); }catch(e){}
  // Release prep (Oct 21): opting in covers runs finished from now on only. Runs already on the device are marked
  // as not-to-send, so saying yes never uploads a back-catalog the player didn't know about.
  // Oct 25 (Jeremy): the end-of-run question also covers the run just finished ("this run and future ones"), passed as
  // alsoRunId, so a new player's first run can be sent. The Settings switch still covers future runs only.
  if(on){
    try{
      const done = JSON.parse(localStorage.getItem(UPLOADED_KEY)||'[]');
      getTelemetryRuns().forEach(r=>{ if(r && r.runId && r.runId!==alsoRunId && !done.includes(r.runId)) done.push(r.runId); });
      while(done.length>200) done.shift();
      localStorage.setItem(UPLOADED_KEY, JSON.stringify(done));
      localStorage.setItem('dungeonScrambleUploadConfirm_v2', '1'); // and resendUnconfirmedRuns() must not re-queue them
      const rec = alsoRunId && getTelemetryRuns().find(r=>r && r.runId===alsoRunId);
      if(rec){ queueRunUpload(rec); flushRunUploads(); }
    }catch(e){}
  }
}
// Oct 16, 1.41.44: runs marked sent by the old blind upload may never have arrived; forget those marks once and
// re-queue every run on the device (the server skips any it already has).
function resendUnconfirmedRuns(){
  try{
    if(localStorage.getItem('dungeonScrambleUploadConfirm_v2') || shareDataPref()!=='yes') return;
    localStorage.setItem('dungeonScrambleUploadConfirm_v2', '1');
    localStorage.removeItem(UPLOADED_KEY);
    getTelemetryRuns().forEach(queueRunUpload);
  }catch(e){}
}
function queueRunUpload(rec){
  try{
    if(!PLAYDATA_URL || !rec || shareDataPref()!=='yes') return;
    const done = JSON.parse(localStorage.getItem(UPLOADED_KEY)||'[]'), q = JSON.parse(localStorage.getItem(UPLOAD_QUEUE_KEY)||'[]');
    if(done.includes(rec.runId) || q.some(r=>r.runId===rec.runId)) return;
    q.push(rec); while(q.length > MAX_TELE_RUNS) q.shift();
    localStorage.setItem(UPLOAD_QUEUE_KEY, JSON.stringify(q));
  }catch(e){}
}
let _flushing = false;
function flushRunUploads(){
  try{
    if(_flushing || !PLAYDATA_URL || shareDataPref()!=='yes' || (typeof navigator!=='undefined' && navigator.onLine===false)) return;
    const q = JSON.parse(localStorage.getItem(UPLOAD_QUEUE_KEY)||'[]'); if(!q.length) return;
    _flushing = true;
    const rec = q[0];
    const body = JSON.stringify({ kind:'run', player:getTelePlayerId(), name:getTesterName() || undefined, screen:(typeof window!=='undefined' ? window.innerWidth+'x'+window.innerHeight : ''), rec });
    // text/plain: a "simple" request, so no CORS preflight. Apps Script answers through a redirect that allows any origin,
    // so the reply can be read: a run only counts as sent when the server says ok/duplicate (or ignored: a bad record, no use retrying) (Oct 16: with no-cors a
    // failing server looked like success and the run was dropped). Anything else stays queued for the next launch.
    fetch(PLAYDATA_URL, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body }).then(r=>r.text()).then(txt=>{
      if(!/^(ok|duplicate|ignored)$/.test(String(txt||'').trim())){ _flushing = false; return; }
      try{
        const q2 = JSON.parse(localStorage.getItem(UPLOAD_QUEUE_KEY)||'[]').filter(r=>r.runId!==rec.runId);
        localStorage.setItem(UPLOAD_QUEUE_KEY, JSON.stringify(q2));
        const done = JSON.parse(localStorage.getItem(UPLOADED_KEY)||'[]'); done.push(rec.runId); while(done.length>200) done.shift();
        localStorage.setItem(UPLOADED_KEY, JSON.stringify(done));
      }catch(e){}
      _flushing = false; flushRunUploads();
    }, ()=>{ _flushing = false; }); // offline or blocked: try again next launch
  }catch(e){ _flushing = false; }
}

// Live copy of the run in progress (Nov 9, Jeremy: players who quit mid-run were invisible because only finished runs
// were sent). With consent, a copy with outcome 'in_progress' is posted when a room starts (at most every 4 minutes) and
// when the page is hidden or closed; the server replaces it with each newer copy and finally with the finished run.
// Not queued and not marked sent, so the finished run still goes out as usual.
let _liveSentAt = 0;
function sendLiveRun(why){
  try{
    if(!PLAYDATA_URL || shareDataPref()!=='yes' || !S || !S.tele || !S.origin || !S.klass) return;
    if(S.screen==='victory' || S.screen==='gameover' || S.screen==='demoEnd' || S.screen==='unlock') return;
    if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleLiveTest')) return;
    const now = Date.now(), gap = why==='hide' ? 15000 : why==='fight' ? 60000 : 240000; // Dec 2: leaving the page within a minute of the last copy was never recorded (hide waited 60 s)
    if(now - _liveSentAt < gap) return;
    _liveSentAt = now;
    const rec = { runId:S.tele.runId, startedAt:S.tele.startedAt, endedAt:now, version:S.tele.version, origin:S.origin.name, klass:S.klass.name,
      outcome:'in_progress', build:buildFlavour(), floorReached:S.floorIdx+1, runNo:((S.tele.events.find(e=>e.e==='run_start')||{}).runNo)||null,
      depth:(typeof currentDepth==='function') ? currentDepth() : 1, stats:{...S.stats, damageDealt:Math.round(S.stats.damageDealt)},
      relics:(S.relics||[]).slice(), events:S.tele.events };
    const body = JSON.stringify({ kind:'run', player:getTelePlayerId(), name:getTesterName() || undefined, screen:(typeof window!=='undefined' ? window.innerWidth+'x'+window.innerHeight : ''), rec });
    if(why==='hide' && navigator.sendBeacon){ navigator.sendBeacon(PLAYDATA_URL, new Blob([body], {type:'text/plain;charset=utf-8'})); return; }
    fetch(PLAYDATA_URL, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body, keepalive: body.length < 60000 }).catch(()=>{});
  }catch(e){}
}
if(typeof document!=='undefined') document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden') sendLiveRun('hide'); });

// Everything a tester needs to hand over: finished runs, the in-progress
// run (if any), and lifetime totals.
function buildPlayDataExport(){
  const runs = getTelemetryRuns();
  let inProgress = null;
  try{
    if(S && S.tele && S.screen!=='victory' && S.screen!=='gameover' && S.origin){
      inProgress = { runId:S.tele.runId, startedAt:S.tele.startedAt, version:S.tele.version, origin:S.origin.name, klass:S.klass.name,
        outcome:'in_progress', build:buildFlavour(), floorReached:S.floorIdx+1, stats:{...S.stats, damageDealt:Math.round(S.stats.damageDealt)}, events:S.tele.events };
    }
  } catch(e){}
  return {
    game: 'Dungeon Scramble', exportFormat: 1, version: (typeof GAME_VERSION!=='undefined'?GAME_VERSION:''),
    exportedAt: new Date().toISOString(), playerId: getTelePlayerId(), testerName: getTesterName() || undefined,
    device: { viewport: [window.innerWidth, window.innerHeight], touch: ('ontouchstart' in window) },
    lifetime: META.lifetime, achievementsUnlocked: Object.keys(META.achievements||{}),
    summary: summarizePlayData(runs), runs, inProgress,
  };
}
// Headline numbers for a tester's export (Oct 13, from the balance literature review): where runs end by floor, the
// win rate over the first 10 runs, how often each offered item is taken, and how deaths split between warned and
// unwarned turns. Computed from the stored runs; abandoned runs (Abandon Run) are counted separately.
function summarizePlayData(runs){
  try{
    const done = runs.filter(r=>r.outcome==='victory' || r.outcome==='defeat');
    const byFloor = {1:{reached:0,died:0},2:{reached:0,died:0},3:{reached:0,died:0}};
    done.forEach(r=>{ for(let f=1; f<=Math.min(3, r.floorReached||1); f++) byFloor[f].reached++; if(r.outcome==='defeat') byFloor[Math.min(3, r.floorReached||1)].died++; });
    const first = done.slice().sort((a,b)=>(a.runNo||1e9)-(b.runNo||1e9) || a.startedAt-b.startedAt).slice(0,10);
    const take = {};
    const note = (kind, offered, picked)=>{ (offered||[]).forEach(n=>{ const k = kind+': '+n; const t = take[k] || (take[k] = {offered:0, taken:0}); t.offered++; if(n===picked) t.taken++; }); };
    // downs = times HP hit 0 (a Back Pocket roll can still save you). warningShownAtGo: the lethal warning was up when Go
    // was pressed; warningClearedByPath: it was up at turn start, the sent path cleared it, and you still went down
    // (a preview miss worth checking); neverWarned: no warning at all (the deaths that feel unfair).
    const deaths = {downs:0, warningShownAtGo:0, warningClearedByPath:0, neverWarned:0, fromDot:0};
    runs.forEach(r=>(r.events||[]).forEach(e=>{
      if(e.e==='loot_pick') note('loot', e.offered, e.picked);
      if(e.e==='relic_pick') note('relic', e.offered, e.picked);
      if(e.e==='shrine_choice') note('shrine option', e.offered, e.picked);
      if(e.e==='player_down'){ deaths.downs++; if(e.cause==='dot') deaths.fromDot++;
        if(e.lethalGo) deaths.warningShownAtGo++; else if(e.lethalStart) deaths.warningClearedByPath++; else deaths.neverWarned++; }
    }));
    return { runsFinished: done.length, runsAbandoned: runs.filter(r=>r.outcome==='abandoned').length,
      wins: done.filter(r=>r.outcome==='victory').length, floorFunnel: byFloor,
      firstTenRuns: { runs: first.length, wins: first.filter(r=>r.outcome==='victory').length },
      deaths, takeRates: take };
  }catch(e){ return null; }
}

// ---- Run history -- a small persisted log of finished runs (win or lose),
// separate from the save file (which only tracks the CURRENT in-progress
// run and is cleared the moment a run ends). Survives across runs so a
// player can see how past attempts went. ----
const RUN_HISTORY_KEY = 'dungeonScrambleRunHistory_v1';
const MAX_RUN_HISTORY = 20;

// Spelling fixes (Dec 12, Jeremy): saved progress (Bestiary, history, heroes, a run in progress) still has the old names.
const NAME_FIXES = [['Filement Bunny','Filament Bunny'], ['Anti-Euclidian Space','Anti-Euclidean Space']];
function fixOldNames(raw){ if(typeof raw!=='string') return raw; for(const [a,b] of NAME_FIXES) if(raw.indexOf(a)>=0) raw = raw.split(a).join(b); return raw; }
function getRunHistory(){
  try{ return JSON.parse(fixOldNames(localStorage.getItem(RUN_HISTORY_KEY))) || []; }
  catch(e){ return []; }
}

// Called once when a run ends (victory or defeat), before the save file is
// cleared, so it can pull the run's final stats off S.
function recordRunHistory(outcome){
  recordDepthResult(outcome);
  finalizeTelemetry(outcome);
  try{
    const list = getRunHistory();
    list.unshift({
      date: Date.now(),
      charName: S.charName || '',
      origin: S.origin.name,
      klass: S.klass.name,
      outcome, // 'victory' | 'defeat' | 'demo' (the free demo's last boss beaten)
      floorReached: S.floorIdx+1,
      killedBy: outcome==='defeat' ? (S.stats.killedBy || null) : null, // Nov 12: shown on the Records card
      turnsTaken: S.stats.turnsTaken,
      damageDealt: Math.round(S.stats.damageDealt),
      encountersDefeated: S.stats.encountersDefeated,
      shrinesVisited: S.stats.shrinesVisited,
      overkills: S.stats.overkills,
      lootCollected: S.stats.lootCollected,
      depth: currentDepth(),
      score: (S.depthResult && S.depthResult.score) || 0,
    });
    if(list.length > MAX_RUN_HISTORY) list.length = MAX_RUN_HISTORY;
    localStorage.setItem(RUN_HISTORY_KEY, JSON.stringify(list));
  } catch(e){ /* storage unavailable/full -- history is a bonus, fail silently */ }
}

// Hall of Heroes (Dec 6, Jeremy: "a gallery of heroes ... the victory image of the winners and their items"): each win
// keeps what its victory picture needs -- the portrait (which look of which origin, or a small uploaded picture), the
// class, the loot dice it ended with (gear and trophies), its relics -- so the gallery can redraw that scene.
const HEROES_KEY = 'dungeonScrambleHeroes_v1', MAX_HEROES = 60;
function getHeroes(){ try{ const v = JSON.parse(fixOldNames(localStorage.getItem(HEROES_KEY)) || '[]'); return Array.isArray(v) ? v : []; }catch(e){ return []; } }
function recordHero(){
  try{
    const p = S.portrait || {}, por = (p.origin && p.idx!=null) ? { origin:p.origin, idx:p.idx } : (p.img && !p.placeholder && String(p.img).length < 160000 ? { img:p.img } : null);
    const own = [...(S.tray||[]).map(c=>c && !c.minion && c.die), ...(S.backPocket||[])].filter(d=> d && typeof LOOT_ART!=='undefined' && LOOT_ART[d.name]);
    const seen = new Set(), dice = []; own.forEach(d=>{ if(!seen.has(d.name)){ seen.add(d.name); dice.push({ name:d.name, cat:d.cat }); } });
    const list = getHeroes();
    list.unshift({ date:Date.now(), name:(S.charName||'').trim(), origin:S.origin.id, originName:S.origin.name, klass:S.klass.id, className:S.klass.name,
      portrait:por, dice, relics:(S.relics||[]).slice(), depth:currentDepth(), turns:S.stats.turnsTaken, damage:Math.round(S.stats.damageDealt||0), daily:!!S.daily });
    if(list.length > MAX_HEROES) list.length = MAX_HEROES;
    localStorage.setItem(HEROES_KEY, JSON.stringify(list));
  }catch(e){ /* the gallery is a bonus: fail quietly */ }
}
function clearRunHistory(){
  try{ localStorage.removeItem(RUN_HISTORY_KEY); } catch(e){}
}

// ---- Lifetime meta-progression: cumulative stats + unlockable Achievements
// that persist across every run ever played (separate from RUN_HISTORY,
// which only keeps the most recent MAX_RUN_HISTORY runs' details). Nothing
// here is spendable/gameplay-affecting -- it's a record of what the player
// has done, surfaced in the Achievements modal (see openAchievementsModal
// in render.js).
const META_KEY = 'dungeonScrambleMeta_v1';
const DEFAULT_LIFETIME = {
  runsPlayed:0, victories:0, bestFloorReached:0, totalDamageDealt:0,
  totalEncountersDefeated:0, totalOverkills:0, totalShrinesVisited:0,
  victoriesByOrigin:{}, victoriesByClass:{},
  bestTurnDamage:0, bestOverkillBy:0, bestPathLen:0, totalClever:0, trainings:0, winStreak:0, bestWinStreak:0,
};
function loadMeta(){
  try{
    const raw = localStorage.getItem(META_KEY);
    if(!raw) return { lifetime: {...DEFAULT_LIFETIME}, achievements: {}, favoriteBoons: [], relicsFound: [] };
    const parsed = JSON.parse(fixOldNames(raw)) || {};
    return {
      lifetime: {...DEFAULT_LIFETIME, ...(parsed.lifetime||{})},
      achievements: parsed.achievements || {},
      favoriteBoons: Array.isArray(parsed.favoriteBoons) ? parsed.favoriteBoons : [],
      relicsFound: Array.isArray(parsed.relicsFound) ? parsed.relicsFound : [],
      bestiary: (parsed.bestiary && typeof parsed.bestiary==='object') ? parsed.bestiary : {},
      secrets: (parsed.secrets && typeof parsed.secrets==='object') ? parsed.secrets : {}, // Dec 12: codes from the ARG (codexSecret)
      classRuns: (parsed.classRuns && typeof parsed.classRuns==='object') ? parsed.classRuns : {},
      coachSeen: (parsed.coachSeen && typeof parsed.coachSeen==='object') ? parsed.coachSeen : {},
      renown: Math.max(0, +parsed.renown||0),
      daily: (parsed.daily && typeof parsed.daily==='object') ? parsed.daily : {},
      // Nov 27: these two were dropped on load, so the first-relic hint came back every time the game was reopened
      relicHintSeen: +parsed.relicHintSeen || 0,
      lootHelpShown: +parsed.lootHelpShown || 0,
      floorNotes: Array.isArray(parsed.floorNotes) ? parsed.floorNotes : [],
      lootOffers: (parsed.lootOffers && typeof parsed.lootOffers==='object') ? parsed.lootOffers : {}, // Dec 18: times each loot die was offered, all runs
    };
  } catch(e){ return { lifetime: {...DEFAULT_LIFETIME}, achievements: {}, favoriteBoons: [], relicsFound: [] }; }
}
let META = loadMeta();
// Secret codes (Dec 12, the Deep Kaiju ARG, docs/release/social/arg.md): only a hash is in the game, so reading the
// script doesn't give the code away. Normalised: letters and digits only, upper case.
const SECRET_CODES = { 2039252997: 'kaiju' };
function secretHash(t){ let h = 2166136261; for(const c of String(t||'').toUpperCase().replace(/[^A-Z0-9]/g,'')){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function redeemSecret(t){ const id = SECRET_CODES[secretHash(t)]; if(!id) return null; if(!META.secrets) META.secrets = {}; const fresh = !META.secrets[id]; META.secrets[id] = META.secrets[id] || Date.now(); saveMeta(); try{ teleLog('secret', {id, fresh}); }catch(e){} return {id, fresh}; }
function hasSecret(id){ return !!(META.secrets && META.secrets[id]); }
function saveMeta(){
  if(SAVES_CLOSED) return;
  try{ localStorage.setItem(META_KEY, JSON.stringify(META)); } catch(e){ /* best-effort, same as prefs/history */ }
}
// Bestiary (Oct 13): every monster/trap/boss you've met, beaten, or been beaten by (Codex -> Bestiary).
const ABILITY_COACH_RUNS = 3;
function bestiaryNote(name, field){
  if(!name) return;
  if(!META.bestiary) META.bestiary = {};
  const b = META.bestiary[name] || (META.bestiary[name] = {met:0, won:0, lost:0});
  b[field] = (b[field]||0) + 1; saveMeta();
}

// Each entry's check() runs against META.lifetime (the cumulative totals
// below) every time recordMetaProgress() is called -- i.e. once per
// finished run. Order here is also display order in the Achievements modal.
const EXHAUST_TURNS = 5, EXHAUST_SHARE = 0.25; // Method of Exhaustion (Nov 29)
const ACHIEVEMENTS = [
  {id:'first_blood', name:'First Blood', desc:'Defeat your first encounter.',
    check: L => L.totalEncountersDefeated>=1},
  // Dec 31 (Jeremy: "Do 1245", first five minutes): small first-time medals a first run earns early, on the spot (medalNow)
  {id:'first_path5', name:'Pentagonal Path', desc:'Send a path of 5 or more dice.', check: L => (L.bestPathLen||0)>=5},
  {id:'first_overkill', name:'Remainder Theorem', desc:'Land an Overkill.', check: L => (L.totalOverkills||0)>=1},
  {id:'first_relic', name:'Handy Lemma', desc:'Take a Relic from a Shrine.', check: () => false},
  {id:'first_victory', name:'Dungeon Conqueror', desc:'Win a run.',
    check: L => L.victories>=1},
  {id:'all_origins', name:'Jack of All Trades', desc:'Win a run with every Origin.',
    check: L => ['dwarf','gnome','halfling','pixie'].every(id=>(L.victoriesByOrigin[id]||0)>0)},
  {id:'all_classes', name:'Master Tactician', desc:'Win a run with each starting Class: Guard, Armsmaster, Dungeoneer and Arcanist.',
    check: L => ['guard','armsmaster','dungeoneer','arcanist'].every(id=>(L.victoriesByClass[id]||0)>0)},
  {id:'floor_3', name:'Into the Deep', desc:'Reach Floor 3 in a single run.',
    check: L => L.bestFloorReached>=3},
  {id:'overkill_10', tier:'bronze', name:'Overkill Enthusiast', desc:'Land 10 Overkills, lifetime.',
    check: L => L.totalOverkills>=10},
  {id:'shrines_25', tier:'bronze', name:'Shrine Seeker', desc:'Visit 25 Shrines, lifetime.',
    check: L => L.totalShrinesVisited>=25},
  {id:'monster_hunter_100', tier:'bronze', name:'Monster Hunter', desc:'Defeat 100 encounters, lifetime.',
    check: L => L.totalEncountersDefeated>=100},
  {id:'veteran_10', tier:'bronze', name:'Veteran Adventurer', desc:'Play 10 runs.',
    check: L => L.runsPlayed>=10},
  {id:'damage_1000', tier:'bronze', name:'Heavy Hitter', desc:'Deal 1,000 damage, lifetime.',
    check: L => L.totalDamageDealt>=1000},
  // Deliberately requires 2 victories (with different Origins), not just
  // one -- floor_3 above is reached on the way to *any* win (and even by
  // dying on Floor 3 without winning), so it's actually easier than
  // first_victory, not harder. This is the one that's genuinely a step up
  // from "win a run," which is what lets it gate Pixie behind something
  // that unlocks strictly after Halfling (see isOriginUnlocked() below).
  // Nov 24: this week's systems
  {id:'clever_25', name:'Sharp Mind', desc:'Make 25 clever plays (Exact!, Perfect Block!, Called it!, Clever route!), lifetime.',
    check: L => (L.totalClever||0)>=25},
  {id:'daily_7', name:'Daily Devotion', desc:'Play the Daily Dungeon 7 days in a row.',
    check: L => (typeof dailyStreak==='function' ? dailyStreak() : 0)>=7},
  {id:'rank_irrational', name:'Irrational Number', desc:'Reach the Irrational rank.',
    check: L => (META.renown||0) >= (RANKS.find(r=>r.name==='Irrational')||{at:1e9}).at},
  // Nov 25: foe rules and the Daily Dungeon
  {id:'rule_breaker', name:'Rule Breaker', desc:'Beat every foe that follows a rule (Null Hypothesis, Odd Permutation, Most Wanted, Zero-Sum Game, Pythagorean Theorem, Asymptote).',
    check: L => { const [n, of] = ruleFoesBeaten(); return of>0 && n>=of; }},
  {id:'daily_win', name:'Daily Conqueror', desc:'Win a Daily Dungeon on its scored try.',
    check: L => Object.values(META.daily||{}).some(r=>r && r.outcome==='victory')},
  {id:'daily_30', name:'Creature of Habit', desc:'Play the Daily Dungeon 30 days in a row.',
    check: L => (typeof dailyStreak==='function' ? dailyStreak() : 0)>=30},
  {id:'origin_duo', name:'Two Roads', desc:'Win a run with 2 different Origins.',
    check: L => Object.values(L.victoriesByOrigin||{}).filter(n=>n>0).length>=2},
  // Nov 25 (Dylan's notes): tiered medals. A medal with `tier` is a step of the one before it ('silver' and 'gold' go up
  // from the bronze original); the Achievements screen colors the coin by tier. Plus the one-path feats, Exact! kills,
  // Depth wins and the full-game purchase (store app only: `only`).
  {id:'overkill_50', name:'Overkill Devotee', tier:'silver', desc:'Land 50 Overkills, lifetime.', check: L => L.totalOverkills>=50},
  {id:'overkill_200', name:'Overkill Legend', tier:'gold', desc:'Land 200 Overkills, lifetime.', check: L => L.totalOverkills>=200},
  {id:'damage_10000', name:'Heavier Hitter', tier:'silver', desc:'Deal 10,000 damage, lifetime.', check: L => L.totalDamageDealt>=10000},
  {id:'damage_50000', name:'Heaviest Hitter', tier:'gold', desc:'Deal 50,000 damage, lifetime.', check: L => L.totalDamageDealt>=50000},
  {id:'monster_hunter_500', name:'Monster Slayer', tier:'silver', desc:'Defeat 500 encounters, lifetime.', check: L => L.totalEncountersDefeated>=500},
  {id:'monster_hunter_1500', name:'Monster Bane', tier:'gold', desc:'Defeat 1,500 encounters, lifetime.', check: L => L.totalEncountersDefeated>=1500},
  {id:'veteran_50', name:'Seasoned Adventurer', tier:'silver', desc:'Play 50 runs.', check: L => L.runsPlayed>=50},
  {id:'veteran_150', name:'Living Legend', tier:'gold', desc:'Play 150 runs.', check: L => L.runsPlayed>=150},
  {id:'shrines_100', name:'Pilgrim', tier:'silver', desc:'Visit 100 Shrines, lifetime.', check: L => L.totalShrinesVisited>=100},
  {id:'exact_10', tier:'bronze', name:'Exact Change', desc:'Land 10 Exact! kills (not one point of damage wasted), lifetime.', check: L => (L.totalExact||0)>=10},
  {id:'exact_50', name:'Precise Change', tier:'silver', desc:'Land 50 Exact! kills, lifetime.', check: L => (L.totalExact||0)>=50},
  {id:'exact_150', name:'Perfect Change', tier:'gold', desc:'Land 150 Exact! kills, lifetime.', check: L => (L.totalExact||0)>=150},
  {id:'path_man10', name:'Light on Your Feet', desc:'Use 10 Maneuvers in one path.', check: L => (L.bestPathMan||0)>=10},
  {id:'path_hit10', name:'Flurry of Blows', desc:'Use 10 Hit dice in one path.', check: L => (L.bestPathHit||0)>=10},
  {id:'path_bc5', name:'Chain Reaction', desc:'Use 5 Boost or Combo dice in one path.', check: L => (L.bestPathBC||0)>=5},
  {id:'depth_1', tier:'bronze', name:'Going Deeper', desc:'Win a run at Depth 1 or deeper.', check: L => depthLabel(DEPTH_BEST.overall) >= 1},
  {id:'depth_5', name:'The Deep End', tier:'silver', desc:'Win a run at Depth 5 or deeper.', check: L => depthLabel(DEPTH_BEST.overall) >= 5},
  {id:'depth_10', name:'Bottomless', tier:'gold', desc:'Win a run at Depth 10 or deeper.', check: L => depthLabel(DEPTH_BEST.overall) >= 10},
  // Nov 29 (Jeremy): win by chipping away, the way Eudoxus and Archimedes closed in on a circle with ever-finer polygons
  {id:'exhaustion', name:'Method of Exhaustion', desc:`Defeat a foe over ${EXHAUST_TURNS} or more turns without any one turn dealing more than a quarter of its health.`, check: L => (L.totalExhaustion||0)>=1},
  {id:'patron', name:'Patron of the Guild', desc:'Unlock the whole dungeon. Thank you!', only: ()=> BUILD.app, check: L => BUILD.app && hasFullGame()},
];
// the medals this build shows (the purchase medal only exists in the store app)
function achievementsShown(){ return ACHIEVEMENTS.filter(a=> !a.only || a.only()); }

// Steam (Nov 25): the desktop app forwards these to Steam (steam/main.js); the API name is the id in upper case.
function steamAchievement(id){ try{ if(typeof window!=='undefined' && window.DSDesktop && window.DSDesktop.achievement) window.DSDesktop.achievement(String(id).toUpperCase()); }catch(e){} }
function steamAchievementsSync(){ try{ if(typeof window!=='undefined' && window.DSDesktop && window.DSDesktop.achievements) window.DSDesktop.achievements(Object.keys(META.achievements||{}).map(id=> id.toUpperCase())); }catch(e){} }
function checkAchievements(){
  const newlyUnlocked = [];
  achievementsShown().forEach(a=>{
    if(META.achievements[a.id]) return;
    if(a.check(META.lifetime)){
      META.achievements[a.id] = { date: Date.now() };
      newlyUnlocked.push(a);
    }
  });
  if(newlyUnlocked.length) saveMeta();
  newlyUnlocked.forEach(a=> steamAchievement(a.id));
  return newlyUnlocked;
}

// Dec 31: a medal earned mid-run unlocks at once, with a pop-up (showMedalToast), and is listed on the end screen too
function medalNow(id){
  try{
    if(!META || !META.achievements || META.achievements[id] || !S) return;
    const a = ACHIEVEMENTS.find(x=>x.id===id); if(!a || (a.only && !a.only())) return;
    META.achievements[id] = { date: Date.now() }; saveMeta(); steamAchievement(id);
    (S.medalsRun = S.medalsRun || []).push(id);
    teleLog('medal', {id});
    if(typeof showMedalToast==='function') showMedalToast(a);
  }catch(e){}
}

// ---- Origin unlocks + Starting Boon tiers -- both derived live from
// META.lifetime/META.achievements rather than their own stored flag, so
// there's nothing to migrate: a player who already has e.g. a recorded
// victory from before this existed is unlocked immediately, no reset.
// Dwarf/Gnome stay available from the very first run (a new player still
// gets 2 Origins x 4 Classes = 8 starting combos); Halfling and Pixie are
// the unlockable ones, in escalating order (see the origin_duo comment
// above for why Pixie isn't gated on floor_3). ----
function isOriginUnlocked(originId){
  if(originId==='dwarf' || originId==='gnome') return true;
  if(originId==='halfling') return META.lifetime.victories>=1;
  if(originId==='pixie') return !!META.achievements['origin_duo'];
  return true;
}
// Which Loot Dice tiers a player may pick a Starting Boon from (Setup
// screen) -- reuses the same milestones as 3 existing Achievements
// (first_victory, floor_3, all_origins) rather than inventing new ones, so
// the tiers unlock on a curve that's already been designed/tuned: Alloy
// after your first win, Gilded once you've seen Floor 3, Magic only once
// you've won with every Origin (hard -- intentionally the capstone).
function unlockedBoonTiers(){
  const L = META.lifetime;
  const tiers = [];
  if(L.victories>=1) tiers.push('alloy');
  if(L.bestFloorReached>=3) tiers.push('gilded');
  if(['dwarf','gnome','halfling','pixie'].every(id=>(L.victoriesByOrigin[id]||0)>0)) tiers.push('magic');
  return tiers;
}
const BOON_TIER_POOLS = {alloy:ALLOY, gilded:GILDED, magic:MAGIC};
const BOON_TIER_LABELS = {alloy:'Alloy', gilded:'Gilded', magic:'Magic'};
// ---- Starting Boon favorites (Setup screen's runic carousel) -- purely a
// browsing convenience (favorited dice float to the front so a returning
// player doesn't have to scroll past the rest of their discovered pool to
// find a go-to pick again), not a gameplay unlock -- so it lives as its own
// top-level META list rather than under META.lifetime, which only tracks
// earned progress feeding the real unlock checks above.
function isFavoriteBoon(name){ return META.favoriteBoons.includes(name); }
function toggleFavoriteBoon(name){
  const i = META.favoriteBoons.indexOf(name);
  if(i>=0) META.favoriteBoons.splice(i,1); else META.favoriteBoons.push(name);
  saveMeta();
}
function findLootDieByName(name){
  return ALLOY.find(d=>d.name===name) || GILDED.find(d=>d.name===name) || MAGIC.find(d=>d.name===name) || null;
}

// ---- Reset Progress (Settings) -- wipes every earned-over-time thing so a
// player can re-experience the unlock curve from scratch: lifetime stats +
// Achievements (META), the Dice Compendium's discovered set, Run History,
// favorited boons, and any in-progress run/carryover. Deliberately leaves
// PREFS (sound/reduced-motion) and the tutorial-seen flag alone -- those
// are player settings, not progress. Caller reloads the page afterward so
// every in-memory global (META, DISCOVERED_DICE, S, ...) re-derives from
// the now-empty storage rather than needing to be reset by hand here.
function resetAllProgress(){
  clearSave();
  clearRunHistory();
  try{ localStorage.removeItem(CARRYOVER_KEY); } catch(e){}
  try{ localStorage.removeItem(META_KEY); } catch(e){}
  try{ localStorage.removeItem(DISCOVERED_DICE_KEY); } catch(e){}
  try{ localStorage.removeItem(DIE_COPIES_KEY); } catch(e){}
  try{ if(typeof DEPTH_BEST_KEY!=='undefined') localStorage.removeItem(DEPTH_BEST_KEY); } catch(e){} // depth bests too: class badges, dice finishes, depth limit (Oct 14 fix)
  try{ localStorage.setItem('dungeonScrambleSymbolsSeen_v1','[]'); } catch(e){} // relearn symbols after a full reset
  try{ [HEROES_KEY, SEEN_KEY, LAST_DEPTH_KEY, NEXT_DEPTH_KEY].forEach(k=> localStorage.removeItem(k)); }catch(e){} // Dec 23: the Hall of Heroes and the NEW! tags outlived a reset
  DIE_COPIES = {};
}

// ---- Debug-mode unlock-everything: fires once when the Setup screen's
// secret debug-class trigger (5 clicks on "Choose Your Class") is armed --
// see render.js. Drives every Origin-unlock/Boon-tier gate through its own
// real META.lifetime thresholds (rather than only flipping achievement
// flags) so the unlocked state stays internally consistent with everything
// else that reads META.lifetime -- isOriginUnlocked() and
// unlockedBoonTiers() need no changes of their own to see it. Also marks
// every Loot die as discovered so the Dice Compendium shows it all. This
// DOES persist to the real save (localStorage, same as any other lifetime
// progress) -- debug mode is a developer/testing tool reached only by the
// secret click sequence, not something a normal player can stumble into.
function debugUnlockEverything(){
  const L = META.lifetime;
  L.runsPlayed = Math.max(L.runsPlayed, 10);
  L.victories = Math.max(L.victories, 10);
  L.bestFloorReached = 3;
  L.totalDamageDealt = Math.max(L.totalDamageDealt, 1000);
  L.totalEncountersDefeated = Math.max(L.totalEncountersDefeated, 100);
  L.totalOverkills = Math.max(L.totalOverkills, 10);
  L.totalShrinesVisited = Math.max(L.totalShrinesVisited, 25);
  ['dwarf','gnome','halfling','pixie'].forEach(id=>{ L.victoriesByOrigin[id] = Math.max(L.victoriesByOrigin[id]||0, 1); });
  ['guard','armsmaster','dungeoneer','arcanist'].forEach(id=>{ L.victoriesByClass[id] = Math.max(L.victoriesByClass[id]||0, 1); });
  checkAchievements();
  // Belt-and-suspenders: flag every achievement directly too, in case a
  // future achievement's check() doesn't line up with the thresholds above
  // (so "unlock everything" never silently misses one).
  ACHIEVEMENTS.forEach(a=>{ if(!META.achievements[a.id]) META.achievements[a.id] = { date: Date.now() }; });
  markDiceDiscovered([...ALLOY, ...GILDED, ...MAGIC]);
  [...ALLOY, ...GILDED, ...MAGIC].forEach(d=>{ DIE_COPIES[d.name] = Math.max(dieCopies(d.name), BOON_COPIES_NEEDED); });
  try{ localStorage.setItem(DIE_COPIES_KEY, JSON.stringify(DIE_COPIES)); }catch(e){}
  saveMeta();
}

// Called exactly once per finished run (from renderVictory/renderGameOver,
// each already guarded against re-firing on re-render) with S still intact
// (before clearSave() wipes the in-progress run). Returns any Achievements
// newly unlocked by this run, for the caller to announce.
// ---- Guild Rank (data.js RANKS): helpers ----
function rankIndexFor(renown){ let k = 0; RANKS.forEach((r,i)=>{ if(renown >= r.at) k = i; }); return k; }
function rankNow(){ return rankIndexFor(META.renown||0); }
function hasRankGift(g){ if(DAILY_STARTING) return false; /* Dec 23 (Jeremy): no rank gifts in the Daily, practice included */ const k = rankNow(); return RANKS.slice(0, k+1).some(r=> r.gift===g); }
function renownForRun(outcome){
  const st = S.stats || {}, R = RENOWN;
  const base = R.run + (st.encountersDefeated||0)*R.foe + (st.bossesDefeated||0)*R.boss + (S.floorIdx||0)*R.floor + (outcome==='victory' ? R.win : outcome==='demo' ? R.demo : 0);
  return Math.round(base * (1 + R.depthMul * depthLabel(currentDepth()))); // the Depth players see (internal depth 1 = Depth 0)
}
// Guild Rank: every finished run earns renown (wins, losses and the demo's end alike); S.renownGain drives the end
// screens. Also files the Daily Dungeon result. Called once per run (recordMetaProgress, renderDemoEnd).
function awardRenown(outcome){
  { const before = META.renown||0, gain = (S.klass && S.klass.debug) ? 0 : renownForRun(outcome);
    META.renown = before + gain; const r0 = rankIndexFor(before), r1 = rankIndexFor(META.renown);
    S.renownGain = { before, gain, after: META.renown, ranksUp: RANKS.slice(r0+1, r1+1).map(r=>r.name) }; }
  if(S.daily){ if(outcome==='defeat') dailyMark('X'); dailyRecord(outcome); }
  saveMeta();
}
// Class unlocks (Nov 25, Jeremy: build the unlocks; the Medic is the easier start that comes early, like a gentler
// character in other roguelikes). The four starting classes are always open; each new class has its own goal, picked to
// fill a gap in the rewards: runs played, the Daily, Guild Ranks, the rule-following foes, Depth. ?proto=1 (or
// localStorage dungeonScrambleProto) opens them all for testing.
// how many of the foes that follow a rule this player has beaten, and how many there are (Rule Breaker, the Alchemist)
function ruleFoesBeaten(){
  const B = META.bestiary||{}, all = [...FLOOR1_ENEMIES,...FLOOR2_ENEMIES,...FLOOR3_ENEMIES,...FLOOR1_TRAPS,...FLOOR2_TRAPS,...FLOOR3_TRAPS].filter(e=>e.rule);
  return [all.filter(e=>B[e.name] && B[e.name].won>0).length, all.length];
}
// at: progress toward the goal [so far, needed], shown on the locked class (Dec 23); unit: a word after the numbers
const CLASS_UNLOCKS = {
  medic:     { hint:'Play 10 runs to unlock.', at:()=>[META.lifetime.runsPlayed||0, 10], ok:()=> (META.lifetime.runsPlayed||0) >= 10 },
  trickster: { hint:'Play 5 Daily Dungeons to unlock.', at:()=>[dailiesPlayed().length, 5], ok:()=> dailiesPlayed().length >= 5 },
  ranger:    { hint:'Reach the Rational Guild Rank to unlock.', unit:'renown', at:()=>[META.renown||0, (RANKS.find(r=>r.name==='Rational')||{at:0}).at], ok:()=> (META.renown||0) >= (RANKS.find(r=>r.name==='Rational')||{at:1e9}).at },
  alchemist: { hint:'Beat every foe that follows a rule (Rule Breaker) to unlock.', at:ruleFoesBeaten, ok:()=> !!(META.achievements||{}).rule_breaker },
  engineer:  { hint:'Win a run at Depth 3 or deeper to unlock.', best:'Depth', at:()=>[Math.max(0, depthLabel(DEPTH_BEST.overall)), 3], ok:()=> depthLabel(DEPTH_BEST.overall) >= 3 },
  knuckleduster: { hint:'Train 15 times at camp to unlock.', at:()=>[META.lifetime.trainings||0, 15], ok:()=> (META.lifetime.trainings||0) >= 15 }, // Dec 7, Jeremy
};
function isClassUnlocked(id){
  const u = CLASS_UNLOCKS[id]; if(!u) return true;
  try{ if(typeof protoClassesOn==='function' && protoClassesOn()) return true; return !!u.ok(); }catch(e){ return false; }
}
function unlockedNewClassIds(){ return Object.keys(CLASS_UNLOCKS).filter(isClassUnlocked); }
function recordMetaProgress(outcome){
  const L = META.lifetime;
  const classesBefore = (S && S.classesAtStart) || unlockedNewClassIds();
  awardRenown(outcome);
  L.runsPlayed++;
  if(outcome==='victory') L.victories++;
  // Win streak (Dec 7, Jeremy: the title showed runs and wins, which made players afraid to ruin their ratio; a streak
  // starts fresh). A defeat (or an abandoned run, below) ends it; a demo clear leaves it alone.
  if(outcome==='victory'){ L.winStreak = (L.winStreak||0) + 1; L.bestWinStreak = Math.max(L.bestWinStreak||0, L.winStreak); }
  else if(outcome==='defeat') L.winStreak = 0;
  L.bestFloorReached = Math.max(L.bestFloorReached, S.floorIdx+1);
  L.totalDamageDealt += Math.round(S.stats.damageDealt);
  L.totalEncountersDefeated += S.stats.encountersDefeated;
  L.totalOverkills += S.stats.overkills;
  L.totalShrinesVisited += S.stats.shrinesVisited;
  L.totalClever = (L.totalClever||0) + (S.stats.clever||0);
  L.totalExact = (L.totalExact||0) + (S.stats.exact||0); // Nov 25
  L.totalExhaustion = (L.totalExhaustion||0) + (S.stats.exhaustion||0); // Nov 29
  L.bestPathMan = Math.max(L.bestPathMan||0, S.stats.pathMan||0); L.bestPathHit = Math.max(L.bestPathHit||0, S.stats.pathHit||0); L.bestPathBC = Math.max(L.bestPathBC||0, S.stats.pathBC||0);
  // Personal bests: flagged only when beating a real earlier mark (a first
  // run would otherwise "beat" zero in every category).
  S.personalBests = [];
  [['Biggest turn', 'bestTurnDamage', S.stats.bestTurn||0],
   ['Biggest overkill', 'bestOverkillBy', S.stats.bestOverBy||0],
   ['Longest path', 'bestPathLen', S.stats.longestPath||0]].forEach(([label, key, val])=>{
    if(val > (L[key]||0)){ if((L[key]||0) > 0) S.personalBests.push(label); L[key] = val; }
  });
  S.newOriginRelic = null;
  if(outcome==='victory' && !(L.victoriesByOrigin[S.origin.id]>0)){
    const orc = originRelicFor(S.origin.id);
    if(orc) S.newOriginRelic = orc.id;
  }
  if(outcome==='victory'){
    L.victoriesByOrigin[S.origin.id] = (L.victoriesByOrigin[S.origin.id]||0)+1;
    L.victoriesByClass[S.klass.id] = (L.victoriesByClass[S.klass.id]||0)+1;
  }
  saveMeta();
  const na = (S.medalsRun||[]).map(id=> ACHIEVEMENTS.find(a=>a.id===id)).filter(Boolean).concat(checkAchievements()); // mid-run medals first
  S.newClasses = unlockedNewClassIds().filter(id=> !classesBefore.includes(id)); // shown on the end screen
  return na;
}

// ---- Discovered Loot dice -- which Alloy/Gilded/Magic dice (by name) the
// player has actually encountered as a loot option in some playthrough,
// persisted across runs. The Dice Compendium (openDiceCompendiumModal,
// render.js) uses this to keep a die's faces/art spoiler-free until the
// player has found it for themselves, rather than listing the whole game's
// dice up front. Basic Attack/Maneuver/Origin dice are always known (every
// run starts with them) and never gated this way. ----
const DISCOVERED_DICE_KEY = 'dungeonScrambleDiscoveredDice_v1';
function loadDiscoveredDice(){
  try{ return new Set(JSON.parse(localStorage.getItem(DISCOVERED_DICE_KEY)) || []); }
  catch(e){ return new Set(); }
}
let DISCOVERED_DICE = loadDiscoveredDice();
function markDiceDiscovered(dice){
  const list = Array.isArray(dice) ? dice : [dice];
  let changed = false;
  const fresh = [];
  list.forEach(d=>{
    if(d && d.name && !DISCOVERED_DICE.has(d.name)){ DISCOVERED_DICE.add(d.name); changed = true; fresh.push(d.name); }
  });
  if(changed){
    try{ localStorage.setItem(DISCOVERED_DICE_KEY, JSON.stringify([...DISCOVERED_DICE])); } catch(e){}
  }
  return fresh; // names found for the very first time (drives the NEW! tags)
}

// ---- Copies: a die joins the Compendium the first time you actually GET it (equip it), but only becomes a
// Starting Boon option after you've gotten it BOON_COPIES_NEEDED times (cumulative across runs; a run never offers the same die twice,
// so that's five separate runs). Offered-but-not-taken dice are not discovered. ----
const DIE_COPIES_KEY = 'dungeonScrambleDieCopies_v1';
const BOON_COPIES_NEEDED = 3;
function loadDieCopies(){
  try{ const o = JSON.parse(localStorage.getItem(DIE_COPIES_KEY)); return (o && typeof o==='object') ? o : {}; }
  catch(e){ return {}; }
}
let DIE_COPIES = loadDieCopies();
function dieCopies(name){ return DIE_COPIES[name]||0; }
function isBoonReady(name){ return dieCopies(name) >= BOON_COPIES_NEEDED; }
function recordDieAcquired(die){
  if(!die || !die.name) return;
  markDiceDiscovered(die);
  const was = dieCopies(die.name);
  DIE_COPIES[die.name] = was + 1;
  if(was < BOON_COPIES_NEEDED && was+1 >= BOON_COPIES_NEEDED && typeof S!=='undefined' && S){ (S.newBoonDice = S.newBoonDice||[]).push(die.name); } // announced on the end-of-run screen
  try{ localStorage.setItem(DIE_COPIES_KEY, JSON.stringify(DIE_COPIES)); }catch(e){}
}
// Dice not yet in the Compendium (drives the NEW! tag on a loot card) -- looks only, never marks.
function peekFreshDice(dice){
  return (dice||[]).filter(d=>d && d.name && !DISCOVERED_DICE.has(d.name)).map(d=>d.name);
}

// "NEW!" tags in the Compendium / Relic Codex: remember which entries the
// player has already looked at, so only things found since the last visit glow.
const SEEN_KEY = 'dungeonScrambleSeen_v1';
function loadSeen(){
  try{ const o = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; return { dice:new Set(o.dice||[]), relics:new Set(o.relics||[]) }; }
  catch(e){ return { dice:new Set(), relics:new Set() }; }
}
function saveSeen(seen){
  try{ localStorage.setItem(SEEN_KEY, JSON.stringify({ dice:[...seen.dice], relics:[...seen.relics] })); }catch(e){}
}

// ---- Player prefs (sound / reduced-motion) -- small, separate from the
// save file since they're device/player settings, not run state, and
// should survive across runs (including after a run ends and the save is
// cleared). ----
const PREFS_KEY = 'dungeonScramblePrefs_v1';
const DEFAULT_PREFS = { sound: true, music: true, reducedMotion: false, lowIntensity: false, vibration: true, sfxVol: 1, musicVol: 1, flickRoll: true, largeText: false, fastTurns: false }; // volumes 0-1 (Oct 13 sliders; 0 also turns sound/music off)
let PREFS = loadPrefs();
function loadPrefs(){
  try{
    const raw = localStorage.getItem(PREFS_KEY);
    if(!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  }catch(e){ return { ...DEFAULT_PREFS }; }
}
// Turn speed (Nov 25, Jeremy, feel audit part 2: boss turns took 3-4.5 s to play out): Settings > Fast turns plays the
// path and the foe's reply about 1.6x quicker. Long paths speed up on their own (playStepMs): dice 4+ come quicker.
function playMs(ms){ return Math.round(ms * (PREFS && PREFS.fastTurns ? 0.62 : 1)); }
function playStepMs(i, base){ return playMs(base * (i < 3 ? 1 : Math.max(0.6, 1 - 0.12*(i-2)))); }
function savePrefs(){
  try{ localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } catch(e){}
}
function setPref(key, val){
  PREFS[key] = val;
  savePrefs();
  if((key==='reducedMotion' || key==='largeText') && typeof applyReducedMotionClass==='function') applyReducedMotionClass();
}

// ---- First-run tutorial: shown once, ever, the first time a new game
// starts. Marked seen the moment it's shown (not on dismiss), so it never
// reappears uninvited even if the player closes the tab mid-tutorial -- the
// Settings modal's "How to Play" button re-opens it on demand any time. ----
const TUTORIAL_SEEN_KEY = 'dungeonScrambleTutorialSeen_v1';
function hasSeenTutorial(){
  try{ return !!localStorage.getItem(TUTORIAL_SEEN_KEY); } catch(e){ return true; } // fail open: don't nag if storage is broken
}
function markTutorialSeen(){
  try{ localStorage.setItem(TUTORIAL_SEEN_KEY, '1'); } catch(e){}
  // new devices start learning symbols from zero (devices that predate symbol intros are seeded as all-seen instead)
  try{ if(!localStorage.getItem('dungeonScrambleSymbolsSeen_v1')) localStorage.setItem('dungeonScrambleSymbolsSeen_v1','[]'); } catch(e){}
}

// A lightweight look at the saved run for the setup screen's "Continue"
// button, without actually loading it into S -- so the player can see what
// they'd be resuming (who, where, how hurt) before committing to it.
function peekSave(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return null;
    const data = JSON.parse(fixOldNames(raw));
    const origin = ORIGINS.find(o=>o.id===data.originId);
    const klass = CLASSES.find(c=>c.id===data.classId);
    if(!origin || !klass) return null;
    return {
      originName: origin.name, className: klass.name,
      daily: data.daily && !data.daily.practice ? data.daily.key : null, // a scored Daily try (Dec 23)
      floorIdx: data.floorIdx||0, health: data.health, maxHealth: data.maxHealth,
      turnsTaken: (data.stats&&data.stats.turnsTaken)||0,
    };
  }catch(e){ return null; }
}

function loadGame(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return false;
    const data0 = migrateSave(JSON.parse(fixOldNames(raw)));
    // RUN fields only: older saves also carried screen state (animation clocks, playback flags) that must not come back
    const data = {}; for(const k of Object.keys(data0)) if(RUN_FIELD_SET.has(k) || k==='classId' || k==='originId' || k==='saveVersion') data[k] = data0[k];
    data.klass = CLASSES.find(c=>c.id===data.classId);
    data.origin = ORIGINS.find(o=>o.id===data.originId);
    data.usedCards = new Set(data.usedCards||[]);
    // ||[] also covers loading a save written before this field existed.
    data.usedLootNames = new Set(data.usedLootNames||[]);
    delete data.classId; delete data.originId;
    // Heal saves corrupted by an old Organize/Upgrade bug (holes in the Bag,
    // Tray slots with no die) so a bad save can't brick the run.
    if(Array.isArray(data.backPocket)) data.backPocket = data.backPocket.filter(Boolean);
    if(Array.isArray(data.tray)) data.tray.forEach(c=>{ if(c && !c.die) c.die = clone(basic('attack',1)); });
    data.organizeSelection = null;
    S = data; dailyReseed(`resume-${S.floorIdx}-${S.routeStep}-${S.turnNumber}`); // a Daily picks its fixed dice up again (Dec 23); any other run rolls freely
    refreshSavedPortrait(S.portrait);
    return true;
  }catch(e){ return false; }
}

// Autosave fires from render() itself, but only at safe checkpoints -- never
// mid-transition or mid-modal, since a Shrine choice's callback can't
// survive being written to JSON (see serializeState).
function maybeAutosave(){
  // Nov 12: the loot chest, the equip sheet and relic picks are plain data and are saved too (closing the app on the
  // chest used to resume in the fight before the kill: replay the turn, re-roll the loot). A shrine choice holds
  // functions, so it still isn't saved.
  if(!S || S.transitioning || S.shrineChoice) return;
  if(S.screen!=='game' && S.screen!=='camp' && S.screen!=='shrine') return;
  saveGame();
}

// Gameplay randomness goes through RNG (Nov 23, Daily Dungeon): Math.random normally; a Daily run reseeds it per room
// from the day's key (dailyReseed), so every player meets the same rooms, shrines and loot offers that day.
let RNG = Math.random, DAILY_STARTING = false;
function rand(n){ return Math.floor(RNG()*n); }
function seedRng(str){ let h = 2166136261>>>0; for(let i=0;i<str.length;i++){ h = Math.imul(h ^ str.charCodeAt(i), 16777619)>>>0; }
  let a = h || 1; return ()=>{ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1 | a); t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t; return ((t ^ t>>>14)>>>0) / 4294967296; }; }
function dailyReseed(tag){ RNG = (S && S.daily) ? seedRng(S.daily.key + '|' + tag) : Math.random; }
// The day's Daily Dungeon: number, key (local date) and the origin/class everyone plays (only the starting origins).
const DAILY_EPOCH = Date.UTC(2026, 10, 23); // Daily #1 = Nov 23, 2026
function dailyToday(){
  const d = new Date(), key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAILY_EPOCH)/86400000) + 1;
  const r = seedRng('daily|' + key); const origins = ['dwarf','gnome'], classes = ['armsmaster','guard','dungeoneer','arcanist'];
  return { key, n, origin: origins[Math.floor(r()*2)], klass: classes[Math.floor(r()*4)] };
}
function dailyResult(key){ return (META.daily && META.daily[key]) || null; }
function startDaily(practice){ // Nov 23 (Jeremy): after the one scored try, practice runs replay the same dungeon, unscored
  const t = dailyToday(); if(dailyResult(t.key) && !practice) return;
  RNG = seedRng(t.key + '|start'); DAILY_STARTING = true;
  try{ newGame(t.origin, t.klass, null, '', {}); } finally { DAILY_STARTING = false; }
  S.daily = { key: t.key, n: t.n, log: [], practice: !!practice };
  RNG = Math.random;
  saveGame && saveGame();
  render();
}
function dailyMark(ch){ if(S && S.daily){ (S.daily.log = S.daily.log || []).push(ch); } }
function dailyRecord(outcome){
  if(!S || !S.daily || S.daily.practice) return;
  if(!META.daily) META.daily = {};
  if(!META.daily[S.daily.key]){ META.daily[S.daily.key] = { n: S.daily.n, outcome, floor: S.floorIdx+1, log: (S.daily.log||[]).join(''), who: S.origin.name+' '+S.klass.name, killedBy: S.stats.killedBy||'', turns: S.stats.turnsTaken };
    const P = typeof window!=='undefined' && window.DSPlatform; // Dec 27: the YouTube build posts the scored try to YouTube's leaderboard
    if(P && typeof P.dailyScore==='function' && outcome!=='abandoned'){ try{ P.dailyScore(dailyPoints(META.daily[S.daily.key]), S.daily.n); }catch(e){} } }
  saveMeta();
}
// One number for a Daily result (Dec 27, for leaderboards): 1,000 per fight won, 5,000 for reaching the end (the demo's
// end or the full game's win), then fewer turns score higher among runs that reached the end.
function dailyPoints(res){
  const won = ((res.log||'').match(/[WEB]/g)||[]).length, end = res.outcome==='victory' || res.outcome==='demo';
  return won*1000 + (end ? 5000 + Math.max(0, 999 - (res.turns||0)) : 0);
}
// Dec 23: giving up today's Daily uses up its one scored try (it used to leave no result, so it could be restarted without end)
function dailyGiveUp(){ dailyRecord('abandoned'); }
// Dailies played to an end: a given-up one doesn't count for the Trickster unlock or the streak
function dailiesPlayed(){ return Object.values(META.daily||{}).filter(r=> r && r.outcome!=='abandoned'); }
// Daily streak (Nov 24): consecutive Dailies played (scored tries), counting back from today, or from yesterday if
// today's isn't played yet (the streak is still alive until the day ends).
function dailyStreak(){
  const played = new Set(dailiesPlayed().map(r=> r.n).filter(Boolean));
  let n = dailyToday().n; if(!played.has(n)) n--;
  let k = 0; while(played.has(n)){ k++; n--; }
  return k;
}
function dailyShareText(res){
  const EM = { W:'\u{1F7E9}', E:'\u{1F7E8}', B:'\u{1F480}', S:'\u{1F7E6}', C:'\u26FA', X:'\u{1F7E5}', '|':'\n' };
  const grid = (res.log||'').split('').map(c=>EM[c]||'').join('');
  const head = res.outcome==='victory' ? `Conquered in ${res.turns} turns` : res.outcome==='demo' ? `Cleared the demo in ${res.turns} turns` : res.outcome==='abandoned' ? `Gave up on Floor ${res.floor}` : `Fell on Floor ${res.floor}${res.killedBy?` to ${res.killedBy}`:''}`;
  const st = dailyStreak();
  return `Dungeon Scramble Daily #${res.n}${st>1 ? ` \u{1F525}${st}` : ''}\n${res.who}: ${head}\n${grid}\n${SHARE_URL}`;
}
function pick(arr){ return arr[rand(arr.length)]; }
function pickN(arr,n){ const pool=arr.slice(); const out=[]; while(out.length<n && pool.length){ out.push(pool.splice(rand(pool.length),1)[0]); } return out; }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function cap(v,max){ return Math.max(0, Math.min(v,max)); }
function capUpper(v,max){ return Math.min(v,max); } // no floor -- lets encounter health go negative so Overkill can be measured

function originPortraitArray(originId){
  if(originId==='dwarf') return DWARF_PORTRAITS;
  if(originId==='gnome') return GNOME_PORTRAITS;
  if(originId==='halfling') return HALFLING_PORTRAITS;
  if(originId==='pixie') return PIXIE_PORTRAITS;
  return null;
}

// Picks a race-correct portrait for a given Origin. All four origins now
// have real art recovered from the character sheet.
function pickPortrait(originId){
  const arr = originPortraitArray(originId);
  if(!arr) return { img: GNOME_SILHOUETTE, placeholder:true };
  const idx = rand(arr.length);
  // Oct 31 (Jeremy): no random skin tone any more -- every hero is shown as drawn
  return { img: arr[idx], placeholder:false, tone:'original', origin:originId, idx }; // origin + idx (Oct 16): a resumed run redraws it from the current art
}

// Oct 16 (Jeremy: a run started before the paper texture kept its old portrait): saves used to keep only the finished
// picture, so a resumed run showed whatever art existed when it began. Saves now also keep which portrait and tint it
// is, and loading rebuilds the picture from the current art. Older saves without that stay as they are.
function refreshSavedPortrait(p){
  try{
    if(!p || p.placeholder || p.idx==null || !p.origin) return;
    const arr = originPortraitArray(p.origin); if(!arr || !arr[p.idx]) return;
    p.img = arr[p.idx]; p.tone = 'original'; // Oct 31: skin tints removed; an older save's tinted hero comes back as drawn
  }catch(e){}
}

// The character-select screen shows a portrait per Origin card before a
// game exists, and re-renders on every click (choosing a class, etc) --
// without caching, each of those re-renders would call pickPortrait()
// again and swap in a different random portrait than what newGame() then
// actually uses. So the preview pick below is made once per Origin and
// reused by both the setup screen and newGame() (for S.portrait) for as
// long as the player stays on that one visit to the setup screen.
//
// Each fresh "New Run" (from the title screen) clears this cache via
// resetSetupPortraitPreviews(), so the portraits shown are re-randomized
// every time the player starts over from the title screen, rather than
// staying fixed for the whole session.
let setupPortraitCache = {};
function resetSetupPortraitPreviews(){ setupPortraitCache = {}; }
function rerollSetupPortrait(originId){ // a different picture than the one showing
  const cur = setupPortraitCache[originId];
  let p = pickPortrait(originId);
  for(let i=0; i<60 && cur && p.idx===cur.idx; i++) p = pickPortrait(originId); // Oct 28: 6 tries let a tap show the same look now and then
  setupPortraitCache[originId] = p;
  return p;
}
function stepSetupPortrait(originId, dir){ // the next or previous look, in order, wrapping around (Dec 6)
  const arr = originPortraitArray(originId); if(!arr || !arr.length) return;
  const cur = getSetupPreviewPortrait(originId), idx = (((cur.idx||0) + dir) % arr.length + arr.length) % arr.length;
  setupPortraitCache[originId] = { img: arr[idx], placeholder:false, tone:'original', origin:originId, idx };
}
function getSetupPreviewPortrait(originId){
  if(!setupPortraitCache[originId]) setupPortraitCache[originId] = pickPortrait(originId);
  return setupPortraitCache[originId];
}

function newGame(originId, classId, boonDieName, charName, depthMods){
  if(!DAILY_STARTING) RNG = Math.random; // Dec 22: a Daily's fixed dice stayed on for every later run of the session
  depthMods = depthMods || {};
  const rankHp = (CLASSES.find(c=>c.id===classId)||{}).debug ? 0 : (hasRankGift('hp3')?3:0) + (hasRankGift('hp3b')?3:0); // Guild Rank gifts
  const startHp = Math.max(8, 20 - 4*(depthMods.frail||0)) + rankHp;
  // Defense in depth: the Setup screen is the only place that offers an
  // Origin choice, and it already refuses to let a locked one be selected,
  // but falling back here too means a stale/tampered call can't bypass the
  // unlock (e.g. a saved bookmark from before Halfling was unlocked).
  if(!isOriginUnlocked(originId)) originId = 'dwarf';
  const origin = ORIGINS.find(o=>o.id===originId);
  const klass = CLASSES.find(c=>c.id===classId);
  const originDie = {name: origin.die, faces: origin.faces};

  let shuffled;
  let carryDie = null; // set below (non-debug only) if a die carried over from a previous run's defeat
  let appliedBoonName = null; // set below (non-debug only) if a Starting Boon die was actually applied
  if(klass.debug){
    // Debug class: skip the normal starter loadout entirely and fill the
    // tray with a random sample across every die type in the game (Basic,
    // every Origin, and every Loot Dice tier) for quick testing/visual QA.
    const allTemplates = []
      .concat(BASIC_DICE.map(d=>({name:d.name, faces:d.faces, cat:d.cat, level:d.level})))
      .concat(ORIGINS.map(o=>({name:o.die, faces:o.faces, cat:'origin'})))
      .concat(ALLOY, GILDED, MAGIC);
    shuffled = pickN(allTemplates, 16);
  } else {
    // Build starting tray: 7 Attack I, 7 Maneuver I, 1 extra (attack), 1 origin die = 16
    const dice = [];
    for(let i=0;i<7;i++) dice.push({name:'Attack Die I', faces: basic('attack',1).faces, cat:'attack', level:1});
    for(let i=0;i<7;i++) dice.push({name:'Maneuver Die I', faces: basic('maneuver',1).faces, cat:'maneuver', level:1});
    dice.push({name:'Attack Die I', faces: basic('attack',1).faces, cat:'attack', level:1}); // the "1 extra" -- replaced below if a die carried over from a previous defeat
    dice.push({name: originDie.name, faces: originDie.faces, cat:'origin'});
    // A die chosen on a previous run's Game Over screen (see
    // onPlayerDefeated()/saveCarryoverDie()) replaces the "1 extra" Attack
    // die slot -- one-shot, consumed here regardless of whether this run
    // then also ends in defeat with a new choice of its own.
    carryDie = DAILY_STARTING ? null : takeCarryoverDie(); // Dec 22: the Daily is the same for everyone, so a kept die waits for your next own run
    if(carryDie) dice[dice.length-2] = carryDie;
    // Starting Boon (Setup screen, unlocked via unlockedBoonTiers()): takes
    // the first Maneuver Die I slot (index 7) -- a different slot from the
    // carryover die above (index 14) so the two one-shot bonuses never
    // collide if a player somehow has both available in the same run.
    if(boonDieName){
      const boonDie = findLootDieByName(boonDieName);
      if(boonDie){ dice[7] = boonDie; appliedBoonName = boonDie.name; }
    }
    // Guild Rank gifts (data.js RANKS): one basic die starts at level II
    if(hasRankGift('atk2')){ const i = dice.findIndex(d=> d.name==='Attack Die I'); if(i>=0) dice[i] = {name:'Attack Die II', faces: basic('attack',2).faces, cat:'attack', level:2}; }
    if(hasRankGift('man2')){ const i = dice.findIndex(d=> d.name==='Maneuver Die I'); if(i>=0) dice[i] = {name:'Maneuver Die II', faces: basic('maneuver',2).faces, cat:'maneuver', level:2}; }
    // shuffle into 4x4
    shuffled = pickN(dice, dice.length);
  }

  RUN_GEN++; // the last run's timers end with it (data.js)
  S = {
    classesAtStart: unlockedNewClassIds(), // Dec 7: a class can unlock mid-run (Knuckleduster: Trainings), so the end screen compares with the run's start
    screen:'game',
    // Purely cosmetic (shown in Run History) -- never read by any gameplay
    // logic, so an empty/whitespace-only entry is just as valid as a real
    // name and needs no fallback anywhere else.
    charName: (charName||'').trim().slice(0,24),
    origin, klass,
    portrait: getSetupPreviewPortrait(origin.id),
    depth: depthFromMods(depthMods), depthMods: {...depthMods},
    maxHealth:startHp, health:startHp,
    playerDOT:0, playerHOT:0, playerBlock:0,
    tray: shuffled.map(d=>({die:d, faceIdx:0, minion:false, coveredDie:null})),
    backPocket: [],
    floorIdx:0,
    routeStep:0, // index into route array
    route: buildRoute(),
    encounter:null, // active encounter object(s) -> single for solo
    turnNumber:0,
    path:[], // array of tray indices
    classAbilityUsed:false,
    log:[],
    lootChoice:null,
    campOpen:false,
    freezeNext:false,
    nullifyTokens:0,
    freezeTokens:0,
    swapTokens:0,
    rerollTokens:0,
    swapLog:[],
    trayAct:null,
    medalsRun:[],
    boostTokenCharges:0,
    boostTokenValue:0,
    pendingFreeBoost:0,
    shrineChoice:null,
    relicChoice:null,
    relics:[],
    usedCards: new Set(),
    // Same "no repeats until the whole pool's been seen" idea as usedCards
    // above, but for Loot dice actually acquired this run (floor drops,
    // Shrine trades/random-replaces, a Starting Boon, or a carried-over
    // die) -- see pickLootUnused()/pickLootNUnused() below. Seeded here
    // with whatever the player already starts the run holding, so a loot
    // drop can't immediately hand them a second copy of their own Boon or
    // carryover die.
    usedLootNames: new Set([carryDie && carryDie.name, appliedBoonName].filter(Boolean)),
    _lastPlayerHealth: startHp, // for the heal/damage flash effect on the health bar
    stats: { turnsTaken:0, damageDealt:0, encountersDefeated:0, bossesDefeated:0, clever:0, shrinesVisited:0, overkills:0, lootCollected:0, bestTurn:0, bestTurnFoe:'', bestOverBy:0, bestOverFoe:'', longestPath:0, nearMisses:0, damageBlocked:0 },
    tele: newTelemetry(),
    campRested: false,
    shrineResult: null,
    segmentShrineUsed: false,
    segmentTrapUsed: false,
    guide: guideWanted() ? {stage:'pending'} : null, // guided first fight (Oct 22): first run on a device only
  };
  // Guild Rank gifts (data.js RANKS): starting tokens, and the Patron's Gift relic pick shown at Base Camp
  if(!klass.debug){
    if(hasRankGift('reroll')) S.rerollTokens += 1;
    if(hasRankGift('swap')) S.swapTokens += 1;
    if(hasRankGift('patron')){
      const found = new Set(META.relicsFound||[]);
      const pool = RELICS.filter(r=> !r.origin && relicUnlocked(r) && found.has(r.id));
      const opts = pickN(pool, Math.min(hasRankGift('patron4') ? 4 : 3, pool.length)).map(r=>r.id);
      if(opts.length) S.relicChoice = { name:"Patron's Gift", options: opts, left:1, patron:true };
    }
  }
  // Ability teaching (Oct 13): the Skill button pulses until used each turn for a class's first few runs.
  if(!META.classRuns) META.classRuns = {};
  META.classRuns[klass.id] = (META.classRuns[klass.id]||0) + 1; saveMeta();
  S.coachRun = META.classRuns[klass.id] <= ABILITY_COACH_RUNS;
  // An Origin that has won a run starts every later run holding its signature relic (not the Daily: Jeremy, Dec 23).
  { const oc = originRelicFor(origin.id); if(oc && !DAILY_STARTING && (META.lifetime.victoriesByOrigin[origin.id]||0)>=1) grantRelic(oc.id, {silent:true, via:'origin'}); }
  teleLog('run_start', {runNo:(META.lifetime.runsPlayed||0)+1, classRunNo:(META.classRuns&&META.classRuns[klass.id])||1, depth:S.depth, depthMods:S.depthMods, skin:(S.portrait&&S.portrait.tone)||'original', relics:S.relics.slice(), origin:origin.name, klass:klass.name, carry:carryDie?carryDie.name:null, boon:boonDieName||null, tray:S.tray.map(c=>c.die.name)});
  logMsg('sys', `A ${origin.name} ${klass.name} descends into the dungeon...`);
  if(carryDie) logMsg('sys', `${carryDie.name} joins your tray, carried over from your last run.`, 'good');
  if(boonDieName && !klass.debug && findLootDieByName(boonDieName)) logMsg('sys', `${boonDieName} joins your tray as your Starting Boon.`, 'good');
  // No scrambleTray() here: a new run always opens on Camp, not combat, so
  // there's nothing to roll yet -- playing the dice-roll sound here just
  // fired it on the title->camp transition for no in-fiction reason. The
  // tray starts faceIdx:0 (set above) and gets its first real scramble
  // either from Rest or from advanceRoute()'s own scrambleTray() call when
  // the player actually leaves Camp into the first encounter.
  advanceRoute(); // triggers first encounter (or, since every route starts with Camp, just opens Camp)
  // Quick start (Oct 28, Jeremy): a device's first run skips Base Camp and the welcome pages and opens on the guided
  // fight (players from itch/Reddit took 8 taps and 4 popups to reach a die). How to Play stays on the title and in Settings.
  if(S.guide && S.screen==='camp' && S.routeStep===0){ markTutorialSeen(); finishStep(); }
  render();
  if(!hasSeenTutorial()){
    markTutorialSeen();
    if(typeof openTutorialModal==='function') openTutorialModal(0);
  }
}

function buildRoute(){
  // Camp(start), Encounter x3, Camp, Encounter x2, Boss  -- per floor
  return ['camp','enc','enc','enc','camp','enc','enc','boss'];
}

function logMsg(cls,text,toastKind){
  S.log.push({cls,text});
  if(S.log.length>200) S.log.shift();
  if(toastKind!==undefined && typeof showToast==='function'){
    showToast(text, toastKind===true ? null : toastKind);
  }
}

/* ---- Encounter drawing ---- */
function pickUnused(pool){
  const avail = pool.filter(c=>!S.usedCards.has(c.name));
  return avail.length ? pick(avail) : pick(pool); // fall back to a repeat only if a whole pool is exhausted
}

/* ---- Loot drawing: same "no repeats until the pool runs dry" idea as
   pickUnused() above, applied to S.usedLootNames (dice actually acquired
   this run -- see newGame()/swapInLootDie()) instead of S.usedCards, so a
   run never hands the player a second copy of a Loot die it already gave
   them, until every design in that tier has been seen at least once. ---- */
// Dec 18 (Jeremy, from Grangerer: "I see every die every run"): offers lean toward dice this player has seen least,
// across runs. Never-discovered dice weigh 4, dice offered no more than the least-offered die in the pool weigh 2,
// the rest 1. The Daily keeps plain picks so everyone gets the same offers.
function lootWeight(d, minOff){
  if(S && S.daily) return 1;
  if(typeof DISCOVERED_DICE!=='undefined' && !DISCOVERED_DICE.has(d.name)) return 4;
  const o = (META.lootOffers && META.lootOffers[d.name]) || 0;
  return o <= minOff ? 2 : 1;
}
function pickLootWeighted(pool, n){
  const offs = META.lootOffers || {}, minOff = pool.length ? Math.min(...pool.map(d=>offs[d.name]||0)) : 0;
  const left = pool.slice(), out = [];
  while(out.length<n && left.length){
    const w = left.map(d=>lootWeight(d, minOff)), tot = w.reduce((a,b)=>a+b,0);
    let r = RNG()*tot, i = 0; while(i<left.length-1 && (r -= w[i]) >= 0) i++;
    out.push(left.splice(i,1)[0]);
  }
  return out;
}
function noteLootOffered(dice){
  if(S && S.daily) return;
  if(!META.lootOffers) META.lootOffers = {};
  (dice||[]).forEach(d=>{ if(d && d.name) META.lootOffers[d.name] = (META.lootOffers[d.name]||0) + 1; });
  saveMeta();
}
function pickLootUnused(pool){
  const avail = pool.filter(d=>!S.usedLootNames.has(d.name));
  const d = pickLootWeighted(avail.length ? avail : pool, 1)[0]; // fall back to a repeat only if the whole tier is exhausted
  noteLootOffered([d]); return d;
}
function pickLootNUnused(pool, n){
  const out = pickLootNUnusedRaw(pool, n); noteLootOffered(out); return out;
}
function pickLootNUnusedRaw(pool, n){
  const avail = pool.filter(d=>!S.usedLootNames.has(d.name));
  if(avail.length>=n) return pickLootWeighted(avail, n);
  // Not enough never-seen designs left to fill the request -- offer all of
  // them, then pad the rest with repeats (never a repeat OF each other
  // within this same draw, since that padding is itself drawn without
  // replacement from what's left).
  const repeats = pickN(pool.filter(d=>!avail.includes(d)), n-avail.length);
  return avail.concat(repeats);
}

// Which tier this room is (v1.35.0): the floor's slot pattern (ROOM_TIER_SLOTS,
// data.js), shifted up by the Night Shift (gauntlet) depth modifier.
function roomTierForStep(step){
  let t = ROOM_TIER_SLOTS[step] || 'standard';
  const up = depthRank('gauntlet');
  // Night Shift, as its text says (Oct 14 fix; it used to shift every room up by its rank, so rank 1 also made
  // Standard rooms Elite): rank 1 = Easy -> Standard; rank 2 = Easy and Standard -> Elite.
  if(up>=2) t = 'elite';
  else if(up===1 && t==='easy') t = 'standard';
  return t;
}

// v1.36.0: shrines get more common deeper in a run and at higher depth.
function shrineSlotChance(){
  return Math.min(SHRINE_CHANCE_MAX, (SHRINE_SLOT_CHANCE[S.floorIdx]||SHRINE_SLOT_CHANCE[0]) + SHRINE_CHANCE_PER_DEPTH*(currentDepth()-1));
}

// Draws the card for a regular room. Shrines may take an easy or standard
// room (at most one per segment, never the run's very first room); the
// first room of the run is always a plain Enemy; at most one Trap per
// segment. A deadly card occasionally takes an elite room on Floors 2-3.
// No repeats within a run until a tier's pool runs dry, then the nearest
// tier fills in.
// Dec 27 (Jeremy, from play data: two new players stalled on United Separatists, whose heal undid their one-die turns):
// a device's first game has a set Floor 1 (FIRST_GAME, data.js), and no run opens on a foe that heals.
function firstGame(){ return !!(S && S.guide && S.floorIdx===0 && !S.daily); }
function firstGameCard(step){ const n = FIRST_GAME.rooms[step]; return n ? findRoomCard(n) : null; }
function drawRoomCard(floor){
  const isVeryFirstEncounter = S.floorIdx===0 && S.routeStep===1;
  let tier = S._forceTier || roomTierForStep(S.routeStep);
  const unused = c => !S.usedCards.has(c.name);
  // Shrine chances follow the room's normal tier, before Night Shift raises it (Jeremy, Oct 14: keep consistent access to shrines)
  const baseTier = S._forceTier || ROOM_TIER_SLOTS[S.routeStep] || 'standard';
  // Oct 30 (Jeremy): no shrine in the first two rooms of a run either -- a shrine as room 2 interrupts the tutorial flow
  const tooEarlyForShrine = S.floorIdx===0 && S.routeStep<=2;
  if(!tooEarlyForShrine && baseTier!=='elite' && !S.segmentShrineUsed && floor.shrines.length && RNG() < shrineSlotChance()){
    const sh = floor.shrines.filter(unused);
    return pick(sh.length ? sh : floor.shrines);
  }
  const fights = floor.enemies.filter(c=> !(isVeryFirstEncounter && c.heal)).concat(isVeryFirstEncounter || S.segmentTrapUsed ? [] : floor.traps);
  if(tier==='elite'){
    const deadly = fights.filter(c=>encounterTier(c)==='deadly' && unused(c) && (!c.dreadOnly || depthRank('dread'))); // v1.39.0: dreadOnly cards appear only with the Dread modifier
    // Daily Dungeon (Nov 25, Jeremy picked B after the 60-day check: the hardest days paired a weak set-up with a Deadly room):
    // at most one Deadly room per Daily, and none before the middle of Floor 2
    const dailyOk = !S.daily || ((S.floorIdx===2 || (S.floorIdx===1 && S.routeStep >= Math.floor((S.route||[]).length/2)))
      && !FLOORS.some(f=>[...f.enemies, ...f.traps].some(c=>encounterTier(c)==='deadly' && S.usedCards.has(c.name))));
    if(dailyOk && deadly.length && RNG() < DEADLY_CHANCE + 0.12*depthRank('dread')) return pick(deadly);
  }
  const fallback = {easy:['easy','standard','elite'], standard:['standard','easy','elite'], elite:['elite','standard','easy']}[tier];
  for(const t of fallback){
    const pool = fights.filter(c=>encounterTier(c)===t && unused(c));
    if(pool.length) return pick(pool);
  }
  const any = fights.filter(c=>encounterTier(c)!=='deadly');
  return pick(any.length ? any : fights); // every eligible card already seen this run -- last resort repeat
}

// Nov 25 Easter egg (Jeremy: a dark version of the player, met after a certain shrine choice): gazing into a fountain's
// water on one floor puts Your Additive Inverse in the first fight of the next. It wears your own portrait, inverted,
// has your max health (before the floor's scaling), and its rule (FOE_RULES.mirror) adds half the damage you dealt it to its next attack.
// Beating it gives the one-of-a-kind Additive Inverse die.
function makeInverseEncounter(){
  const hp = Math.round(S.maxHealth||26), dmg = 2 + (S.floorIdx||0);
  return enc(INVERSE_NAME, 'Enemy', hp, { dmg, baseDmg:dmg, rule:'mirror', inverse:true,
    quests:['8 damage: 4 maneuvers','6 damage: 2 leap'], flavor:'Everything you are, times negative one. It remembers every blow you strike.' });
}
function drawEncounter(kind){
  const floor = FLOORS[S.floorIdx];
  let e;
  if(kind==='boss'){
    const fb = firstGame() ? floor.bosses.find(b=>b.name===FIRST_GAME.boss) : null;
    e = clone(fb || pickUnused(S.floorIdx===2 ? BIG_BOSSES : floor.bosses));
  } else {
    // Guided first fight: the very first room of a device's first run is always the gentle Filament Bunny.
    const guideFoe = (S.guide && S.guide.stage==='pending' && S.floorIdx===0) ? FLOOR1_ENEMIES.find(x=>x.name==='Filament Bunny') : null;
    const forkCard = (!guideFoe && S.forkPick) ? findRoomCard(S.forkPick.name) : null;
    const setCard = (!guideFoe && !forkCard && firstGame()) ? firstGameCard(S.routeStep) : null;
    e = clone(guideFoe || forkCard || setCard || drawRoomCard(floor));
    if(S.inverseFloor===S.floorIdx && !S.inverseMet && !guideFoe && e.type==='Enemy'){ e = makeInverseEncounter(); S.inverseMet = true; } // Nov 25 Easter egg
    if(forkCard && /^(elite|deadly)$/.test(encounterTier(e))) e.forkBonus = FORK_ELITE_BONUS; // chose the harder door: +1 loot choice
    S.forkPick = null;
    if(e.type==='Trap') S.segmentTrapUsed = true;
    if(e.type==='Shrine') S.segmentShrineUsed = true;
  }
  S.usedCards.add(e.name);
  if(e.type!=='Shrine') bestiaryNote(e.name, 'met');
  e.carry = null; // Nov 18 (Jeremy): foes don't carry loot (there are several choices); e.carry is only the defeat scene's
  if(e.health>0){ e.health = Math.max(1, Math.round(e.health * (/^(elite|deadly)$/.test(encounterTier(e)) ? strongFoeHpMul(S.floorIdx) : floorHpMul(S.floorIdx)))); if(e.maxHealth!==undefined) e.maxHealth = e.health; }
  e.curHealth = e.health;
  e.curDOT = 0; e.curHOT = 0; e.curShield = 0; e.turn = 0;
  // Your own D.O.T./H.O.T. don't carry from one encounter into the next
  // either -- a fresh room is a clean slate for both sides, same as the
  // enemy's own stacks just above. (Mid-fight, a Nullify is still the only
  // way to clear it early.)
  // Block (like every other status) is a clean slate in a new room too.
  S.playerDOT = 0; S.playerHOT = 0; S.playerBlock = 0; S._fightTaken = 0; S._fightBlocked = 0; S._lastBlow = null;
  e.questsDone = (e.quests||[]).map(()=>false);
  e.minionsSpawned = 0;
  clearAllMinions();
  e._lastHealth = e.curHealth; // baseline for the heal/damage flash effect
  if(e.type==='Boss' || e.type==='Big Boss'){
    // Bosses (v1.35.0): base attack every turn plus the next special from
    // their move kit, shown a turn ahead -- see BOSS_KITS (data.js).
    initEnemyTurnState(e);
  } else if(e.type!=='Shrine'){
    initEnemyTurnState(e);
  }
  return e;
}

// ---- Forks in the road (Nov 4) ----
function findRoomCard(name){
  const f = FLOORS[S.floorIdx];
  return [].concat(f.enemies||[], f.traps||[], f.shrines||[]).find(c=>c.name===name) || null;
}
function roomKindOf(card){
  if(card.type==='Shrine') return 'Shrine';
  const t = encounterTier(card);
  if(card.type==='Trap') return (t==='elite' || t==='deadly') ? 'Elite Trap' : 'Trap';
  return t==='deadly' ? 'Deadly' : t==='elite' ? 'Elite' : 'Standard';
}
function forkHere(){
  if(!FORK_SLOTS.includes(S.routeStep) || S.route[S.routeStep]!=='enc') return false;
  if(S.guide && S.guide.stage && S.guide.stage!=='done') return false;
  if(depthRank('gauntlet')>=2) return false; // Night Shift II: every room is Elite already, so there's no easier door
  return true;
}
// Both doors are drawn now (nothing is marked used until a door is picked); only their kinds are shown.
function buildForkChoice(){
  const floor = FLOORS[S.floorIdx];
  const set = firstGame() && FIRST_GAME.forks[S.routeStep];
  if(set){ const doors = set.map(n=>findRoomCard(n)).filter(Boolean); if(doors.length===2) return {step:S.routeStep, doors:doors.map(c=>({name:c.name, kind:roomKindOf(c)}))}; }
  const hard = drawRoomCard(floor);
  let easy = null;
  // one Trap per stretch: if the hard door is a trap, the other door can't be one too
  const trapWas = S.segmentTrapUsed; if(hard.type==='Trap') S.segmentTrapUsed = true;
  S._forceTier = 'standard';
  try{ for(let k=0;k<6 && (!easy || easy.name===hard.name);k++) easy = drawRoomCard(floor); } finally { S._forceTier = null; S.segmentTrapUsed = trapWas; }
  const doors = [{name:easy.name, kind:roomKindOf(easy)}, {name:hard.name, kind:roomKindOf(hard)}];
  return {step:S.routeStep, doors};
}
function pickForkDoor(i){
  const fc = S.forkChoice; if(!fc || !fc.doors[i]) return;
  S.forkPick = fc.doors[i]; S.forkChoice = null;
  teleLog('fork_pick', {step:fc.step, picked:fc.doors[i].kind, other:fc.doors[1-i] && fc.doors[1-i].kind});
  advanceRoute();
  render();
}

function advanceRoute(){
  S.path = []; S.classAbilityUsed=false; S.turnNumber=0; abilityArmed = false;
  // A class-ability conversion (forcedFace) is only ever meant to last the
  // one turn it was used on -- normally cleared by endTurn() -- but when an
  // encounter dies mid-turn (the kill happens during the path-resolution
  // beats, before the turn ever reaches endTurn()), that cleanup is skipped
  // entirely and the converted die's forced face would otherwise ride along
  // into the next room, or even the next fight if that next step is a Camp.
  // Clearing it here, on every room transition, closes that gap regardless
  // of which path led here.
  S.tray.forEach(c=>{ delete c.forcedFace; delete c.spent; delete c.actUsed; });
  S.swapLog = []; S.trayAct = null;
  if(S.routeStep >= S.route.length){
    // move to next floor
    if(BUILD.demo && S.floorIdx===1){ S.screen='demoEnd'; return; } // free demo build: Floors 1-2 (Nov 8, Jeremy; was Floor 1 only)
    if(S.floorIdx===FREE_FLOORS-1 && !hasFullGame()){ S.screen='unlock'; return; } // store app: Floors 1-2 are free (Dec 20; Floor 1 before), one purchase unlocks the rest
    if(S.floorIdx < FLOORS.length-1){
      S.floorIdx++; dailyMark('|');
      S.routeStep = 0;
      S.route = buildRoute();
      logMsg('sys', `— Floor ${S.floorIdx+1} —`, true);
      if(typeof playTone==='function') playTone('floorUp');
      if(typeof showFloorCard==='function') showFloorCard(S.floorIdx+1, FLOORS[S.floorIdx].name || '');
      if(typeof spawnParticleBurstAtEl==='function') spawnParticleBurstAtEl('#app', ['#ffd76a','#8fd0ff','#9affa0','#fff5d6']);
    } else {
      S.screen='victory';
      return;
    }
  }
  const step = S.route[S.routeStep];
  if(S.daily) dailyReseed(`room-${S.floorIdx}-${S.routeStep}`);
  if(S.daily && step==='camp') dailyMark('C');
  if(step==='camp'){
    S.screen='camp';
    S.encounter = null;
    S.organizeSelection = null;
    S.campUpgrades = {attack:false, maneuver:false};
    S.campRested = false; // true once the campfire is used (Rest or Train)
    S.campChoice = null;  // Oct 14 (Jeremy): the campfire is a choice, 'rest' or 'train' (= combining dice)
    S.campFireOut = false;
    if(S.skipNextRest && !(S.floorIdx===0 && S.routeStep===0)){ S.campFireOut = true; S.skipNextRest = false; S.campRested = true; logMsg('sys', "Goldman's Rube Machine took all night: this campfire is out (no Rest or upgrades here).", 'bad'); }
    teleLog('room_start', {type:'Camp', hp:S.health, maxHp:S.maxHealth});
    // a new segment (the stretch of rooms up to the next Camp or the Boss)
    // starts fresh -- one Shrine and one Trap are allowed per segment
    S.segmentShrineUsed = false;
    S.segmentTrapUsed = false;
  } else if(step==='enc'){
    // a fork: show two doors first; picking one comes back here with S.forkPick set
    if(!S.forkPick && forkHere()){
      if(!S.forkChoice || S.forkChoice.step!==S.routeStep) S.forkChoice = buildForkChoice();
      // Nov 4 (Jeremy): the two doors float over the room you just finished (like the loot chest), so the screen and the
      // finished encounter stay as they are underneath; render() draws the doors on top while S.forkChoice is set.
      S.newRoomFx = null;
      teleLog('fork', {step:S.routeStep, doors:S.forkChoice.doors.map(d=>d.kind)});
      return;
    }
    const drawn = drawEncounter('enc');
    S.encounter = drawn;
    if(drawn.type==='Shrine'){
      // Shrines aren't combat: no health, no attacks, no dice tray. Resolve
      // them immediately instead of dropping the player into the normal
      // Scramble/Path/Math loop for a "fight" that could never happen.
      S.screen = 'shrine';
      S.shrineResult = null;
      logMsg('sys', `A door creaks open: ${drawn.name} (${drawn.type})`);
      teleLog('room_start', {type:'Shrine', name:drawn.name, hp:S.health, maxHp:S.maxHealth});
      S.stats.shrinesVisited++; dailyMark('S');
      // Shrines skipped the same "A new room..." callout regular encounters
      // get, so stepping into one gave no sense of having entered anything --
      // one-shot flag consumed by renderShrineEncounter() (render.js), same
      // as S.newRoomFx is for renderGame().
      S.newRoomFx = {name: drawn.name, type: drawn.type, boss:false};
      // Deliberately NOT calling applyShrineBoon() here: that used to fire
      // immediately, so the boon/loot result modal popped up in the very
      // same render as the "A new room..." callout -- the modal's full-
      // screen overlay sits on top of the callout, so the player saw their
      // reward before they ever found out they were at a Shrine. It now
      // runs once the player dismisses that callout instead (wired up in
      // renderShrineEncounter()/showRoomCallout(), render.js), same beat as
      // a regular encounter: see the room, then see what's in it.
      return;
    }
    // A fresh room gets a fresh roll -- without this the tray would still
    // be showing whatever was left over from the moment the last encounter
    // died (the turn-transition sequence stops early on a kill, before it
    // ever reaches its normal end-of-turn scrambleTray() call), so you'd
    // open a brand new fight with dice you'd already half-used against the
    // last one. campRest() already does this after a Camp; this covers
    // every enc-to-enc and enc-to-boss transition within a segment.
    scrambleTray(true);
    if(S.guide && S.guide.stage==='pending') guideSetupTray();
    else if(firstGame() && S.routeStep===FIRST_BIG_TURN_STEP) firstGameBigTurn();
    else if(firstGame() && S.routeStep>FIRST_BIG_TURN_STEP && S.guide.stage==='done') firstGameLeapLesson();
    S.screen='game';
    S._roomStartedAt = teleActiveMs();
    applyRelicsOnRoomStart();
    teleLog('room_start', {type:drawn.type, name:drawn.name, enemyHp:drawn.maxHealth, hp:S.health, maxHp:S.maxHealth});
    logMsg('sys', `A door creaks open: ${drawn.name} (${drawn.type})`);
    // One-shot "new room" flourish -- read by renderGame()/renderEncounterCard()
    // on the very next render (a card entrance animation + a banner callout +
    // a distinct tone), then cleared, so it plays exactly once per room.
    S.newRoomFx = {name: drawn.name, type: drawn.type, boss:false};
  } else if(step==='boss'){
    S.encounter = drawEncounter('boss');
    if(hasRelic('frost_charm')){ S.freezeTokens = (S.freezeTokens||0) + 1; fireRelic('frost_charm','+1 Freeze'); }
    scrambleTray(true);
    S.screen='game';
    S._roomStartedAt = teleActiveMs();
    applyRelicsOnRoomStart();
    teleLog('room_start', {type:S.encounter.type, name:S.encounter.name, enemyHp:S.encounter.maxHealth, hp:S.health, maxHp:S.maxHealth});
    logMsg('sys', `Boss Encounter: ${S.encounter.name}`);
    S.newRoomFx = {name: S.encounter.name, type: S.encounter.type, boss:true};
  }
}

/* ---- Full-game unlock (Oct 26): the store app is free to install, Floors 1-2 are free (Dec 20, Jeremy; Floor 1 until
   then, same as the itch and Steam demos now), one purchase unlocks the rest ----
   Only the app build (BUILD.app) is gated; the tester site and the itch.io demo are not. The unlock is remembered on the
   device; Restore asks the store again (after a reinstall or on a new phone). STORE talks to the native purchase plugin
   once it exists (window.DSStore: { price, buy(), restore() } returning promises of true/false); until then a test
   purchase stands in, and the unlock screen says so plainly. */
const UNLOCK_KEY = 'dungeonScrambleFullGame_v1';
const FREE_FLOORS = 2; // floors the store app gives free; the unlock screen waits after the last of them
function hasFullGame(){ if(!BUILD.app) return true; try{ return localStorage.getItem(UNLOCK_KEY)==='yes'; }catch(e){ return false; } }
function grantFullGame(how){ try{ localStorage.setItem(UNLOCK_KEY, 'yes'); }catch(e){} teleLog('unlock', {how}); }
// Dec 10 (Jeremy: ratings decide how visible a new game is on Play): Google's own rating sheet (in-app review, store app
// only: window.DSReview from main.js). Asked at most once per moment, at a happy calm one: the first camp after beating a
// floor boss on Floor 2 or later, and the first victory screen. Google decides whether the sheet actually shows (it
// limits how often), and nothing in the game changes if it doesn't.
const RATE_KEY = 'dungeonScrambleRateAsked';
let RATE_PENDING = null;
function maybeAskRating(why){
  if(typeof window==='undefined' || typeof window.DSReview!=='function' || !why) return false;
  let asked = []; try{ asked = JSON.parse(localStorage.getItem(RATE_KEY) || '[]') || []; }catch(e){ asked = []; }
  if(asked.indexOf(why) >= 0) return false;
  asked.push(why); try{ localStorage.setItem(RATE_KEY, JSON.stringify(asked)); }catch(e){}
  teleLog('rate_ask', {why});
  setTimeout(()=>{ try{ Promise.resolve(window.DSReview()).catch(()=>{}); }catch(e){} }, 1500);
  return true;
}
// Dec 11: the iPhone app (same BUILD.app web files) names Apple's store instead of Google's in the unlock messages.
function storeIsApple(){ try{ return !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()==='ios'); }catch(e){ return false; } }
function storeName(){ return storeIsApple() ? 'the App Store' : 'Google Play'; }
function storeOwner(){ return storeIsApple() ? 'Apple' : 'Google'; }
function storeAccount(){ return storeIsApple() ? 'Apple Account' : 'Google account'; }
const STORE = {
  native(){ return typeof window!=='undefined' && !!window.DSStore; },
  // Dec 10: inside the real phone app (Google Play billing present: DSStoreCheck) there is never a free unlock. If Google
  // hasn't answered with the product yet, ask again; if it still hasn't, the purchase fails with STORE.offline set.
  // The free test unlock is only for builds with no store at all (a browser, the tests).
  hasBilling(){ return typeof window!=='undefined' && typeof window.DSStoreCheck==='function'; },
  freeTest(){ return !this.native() && !this.hasBilling(); },
  offline: false,
  price(){ return (this.native() && window.DSStore.price) || null; },
  buy(){ this.offline = false;
    if(this.native()) return Promise.resolve(window.DSStore.buy()).catch(()=>false);
    if(this.hasBilling()) return Promise.resolve(window.DSStoreCheck()).catch(()=>false).then(found=>{ if(found && this.native()) return Promise.resolve(window.DSStore.buy()).catch(()=>false); this.offline = true; return false; });
    return new Promise(r=>setTimeout(()=>r(true), 400)); },
  restore(){ const f = this.native() ? ()=> window.DSStore.restore(true) : (typeof window!=='undefined' && window.DSStoreRestore); return f ? Promise.resolve(f()).catch(()=>false) : Promise.resolve(false); }, /* Restore button: the player asked (Dec 11: iPhone may ask for the password) */
};
// After a purchase on the unlock screen the same run carries on into Floor 3.
function continueAfterUnlock(){ if(!S || S.screen!=='unlock') return; S.screen='game'; advanceRoute(); }

function finishStep(){
  S.routeStep++;
  advanceRoute();
}

/* =========================================================================
   TRAY / DICE HELPERS
   ========================================================================= */
function trayRC(i){ return {r: Math.floor(i/4), c: i%4}; }
function trayIdx(r,c){ return r*4+c; }
function inBounds(r,c){ return r>=0&&r<4&&c>=0&&c<4; }

function currentFace(cell){
  if(cell.minion || cell.blank || cell.spent) return {type:'blank'};
  return cell.die.faces[cell.faceIdx];
}

// Scramble flick (Jeremy, Oct 24): each turn's roll waits until the player flicks the Scramble button (or the dice, or
// shakes the phone). The faces are decided when the turn starts, so saves, bots and the sim are unchanged; the tray just
// stays covered (S.needRoll) until the flick. Off for bots/checks unless localStorage 'dungeonScrambleRollTest' is set.
function rollGateOn(){
  try{ if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleRollTest')) return false; }catch(e){ return false; }
  return PREFS.flickRoll !== false;
}
function rollNow(){
  if(!S || !S.needRoll) return false;
  S.needRoll = false; S.justScrambled = true;
  if(typeof playDiceRollSound==='function') playDiceRollSound();
  return true;
}
function scrambleTray(gate){
  S._abilityReveal = null;
  S._reveals = [];
  S._pendingMinions = 0;
  S.tray.forEach(cell=>{ cell.faceIdx = rand(6); cell.blank = false; delete cell.spent; delete cell.actUsed; });
  // Dec 31 (first five minutes): a die equipped in the first game lands face up (not blank) on its first roll, marked New
  S.tray.forEach(cell=>{ if(!cell.freshDie) return; const ok = cell.die.faces.map((f,i)=> f.type!=='blank' ? i : -1).filter(i=>i>=0); if(ok.length) cell.faceIdx = ok[rand(ok.length)]; });
  S.path = [];
  S.swapLog = []; S.trayAct = null;
  S.classAbilityUsed = false;
  abilityArmed = false;
  S.justScrambled = true; S.needRoll = false;
  if(S.klass && S.klass.pet){ S.petIdx = rand(16); S.fetchArmed = false; } // Ranger (Nov 25): Pointer lands with the dice
  // a turn's opening roll waits for the flick (the guided first turn's ready-made path does not)
  if(gate && rollGateOn() && !(S.guide && (S.guide.stage==='pending' || S.guide.stage==='t1'))){ S.needRoll = true; S.justScrambled = false; return; }
  if(typeof playDiceRollSound==='function') playDiceRollSound();
}

function inZone(idx){
  const {r,c} = trayRC(idx);
  return S.klass.zone(r,c);
}

function adjNormal(a,b){ return Math.abs(a.r-b.r)+Math.abs(a.c-b.c)===1; }
function adjDiag(a,b){ return Math.abs(a.r-b.r)===1 && Math.abs(a.c-b.c)===1; }
function adjLeap(a,b){ return (a.r===b.r && Math.abs(a.c-b.c)===2) || (a.c===b.c && Math.abs(a.r-b.r)===2); }
function adjPivot(a,b){ return adjNormal(a,b)||adjDiag(a,b); }
function adjWrapCols(a,b){ return Math.abs(a.c-b.c)===3; } // left edge to right edge, any row

// Leap / Dodge / Pivot may land ON a Minion-covered space: the landing die (and, for a Leap, any Minion
// on the space jumped over) is uncovered for the rest of this round.
function leapOntoMinion(idx){
  if(!S.path.length) return false;
  const cell = S.tray[idx];
  if(!cell || !cell.minion) return false;
  const last = S.path[S.path.length-1];
  const t = getFaceForIdx(last).type, a = trayRC(last), b = trayRC(idx);
  if(t==='leap') return adjLeap(a,b);
  if(t==='dodge') return adjDiag(a,b);
  if(t==='pivot') return adjPivot(a,b);
  return false;
}
function revealMinionAt(idx, rec){
  const cell = S.tray[idx];
  if(!cell || !cell.minion) return;
  cell.minion=false; cell.die=cell.coveredDie||cell.die; cell.coveredDie=null; cell.blank=false;
  if(S.encounter && S.encounter.minionsSpawned>0) S.encounter.minionsSpawned--;
  if(rec) rec.push(idx);
}
// Uncovered minions are only uncovered while the path that uncovered them
// stands: undoing that step (or Clear) puts them back, so a path can't be
// used to scout the board.
function blankReveal(idx){ const c=S.tray[idx]; if(c) c.blank=false; }
function restoreAbilityReveal(){
  const i = S._abilityReveal; S._abilityReveal = null;
  if(i==null) return;
  const c = S.tray[i]; if(!c || c.minion) return;
  c.coveredDie=c.die; c.minion=true; c.blank=false; if(S.encounter) S.encounter.minionsSpawned=(S.encounter.minionsSpawned||0)+1;
}
function restoreReveals(keepLen){
  if(!S._reveals) { S._reveals=[]; return; }
  while(S._reveals.length && S._reveals[S._reveals.length-1].pathLen > keepLen){
    const r = S._reveals.pop();
    r.idxs.forEach(i=>{ const c=S.tray[i]; if(!c||c.minion) return; c.coveredDie=c.die; c.minion=true; c.blank=false; if(S.encounter) S.encounter.minionsSpawned=(S.encounter.minionsSpawned||0)+1; });
  }
}

function canSelect(idx){
  if(S.path.includes(idx)) return false;
  const f = getFaceForIdx(idx);
  if(f.type==='blank' && !leapOntoMinion(idx)) return false;
  if(S.path.length===0) return true;
  const lastIdx = S.path[S.path.length-1];
  const lastFace = getFaceForIdx(lastIdx);
  if(lastFace.type==='blank') return false; // ended on an uncovered blank: the path goes no further
  const a = trayRC(lastIdx), b = trayRC(idx);

  let allowed = false;
  if(lastFace.type==='dodge') allowed = adjDiag(a,b);
  else if(lastFace.type==='leap') allowed = adjLeap(a,b);
  else if(lastFace.type==='pivot') allowed = adjPivot(a,b);
  else allowed = adjNormal(a,b);
  if(!allowed && lastFace.type==='pivot' && hasRelic('pivot_compass')) allowed = true; // v1.36.0

  // class zone bonuses
  // Dungeoneer wrap: the far edge counts as the column just past this edge, and the
  // face's own move rule applies across that seam (a Dodge still moves diagonally).
  // Before 1.41.8 this also allowed a plain up/down step inside the zone for any face.
  if(!allowed && S.klass.wrap && inZone(lastIdx) && inZone(idx) && adjWrapCols(a,b)){
    const vb = {r:b.r, c: b.c > a.c ? a.c - 1 : a.c + 1};
    if(lastFace.type==='dodge') allowed = adjDiag(a,vb);
    else if(lastFace.type==='leap') allowed = adjLeap(a,vb);
    else if(lastFace.type==='pivot') allowed = adjPivot(a,vb);
    else allowed = adjNormal(a,vb);
  }
  if(!allowed && S.klass.wrapV && inZone(lastIdx) && inZone(idx) && a.c===b.c && Math.abs(a.r-b.r)===3) allowed = true; // test switch (Oct 13 study): top-bottom wrap; no class uses it
  if(!allowed && S.klass.diagonalZone && (S.klass.diagonalZone==='either' ? (inZone(lastIdx) || inZone(idx)) : (inZone(lastIdx) && inZone(idx)))){
    allowed = adjDiag(a,b);
  }
  return allowed;
}

// Short-path nudge (Dec 27): a Go on a 1-2 die path while a 4-die path is open stops once per fight with a hint,
// until the player has sent LONG_PATHS_LEARNED long paths on this device.
const LONG_PATHS_KEY = 'dungeonScrambleLongPaths', LONG_PATHS_LEARNED = 5;
function noteLongPath(){ try{ const n = +(localStorage.getItem(LONG_PATHS_KEY)||0); if(n < LONG_PATHS_LEARNED) localStorage.setItem(LONG_PATHS_KEY, String(n+1)); }catch(e){} }
function longPathOpen(n){
  const keep = S.path;
  const grow = p=>{ if(p.length>=n) return true; for(let j=0;j<16;j++){ S.path = p; if(canSelect(j) && grow(p.concat(j))) return true; } return false; };
  try{
    if(grow(keep.slice())) return 'extend';
    for(let i=0;i<16;i++){ S.path = []; if(canSelect(i) && grow([i])) return 'fresh'; }
  }catch(e){} finally{ S.path = keep; }
  return null;
}
function shortPathNudge(){
  const e = S.encounter;
  if(!e || e.nudged || !S.path.length || S.path.length>2 || (S.guide && S.guide.stage!=='done') || e.type==='Shrine') return null;
  try{ if(+(localStorage.getItem(LONG_PATHS_KEY)||0) >= LONG_PATHS_LEARNED) return null; }catch(err){ return null; }
  if(((META.lifetime && META.lifetime.runsPlayed)||0) >= 10) return null;
  try{ const pv = computePathEffects(previewPathIdx()); if(Math.max(0, pv.totalDamage-(e.curShield||0)) >= e.curHealth) return null; }catch(err){}
  return longPathOpen(4);
}

function anyMoveAvailable(){
  for(let i=0;i<16;i++){ if(canSelect(i)) return true; }
  return false;
}

// ---- Guided first fight (Oct 22, release prep, checklist #23) ----
// A device's first run: the first room is the Filament Bunny and its first tray has a ready-made path in the middle
// row (Hit, Hit, Combo). Stage 't1' walks the player through tapping it and pressing Go; 't2' points at the enemy's
// next-turn chips and lets them finish the fight freely; the guide ends when the room ends or on Skip.
const GUIDE_DONE_KEY = 'dungeonScrambleGuideDone_v1';
function guideWanted(){
  try{
    if(typeof navigator!=='undefined' && navigator.webdriver && !localStorage.getItem('dungeonScrambleGuideTest')) return false; // bots and checks
    return !localStorage.getItem(GUIDE_DONE_KEY) && !((META.lifetime && META.lifetime.runsPlayed) > 0);
  }catch(e){ return false; }
}
function guideFinish(how){
  if(!S || !S.guide || S.guide.stage==='done') return;
  S.guide.stage = 'done';
  try{ localStorage.setItem(GUIDE_DONE_KEY, '1'); }catch(e){}
  teleLog('guide_end', {how});
  // Dec 31 (walkthrough): the guided fight teaches Combos, so their New Action card no longer pops up three fights later
  if(how!=='skip' && typeof markSymbolSeen==='function') markSymbolSeen('combo');
}
function guideSetupTray(){
  const T = [4, 5, 6]; // middle-left row: a straight path anyone can see
  const faceAt = (d, type)=> d.faces.findIndex(f=>f.type===type);
  const used = new Set();
  const pickDie = type=>{ for(let i=0;i<S.tray.length;i++){ const c = S.tray[i]; if(!used.has(i) && !c.minion && faceAt(c.die, type)>=0){ used.add(i); return i; } } return -1; };
  const a = pickDie('hit'), b = pickDie('hit');
  let c = pickDie('combo'), cType = 'combo';
  if(c<0){ c = pickDie('hit'); cType = 'hit'; }
  if(a<0 || b<0 || c<0){ guideFinish('nodice'); return; }
  const src = [a, b, c], types = ['hit', 'hit', cType];
  for(let k=0;k<3;k++){ // move each chosen die into its slot (whole cells swap, like a Swap face)
    const from = src[k], to = T[k];
    if(from!==to){ const tmp = S.tray[to]; S.tray[to] = S.tray[from]; S.tray[from] = tmp; for(let j=k+1;j<3;j++) if(src[j]===to) src[j] = from; }
    const cell = S.tray[to]; cell.faceIdx = faceAt(cell.die, types[k]); cell.blank = false;
  }
  // Oct 30 (Jeremy: make Hit vs Combo stand out): two more Hits touch the Combo (above and below it), so it clearly out-hits a Hit
  if(cType==='combo') [2, 10].forEach(slot=>{
    for(let i=0;i<S.tray.length;i++){
      if(T.includes(i) || i===2 || i===10) continue;
      const c = S.tray[i]; const fi = c.minion ? -1 : faceAt(c.die, 'hit');
      if(fi<0) continue;
      const tmp = S.tray[slot]; S.tray[slot] = c; S.tray[i] = tmp; S.tray[slot].faceIdx = fi; S.tray[slot].blank = false; break;
    }
  });
  S.guide.plan = T; S.guide.stage = 't1';
  teleLog('guide_start', {});
}

// Dec 31 (Jeremy: "Do 1245", first five minutes): in the first game, fight 2's first tray holds one long Hit-then-Combo
// path that kills the foe, an Overkill when the dice allow, so a new player's first free turn can be a big one. Nothing
// points at it; the player has to find it. Dice are moved as whole cells (like the guided tray); if no candidate path is
// legal for this tray and class, the tray stays as rolled.
const FIRST_BIG_TURN_STEP = 2;
const BIG_TURN_PATHS = [[4,5,6,7,11,10,9], [8,9,10,11,7,6,5], [0,1,2,3,7,6,5], [4,5,6,7,11,10], [8,9,10,11,7,6], [1,5,9,13,14,10,6]];
function firstGameBigTurn(){
  const e = S.encounter; if(!e || !S.tray || S.tray.some(c=>c.minion)) return;
  const need = e.curHealth + (e.curShield||0), saved = S.tray.map(c=>({c, f:c.faceIdx, b:c.blank}));
  const restore = ()=>{ S.tray = saved.map(x=>{ x.c.faceIdx = x.f; x.c.blank = x.b; return x.c; }); S.path = []; };
  const faceAt = (d, type)=> d.faces.findIndex(f=>f.type===type);
  let best = null;
  for(const P of BIG_TURN_PATHS){
    restore();
    const combos = S.tray.map((c,i)=>i).filter(i=>faceAt(S.tray[i].die,'combo')>=0).slice(0, Math.min(3, P.length-2));
    const hits = S.tray.map((c,i)=>i).filter(i=>!combos.includes(i) && faceAt(S.tray[i].die,'hit')>=0);
    if(hits.length < P.length - combos.length) continue;
    const src = hits.slice(0, P.length - combos.length).concat(combos), types = src.map(i=> combos.includes(i) ? 'combo' : 'hit');
    for(let k=0;k<P.length;k++){ const from = src[k], to = P[k];
      if(from!==to){ const t = S.tray[to]; S.tray[to] = S.tray[from]; S.tray[from] = t; for(let j=k+1;j<P.length;j++) if(src[j]===to) src[j] = from; }
      S.tray[to].faceIdx = faceAt(S.tray[to].die, types[k]); S.tray[to].blank = false; }
    S.path = []; let legal = true;
    for(const i of P){ if(!canSelect(i)){ legal = false; break; } S.path.push(i); }
    let dmg = 0; try{ if(legal) dmg = computePathEffects(P.slice()).totalDamage; }catch(err){ legal = false; }
    S.path = [];
    if(legal && dmg >= need && (!best || dmg > best.dmg)){ best = {P, dmg, tray:S.tray.slice(), faces:S.tray.map(c=>[c.faceIdx, c.blank])}; if(dmg >= need + 10) break; }
  }
  restore();
  if(!best) return;
  S.tray = best.tray; S.tray.forEach((c,i)=>{ c.faceIdx = best.faces[i][0]; c.blank = best.faces[i][1]; });
  teleLog('big_turn_set', {len:best.P.length, dmg:best.dmg});
}

// Dec 31 (Jeremy: one lesson per fight on Floor 1): after the guided fight (paths, Combos) and the Golem's big turn,
// the first game sets two more trays. Each stays free to play any way; it only makes the lesson's play the best one.
// Fight 3 (the first fight after the Golem): a Leap over a blank joins two groups of attack dice, and the Maneuver tip
// points at it. The first Minion of the game: a Leap lines up to jump it (a jump clears it) into a Combo, with the Minion tip.
// arrangeTray(spec): spec = {cell: 'hit'|'combo'|'leap'|'blank'}, filled by moving whole cells (like a Swap) and setting
// their faces; Minion cells never move. Returns false (tray unchanged) if the dice can't fill it.
function arrangeTray(spec){
  const saved = S.tray.map(c=>({c, f:c.faceIdx, b:c.blank}));
  const restore = ()=>{ S.tray = saved.map(x=>{ x.c.faceIdx = x.f; x.c.blank = x.b; return x.c; }); };
  const faceAt = (d, t)=> d.faces.findIndex(f=>f.type===t);
  const want = Object.entries(spec).map(([k,t])=>[+k,t]);
  // the rarest faces first, so a Leap or a Combo die isn't used up as a plain Hit
  const rare = t=> S.tray.filter(c=>!c.minion && faceAt(c.die,t)>=0).length;
  want.sort((a,b)=> rare(a[1]) - rare(b[1]));
  const placed = new Set();
  for(const [to, t] of want){
    if(S.tray[to].minion){ restore(); return false; }
    let from = -1;
    for(let i=0;i<16;i++){ const c = S.tray[i]; if(placed.has(i) || c.minion || c.freshDie && t==='blank') continue;
      if(t==='blank' ? faceAt(c.die,'blank')>=0 && faceAt(c.die,'hit')<0 && faceAt(c.die,'combo')<0 : faceAt(c.die,t)>=0){ from = i; if(i===to) break; } }
    if(from<0){ restore(); return false; }
    if(from!==to){ const tmp = S.tray[to]; S.tray[to] = S.tray[from]; S.tray[from] = tmp; }
    S.tray[to].faceIdx = faceAt(S.tray[to].die, t); S.tray[to].blank = false; placed.add(to);
  }
  return true;
}
function pathLegal(P){ const keep = S.path; S.path = []; let ok = true; for(const i of P){ if(!canSelect(i)){ ok = false; break; } S.path.push(i); } S.path = keep; return ok; }
function pathDamage(P){ try{ return computePathEffects(P.slice()).totalDamage; }catch(e){ return -1; } }
// best damage without stepping on a Maneuver (a quick search, capped)
function bestPlainDamage(){ const keep = S.path; let best = 0, n = 0; const plain = i=>{ const c = S.tray[i]; if(c.minion || c.spent) return false; const f = currentFace(c); return f && !/^(dodge|leap|pivot|blank|swap|reroll)$/.test(f.type); };
  const dfs = ()=>{ if(++n > 4000) return; if(S.path.length){ const d = pathDamage(S.path); if(d > best) best = d; }
    for(let j=0;j<16;j++) if(!S.path.includes(j) && plain(j) && canSelect(j)){ S.path.push(j); dfs(); S.path.pop(); } };
  S.path = []; try{ dfs(); }catch(e){} S.path = keep; return best; }
// the 8 turns and flips of the 4x4 tray
const TRAY_SYMS = [(r,c)=>[r,c],(r,c)=>[r,3-c],(r,c)=>[3-r,c],(r,c)=>[3-r,3-c],(r,c)=>[c,r],(r,c)=>[c,3-r],(r,c)=>[3-c,r],(r,c)=>[3-c,3-r]];
const symCell = (f, i)=>{ const [r,c] = f(i>>2, i&3); return r*4+c; };
// path 0 H, 4 C, 5 Leap (over the blank 6), 7 C, 11 H, 10 C, 14 H; 8 and 3 are Hits that feed the Combos
const LEAP_LESSON = {path:[0,4,5,7,11,10,14], spec:{0:'hit',4:'combo',5:'leap',6:'blank',7:'combo',11:'hit',10:'combo',14:'hit',8:'hit',3:'hit'}};
function firstGameLeapLesson(){
  const L = S.guide.lessons || (S.guide.lessons = {}); if(L.leap || !S.encounter || S.tray.some(c=>c.minion)) return;
  const syms = TRAY_SYMS.slice().sort(()=>Math.random()-0.5);
  for(const f of syms){
    const spec = {}; Object.entries(LEAP_LESSON.spec).forEach(([k,t])=>{ spec[symCell(f,+k)] = t; });
    const P = LEAP_LESSON.path.map(i=>symCell(f,i));
    const before = S.tray.map(c=>({c, f:c.faceIdx, b:c.blank}));
    if(!arrangeTray(spec)) continue;
    const d = pathLegal(P) ? pathDamage(P) : -1, plain = d > 0 ? bestPlainDamage() : 0;
    if(d > 0 && d >= plain + 3){ L.leap = {cell:P[2], at:S.routeStep}; teleLog('lesson_set', {k:'leap', dmg:d, plain}); return; }
    S.tray = before.map(x=>{ x.c.faceIdx = x.f; x.c.blank = x.b; return x.c; });
  }
  L.leap = {cell:-1, at:S.routeStep}; // the dice couldn't make it: the tip still comes when a Maneuver can reach
}
function firstGameMinionLesson(){
  const L = S.guide.lessons || (S.guide.lessons = {}); if(L.minion || !S.encounter) return;
  const ms = S.tray.map((c,i)=>c.minion ? i : -1).filter(i=>i>=0); if(!ms.length) return;
  L.minion = {cell:-1, at:S.routeStep};
  // a corner Minion can't be jumped: its spot is random anyway, so the lesson's Minion lands on a middle cell
  if(ms.every(m=>[0,3,12,15].includes(m))){ const mid = [5,6,9,10].filter(i=>!S.tray[i].minion); if(mid.length){ const to = mid[rand(mid.length)], m = ms[0];
    const t = S.tray[to]; S.tray[to] = S.tray[m]; S.tray[m] = t; ms[0] = to; } }
  const lines = [];
  for(const m of ms){ const r = m>>2, c = m&3;
    for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){ const lr = r-dr, lc = c-dc, tr = r+dr, tc = c+dc, ar = r-2*dr, ac = c-2*dc;
      if([lr,lc,tr,tc].some(v=>v<0||v>3)) continue;
      const Lc = lr*4+lc, T = tr*4+tc, A = (ar>=0&&ar<=3&&ac>=0&&ac<=3) ? ar*4+ac : -1;
      // a Hit before the Leap (if there's room), the Combo it lands on, and Hits beside the Combo to feed it
      const side = [[dc,dr],[-dc,-dr]].map(([sr,sc])=>[tr+sr, tc+sc]).filter(([a,b])=>a>=0&&a<=3&&b>=0&&b<=3).map(([a,b])=>a*4+b);
      const spec = {[Lc]:'leap', [T]:'combo'}; if(A>=0) spec[A] = 'hit'; side.forEach(i=>{ spec[i] = 'hit'; });
      if(Object.keys(spec).some(k=>S.tray[+k].minion)) continue;
      const P = (A>=0 ? [A] : []).concat([Lc, T]).concat(side.slice(0,1));
      lines.push({spec, P, m, Lc}); } }
  lines.sort(()=>Math.random()-0.5);
  for(const ln of lines){
    const before = S.tray.map(c=>({c, f:c.faceIdx, b:c.blank}));
    if(!arrangeTray(ln.spec)) continue;
    if(pathLegal(ln.P) && pathDamage(ln.P) > 0){ L.minion = {cell:ln.m, leap:ln.Lc, at:S.routeStep}; teleLog('lesson_set', {k:'minion'}); return; }
    S.tray = before.map(x=>{ x.c.faceIdx = x.f; x.c.blank = x.b; return x.c; });
  }
}

function toggleSelect(idx){
  if(S.needRoll){ if(typeof scrambleHint==='function') scrambleHint(); return; } // dice are still in the cup
  if(S.guide && S.guide.stage==='t1'){ // guided first turn: only the glowing dice (or stepping back) until the shown path is built
    const undo = S.path.length && S.path[S.path.length-1]===idx;
    // Oct 30 (Jeremy): once the three glowing dice are in, the path is the player's: any legal die may extend it
    if(!undo && S.path.length < S.guide.plan.length && idx!==S.guide.plan[S.path.length]){ if(typeof guideNudge==='function') guideNudge(idx); return; }
  }
  if(S.trayAct){ if(trayActTap(idx)) fastTrayRender(); return; } // v1.38.0: an armed Swap/Reroll takes the tap
  if(!S.path.includes(idx)){ const k = trayActFaceAt(idx); if(k){ armTrayAct(k, idx, false); fastTrayRender(); return; } } // Swap/Reroll also work mid-path (Oct 12)
  if(S.path.length && S.path[S.path.length-1]===idx){
    // clicking the most-recently-chosen die again steps back one move
    S.path.pop();
    restoreReveals(S.path.length);
    if(typeof renderPathOnly==='function') renderPathOnly(); else render();
    return;
  }
  if(S.path.includes(idx)) return; // only the last move can be undone this way
  if(!canSelect(idx)) return;
  S.path.push(idx);
  if(S.path.length===1 && typeof lungeFigure==='function') lungeFigure('playerReady');
  if(typeof playTone==='function') playTone('pathTick', S.path.length-1); // rises up the pentatonic ladder as the path grows
  if(typeof renderPathOnly==='function') renderPathOnly(); else render();
}

// ---- Swap / Reroll (v1.38.0) ----
// Swap and Reroll work any time, even mid-path (Jeremy, Oct 12), but never on a die already in the path. A Swap or Reroll face is tapped
// (or a token from the Item menu is used), then a target die is tapped. The
// face's own die is then used up for the turn (it becomes a Pivot: see TRAYACT_AFTER). Swaps go in
// S.swapLog so Clear can undo them (they reveal nothing); rerolls are final.
// A die can't target Minion-covered cells (no scouting).
// What a Swap/Reroll die becomes once used (Oct 12 switch): 'blank' (spent, ends a path; the old rule),
// 'step' (stays a plain step you can walk across), 'pivot' (becomes a Pivot for the rest of the turn).
let TRAYACT_AFTER = 'pivot'; // Jeremy, Oct 12: a used Swap/Reroll die works as a Pivot for the rest of the turn
function markTrayActUsed(c){
  if(!c) return;
  if(TRAYACT_AFTER==='blank'){ c.spent = true; return; }
  c.actUsed = true;
  if(TRAYACT_AFTER==='pivot'){ const was = c.forcedFace; c.forcedFace = {type:'pivot', fromAct:true}; if(was && was.printed) c.forcedFace.under = was; } // a printed Swap/Reroll comes back next turn (Dec 23)
}
function trayActFaceAt(idx){
  if(S.transitioning || S.path.includes(idx)) return null;
  const c = S.tray[idx]; if(!c || c.minion || c.spent || c.actUsed || (c.forcedFace && !c.forcedFace.printed)) return null;
  const t = getFaceForIdx(idx).type; // Dec 23: a printed Swap/Reroll works like the face it copies
  return (t==='swap' || t==='reroll') ? t : null;
}
function armTrayAct(kind, src, token){
  S.trayAct = {kind, src: src==null ? null : src, token: !!token, first: null};
  logMsg('sys', kind==='swap' ? (token ? 'Swap token: tap two dice to trade their places.' : 'Swap: tap a die to trade places with it.') : 'Reroll: tap a die to reroll it.');
}
function cancelTrayAct(){ S.trayAct = null; }
function fastTrayRender(){ if(typeof renderTrayFast==='function') renderTrayFast(); else render(); } // Oct 14: Swap/Reroll/Skill taps
function trayActTargetOk(idx){
  const a = S.trayAct; if(!a) return false;
  const c = S.tray[idx]; if(!c || c.minion || c.spent) return false;
  if(idx===a.src || idx===a.first) return false;
  if(S.path.includes(idx)) return false;
  if(a.kind==='print' && !inZone(idx)) return false; // Print copies onto a zone die // never move or change a step already in the path
  if(a.kind==='reroll' && c.forcedFace) return false; // a class-ability conversion holds
  return true;
}
function trayActTap(idx){
  const a = S.trayAct; if(!a) return false;
  if(idx===a.src || idx===a.first){ cancelTrayAct(); return true; } // tap the armed die again to back out
  if(!trayActTargetOk(idx)) return false;
  if(a.kind==='print'){ const c = S.tray[idx]; c.forcedFace = forceOver(c, Object.assign(clone(a.face), {printed:true})); S.classAbilityUsed = true; S.justConvertedIdx = idx;
    teleLog('class_ability', {klass:S.klass.id, turn:S.turnNumber, floor:S.floorIdx+1}); logMsg('sys', `Print: copied ${LABEL[a.face.type]||a.face.type}${a.face.value?' '+a.face.value:''} onto ${c.die.name}.`); }
  else if(a.kind==='swap'){
    if(a.token && a.first==null){ a.first = idx; return true; }
    doTraySwap(a.token ? a.first : a.src, idx, a.token, a.skill);
    if(a.skill){ S.classAbilityUsed = true; teleLog('class_ability', {klass:S.klass.id, turn:S.turnNumber, floor:S.floorIdx+1}); }
  } else doTrayReroll(idx, a.src, a.token);
  S.trayAct = null;
  return true;
}
function doTraySwap(i, j, token, skill){
  const A = S.tray[i], B = S.tray[j];
  if(!token && !skill) markTrayActUsed(A); // a Sleight of Hand (Trickster Skill) uses nothing up // the Swap die moves to j and is used up there
  S.tray[i] = B; S.tray[j] = A;
  // Dec 22: the die a Skill shook free of its Minion moved, so Clear must put the Minion back on that die, not on its old square
  if(S._abilityReveal===i) S._abilityReveal = j; else if(S._abilityReveal===j) S._abilityReveal = i;
  if(token) S.swapTokens = Math.max(0,(S.swapTokens||0)-1);
  (S.swapLog = S.swapLog||[]).push({i, j, token:!!token, skill:!!skill});
  S.justSwappedIdx = [i, j];
  if(typeof playTone==='function') playTone('swapFlip');
  logMsg('sys', `Swapped ${A.die.name} and ${B.die.name}.`);
  teleLog('tray_swap', {token:!!token, a:A.die.name, b:B.die.name});
}
function undoTraySwaps(){
  const L = S.swapLog||[];
  while(L.length){
    const r = L.pop();
    const A = S.tray[r.j], B = S.tray[r.i];
    S.tray[r.i] = A; S.tray[r.j] = B;
    if(r.skill){ /* Sleight of Hand: nothing was used up */ } else if(r.token) S.swapTokens = (S.swapTokens||0)+1; else { delete A.spent; delete A.actUsed; if(A.forcedFace && A.forcedFace.fromAct){ const u = A.forcedFace.under, back = u && (u.kept ? u : u.over); if(back) A.forcedFace = back; else delete A.forcedFace; } }
  }
}
function doTrayReroll(idx, src, token){
  const c = S.tray[idx];
  const cur = c.die.faces[c.faceIdx];
  const same = f => f.type===cur.type && (f.value||0)===(cur.value||0);
  // Always a non-blank face (Jeremy, Oct 12), and a different one whenever the die has one.
  const all = c.die.faces.map((f,k)=>k), nb = all.filter(k=>c.die.faces[k].type!=='blank');
  let opts = nb.filter(k=>k!==c.faceIdx && !same(c.die.faces[k]));
  if(!opts.length) opts = nb.filter(k=>k!==c.faceIdx);
  if(!opts.length) opts = nb.length ? nb : all.filter(k=>k!==c.faceIdx);
  c.faceIdx = opts[rand(opts.length)];
  c.blank = false; // Dec 22: a die blanked by a cleared Minion shows its new face (the Reroll used to be spent on nothing)
  if(token) S.rerollTokens = Math.max(0,(S.rerollTokens||0)-1);
  else if(src!=null && S.tray[src]) markTrayActUsed(S.tray[src]);
  S.justRerolledIdx = idx;
  if(typeof playRerollSound==='function') playRerollSound(c.die);
  const nf = c.die.faces[c.faceIdx];
  logMsg('sys', `Rerolled ${c.die.name}: ${LABEL[nf.type]}${nf.value?' '+nf.value:''}.`);
  teleLog('tray_reroll', {token:!!token, die:c.die.name, face:nf.type+(nf.value||'')});
}

// Clear: drops the path, the class-ability conversion and any Swaps made
// this turn (rerolls stay). Shared by the Clear button and the test bots.
function clearPathAll(){
  S.path=[];
  restoreReveals(0);
  restoreAbilityReveal();
  S.tray.forEach(c=>{ const f = c.forcedFace; if(!f || f.fromAct || f.kept) return; if(f.over) c.forcedFace = f.over; else delete c.forcedFace; }); // a used Reroll die keeps its after-use face (rerolls stay); earlier prints stay
  S.fetchArmed = false;
  abilityArmed = false;
  undoTraySwaps();
  // rerolls are final, so a Reroll printed and used this turn keeps the Print spent (or Clear would give endless Rerolls)
  S.classAbilityUsed = S.tray.some(c=>{ const f = c.forcedFace; return !!(f && f.fromAct && f.under && !f.under.kept); });
  S.trayAct = null;
}

// Dec 22: a Skill face laid over a face Clear must keep (an earlier turn's print, a used Reroll's Pivot) remembers it, so
// Clear brings it back instead of deleting both.
function forceOver(cell, face){ const f = cell.forcedFace; if(f && (f.fromAct || f.kept)) face.over = f; return face; }
function plainFace(f){ return f.value!=null ? {type:f.type, value:f.value} : {type:f.type}; }
function useClassAbility(idx){
  if(S.classAbilityUsed) return;
  // Nov 25 prototypes: two-tap Skills. Print (Engineer): first any die (the face to copy), then a zone die. Sleight of Hand
  // (Trickster): first a zone die, then any die, and they swap. Both go through the tray-action flow (S.trayAct).
  if(S.klass.skill==='fetch'){ S.fetchArmed = true; S.classAbilityUsed = true; teleLog('class_ability', {klass:S.klass.id, turn:S.turnNumber, floor:S.floorIdx+1}); logMsg('sys', 'Fetch! After your path, Pointer brings its die and one beside it.'); fastTrayRender(); return; }
  if(S.klass.skill==='print'){ const c = S.tray[idx]; if(!c || c.minion || c.spent || S.path.includes(idx)) return; const f = getFaceForIdx(idx); if(!f || f.type==='blank') return; // Dec 22: the face you see (a printed die copied the face hidden under the print)
    S.trayAct = {kind:'print', src:idx, token:false, first:null, skill:true, face:plainFace(f)}; logMsg('sys', 'Print: now tap a die in your zone to copy that face onto it.'); fastTrayRender(); return; }
  if(S.klass.skill==='sleight'){ if(!inZone(idx)) return; const c = S.tray[idx]; if(!c || c.minion || c.spent || S.path.includes(idx)) return;
    S.trayAct = {kind:'swap', src:idx, token:false, first:null, skill:true}; logMsg('sys', 'Sleight of Hand: now tap any die to trade places with it.'); fastTrayRender(); return; }
  if(!inZone(idx) || S.path.includes(idx)) return; // Nov 25 (Dylan's notes): a die already in the path keeps its face (converting a Pivot step to Hit kept the diagonal and added the damage)
  const cell = S.tray[idx];
  if(cell.minion){ revealMinionAt(idx); blankReveal(idx); S._abilityReveal = idx; } // the converted die shakes off its Minion
  cell.forcedFace = forceOver(cell, clone(S.klass.convertTo));
  S.classAbilityUsed = true;
  teleLog('class_ability', {klass:S.klass.id, turn:S.turnNumber, floor:S.floorIdx+1}); // Oct 12: is the ability used every turn in real play?
  S.justConvertedIdx = idx; // one-shot: a conversion flourish on this tile for the very next render only, see renderDie()/renderGame()
  logMsg('sys', `${S.klass.name} ability used: converted a die in the zone to ${LABEL[S.klass.convertTo.type]} ${S.klass.convertTo.value}.`);
  fastTrayRender();
}

/* =========================================================================
   MATHING (resolve a path)
   ========================================================================= */
// What counts as a neighbor that feeds a Combo die's growing bonus. Started
// as Hit/Combo only ("an Attack die next to it"); now Block, H.O.T. and
// D.O.T. count too, since those are just as much "something is happening on
// this board" as a Hit is -- a Combo surrounded by support/status dice grows
// the same as one surrounded by other Attack dice.
const COMBO_NEIGHBOR_TYPES = new Set(['hit','combo','block','hot','dot']);
function attackNeighborIndices(idx){
  const {r,c} = trayRC(idx);
  const out = [];
  const dirs = [[r-1,c],[r+1,c],[r,c-1],[r,c+1]];
  if(hasRelic('combo_gauntlet')) dirs.push([r-1,c-1],[r-1,c+1],[r+1,c-1],[r+1,c+1]); // v1.36.0
  dirs.forEach(([rr,cc])=>{
    if(inBounds(rr,cc)){
      const j = trayIdx(rr,cc);
      const f = getFaceForIdx(j);
      if(COMBO_NEIGHBOR_TYPES.has(f.type)) out.push(j);
    }
  });
  return out;
}
function attackNeighborsCount(idx){ return attackNeighborIndices(idx).length; }

// Builds the tile-by-tile "ripple" order for the Combo-chain visual: each
// Combo die in the path, immediately followed by the neighboring tiles that
// scaled its damage (the same COMBO_NEIGHBOR_TYPES set attackNeighborsCount()
// counts -- Hit, Combo, Block, H.O.T. and D.O.T.)
// -- so the one mechanic that's actually a spatial/board-state bonus gets a
// visible chain-reaction pulse instead of resolving as a single silent
// number, same as every other path action. Consumed (read once, then
// cleared) by the very next render -- see renderDie()/renderGame(). Not
// folded into computePathEffects() since that's a pure, side-effect-free
// calculator reused for the live path preview too, where nothing should
// animate yet.
function buildComboRipple(path){
  const ripple = [];
  let order = 0;
  path.forEach(idx=>{
    if(getFaceForIdx(idx).type!=='combo') return;
    ripple.push({idx, order});
    order++;
    attackNeighborIndices(idx).forEach((nIdx,k)=>{ ripple.push({idx:nIdx, order:order+0.5+k*0.35}); });
    order++;
  });
  return ripple.length ? ripple : null;
}
// During resolution only: a covered (Minion) die that a maneuver landed on shows
// its real face. Previews never use this, so a path can't scout covered dice.
function pathFaceForIdx(idx){
  const cell = S.tray[idx];
  if(S._resolvingPath && cell.minion) return petFace(idx, classFace(cell.forcedFace || cell.die.faces[cell.faceIdx]));
  return petFace(idx, classFace(getFaceForIdx(idx)));
}
// Ranger (Nov 25): the four dice beside Pointer get +1 on any face with a number (not Boost, a multiplier).
function petNear(idx){ if(!S || !S.klass || !S.klass.pet || S.petIdx==null) return false; const a = trayRC(idx), b = trayRC(S.petIdx); return Math.abs(a.r-b.r) + Math.abs(a.c-b.c) === 1; }
function petFace(idx, f){ if(f && f.value && f.type!=='boost' && petNear(idx)) return Object.assign({}, f, {value: f.value + 1}); return f; }
// Fetch! (Dec 6, Jeremy, option A): after your path, Pointer adds the die it sits on, then runs one step toward the end of
// your path (when a usable die lies that way; otherwise its best other neighbour), so its spot matters twice: the +1 dice
// around it are what it fetches. Up to 2 dice, never a used die, a Minion, a spent die or a blank; never ends on a Boost
// (a Boost is only taken first, with a real action after it).
function fetchUsable(i, path, out){ const c = S.tray[i]; return !path.includes(i) && !out.includes(i) && !c.minion && !c.spent && pathFaceForIdx(i).type!=='blank'; }
function fetchHasNext(i, path, out){ const {r,c} = trayRC(i); return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>inBounds(a,b)).map(([a,b])=>trayIdx(a,b))
  .some(j=> j!==i && fetchUsable(j, path, out.concat(i)) && pathFaceForIdx(j).type!=='boost'); }
// Dec 11 (test_counter: the Ranger's counter showed 0 on turns that then dealt 6): Fetch's dice follow from the path
// alone, so every preview (counter, health-bar slice, lethal tip, quest counts) reads the path with them added.
function previewPathIdx(){
  const p = (S && S.path) || [];
  if(!p.length || !S.klass || !(S.klass.pet || S.fetchArmed)) return p;
  try{ return p.concat(petFetchSteps(p)); }catch(err){ return p; }
}
function petFetchSteps(path){
  if(!path.length || S.petIdx==null) return [];
  const score = i=>{ const f = pathFaceForIdx(i); return ({hit:3, combo:4, dot:2, heal:2, block:2, leech:2, hot:1, boost:3, freeze:2, nullify:1})[f.type]*(f.value||1) || 0.5; };
  const end = trayRC(path[path.length-1]), dist = i=>{ const p = trayRC(i); return Math.abs(p.r-end.r) + Math.abs(p.c-end.c); };
  const out = [];
  const okLast = (i, k)=> pathFaceForIdx(i).type!=='boost' || (k===0 && fetchHasNext(i, path, out));
  if(fetchUsable(S.petIdx, path, out) && okLast(S.petIdx, 0)) out.push(S.petIdx);
  let at = S.petIdx;
  while(out.length < 2){
    const {r,c} = trayRC(at), here = dist(at);
    const opts = [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>inBounds(a,b)).map(([a,b])=>trayIdx(a,b))
      .filter(i=> fetchUsable(i, path, out) && okLast(i, out.length));
    if(!opts.length) break;
    const toward = opts.filter(i=> dist(i) < here), pool = toward.length ? toward : opts;
    const next = pool.sort((x,y)=> score(y)-score(x))[0];
    out.push(next); at = next;
  }
  return out;
}
// Class passives on face values (Oct 16, Jeremy): the Arcanist's Boosts are 1 stronger (x2 counts as x3). Applied where the
// path is computed (pathFaceForIdx) and where the tray draws a die, so what you see is what you get.
function classFace(f){
  if(f && f.type==='boost' && S && S.klass && S.klass.boostPlus) return Object.assign({}, f, {value:(f.value||1) + S.klass.boostPlus});
  if(f && f.type==='dot' && S && S.klass && S.klass.dotPlus) return Object.assign({}, f, {value:(f.value||1) + S.klass.dotPlus}); // Alchemist (Nov 25)
  return f;
}
function getFaceForIdx(idx){
  const cell = S.tray[idx];
  if(cell.minion) return {type:'blank'}; // Dec 23: a printed die under a Minion was still playable through it
  if(cell.forcedFace) return cell.forcedFace;
  return currentFace(cell);
}

// Pure calculator -- no side effects. Used both for the actual turn
// resolution and for the live running-total preview while building a path.
// ---- Foe rules (data.js FOE_RULES): this turn's state and the damage multiplier per face type ----
const NULL_CYCLE = ['combo','dot']; // Nov 25: never Hit (a Hit turn blanked most basic dice: expert deaths in that fight 1.7% -> 11.7%; this cycle 5.8%)
function foeRuleState(e){
  e = e || (S && S.encounter); if(!e || !e.rule) return null;
  const n = e.turnsActed||0;
  if(e.rule==='null'){ const t = NULL_CYCLE[n % NULL_CYCLE.length], u = NULL_CYCLE[(n+1) % NULL_CYCLE.length], lab = x=> x==='dot' ? 'D.O.T.' : LABEL[x];
    return { rule:'null', nullType:t, nullLabel: lab(t), nextLabel: lab(u) }; } // Nov 25 (census): next turn's immunity shows too, so a player can plan ahead
  if(e.rule==='parity') return { rule:'parity', weak: n % 2 === 0 ? 'even' : 'odd' };
  if(e.rule==='bounty') return { rule:'bounty' };
  if(e.rule==='mirror') return { rule:'mirror', echo: Math.max(0, (e.dmg||0) - (e.baseDmg||0)) };
  if(e.rule==='zerosum' || e.rule==='pythag' || e.rule==='asymptote') return { rule:e.rule };
  // Dec 19 boss rule-breakers
  if(e.rule==='loadbearing') return { rule:e.rule, minions: (S && S.tray) ? S.tray.filter(c=>c.minion).length : 0 };
  if(e.rule==='limbs'){ const k = e._limbs||0; return { rule:e.rule, left: 2-k, next: LIMB_ORDER[k]||null }; }
  if(e.rule==='brittle') return { rule:e.rule, on: !!e._brittle };
  if(e.rule==='herd' || e.rule==='blink' || e.rule==='exo') return { rule:e.rule };
  if(e.rule==='layers') return { rule:e.rule, layers: e.layers||0, grow: e.phase===2 ? 2 : 1, cap: LAYER_CAP }; // Extruzeon (Dec 20: plaque only)
  if(e.rule==='bloom') return { rule:e.rule, minions: (S && S.tray) ? S.tray.filter(c=>c.minion).length : 0 };
  if(e.rule==='mut'){ const k = e._mutN||0, lab = x=> x==='dot' ? 'D.O.T.' : LABEL[x];
    return { rule:e.rule, weak: MUT_CYCLE[k % 3], weakLabel: lab(MUT_CYCLE[k % 3]), nextLabel: lab(MUT_CYCLE[(k+1) % 3]) }; }
  return null;
}
// Grafted Limbs (Dec 19): the moves the Grosteque Grafter loses at 2/3 and 1/3 health, in order; each becomes a do-nothing Limp
// (removing them instead made Pruning, its wind-up, come every turn: Depth 13 losses 5% -> 11% in the bot study).
const LIMB_ORDER = ['Harvest', 'Grafted Plate'];
// Mutation (Dec 19, Bellicose Biomancer): the face type it takes x1.5 from, one per turn in this order
const MUT_CYCLE = ['hit', 'combo', 'dot'];
function limbsCheck(e){
  if(!e || e.rule!=='limbs' || !e.kit || !(e.curHealth>0)) return;
  const broke = e.curHealth <= e.maxHealth/3 ? 2 : e.curHealth <= e.maxHealth*2/3 ? 1 : 0;
  while((e._limbs||0) < broke){
    const lost = LIMB_ORDER[e._limbs||0]; e._limbs = (e._limbs||0) + 1;
    e.kit.specials = e.kit.specials.map(sp=> sp.name===lost ? {name:'Limp', limp:true, acts:[]} : sp);
    logMsg('sys', `A graft tears off ${e.name}: no more ${lost}.`, 'good');
    if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Graft torn off!', 'e');
    teleLog('boss_rule', {rule:'limbs', lost});
  }
}
function foeRuleMul(type, len){
  const st = foeRuleState(); if(!st || !/^(hit|combo|dot|leech)$/.test(type)) return 1;
  if(st.rule==='null') return (type===st.nullType || (st.nullType==='dot' && type==='leech')) ? 0 : 1;
  if(st.rule==='parity') return ((len % 2 === 0) === (st.weak==='even')) ? 1.25 : 0.75; // Nov 25 (census): x1.5 made it easier than plain foes
  if(st.rule==='mut') return type===st.weak ? 1.5 : 1;
  return 1;
}
function computePathEffects(path){
  let totalDamage=0, boostMult = S.pendingFreeBoost>0 ? S.pendingFreeBoost : 1;
  let dotToEncounter=0, hotToPlayer=0, blockGain=0, healGain=0, selfDot=0, freeze=false, nullifyCount=0;
  let hitCount=0, comboCount=0, healCount=0, blockCount=0, boostCount=0,
      dodgeCount=0, leapCount=0, pivotCount=0, maneuverCount=0, supportCount=0, hotCount=0, dotCount=0;

  path.forEach(idx=>{
    const f = pathFaceForIdx(idx);
    const val = f.value||0;
    switch(f.type){
      case 'hit': hitCount++; totalDamage += val*boostMult*foeRuleMul('hit', path.length); break;
      case 'combo': { comboCount++; const nAdj=attackNeighborsCount(idx); totalDamage += val*(1+nAdj)*boostMult*foeRuleMul('combo', path.length); break; }
      case 'dot': dotCount++; dotToEncounter += val*boostMult*foeRuleMul('dot', path.length); break;
      case 'leech': dotToEncounter += val*boostMult*foeRuleMul('leech', path.length); hotToPlayer += val; break; // Dec 19 (Jeremy): Boost never multiplies healing
      case 'heal': supportCount++; healCount++; healGain += Math.max(1, val - depthRank('round')); break;
      case 'hot': supportCount++; hotCount++; hotToPlayer += val; break;
      case 'block': supportCount++; blockCount++; blockGain += val*boostMult; break;
      case 'boost': boostCount++; boostMult = (boostMult>1 && hasRelic('compound_interest')) ? boostMult*val : val; break; // Dec 19 (Jeremy): Boosts don't chain (the last Boost before a die counts) unless you hold Compound Interest
      case 'fumble': selfDot += val; break;
      case 'nullify': nullifyCount++; break;
      case 'freeze': freeze=true; break;
      case 'dodge': dodgeCount++; maneuverCount++; break;
      case 'leap': leapCount++; maneuverCount++; break;
      case 'pivot': pivotCount++; maneuverCount++; break;
    }
    // A pending Boost carries to the next die it can multiply: a Boost right after it replaces it (Dec 19, Jeremy:
    // no chaining), a Maneuver (Sidestep/Leap/Pivot) passes it on (Dec 19, Jeremy: softens the Boost change), it is
    // spent by the Attack/Support action it multiplies, and any other face (Heal, H.O.T., Fumble, Freeze, Nullify,
    // blank) wastes it.
    if(f.type!=='boost' && !MANEUVER_TYPES.includes(f.type)) boostMult = 1; // Dec 19 (Jeremy): a Maneuver passes a Boost on
  });

  // Relics adjust the per-die steps (see applyRelicsToSteps); take the totals
  // from them so the live preview includes every relic bonus.
  if((S.relics && S.relics.length) || (S.klass && (S.klass.seamDamage || S.klass.flurry)) || (S.encounter && /^(parity|pythag|asymptote|loadbearing|herd|brittle|blink|mut)$/.test(S.encounter.rule||''))){ // these foe rules: totals from the steps
    const st = computePathSteps(path);
    totalDamage = st.reduce((a,x)=>a+x.dmg,0);
    dotToEncounter = st.reduce((a,x)=>a+x.dotToEncounter,0);
    healGain = st.reduce((a,x)=>a+x.healGain,0);
    hotToPlayer = st.reduce((a,x)=>a+x.hotToPlayer,0);
    blockGain = st.reduce((a,x)=>a+x.blockGain,0);
  }
  const blankCount = S.tray.filter((c,i)=>!path.includes(i) && getFaceForIdx(i).type==='blank').length;

  return { totalDamage, dotToEncounter, hotToPlayer, blockGain, healGain, selfDot, freeze, nullifyCount,
    hitCount, comboCount, healCount, blockCount, boostCount, dodgeCount, leapCount, pivotCount,
    maneuverCount, supportCount, hotCount, dotCount, totalActions: path.length, blankCount,
    pathIdx: path.slice(), pathTypes: path.map(i=>pathFaceForIdx(i).type) }; // route-goal quests read the path's shape (Nov 8)
}

// Mirrors computePathEffects()'s own loop (same math, same Boost-carry
// rule) but keeps each die's individual contribution instead of only the
// running totals -- so a path can be played back one die at a time
// (see runPlayerPathSteps() below) instead of landing as one instant
// lump sum. Pure -- no side effects, same as computePathEffects().
function computePathSteps(path){
  let boostMult = S.pendingFreeBoost>0 ? S.pendingFreeBoost : 1;
  const steps = path.map((idx,i)=>{
    const f = pathFaceForIdx(idx);
    const val = f.value||0;
    const step = {idx, type:f.type, dmg:0, dotToEncounter:0, hotToPlayer:0, blockGain:0, healGain:0, selfDot:0, freeze:false, nullify:false, boostMultApplied:0, leapClearIdx:null};
    // A Leap jumps clean over the cell between its start and end (the
    // move's actual midpoint, see adjLeap()) rather than landing on it --
    // if a Minion happens to be sitting in that gap, leaping over it
    // knocks it out on the spot, a second, more deliberate way to clear
    // Minions alongside just racking up Hits (see clearMinionAt() below).
    // Dec 23: only a real two-space jump counts; a die Pointer fetched after a final Leap used to clear some Minion elsewhere.
    // The move's TYPE is decided by the die you're leaving, i.e. the
    // previous step in the path (same rule canSelect() uses), so this only
    // applies from the 2nd die on.
    if(i>0 && getFaceForIdx(path[i-1]).type==='leap'){
      const a = trayRC(path[i-1]), b = trayRC(idx);
      const overIdx = trayIdx((a.r+b.r)/2, (a.c+b.c)/2);
      if(adjLeap(a,b) && S.tray[overIdx] && S.tray[overIdx].minion) step.leapClearIdx = overIdx;
    }
    if(S.tray[idx].minion && S._resolvingPath) step.revealIdx = idx; // a maneuver landed on a covered die: uncovered as this step resolves
    switch(f.type){
      case 'hit': step.dmg = val*boostMult; break;
      case 'combo': step.dmg = val*(1+attackNeighborsCount(idx))*boostMult; break;
      case 'dot': step.dotToEncounter = val*boostMult; break;
      case 'leech': step.dotToEncounter = val*boostMult; step.hotToPlayer = val; break; // Dec 19: Boost never multiplies healing
      case 'heal': step.healGain = Math.max(1, val - depthRank('round')); break; // Rounding Error: Heal faces heal 1 less (never below 1)
      case 'hot': step.hotToPlayer = val; break;
      case 'block': step.blockGain = val*boostMult; break;
      case 'boost': step.boostMultApplied = val; if(boostMult>1 && hasRelic('compound_interest')){ boostMult *= val; step.ciChain = boostMult; } else boostMult = val; break; // Dec 19: the last Boost counts (no chaining), unless Compound Interest
      case 'fumble': step.selfDot = val; break;
      case 'nullify': step.nullify = true; break;
      case 'freeze': step.freeze = true; break;
    }
    if(f.type!=='boost' && !MANEUVER_TYPES.includes(f.type)) boostMult = 1; // Dec 19 (Jeremy): a Maneuver passes a Boost on
    return step;
  });
  const out = applyClassToSteps(applyRelicsToSteps(steps, path));
  // Foe rules scale what each face does to the foe (the same multipliers computePathEffects uses for the preview)
  if(S && S.encounter && S.encounter.rule){
    out.forEach(st=>{ const m = foeRuleMul(st.type, path.length); if(m!==1){ st.dmg = (st.dmg||0)*m; st.dotToEncounter = (st.dotToEncounter||0)*m; if(m===0) st.foeNulled = true; if(m===1.5 && S.encounter.rule==='mut' && (st.dmg>0 || st.dotToEncounter>0)) st.foeMut = true; } });
    // Nov 24: x1.5 / x0.75 must not leave fractions ("0.8 damage"): the path's total is rounded (half up) and the
    // whole numbers handed back to the steps with the largest fractional parts
    // Pythagorean Theorem (Nov 25): a die reached by a diagonal step (row and column both change) deals x1.5
    if(S.encounter.rule==='pythag') out.forEach((st,k)=>{ if(k===0) return; const a = path[k-1], b = path[k];
      if(Math.floor(a/4)!==Math.floor(b/4) && a%4!==b%4 && (st.dmg>0 || st.dotToEncounter>0)){ st.dmg = (st.dmg||0)*1.5; st.dotToEncounter = (st.dotToEncounter||0)*1.5; st.foeDiag = true; } });
    // Blink (Dec 19, Toadtaur Wizard): dice before the path's first Maneuver deal x0.75, dice after it x1.25
    if(S.encounter.rule==='blink'){ const first = path.findIndex(i=>/^(dodge|leap|pivot)$/.test(pathFaceForIdx(i).type));
      out.forEach((st,k)=>{ const m = (first>=0 && k>first) ? 1.25 : 0.75; if(st.dmg>0 || st.dotToEncounter>0){ st.dmg = (st.dmg||0)*m; st.dotToEncounter = (st.dotToEncounter||0)*m; st.foeBlink = m; } }); }
    if(/^(parity|pythag|blink|mut)$/.test(S.encounter.rule)) ['dmg','dotToEncounter'].forEach(k=>{
      const tot = out.reduce((a,x)=>a+(x[k]||0),0); let left = Math.round(tot + 1e-9);
      const fr = out.map((x,i)=>({i, f:(x[k]||0) - Math.floor(x[k]||0)}));
      out.forEach(x=>{ if(x[k]) { x[k] = Math.floor(x[k]); left -= x[k]; } });
      fr.filter(o=>o.f>1e-9).sort((a,b)=> b.f-a.f || b.i-a.i).forEach(o=>{ if(left>0){ out[o.i][k]++; left--; } });
    });
    // Asymptote (Nov 25): the path deals it at most ASYMPTOTE_CAP a turn; D.O.T. stacks (and their ticks) are not capped
    if(S.encounter.rule==='asymptote'){ let left = ASYMPTOTE_CAP; out.forEach(st=>{ if(!(st.dmg>0)) return; if(st.dmg > left){ st.dmg = left; st.foeCapped = true; } left -= st.dmg; }); }
    // Brittle (Dec 19, Ceramic Golem): the player turn after Shatterpour drops its Shield, path damage is doubled
    if(S.encounter.rule==='brittle' && S.encounter._brittle) out.forEach(st=>{ if(st.dmg>0){ st.dmg *= 2; st.foeBrittle = true; } });
    // Load-Bearing (Rogue Golemancer) and Herd Mentality (The Necrorancher), Dec 19: each Minion the path clears deals the boss
    // 2 / 1 (step.ruleBonus, part of step.dmg: applyPathStep clears Minions only for the rest); Load-Bearing also halves
    // (rounded up) a step's damage while any Minion stands. Mirrors applyPathStep's order: reveal, Nullify, damage clears, Leap.
    if(S.encounter.rule==='loadbearing' || S.encounter.rule==='herd'){
      const per = S.encounter.rule==='loadbearing' ? 2 : 1; let m = S.tray.filter(c=>c.minion).length;
      out.forEach(st=>{
        if(st.revealIdx!=null && m>0) m--;
        let cl = 0; if(st.nullify){ cl += m; m = 0; }
        if(per===2 && m>0 && st.dmg>0){ st.dmg = Math.ceil(st.dmg/2); st.foeHalf = true; }
        const byDmg = Math.min(m, st.dmg||0); cl += byDmg; m -= byDmg;
        if(st.leapClearIdx!=null && m>0){ cl++; m--; }
        if(cl>0){ st.ruleBonus = cl*per; st.dmg = (st.dmg||0) + st.ruleBonus; st.foeHerd = st.ruleBonus; }
      });
    }
  }
  return out;
}

// Un-minions the first minion-covered tray cell found (tray order), same
// selection order the old all-at-once clearing used. Called once per Hit
// die as it resolves (see applyPathStep()) rather than all at once, so a
// path with 2 Hits still clears exactly 2 minions, just spread across the
// moment each Hit actually lands instead of after the fact.
// Heals the player; with Power Word: Safe (overflow_chalice) (v1.36.0) healing past max becomes Block.
function healPlayer(n){
  const over = S.health + n - S.maxHealth;
  S.health = cap(S.health+n, S.maxHealth);
  if(over>0 && hasRelic('overflow_chalice')){ S.playerBlock += over; fireRelic('overflow_chalice','+'+over+' Block'); }
  if(over>1 && S.klass && S.klass.overhealBlock){ const b = Math.floor(over/2); S.playerBlock += b; logMsg('sys', `Field Medic: ${b} Block from extra healing.`); } // Nov 25: half the extra healing (all of it made the Medic win 95% for experts)
}
// Strength in Mooks (grave_tally, v1.36.0): each Minion the player clears gives 2 Block (1 until Dec 18).
function graveTally(n){ if(n>0 && hasRelic('grave_tally')){ S.playerBlock += 2*n; fireRelic('grave_tally','+'+(2*n)+' Block'); } } // Dec 18: 2 Block per Minion (was 1)
function clearOneMinion(){
  const cell = S.tray.find(c=>c.minion);
  if(cell){ graveTally(1); cell.minion=false; cell.die=cell.coveredDie||cell.die; cell.coveredDie=null; cell.blank=true; if(S.encounter && S.encounter.minionsSpawned>0) S.encounter.minionsSpawned--; }
}

// Clears one SPECIFIC Minion-covered cell -- as opposed to clearOneMinion()'s
// "first minion found in tray order" -- used when a Leap jumps clean over
// it (see computePathSteps()'s step.leapClearIdx, above).
function clearMinionAt(idx){
  const cell = S.tray[idx];
  if(cell && cell.minion){ graveTally(1); cell.minion=false; cell.die=cell.coveredDie||cell.die; cell.coveredDie=null; cell.blank=true; if(S.encounter && S.encounter.minionsSpawned>0) S.encounter.minionsSpawned--; }
}

// Applies exactly one die's contribution (see computePathSteps()) to live
// game state. Called once per die as runPlayerPathSteps() plays the path
// back, so the encounter's/player's health bars drain and fill one die at
// a time instead of jumping straight to the final total.
// Enemy Shield soaks player-dealt damage (Hits, Combos, quest bonuses) before
// Health is touched. Returns the damage that gets through to Health.
function absorbWithShield(e, dmg){
  if(!(e.curShield>0) || !(dmg>0)) return dmg;
  const soaked = Math.min(e.curShield, dmg);
  e.curShield -= soaked;
  logMsg('sys', `${e.name}'s Shield absorbs ${soaked} damage.`);
  return dmg - soaked;
}

function applyPathStep(step){
  const e = S.encounter;
  if(step.revealIdx!=null) revealMinionAt(step.revealIdx);
  if(step.relicFx) step.relicFx.forEach(r=>fireRelic(r.id, r.text));
  if(step.seamBonus){ if(!S._relicQ) S._relicQ = []; S._relicQ.push({die:step.idx, text:'+'+step.seamBonus+' Wrap'}); } // Dungeoneer passive: pops on the die it boosted
  if(step.flurryBonus){ if(!S._relicQ) S._relicQ = []; S._relicQ.push({die:step.idx, text:'+'+step.flurryBonus+' Flurry'}); } // Knuckleduster passive
  if(step.foeDiag && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Diagonal! \u00d71.5', 'e'); }
  if(step.foeCapped && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Capped!', 'e'); }
  if(step.foeMut && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Mutated! \u00d71.5', 'e'); teleLog('boss_rule', {rule:'mut', type:foeRuleState(e).weak}); }
  if(step.foeBrittle && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Brittle! \u00d72', 'e'); }
  if(step.foeHerd && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout(e.rule==='loadbearing' ? 'Golem down!' : 'Herd hurt!', 'e'); }
  if(step.foeNulled && !S._foeNullShown){ S._foeNullShown = true; if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Immune!', 'e'); } // Null Hypothesis bit: once per turn
  if(step.dmg>0){
    e.curHealth = capUpper(e.curHealth-absorbWithShield(e, step.dmg), e.maxHealth);
    S.stats.damageDealt += step.dmg;
    S.resolveTotal = (S.resolveTotal||0) + step.dmg;
  }
  if(step.dotToEncounter){ e.curDOT += step.dotToEncounter; geometryMirror(e, 'dot', step.dotToEncounter); if(typeof dotLandFx==='function') dotLandFx('enemy', step.dotToEncounter); }
  if(step.hotToPlayer){ addPlayerHOT(step.hotToPlayer); geometryMirror(e, 'hot', step.hotToPlayer); }
  if(step.blockGain) S.playerBlock += step.blockGain;
  if(step.healGain) healPlayer(step.healGain);
  if(step.selfDot){ S.playerDOT += step.selfDot; if(typeof dotLandFx==='function') dotLandFx('player', step.selfDot); }
  if(step.freeze && !foeThawing()) S.freezeNext = true; // Thaw (Dec 7): no Freeze on the turn after a frozen one
  if(step.nullify) applyNullify();
  // One minion cleared per point of damage dealt (any damaging die: Hits, Combos, bonuses).
  { const m0 = S.tray.filter(c=>c.minion).length;
    for(let k=0; k<(step.dmg||0)-(step.ruleBonus||0); k++){ if(!S.tray.some(c=>c.minion)) break; clearOneMinion(); } // ruleBonus (Load-Bearing/Herd) clears nothing more
    const cl = m0 - S.tray.filter(c=>c.minion).length; if(cl>0) teleLog('minions_cleared', {n:cl, left:m0-cl}); }
  if(step.leapClearIdx!=null){
    clearMinionAt(step.leapClearIdx);
    logMsg('sys', 'Leaped clean over a Minion: cleared it!', 'good');
  }
  if(e.rule==='limbs') limbsCheck(e);
}

// Balance (v1.32.25): your own H.O.T. can't stack past this -- it used to snowball into near-permanent healing.
const PLAYER_HOT_CAP = 9; // Dec 20 (Jeremy, study: win same as 6 or no cap; never shows two digits): was 6
function addPlayerHOT(n){ S.playerHOT = Math.min(PLAYER_HOT_CAP, (S.playerHOT||0) + n); }

// Nullify now clears EVERYTHING it can reach in one go (it used to clear just one of: Minions, your D.O.T., enemy H.O.T.).
// Minions never outlive the fight that spawned them.
function clearAllMinions(){
  if(!S.tray) return;
  S.tray.forEach(cell=>{ if(cell.minion){ cell.minion=false; cell.die=cell.coveredDie||cell.die; cell.coveredDie=null; cell.blank=true; } });
}
function applyNullify(){
  const e = S.encounter;
  const cleared = [];
  if(S._abilityReveal!=null){ const c = S.tray[S._abilityReveal]; if(c) c.blank = true; S._abilityReveal = null; } // Dec 22: that Minion is gone for good too; Clear must not bring it back
  if(e.minionsSpawned>0){
    e.minionsSpawned = 0;
    graveTally(S.tray.filter(c=>c.minion).length);
    S.tray.forEach(cell=>{ if(cell.minion){ cell.minion=false; cell.die=cell.coveredDie||cell.die; cell.coveredDie=null; cell.blank=true; } }); // ||cell.die like the other Minion clears
    cleared.push('minions');
  }
  if(S.playerDOT>0){ S.playerDOT = 0; cleared.push('your D.O.T.'); }
  if(e.curHOT>0){ e.curHOT = 0; cleared.push('encounter H.O.T.'); }
  if(cleared.length) logMsg('sys','Nullify: cleared '+cleared.join(', ')+'.', 'good');
  else logMsg('sys','Nullify: nothing to clear.', true);
}

function parseQuestSpec(q){
  const parts = q.split(':');
  let rewardText = parts.length>1?parts[0].trim():null;
  let cond = parts.length>1?parts.slice(1).join(':').trim():q.trim();
  return {rewardText, cond: cond.toLowerCase()};
}

// Nov 4 (quest salience): one rule table for both the end-of-turn check and the sign's live "2/3" count while a path
// is being built. questEval returns {done, have, need}; have/need are null when there is nothing to count this turn.
function questEval(cond, ctx){
  let m; const n = x=>parseInt(x);
  const count = (have, need)=>({done: have >= need, have, need});
  // Route goals (Nov 8, Jeremy picked option C): "route <key>" asks for a shape inside this one path; see ROUTE_GOALS.
  if((m=cond.match(/^route (.+)$/))) return {done: routeGoalMet(m[1].trim(), ctx), have:null, need:null};
  // Survive (Oct 17, Jeremy): "survive (to) turn N" is done on the round the bubble shows as Rd N; "survive N" means
  // N enemy turns survived, so it's done on Rd N+1. The paper prints both as "Reach Rd X".
  if((m=cond.match(/survive (?:to )?turn (\d+)/))) return {done: ctx.turnNumber >= n(m[1]) - 1, have:null, need:null};
  if((m=cond.match(/survive (\d+)/))) return {done: ctx.turnNumber >= n(m[1]), have:null, need:null};
  if((m=cond.match(/gain (\d+)\s*hot\b/))) return count(ctx.hotGained||0, n(m[1]));   // amounts (Oct 17), not dice
  if((m=cond.match(/deal (\d+)\s*dot\b/))) return count(ctx.dotDealt||0, n(m[1]));
  if((m=cond.match(/(\d+)\+?\s*damage/))) return count(Math.floor(ctx.totalDamageThisRound||0), n(m[1]));
  if((m=cond.match(/any (\d+)(?:\s*or fewer)? actions/))) return cond.includes('or fewer') ? {done: ctx.totalActions>0 && ctx.totalActions<=n(m[1]), have:null, need:null} : count(ctx.totalActions, n(m[1]));
  if((m=cond.match(/(\d+)\s*blanks/))) return count(ctx.blankCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*maneuvers/))) return count(ctx.maneuverCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*dodge/))) return count(ctx.dodgeCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*leap/))) return count(ctx.leapCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*pivot/))) return count(ctx.pivotCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*heal/))) return count(ctx.healCount, n(m[1]));
  if((m=cond.match(/accumulate (\d+) block/))) return {done: (S.playerBlock||0) >= n(m[1]), have:null, need:null};
  if((m=cond.match(/(\d+)\s*block/))) return count(ctx.blockCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*combos?/))) return count(ctx.comboCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*hot\b/))) return count(ctx.hotCount||0, n(m[1]));
  if((m=cond.match(/(\d+)\s*dot\b/))) return count(ctx.dotCount||0, n(m[1]));
  if((m=cond.match(/(\d+)\s*boost/))) return count(ctx.boostCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*support/))) return count(ctx.supportCount, n(m[1]));
  if((m=cond.match(/(\d+)\s*nullify/))) return count(ctx.nullifyCount, n(m[1]));
  if(cond.includes('nullify')) return count(ctx.nullifyCount, 1);
  return {done:false, have:null, need:null};
}
const MANEUVER_TYPES = ['dodge','leap','pivot'];
function routeGoalMet(key, ctx){
  const P = ctx.pathIdx||[], T = ctx.pathTypes||[];
  if(!P.length) return false;
  const rc = i=>({r:Math.floor(i/4), c:i%4});
  // step direction as signs; a Dungeoneer seam step (column 0 <-> 3) counts as one column the other way
  const dir = (a,b)=>{ const A=rc(a), B=rc(b); let dc=B.c-A.c; if(Math.abs(dc)===3) dc=-Math.sign(dc); return [Math.sign(B.r-A.r), Math.sign(dc)]; };
  switch(key){
    case 'square root': { const has = new Set(P); // four dice of the path fill a 2x2 block
      for(let r=0;r<3;r++) for(let c=0;c<3;c++){ const i=r*4+c; if(has.has(i)&&has.has(i+1)&&has.has(i+4)&&has.has(i+5)) return true; }
      return false; }
    case 'running start': for(let i=1;i<T.length;i++) if(T[i]==='boost' && MANEUVER_TYPES.includes(T[i-1])) return true; return false;
    case 'leapfrog': for(let i=1;i<T.length;i++) if(T[i]==='leap' && T[i-1]==='leap') return true; return false;
    case 'pivot point': for(let i=1;i<T.length;i++) if(T[i]==='combo' && T[i-1]==='pivot') return true; return false;
    case 'diagonal argument': for(let i=2;i<P.length;i++){ const d1=dir(P[i-2],P[i-1]), d2=dir(P[i-1],P[i]);
        if(d1[0]&&d1[1] && d1[0]===d2[0] && d1[1]===d2[1]) return true; } return false;
    case 'straightedge': for(let i=3;i<P.length;i++){ const a=rc(P[i-3]), s=[P[i-3],P[i-2],P[i-1],P[i]].map(rc); // a full row or column, in order
      if(s.every(x=>x.r===a.r) && s.every((x,k)=>x.c===a.c+k*(s[1].c-a.c)) && Math.abs(s[1].c-a.c)===1) return true;
      if(s.every(x=>x.c===a.c) && s.every((x,k)=>x.r===a.r+k*(s[1].r-a.r)) && Math.abs(s[1].r-a.r)===1) return true; } return false;
    case 'antipodal': { const a=P[0], z=P[P.length-1]; return P.length>1 && ((a===0&&z===15)||(a===15&&z===0)||(a===3&&z===12)||(a===12&&z===3)); }
    case 'hollow proof': return P.length>=5 && !P.some(i=>i===5||i===6||i===9||i===10);
  }
  return false;
}

function questCtxFromEffects(effects){
  return {
    maneuverCount: effects.maneuverCount, totalActions: effects.totalActions, blankCount: effects.blankCount,
    turnNumber:S.turnNumber, totalDamageThisRound: effects.totalDamage, hitCount:effects.hitCount,
    comboCount:effects.comboCount, healCount:effects.healCount, blockCount:effects.blockCount,
    boostCount:effects.boostCount, dodgeCount:effects.dodgeCount, leapCount:effects.leapCount,
    pivotCount:effects.pivotCount, nullifyCount:effects.nullifyCount, supportCount:effects.supportCount,
    hotCount:effects.hotCount, dotCount:effects.dotCount, hotGained:effects.hotToPlayer, dotDealt:effects.dotToEncounter,
    pathIdx:effects.pathIdx||[], pathTypes:effects.pathTypes||[]
  };
}
function checkQuests(e, ctx){
  (e.quests||[]).forEach((q,i)=>{
    if(e.questsDone[i]) return;
    const {rewardText, cond} = parseQuestSpec(q);
    // v1.39.0 quest audit: every phrasing the quest card shows has a check (see questEval)
    const done = questEval(cond, ctx).done;
    if(done){
      e.questsDone[i] = true;
      applyQuestReward(e, rewardText);
      logMsg('sys', `Quest complete: ${typeof questCondShort==='function' ? questCondShort(parseQuestSpec(q).cond) : q}`, 'good');
      if(typeof fxQuest==='function') fxQuest(e.name, i);
    }
  });
}

// The Geometry quests are passive mirror rules (Jeremy, Oct 12), not
// one-shot checks: Profane Geometry's "adventurer H.O.T. = D.O.T." -- every
// H.O.T. you gain also lands as that much D.O.T. on it; Sacred(?) Geometry's
// "encounter D.O.T. = H.O.T." -- every D.O.T. it takes also gives you that
// much H.O.T. The quest's reward number caps the total mirrored; the quest
// shows complete once the cap is reached.
function geometryMirror(e, kind, n){
  if(!e || !(n>0) || !e.quests) return;
  e.quests.forEach((q,i)=>{
    if(e.questsDone[i]) return;
    const {rewardText, cond} = parseQuestSpec(q);
    const isProfane = /adventurer h\.?o\.?t\.? = d\.?o\.?t/.test(cond), isSacred = /encounter d\.?o\.?t\.? = h\.?o\.?t/.test(cond);
    if(!(kind==='hot' && isProfane) && !(kind==='dot' && isSacred)) return;
    const capM = (rewardText||'').match(/(\d+)/); const cap = capM ? parseInt(capM[1]) : Infinity;
    e.questMirror = e.questMirror || {};
    const used = e.questMirror[i]||0, amt = Math.min(n, cap-used);
    if(amt<=0) return;
    e.questMirror[i] = used+amt;
    if(isProfane){ e.curDOT += amt; if(typeof dotLandFx==='function') dotLandFx('enemy', amt); logMsg('sys', `${e.name}: your H.O.T. mirrors as ${amt} D.O.T. on it.`, 'good'); }
    else { addPlayerHOT(amt); logMsg('sys', `${e.name}: its D.O.T. mirrors as ${amt} H.O.T. for you.`, 'good'); }
    if(e.questMirror[i] >= cap){ e.questsDone[i] = true; logMsg('sys', `Quest complete: ${typeof questCondShort==='function' ? questCondShort(parseQuestSpec(q).cond) : q}`, 'good'); if(typeof fxQuest==='function') fxQuest(e.name, i); }
  });
}

function applyQuestReward(e, rewardText){
  if(!rewardText) return;
  const m = rewardText.match(/(\d+(\.\d+)?)/);
  const amt = m? parseFloat(m[1]) : 0;
  const low = rewardText.toLowerCase();
  if(low.includes('dot')) { e.curDOT += amt; geometryMirror(e, 'dot', amt); if(typeof dotLandFx==='function') dotLandFx('enemy', amt); }
  else if(low.includes('hot')) { addPlayerHOT(amt); }
  else if(low.includes('nullify')) { applyNullify(); }
  else if(low.includes('freeze')) { if(foeThawing()){ S.freezeTokens = (S.freezeTokens||0) + 1; logMsg('sys', `Quest reward: ${e.name} is thawing, so you get a Freeze token instead.`); } else { S.freezeNext = true; logMsg('sys', `Quest reward: ${e.name} will skip its next action.`); } }
  else if(amt>0){
    // Every quest pays what its paper says (Oct 17, Jeremy: Quest Health removed after the quest study).
    e.curHealth = capUpper(e.curHealth-absorbWithShield(e, amt), e.maxHealth);
    logMsg('dmg', `Bonus ${amt} damage from quest!`);
  }
}

/* =========================================================================
   ROUND FLOW
   ========================================================================= */
function endTurnButton(){
  if(!S.encounter || S.transitioning) return;
  // Play data (Oct 13, literature review): was the lethal warning up at the start of this turn (empty path), and was it
  // still up for the path the player sent? Lets a death be read as warned-and-unavoidable, warned-and-missed, or unwarned.
  try{ const p = S.path; S.path = []; const a = playerLethalRisk(); S.path = p; const b = playerLethalRisk();
    S._lw = {start: a ? 1 : 0, go: b ? 1 : 0}; }catch(err){ S._lw = null; }
  S.trayAct = null; S.swapLog = []; // swaps lock in once the turn resolves
  // Nov 12 (Jeremy: lock the turn in at Go): save the board with the committed path before it plays out. Nothing is
  // saved while a turn plays, so closing the game mid-turn used to resume before Go and let you play the turn again
  // differently; now Continue finishes this same path (resumeCommittedTurn).
  if((S.fetchArmed || (S.klass && S.klass.pet)) && S.path.length){ const f = petFetchSteps(S.path); if(f.length && typeof fetchShow==='function') fetchShow(f); if(f.length){ if(S.klass && S.klass.pet) teleLog('fetch', {n:f.length}); S.path = S.path.concat(f); logMsg('sys', `Fetch! Pointer brings ${f.length} ${f.length>1?'dice':'die'} to your path.`); } } // Ranger
  S.fetchArmed = false;
  S.committedTurn = { path: S.path.slice(), lw: S._lw || null };
  saveGame();
  delete S.committedTurn;
  startTurnTransition();
}
// Continue after the game was closed during a turn: play the committed path out at once (Skip), as if it had finished.
function resumeCommittedTurn(){
  if(!S || !S.committedTurn) return false;
  const c = S.committedTurn; delete S.committedTurn;
  if(S.screen!=='game' || !S.encounter || S.encounter.curHealth<=0 || S.lootChoice || S.pendingLootDie) return false;
  S.path = (c.path||[]).slice(); S._lw = c.lw || null; S.trayAct = null; S.swapLog = []; S.needRoll = false;
  teleLog('turn_resumed', {len:S.path.length});
  startTurnTransition(); skipTransition();
  return true;
}

// ---- Turn transition: plays the path back one die at a time -- each die
// pulses on the tray with its own popped-off number as it lands -- instead
// of computing the whole path as one instant lump and describing it in a
// text card. Once the path is spent, the encounter answers back in its own
// few beats (DOT tick, its action, your upkeep), each with a toast instead
// of a modal, so every step of a turn is something you actually watch
// happen on the board rather than read about after the fact. Driven by the
// same advance()/S._pendingTimeout/S._skipAll pattern throughout so Skip
// (see skipTransition below) can fast-forward any point in the sequence. ----
function startTurnTransition(){
  // An empty path is a legal turn (e.g. the board is fully stuck and Go is
  // the only way to pass) -- computePathSteps/computePathEffects on []
  // just produce zero steps/all-zero effects, so this still flows straight
  // through to the encounter's own beat instead of silently doing nothing.
  S.transitioning = true;
  S._skipAll = false;
  S.resolveTotal = 0; // running damage tally shown while the path plays out
  if(typeof resetPathCounterFx==='function') resetPathCounterFx();
  S._hitStreak = 0; // climbing pitch for consecutive damage-dealing dice this turn -- see playStepTone()
  S.stats.turnsTaken++;
  S.stats.longestPath = Math.max(S.stats.longestPath||0, S.path.length);
  if(S.path.length>=4) noteLongPath(); // Dec 27: the short-path nudge stops once a player has sent a few long paths
  // Nov 25 (play data: tutorial skippers played one-die paths for whole fights): count a one-die turn in the first runs
  // when a neighbor could have been added; the next turn opens with the chain hint (render.js tipTargets, 'chain')
  if(S.path.length===1 && ((META.lifetime && META.lifetime.runsPlayed)||0) < 5){ try{ if([...Array(16).keys()].some(j=> j!==S.path[0] && canSelect(j))) S._singleDieTurns = (S._singleDieTurns||0) + 1; }catch(err){} }
  { let man = 0, hit = 0, bc = 0; S.path.forEach(i=>{ const c = S.tray[i]; if(!c || c.minion) return; const f = getFaceForIdx(i) || {}; // one-path feats (Nov 25 achievements); Dec 22: the face as played (Skill, print, used Swap)
      if(MANEUVER_TYPES.includes(f.type)) man++; else if(f.type==='hit') hit++; else if(f.type==='boost' || f.type==='combo') bc++; });
    S.stats.pathMan = Math.max(S.stats.pathMan||0, man); S.stats.pathHit = Math.max(S.stats.pathHit||0, hit); S.stats.pathBC = Math.max(S.stats.pathBC||0, bc); }
  // Compact tray snapshot so rolls/paths can be replayed offline: one token per cell, "<die code><face>",
  // e.g. "A:h2" (Attack die, hit 2); "M" = covered by a Minion; "_" = blank. Die codes: A attack, M maneuver
  // (lowercase letters = the die's category initial), O origin, L alloy, G gilded, X magic.
  let trayTele = null;
  try{
    const dc = {attack:'A', maneuver:'V', origin:'O', alloy:'L', gilded:'G', magic:'X'};
    const fc = {hit:'h', combo:'c', heal:'+', block:'b', shield:'s', boost:'B', leap:'l', dodge:'d', pivot:'p', nullify:'n', freeze:'z', swap:'w', reroll:'r', dot:'t', hot:'o', leech:'e', fumble:'f', blank:'_'};
    trayTele = S.tray.map(c=>{ if(c.minion) return 'M'; const f = c.forcedFace || currentFace(c); return (dc[c.die.cat]||'?') + ':' + (fc[f.type]||f.type) + (f.value||''); }).join(' ');
  }catch(e){}
  S.tray.forEach(c=>{ delete c.freshDie; }); // the New mark lasts one turn
  if(S.path.length>=5) medalNow('first_path5');
  teleLog('turn', {n:S.turnNumber, len:S.path.length, hp:S.health, enemy:S.encounter?S.encounter.name:null, enemyHp:S.encounter?Math.round(S.encounter.curHealth):null, tray:trayTele, path:S.path.slice(), block:S.playerBlock||0, lethalStart:S._lw?S._lw.start:null, lethalGo:S._lw?S._lw.go:null});
  const path = S.path.slice();
  S._resolvingPath = true;
  const steps = computePathSteps(path);
  const effects = computePathEffects(path); // aggregate counts, for the quest check once the path finishes
  S._resolvingPath = false;
  // A free Boost token is spent by end of turn whether or not it landed on anything. Cleared only AFTER the path is
  // computed (Oct 17 bug hunt: it was cleared first, so tokens previewed but never applied).
  S.pendingFreeBoost = 0;
  { const man = path.filter(i=>{ const f = getFaceForIdx(i); return f && /^(leap|pivot|dodge)$/.test(f.type); }).length; // a long path woven through Maneuvers
    if(path.length>=6 && man>=3 && typeof showCleverStamp==='function') setTimeout(()=> showCleverStamp('Clever route!', 'p'), 200); }
  runPlayerPathSteps(steps, 0, path, effects);
}

// One beat per die in the path: apply that die's own contribution, flash it
// on the tray (pulse + floating number, and -- for a Combo -- the same
// neighbor ripple it always had, now timed to its own beat instead of
// firing for the whole path at once), then move on.
function runPlayerPathSteps(steps, i, path, effects){
  if(i===0) S._foeNullShown = false; // foe-rule callouts: once per turn
  if(i>=steps.length){
    S.resolvingIdx = null; S.resolvingFx = null; S.lastComboRipple = null; S.lastMinionClearIdx = null;
    finishPlayerPath(path, effects);
    return;
  }
  const step = steps[i];
  applyPathStep(step);
  S.resolvingIdx = step.idx;
  S.resolvingFx = typeof describeStepFx==='function' ? describeStepFx(step) : null;
  S.lastComboRipple = step.type==='combo' ? buildComboRipple([step.idx]) : null;
  // One-shot flag so renderGame()/renderDie() can flash the specific cell a
  // Leap just cleared (a different tile than the one resolving above --
  // see step.leapClearIdx, computePathSteps()).
  S.lastMinionClearIdx = step.leapClearIdx!=null ? step.leapClearIdx : (step.revealIdx!=null ? step.revealIdx : null);
  // Each die that actually deals damage plays a little higher than the
  // last one this turn (first hit at base pitch, climbing from there),
  // so a multi-hit path builds like a rising combo instead of every hit
  // sounding identical.
  const pitchStep = S._hitStreak++; // v1.39.0: every step climbs the ladder, not just hits
  if(typeof playStepTone==='function') playStepTone(S.resolvingFx, pitchStep, step);
  render();
  if(step.dmg>0 && typeof lungeFigure==='function') lungeFigure('player', step.dmg);
  // Impact tier from the die's own damage; bigger hits also linger a beat
  // (a brief 'hit-stop' -- only this sequence's own timer, never the UI or
  // audio) so they land with weight. Skip fast-forwards past all of it.
  const hitTier = step.dmg>=8 ? 3 : step.dmg>=4 ? 2 : step.dmg>=2 ? 1 : 0;
  if(hitTier>0 && typeof impactPulse==='function') impactPulse(hitTier);
  const hitStop = (typeof PREFS!=='undefined' && (PREFS.reducedMotion||PREFS.lowIntensity)) ? 0 : [0,0,70,130][hitTier];
  const advance = () => { S._pendingTimeout=null; runPlayerPathSteps(steps, i+1, path, effects); };
  S._advance = advance;
  if(S._skipAll) advance();
  else S._pendingTimeout = setTimeout(advance, playStepMs(i, 320) + playMs(hitStop));
}

// Once every die in the path has landed: the path's own damage already
// took effect die-by-die (applyPathStep, above), so this is just the
// bookkeeping that only makes sense in aggregate -- the damage log line,
// quest checks (which can themselves land bonus damage), then either the
// encounter's own reply or, if it's dead, straight to victory.
// 0 = an ordinary turn, 1-3 = how big a closing beat it gets (absolute total, or its share of the monster's health).
function crescendoTier(tot, maxHp){
  let t = tot>=25 ? 3 : tot>=15 ? 2 : tot>=8 ? 1 : 0;
  if(tot>=4 && maxHp>0){ const f = tot/maxHp; if(f>=0.6) t = Math.max(t, 2); else if(f>=0.35) t = Math.max(t, 1); }
  return t;
}
function finishPlayerPath(path, effects){
  const e = S.encounter;
  if(effects.totalDamage>0) logMsg('dmg', `Path dealt ${effects.totalDamage.toFixed(1)} damage.`);
  const doneBefore = (e.questsDone||[]).filter(Boolean).length;
  checkQuests(e, questCtxFromEffects(effects));
  // Zero-Sum Game (Nov 25): the Block this path gave you heals the foe twice as much
  if(e.rule==='zerosum' && effects.blockGain>0 && e.curHealth>0){ const h = Math.min(Math.round(effects.blockGain*2), e.maxHealth - e.curHealth); // heals twice the Block (round 2 of the Nov 25 study: 1x barely bit)
    if(h>0){ e.curHealth += h; logMsg('sys', `Zero-Sum: your Block heals ${e.name} ${h}.`); if(typeof showFoeRuleCallout==='function') showFoeRuleCallout(`Zero-Sum! +${h}`, 'e'); if(typeof fxTick==='function') fxTick('enemy','hot',h); } }
  // Mirror Image (the Easter egg's rule): half of this turn's damage comes back on its next attack
  if(e.rule==='mirror'){ e.echoNext = Math.min(e.echoCap || INVERSE_ECHO_CAP, Math.floor((S.resolveTotal||0) / 2)); if(e.echoNext > 0 && e.curHealth > 0) logMsg('sys', `${e.name} remembers: +${e.echoNext} on its next attack.`); }
  // Most Wanted (foe rule): a path that completes its Wanted poster hits a second time, as a bounty
  if(e.rule==='bounty' && (e.questsDone||[]).filter(Boolean).length > doneBefore && (S.resolveTotal||0) > 0 && e.curHealth > 0){
    const extra = S.resolveTotal; e.curHealth = capUpper(e.curHealth - absorbWithShield(e, extra), e.maxHealth);
    S.stats.damageDealt += extra; S.resolveTotal += extra; logMsg('dmg', `Bounty! The path hits ${e.name} again for ${Math.round(extra)}.`);
    if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Bounty! \u00d72', 'e');
    if(typeof fxTick==='function') fxTick('enemy','dmg',Math.round(extra));
  }
  { const tt = Math.round(S.resolveTotal||0);
    if(tt > (S.stats.bestTurn||0)){ S.stats.bestTurn = tt; S.stats.bestTurnFoe = e.name;
      // Nov 23: the dice of the biggest turn, shown back in the end-screen Highlights ("this was your move")
      try{ S.stats.bestTurnPath = path.map(i=>{ const c = S.tray[i], f = (c && (c.forcedFace || currentFace(c))) || {type:'blank'}; return { c: (c && c.die && c.die.cat) || 'attack', t: f.type, v: f.value||0, i }; }).slice(0, 12);
        // Nov 27 (Jeremy): the whole tray as it stood, so the end screen and the share card can redraw the turn on a board
        S.stats.bestTurnTray = S.tray.map((c, i)=>{ if(c.minion) return { m:1 }; const f = (path.includes(i) && (c.forcedFace || currentFace(c))) || currentFace(c) || {type:'blank'}; return { c: (c.die && c.die.cat) || 'attack', t: f.type, v: f.value||0 }; });
      }catch(err){} } }
  // Method of Exhaustion (Nov 29, Jeremy): count this foe's turns and its biggest one; checked in onEncounterDefeated
  e.exTurns = (e.exTurns||0) + 1; e.exMax = Math.max(e.exMax||0, Math.round(S.resolveTotal||0));
  if(hasRelic('bloodletter')){ const n = Math.floor((S.resolveTotal||0)/6); if(n>0){ healPlayer(n); fireRelic('bloodletter','+'+n+' HP'); } }
  if(e.curHealth<=0){ S.transitioning=false; onEncounterDefeated(); return; }
  // Near-miss: the swing left the foe barely standing. Name the exact number
  // (it motivates "one more turn") and give it its own cue.
  if((S.resolveTotal||0) > 0 && e.curHealth > 0 && e.curHealth <= 3 && e.maxHealth >= 8){
    S.stats.nearMisses = (S.stats.nearMisses||0) + 1;
    teleLog('close_call', {enemy:e.name, left:Math.ceil(e.curHealth)});
    showToastIfAvailable(`Just ${Math.ceil(e.curHealth)} Health left!`, null);
    if(typeof playTone==='function') playTone('closeCall');
  }
  // Closing beat for a strong turn (polish roadmap E3, Nov 12): the dice each show their own number, so the turn's TOTAL
  // slams onto the monster with the chord, a shake sized to it and a short hold before the monster answers (Balatro:
  // the end-of-hand moment is the one players remember). Big is absolute (8/15/25) or a big bite of its health. Small
  // turns stay quick; a kill skips this (onEncounterDefeated has its own, bigger beat); Skip skips the hold.
  { const tot = S.resolveTotal||0, tier = crescendoTier(tot, e.maxHealth);
    if(tier>0 && e.curHealth>0 && !S._skipAll){
      const calm = typeof PREFS!=='undefined' && (PREFS.reducedMotion||PREFS.lowIntensity);
      if(typeof turnTotalStamp==='function') turnTotalStamp(tot, tier);
      if(typeof playTone==='function') playTone('tally', tier*2);
      if(!calm && typeof screenShake==='function') screenShake(tier>=3 ? 'big' : 'small');
      if(tier>=3 && typeof spawnParticleBurstAtPortrait==='function') spawnParticleBurstAtPortrait(['#ff8a3d','#ffd76a','#fff5d6']);
      teleLog('crescendo', {total:Math.round(tot), tier});
      const go = () => { S._pendingTimeout=null; runEnemyBeat(0); };
      S._advance = go;
      S._pendingTimeout = setTimeout(go, playMs(calm ? 450 : [0,650,800,950][tier]));
      return;
    } }
  runEnemyBeat(0);
}

// The encounter's reply, as up to 3 short beats -- its D.O.T. tick, its own
// action, then your upkeep tick -- each landing as a toast + whatever
// portrait/health-bar flash that beat's own state change naturally
// triggers, instead of all three crammed into one text card.
function runEnemyBeat(i, noWind){
  const e = S.encounter;
  // The enemy's action (beat 1) gets a short wind-up so the hit lands at the END of the lunge,
  // not while the monster is still pulling back.
  if(i===1 && !noWind && !S._skipAll && typeof lungeFigure==='function' && !(typeof PREFS!=='undefined' && (PREFS.reducedMotion||PREFS.lowIntensity))){
    lungeFigure('enemyWind');
    const go = () => { if(S._pendingTimeout){ clearTimeout(S._pendingTimeout); S._pendingTimeout=null; } runEnemyBeat(1, true); };
    S._advance = go;
    S._pendingTimeout = setTimeout(go, playMs(210));
    return;
  }
  const beats = [
    () => {
      if(!(e.curDOT>0)) return {quiet:true}; // nothing to show: no pause (Nov 25 feel audit: empty beats were ~1.1 s of dead air a turn)
      const dTick = e.rule==='exo' ? 2*e.curDOT : e.curDOT; // Exothermic (Dec 19, Heating Elemental): D.O.T. ticks twice
      e.curHealth = capUpper(e.curHealth-dTick, e.maxHealth);
      const t = `${e.name} takes ${dTick} D.O.T. damage${e.rule==='exo'?' (Exothermic: it ticks twice)':''}.`;
      logMsg('dmg', t, 'bad');
      S.stats.damageDealt += dTick;
      if(e.rule==='exo'){ teleLog('boss_rule', {rule:'exo', dot:dTick}); if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Exothermic! \u00d72', 'e'); }
      // D.O.T./H.O.T. are a depleting stack, not a flat standing effect --
      // each tick burns off 1 stack after applying, so a 3-stack ticks for
      // 3, then 2, then 1, then nothing, rather than hitting for 3 forever
      // until something else clears it.
      if(typeof fxTick==='function') fxTick('enemy','dot',dTick); // Dec 20: the floater shows what it lost (x2 when Exothermic)
      e.curDOT = Math.max(0, e.curDOT-1);
      if(e.curHealth<=0) return {stop:'encounterDefeated'};
      return null;
    },
    () => {
      if(e.curHOT>0){
        const hTick = (e.rule==='exo' ? 2 : 1)*e.curHOT; // Exothermic: H.O.T. ticks twice too
        if(typeof fxTick==='function') fxTick('enemy','hot',hTick);
        e.curHealth = cap(e.curHealth+hTick, e.maxHealth);
        e.curHOT = Math.max(0, e.curHOT-1);
      }
      if(typeof playTone==='function') playTone('enemyDrum');
      const t = runEncounterAction();
      if(t) showToastIfAvailable(t, 'bad');
      // Nov 11: a hit can take you to 0 while Equal and Opposite's reflect kills the monster. Your death is handled
      // first (a Back Pocket save gets its chance), then the kill; before, you won at 0 HP and played on.
      if(e.curHealth<=0 && S.health<=0) return {stop:'bothDown'};
      if(e.curHealth<=0) return {stop:'encounterDefeated'};
      if(S.health<=0) return {stop:'playerDefeated'};
      return null;
    },
    () => {
      const t = runPlayerUpkeep();
      if(t) showToastIfAvailable(t, S.health>=S.maxHealth?'good':null);
      if(S.health<=0) return {stop:'playerDefeated'};
      return t ? null : {quiet:true};
    },
  ];
  if(i>=beats.length){ endTurn(); return; }
  const hpBefore = S.health;
  S._downBeat = i; // which beat a death happened in (1 = the enemy's action, 2 = your D.O.T. upkeep), for play data
  const result = beats[i]() || {};
  render();
  if(i===1 && typeof lungeFigure==='function' && S.health < hpBefore) lungeFigure('enemyStrike');
  const advance = () => {
    S._pendingTimeout = null;
    if(result.stop==='encounterDefeated'){ S.transitioning=false; onEncounterDefeated(); return; }
    if(result.stop==='playerDefeated'){ S.transitioning=false; onPlayerDefeated();
      // Nov 11: a Back Pocket save used to stop the turn here: same round, same roll, your D.O.T. never ticked and the
      // path you had just played stayed selected (Go replayed it). Now the turn finishes as usual after a save.
      if(S.health>0 && S.screen==='game'){ S.transitioning=true; // a beat to read the Saved! card, then the turn goes on
        if(S._skipAll) runEnemyBeat(i+1); else { S._advance = ()=>{ S._pendingTimeout=null; runEnemyBeat(i+1); }; S._pendingTimeout = setTimeout(S._advance, 1400); } }
      return; }
    if(result.stop==='bothDown'){ S.transitioning=false; onPlayerDefeated(); if(S.health>0 && S.screen!=='gameover') onEncounterDefeated(); return; }
    runEnemyBeat(i+1);
  };
  S._advance = advance;
  if(S._skipAll || result.quiet) advance();
  else S._pendingTimeout = setTimeout(advance, playMs(550));
}

function showToastIfAvailable(text, kind){ if(typeof showToast==='function') showToast(text, kind); }

function endTurn(){
  S.transitioning = false;
  S.turnNumber++;
  if(S.guide && S.guide.stage==='t1') S.guide.stage = 't2';
  S.path = [];
  S.classAbilityUsed = false;
  S.tray.forEach(c=>{ if(c.forcedFace && c.forcedFace.fromAct && c.forcedFace.under) c.forcedFace = c.forcedFace.under;
    if(c.forcedFace && c.forcedFace.printed){ c.forcedFace.kept = true; delete c.forcedFace.over; return; } delete c.forcedFace; }); // Engineer (Nov 25): a printed face stays for the rest of the fight
  const pm = S._pendingMinions||0;
  scrambleTray(true);
  placePendingMinions(pm);
  if(firstGame() && S.guide.stage==='done') firstGameMinionLesson();
  render();
  // v1.39.0: a rising rumble when a wind-up / heavy turn is now telegraphed.
  if(S.encounter && typeof playTone==='function' && enemyNextTurnPreview(S.encounter).heavy) setTimeout(()=>playTone('windup'), 650);
}

// One tap resolves the ENTIRE remaining sequence, not just the current
// beat -- flips a flag that makes every subsequent step advance immediately
// instead of scheduling its usual delay.
function skipTransition(){
  S._skipAll = true;
  if(S._pendingTimeout){ clearTimeout(S._pendingTimeout); S._pendingTimeout=null; }
  if(S._advance) S._advance();
}

function runPlayerUpkeep(){
  const parts = [];
  if(S.playerDOT>0){
    S.health = cap(S.health-S.playerDOT, S.maxHealth);
    S._lastBlow = { kind:'dot', amount:S.playerDOT }; // Nov 24: what the defeat screen explains
    if(typeof playPlayerHitSound==='function') playPlayerHitSound();
    const t = `You take ${S.playerDOT} D.O.T. damage.`;
    logMsg('dmg', t); parts.push(t);
    // Depleting stack, same as the encounter's own D.O.T./H.O.T. (see
    // runEnemyBeat()) -- burns off 1 after each tick rather than hitting
    // for the same amount indefinitely.
    if(typeof fxTick==='function') fxTick('player','dot',S.playerDOT);
    S.playerDOT = Math.max(0, S.playerDOT-1);
  }
  if(S.playerHOT>0){
    healPlayer(S.playerHOT);
    const t = `You recover ${S.playerHOT} from H.O.T.`;
    logMsg('heal', t); parts.push(t);
    if(typeof fxTick==='function') fxTick('player','hot',S.playerHOT);
    if(typeof playTone==='function') playTone('bell');
    S.playerHOT = Math.max(0, S.playerHOT-1);
  }
  return parts.join(' ');
}

function dealEncounterDamage(e, amount){
  if(amount>0) amount += zealBonus(S._heavyHit);
  if(amount>0 && S._wardHalf){ amount = Math.ceil(amount/2); fireRelic('warding_bell','Half'); }
  if(amount>0 && hasRelic('gambeson')){ amount = Math.max(0, amount-1); fireRelic('gambeson','-1'); }
  const blocked = Math.min(S.playerBlock, amount);
  S.playerBlock -= blocked;
  const dealt = amount-blocked;
  const eo = relicById('spite_thorns'); // Equal and Opposite: reflect 'blocked' = the amount Blocked back (live since 1.39.5, Jeremy); 'full' = 2 back on a fully Blocked hit (old), 'any' = 2 back on any Blocked hit
  const eoBack = eo.reflect==='blocked' ? blocked : 2;
  if(amount>0 && blocked>0 && (eo.reflect==='full' ? dealt===0 : true) && hasRelic('spite_thorns') && e.curHealth>0){ e.curHealth = capUpper(e.curHealth-absorbWithShield(e, eoBack), e.maxHealth); fireRelic('spite_thorns',eoBack+' back'); }
  S.health = cap(S.health-dealt, S.maxHealth);
  if(dealt>0){ S._lastBlow = { kind: S._heavyHit ? 'heavy' : 'hit', special: S._specialName || null, amount:dealt, blocked, foe:e.name, frozenAvail: (S.freezeTokens||0)>0 };
    S._fightTaken = (S._fightTaken||0) + dealt; }
  if(blocked>0) S._fightBlocked = (S._fightBlocked||0) + blocked;
  if(amount>=3 && dealt===0 && S.playerBlock===0 && typeof showCleverStamp==='function') setTimeout(()=> showCleverStamp('Perfect Block!', 'p'), 120); // exactly enough Block, none wasted
  if(blocked>0){ // Oct 12 (Jeremy): make prevented damage visible -- a Block floater on your HP bar + a run total
    S.stats.damageBlocked = (S.stats.damageBlocked||0) + blocked;
    if(typeof fxTick==='function') fxTick('player','block',blocked);
  }
  if(dealt>0 && typeof playPlayerHitSound==='function') playPlayerHitSound();
  else if(amount>0 && blocked>0 && typeof playTone==='function') playTone('clank'); // v1.39.0: a fully Blocked hit clanks
  // A big hit landing gets the same small screen-shake as an Overkill, on
  // top of the existing portrait shake/flash -- a meaningful chunk of your
  // own health bar deserves to register physically too, not just the
  // damage you deal out.
  if(dealt>=8 && typeof screenShake==='function') screenShake('small');
  if(amount>0) teleLog('hit_taken', {enemy:e.name, dealt, blocked, hp:S.health});
  const t = `${e.name} hits you for ${dealt}${blocked?` (${blocked} blocked)`:''}.`;
  logMsg('dmg', t);
  return t;
}

// Minions are QUEUED when the enemy acts and actually placed by endTurn()
// right after the new roll, so the player never sees what was rolled under them.
function spawnMinions(e, n){
  n = Math.round(n) + depthRank('swarm');
  const free = S.tray.filter(c=>!c.minion).length - (S._pendingMinions||0);
  const placed = Math.max(0, Math.min(Math.round(n), free));
  S._pendingMinions = (S._pendingMinions||0) + placed;
  if(placed>0){ const t = `${placed} Minion die${placed>1?'s':''} clog your tray!`; logMsg('sys', t); return t; }
  return null;
}
function placePendingMinions(n){
  const e = S.encounter; if(!e || !(n>0)) return;
  const free = S.tray.map((c,i)=>i).filter(i=>!S.tray[i].minion);
  let placed=0;
  pickN(free, Math.min(n, free.length)).forEach(i=>{
    const cell = S.tray[i];
    cell.coveredDie = cell.die; cell.minion = true; placed++;
  });
  e.minionsSpawned = (e.minionsSpawned||0)+placed;
  if(placed>0) teleLog('minions', {enemy:e.name, placed, onTray:S.tray.filter(c=>c.minion).length});
}

// Bosses cycle one action at a time through their action list (built in
// drawEncounter from whichever stats are non-zero) instead of applying every
// stat simultaneously every turn, per the manual's Boss Encounter Cards.
// ---- Enemy turns (v1.35.0) ----
// Sets up a boss's move kit or a regular enemy's tier. Also upgrades an
// encounter restored from a pre-1.35 save (no kit/tier yet) the first time
// it is shown or acts.
function initEnemyTurnState(e){
  if(!e || e.type==='Shrine') return;
  if(e.type==='Boss' || e.type==='Big Boss'){
    if(e.kit) return;
    e.kit = clone(BOSS_KITS[e.name] || {each:[{type:'dmg',value:e.dmg||1}], specials:[{name:'Strike', windup:true, acts:[{type:'dmg',value:(e.dmg||1)*2}]}]});
    e.phase = 1; e.specialIdx = 0;
    delete e.actionCycle; delete e.cycleIndex;
  } else if(e.tier===undefined){
    e.tier = encounterTier(e); e.turnsActed = e.turnsActed||0;
  }
}
// v1.39.0: enemy action sounds, staggered so several acts don't land at once.
function enemySound(kind){
  if(typeof playTone!=='function') return;
  const n = (S._enemySoundN = (S._enemySoundN||0)+1);
  setTimeout(()=>playTone(kind), 120 + (n-1)*110);
  clearTimeout(S._enemySoundReset); S._enemySoundReset = setTimeout(()=>{ S._enemySoundN = 0; }, 600);
}
// One enemy "act" (see BOSS_KITS, data.js). Returns the log/toast line.
function applyEnemyAct(e, act){
  const v = act.value||0;
  switch(act.type){
    case 'dmg': {
      if(!act.grow) return dealEncounterDamage(e, v);
      // Layer by Layer (Oct 13, Extruzeon): this attack grows by act.grow after every hit, through both phases.
      const t = dealEncounterDamage(e, v + (e.layers||0));
      // Dec 20 (Jeremy, after the fairness study): the layers stop at LAYER_CAP (+6). Uncapped, Meltdown's +2 a hit
      // reached one-turn hits of a full health bar at Depth 7+ (expert Depth 13: 50% died to it; capped 13%, Toadtaur 10%).
      if((e.layers||0) >= LAYER_CAP) return `${t} ${e.name} is printed as thick as it gets: its attack stays at ${v + e.layers}.`;
      e.layers = Math.min(LAYER_CAP, (e.layers||0) + act.grow);
      return `${t} ${e.name} adds a layer: its attack grows to ${v + e.layers}.`;
    }
    case 'minion': enemySound('squeak'); return spawnMinions(e, v) || `${e.name} tries to summon minions, but your Tray has no room.`;
    case 'shield': enemySound('clank'); e.curShield += v; return `${e.name} gains ${v} shield.`;
    case 'heal': enemySound('enemyBell'); e.curHealth = cap(e.curHealth+v, e.maxHealth); return `${e.name} heals ${v}.`;
    case 'hot': enemySound('enemyBell'); addFoeHot(e, v); return `${e.name} channels ${v} H.O.T.`;
    case 'dot': enemySound('pluck'); S.playerDOT += v; if(typeof dotLandFx==='function') dotLandFx('player', v); return `You gain ${v} D.O.T.`;
    case 'dmgPerMinion': {
      const n = S.tray.filter(c=>c.minion).length;
      return n>0 ? dealEncounterDamage(e, v*n) : `${e.name} finds no Minions on your Tray.`;
    }
    case 'dropShield': e.curShield = 0;
      if(e.rule==='brittle'){ e._brittle = true; teleLog('boss_rule', {rule:'brittle'}); return `${e.name} drops its Shield: it is Brittle next turn (your path deals double).`; }
      return `${e.name} drops its Shield.`;
  }
  return '';
}

function bossKitNow(e){ return (e.phase===2 && e.kit.phase2) ? e.kit.phase2 : e.kit; }
function bossNextSpecial(e){ const k = bossKitNow(e); return k.specials[(e.specialIdx||0) % k.specials.length]; }

// A boss turn: its base attack (kit.each) always lands; the telegraphed
// special lands too unless Freeze canceled it. A boss with a phase 2 enters
// it after the first turn that ends at or below half HP, so the special the
// player saw coming is always the one that happens.
function bossTakeTurn(e, frozen){
  if(e.rule==='brittle') e._brittle = false; // Brittle lasts the one player turn after Shatterpour
  if(e.rule==='limbs') limbsCheck(e); // D.O.T. ticks can tear a graft off too
  if(e.rule==='mut') e._mutN = (e._mutN||0) + 1; // Mutation: next player turn's weakness
  if(e.rule==='bloom'){ const n = S.tray.filter(c=>c.minion).length; // Spore Bloom (Dec 19, Myceleus): heals 1 per Minion standing
    if(n>0 && e.curHealth>0){ const was = e.curHealth; e.curHealth = Math.min(e.maxHealth, e.curHealth + n);
      if(e.curHealth>was){ logMsg('sys', `Spore Bloom: ${e.name} heals ${e.curHealth-was} from its Minions.`, 'bad'); teleLog('boss_rule', {rule:'bloom', heal:e.curHealth-was}); if(typeof showFoeRuleCallout==='function') showFoeRuleCallout('Spore Bloom +'+(e.curHealth-was), 'e'); } } }
  const kit = bossKitNow(e);
  const parts = []; // Dec 23: Equal and Opposite can kill it with its own hit; a dead boss does nothing more
  for(const a of kit.each){ parts.push(applyEnemyAct(e, a)); if(e.curHealth<=0) return parts.join(' '); }
  const sp = bossNextSpecial(e);
  e.specialIdx = (e.specialIdx||0) + 1;
  if(frozen){ parts.push(`${e.name} is frozen: ${sp.name} is canceled.`); logMsg('sys', `${e.name} is frozen: ${sp.name} is canceled.`); if(typeof showCleverStamp==='function') setTimeout(()=> showCleverStamp('Called it!', 'e'), 120); }
  else {
    parts.push(`${sp.name}!`);
    S._wardHalf = !!(sp.windup && hasRelic('warding_bell') && !e._wardUsed); if(S._wardHalf) e._wardUsed = true;
    S._heavyHit = true; S._specialName = sp.name;
    for(const a of sp.acts){ const t = applyEnemyAct(e, a); if(t) parts.push(t); if(e.curHealth<=0) break; }
    S._wardHalf = false; S._heavyHit = false; S._specialName = null;
  }
  teleLog('boss_move', {name:sp.name, frozen:!!frozen, phase:e.phase||1});
  if(kit===e.kit && e.kit.phase2 && e.curHealth>0 && e.curHealth <= e.maxHealth/2){
    e.phase = 2; e.specialIdx = 0;
    const t = `${e.name} enters ${e.kit.phase2.name}!`;
    logMsg('sys', t); parts.push(t);
    if(typeof screenShake==='function') screenShake('small'); // its sound and look: bossPhaseFx (render.js, Dec 6)
    teleLog('boss_phase', {name:e.name, phase:2});
  }
  if(e.curHealth>0){ const t = bossHerald(e); if(t) parts.push(t); }
  return parts.join(' ');
}
// v1.37.0: a special with a "herald" brings its Minions along with its
// warning (they land right after the roll the player sees the telegraph on),
// so the player has exactly one turn to clear them before e.g. Stampede.
function bossHerald(e){
  const sp = bossNextSpecial(e); if(!sp || !sp.herald) return null;
  return applyEnemyAct(e, sp.herald);
}

// Elite/deadly enemies telegraph a heavy turn every HEAVY_EVERY[tier] turns.
function enemyHeavyNext(e){ const n = HEAVY_EVERY[e.tier]; return !!n && ((e.turnsActed||0)+1) % n === 0; }
// What a heavy turn doubles: the attack, or (no attack) the biggest of Minions/D.O.T./Shield.
function enemyHeavyStat(e){
  if(e.dmg>0) return 'dmg';
  let best = null;
  ['minion','dot','shield'].forEach(k=>{ if(e[k]>0 && (!best || e[k]>e[best])) best = k; });
  return best;
}

// Thaw (Jeremy, Dec 7, Freeze study): the enemy was frozen on its last turn, so a Freeze does nothing this turn.
// Foe H.O.T. cap (Dec 7, Jeremy, from the loop census): a foe's pool adds its H.O.T. each turn and drains only 1, so
// a long fight used to grow its heal without limit (Ergot Eruption healed 37 -> 97). The pool now stops at 3x what
// one channel adds; a bigger pool from another source is kept, never raised.
const FOE_HOT_CAP_MUL = 3;
function addFoeHot(e, v){ e.curHOT = Math.max(e.curHOT||0, Math.min((e.curHOT||0) + v, FOE_HOT_CAP_MUL * v)); }
function foeThawing(){ const e = S && S.encounter; return !!(e && e.thaw); }
function runEncounterAction(){
  const e = S.encounter;
  initEnemyTurnState(e);
  const frozen = !!S.freezeNext;
  S.freezeNext = false;
  if(e) e.thaw = frozen; // Thaw (Jeremy, Dec 7): a foe frozen this turn can't be frozen on its next one
  if(e.kit) return bossTakeTurn(e, frozen);
  const heavy = enemyHeavyNext(e);
  e.turnsActed = (e.turnsActed||0) + 1;
  // the Easter egg's echo: this turn's attack is already set; the echo of your last path loads into the next one
  const echoShift = ()=>{ if(e.rule==='mirror'){ e.dmg = (e.baseDmg||0) + (e.echoNext||0); e.echoNext = 0; } };
  // Freeze (Jeremy, Oct 22): a regular enemy skips its whole turn, heavy or not; a skipped heavy turn still counts as used.
  if(frozen){ echoShift();
    const text = heavy ? `${e.name} is frozen: its heavy turn is skipped.` : `${e.name} is frozen and skips its action.`;
    if(heavy) teleLog('heavy_turn', {name:e.name, frozen:true});
    if(heavy && typeof showCleverStamp==='function') setTimeout(()=> showCleverStamp('Called it!', 'e'), 120); // froze the heavy turn
    logMsg('sys', text);
    return text;
  }
  const hs = heavy ? enemyHeavyStat(e) : null;
  S._wardHalf = !!(hs && hasRelic('warding_bell') && !e._wardUsed); if(S._wardHalf) e._wardUsed = true;
  const x = k => (k===hs ? 2 : 1);
  const parts = [];
  if(heavy) parts.push('Heavy turn!');
  S._heavyHit = !!hs;
  if(e.dmg>0) parts.push(dealEncounterDamage(e, e.dmg*x('dmg')));
  S._heavyHit = false;
  if(e.curHealth<=0){ S._wardHalf = false; return parts.join(' '); } // Dec 23: killed by its own hit (Equal and Opposite); it used to heal itself back to life
  if(e.shield>0){ enemySound('clank'); e.curShield += e.shield*x('shield'); parts.push(`${e.name} gains ${e.shield*x('shield')} shield.`); }
  if(e.heal>0){ enemySound('enemyBell'); e.curHealth = cap(e.curHealth+e.heal, e.maxHealth); parts.push(`${e.name} heals ${e.heal}.`); }
  if(e.hot>0){ enemySound('enemyBell'); addFoeHot(e, e.hot); parts.push(`${e.name} channels ${e.hot} H.O.T.`); }
  if(e.dot>0){ enemySound('pluck'); S.playerDOT += e.dot*x('dot'); if(typeof dotLandFx==='function') dotLandFx('player', e.dot*x('dot')); parts.push(`You gain ${e.dot*x('dot')} D.O.T.`); }
  if(e.minion>0){
    enemySound('squeak');
    const t = spawnMinions(e, e.minion*x('minion'));
    if(t) parts.push(t);
  }
  S._wardHalf = false;
  if(heavy) teleLog('heavy_turn', {name:e.name, frozen:false});
  echoShift();
  return parts.length ? parts.join(' ') : `${e.name} takes no action.`;
}

// Zeal (depth modifier): rank 1 = every enemy hit +1, rank 2 = heavy turns and boss specials +1 more.
// Used by the damage itself and by the next-turn preview/chips, so the warning shows the real number.
function zealBonus(heavy){ const r = depthRank('fury'); return r ? 1 + ((r>=2 && heavy) ? 1 : 0) : 0; }
// Preview of the enemy's coming turn, for the face-off chips and the bot:
// {heavy, special, dmg} where dmg is the total direct damage it will deal
// (before your Block), counting Minions currently on your tray.
// What one enemy hit of `raw` (Zeal already added) takes off you before Block: the same order as dealEncounterDamage.
function enemyHitTaken(raw, ward){
  if(!(raw>0)) return 0;
  let a = raw;
  if(ward) a = Math.ceil(a/2);
  if(hasRelic('gambeson')) a = Math.max(0, a-1);
  return a;
}
// Will Warding Bell halve this enemy's coming heavy turn / boss windup? (once per enemy, as in enemyTakeTurn/bossTakeTurn)
function wardNext(e, heavyish){ return !!(heavyish && hasRelic('warding_bell') && e && !e._wardUsed); }
function enemyNextTurnPreview(e, minionsLeft){ // minionsLeft: how many will still stand when it acts (default: all on the tray now)
  if(!e) return {dmg:0};
  initEnemyTurnState(e);
  const mins = minionsLeft!=null ? minionsLeft : S.tray ? S.tray.filter(c=>c.minion).length : 0;
  // Nov 12: per hit, exactly as dealEncounterDamage lands it (Zeal, then Warding Bell's half, then Gambeson's -1), before Block
  const hitOf = (v, hv, ward) => v>0 ? enemyHitTaken(v + zealBonus(hv), ward) : 0;
  const dmgOf = (acts, hv, ward) => acts.reduce((a,x)=>a + (x.type==='dmg' ? hitOf(x.value + (x.grow ? (e.layers||0) : 0), hv, ward) : x.type==='dmgPerMinion' ? hitOf(x.value*mins, hv, ward) : 0), 0);
  if(e.kit){
    const sp = bossNextSpecial(e), kit = bossKitNow(e);
    return {special:sp, heavy:!!sp.windup, ward: wardNext(e, sp.windup), dmg: dmgOf(kit.each, false, false) + (S.freezeNext ? 0 : dmgOf(sp.acts, true, wardNext(e, sp.windup))),
      dot: kit.each.concat(S.freezeNext ? [] : sp.acts).reduce((a,x)=> a + (x.type==='dot' ? x.value||0 : 0), 0)}; // dot: added to you this turn (Dec 22)
  }
  if(S.freezeNext) return {heavy:false, dmg:0}; // frozen: the whole turn is skipped (Oct 22)
  const heavy = enemyHeavyNext(e), hs = heavy ? enemyHeavyStat(e) : null;
  return {heavy, heavyStat: hs, ward: wardNext(e, hs), dot: (e.dot||0) * (hs==='dot' ? 2 : 1), dmg: hitOf((e.dmg||0) * (hs==='dmg' ? 2 : 1), heavy, wardNext(e, hs))};
}

// How many Minions the path being built leaves on the tray (applyPathStep's order: landing on one, Nullify, one per damage
// in tray order, then the one a Leap jumps over).
function minionsAfterPath(steps){ // {left, cleared}: landing on one uncovers it but isn't a clear
  let left = S.tray.map((c,i)=> c.minion ? i : -1).filter(i=>i>=0), landed = 0;
  const all = left.length;
  steps.forEach(st=>{
    if(left.includes(st.idx)){ landed++; left = left.filter(i=>i!==st.idx); }
    if(st.nullify) left = [];
    const n = Math.ceil((st.dmg||0) - (st.ruleBonus||0)); if(n>0) left = left.slice(n);
    if(st.leapClearIdx!=null) left = left.filter(i=>i!==st.leapClearIdx);
  });
  return {left: left.length, cleared: all - landed - left.length};
}
// Lethal warning (Oct 13, Jeremy): would the enemy's coming turn, then your own D.O.T. tick, finish you? Follows the
// real beat order (your path, the enemy's D.O.T. tick, its action against your Block, then your D.O.T. and H.O.T.)
// and counts the path you're building (its Block, healing, Shield soak, a kill, Freeze, Nullify,
// Minions cleared), and the D.O.T. the enemy is about to add, which ticks the same turn. check.js 'lethal' plays random
// turns and fails if the warning is ever missing or wrong (Dec 22). Quest rewards aren't promised. Returns null or the numbers for the tip.
function playerLethalRisk(){
  const o = pathOutlook(); if(!o || o.foeDead) return null;
  let {hp, block, dot, hot} = o;
  const hit = o.pv.dmg||0; // relics already counted (enemyHitTaken)
  const left = hp - Math.max(0, hit - block);
  if(left <= 0) return {hit, block, dot:0, hot:0, hp};
  dot += o.pv.dot||0; // a Scorch or Grazing lands before your D.O.T. ticks
  // runPlayerUpkeep: D.O.T. takes you to 0 at worst, then H.O.T. heals, and only then is a death checked
  if(Math.max(0, left - dot) + hot <= 0) return {hit, block, dot, hot, hp};
  return null;
}
// Where things stand when the foe acts, counting the path being built. Shared by the lethal warning and the Next Turn
// plaque (Dec 22), so the two can never disagree. pv = enemyNextTurnPreview at that moment; foeDead = it won't get to act.
function pathOutlook(){
  const e = S && S.encounter;
  if(!e || e.type==='Shrine' || !(e.curHealth>0) || S.screen!=='game') return null;
  let block = S.playerBlock||0, dot = S.playerDOT||0, hot = S.playerHOT||0, frozen = !!S.freezeNext, ef = null, hp = S.health, minsLeft = null, foeDead = false;
  let foeHp = e.curHealth, foeDot = e.curDOT||0;
  if(S.path && S.path.length && !S.transitioning){ try{ ef = computePathEffects(previewPathIdx()); }catch(err){ ef = null; } } // in playback the path is already landing
  if(ef){
    foeHp -= Math.max(0, ef.totalDamage - (e.curShield||0)); // its Shield soaks the path first
    if(foeHp <= 0) foeDead = true; // this path kills it first
    if(e.rule==='zerosum' && !foeDead) foeHp = Math.min(e.maxHealth, foeHp + Math.round((ef.blockGain||0)*2));
    foeDot += ef.dotToEncounter||0;
    block += ef.blockGain||0; hot += ef.hotToPlayer||0;
    if(ef.freeze && !foeThawing()) frozen = true;
    // healing stops at full Health; what the relic or the Medic turns the rest into is Block (healPlayer)
    const steps = computePathSteps(previewPathIdx());
    const mins = minionsAfterPath(steps); minsLeft = mins.left; // a Stampede counts only the Minions this path leaves standing
    if(hasRelic('grave_tally')) block += 2*mins.cleared;
    // healing stops at full Health; what the relic or the Medic makes of the rest is Block (healPlayer)
    const heal = n=>{ if(!(n>0)) return; const over = hp + n - S.maxHealth; hp = cap(hp + n, S.maxHealth);
      if(over>0 && hasRelic('overflow_chalice')) block += over;
      if(over>1 && S.klass && S.klass.overhealBlock) block += Math.floor(over/2); };
    steps.forEach(st=>{ heal(st.healGain); if(st.nullify) dot = 0; dot += st.selfDot||0; }); // in order: a Fumble after a Nullify still ticks
    if(hasRelic('bloodletter')) heal(Math.floor(ef.totalDamage/6));
  }
  const dotTick = foeDot * (e.rule==='exo' ? 2 : 1); // Dec 20: Exothermic ticks twice
  if(dotTick > 0 && dotTick >= foeHp) foeDead = true; // its own D.O.T. tick kills it
  const was = S.freezeNext; S.freezeNext = frozen;
  let pv; try{ pv = enemyNextTurnPreview(e, minsLeft); } finally { S.freezeNext = was; }
  return {foeDead, hp, block, dot, hot, frozen, minsLeft, pv};
}

function upgradeOneBasicDie(cat){
  // Look in the tray first, then the Back Pocket, for a level-1 basic die of
  // the given category to upgrade to level 2. Returns true if one was found.
  for(let i=0;i<S.tray.length;i++){
    const cell = S.tray[i];
    if(cell.die.cat===cat && cell.die.level===1){
      cell.die = clone(basic(cat,2));
      cell.faceIdx = 0;
      return {idx:i}; // truthy; the shrine flips this die on the tray (v1.36.0)
    }
  }
  for(let i=0;i<S.backPocket.length;i++){
    const d = S.backPocket[i];
    if(d.cat===cat && d.level===1){
      S.backPocket[i] = clone(basic(cat,2));
      return true;
    }
  }
  return false;
}

// Oct 15 (shrine boosts): raise one basic die of a category one level -- a level 1 die to 2 if there is one,
// otherwise a level 2 die to 3. Tray first, then the Back Pocket.
function upgradeBasicDieStep(cat){
  for(const from of [1,2]){
    for(let i=0;i<S.tray.length;i++){ const c=S.tray[i]; if(c.die.cat===cat && c.die.level===from && basic(cat,from+1)){ c.die=clone(basic(cat,from+1)); c.faceIdx=0; return {idx:i, to:from+1}; } }
    for(let i=0;i<S.backPocket.length;i++){ const d=S.backPocket[i]; if(d.cat===cat && d.level===from && basic(cat,from+1)){ S.backPocket[i]=clone(basic(cat,from+1)); return {to:from+1}; } }
  }
  return false;
}

function lootPoolByName(name){
  return name==='Alloy' ? ALLOY : (name==='Gilded' ? GILDED : MAGIC);
}

// Applies a Shrine's *structured* effect (e.effect), not its prose. Each
// shrine's effect is authored explicitly in its data entry above -- no text
// guessing at runtime. Every branch either shows a result message (waiting
// for the player to click Continue) or opens a follow-up choice/trade
// screen -- none of them advance the route on their own anymore, since
// Shrines have no combat turn to hang that on.
function runShrineEffect(e, effect){
  // 'choice' just presents the menu (the real grant happens recursively
  // when an option is picked, via chooseShrineOption -> option.action() ->
  // this same function with that option's effect) -- so the blessing cue
  // plays for every other, actually-granting effect type only.
  if(effect.type!=='choice' && effect.type!=='bargain' && effect.type!=='leave'){
    if(typeof playTone==='function') playTone('blessing');
    if(typeof spawnParticleBurstAtEl==='function') spawnParticleBurstAtEl('.panel', ['#8fd0ff','#ffd76a','#fff5d6']);
  }
  switch(effect.type){
    case 'maxHealthUp': {
      S.maxHealth += effect.amount;
      S.health = cap(S.health+effect.amount, S.maxHealth);
      const t = `Max health +${effect.amount}.`;
      S.shrineFx = {kind:'hp', text:`+${effect.amount} Max Health`};
      logMsg('sys', `${e.name}: ${t}`);
      S.shrineResult = { title: e.name, text: t };
      render(); return;
    }
    case 'heal': {
      S.health = cap(S.health+effect.amount, S.maxHealth);
      const t = `Healed ${effect.amount}.`;
      S.shrineFx = {kind:'heal', text:`+${effect.amount}`};
      logMsg('heal', `${e.name}: ${t}`);
      S.shrineResult = { title: e.name, text: t };
      render(); return;
    }
    case 'dieUpgrade': {
      if(effect.count){ // Oct 15: upgrade `count` dice of the category one level each (I->II, else II->III)
        const label = effect.cat.charAt(0).toUpperCase()+effect.cat.slice(1); let n=0, first=null;
        for(let k=0;k<effect.count;k++){ const r=upgradeBasicDieStep(effect.cat); if(!r) break; n++; if(first==null && r.idx!=null) first=r.idx; }
        if(first!=null) S.shrineFx = {kind:'die', idx:first};
        const t = n ? `Upgraded ${n} ${label} ${n>1?'Dice':'Die'} one level.` : `No ${label} Die left to upgrade.`;
        logMsg('sys', `${e.name}: ${t}`);
        S.shrineResult = { title: e.name, text: t };
        render(); return;
      }
      const ok = upgradeOneBasicDie(effect.cat);
      const label = effect.cat.charAt(0).toUpperCase()+effect.cat.slice(1);
      const t = ok ? `Upgraded a level 1 ${label} Die to level 2.` : `No level 1 ${label} Die left to upgrade.`;
      if(ok && ok.idx!=null) S.shrineFx = {kind:'die', idx:ok.idx};
      logMsg('sys', `${e.name}: ${t}`);
      S.shrineResult = { title: e.name, text: t };
      render(); return;
    }
    case 'relicChoice': {
      const pool = RELICS.filter(r=>!r.origin && !hasRelic(r.id) && (S.daily || relicUnlocked(r))); // gated tiers stay out until unlocked; the Daily offers every relic, so its shrines are the same for everyone (Dec 23)
      const want = (effect.count||3) + (hasRelic('shrine_bell') ? 1 : 0);
      if(hasRelic('shrine_bell') && pool.length) fireRelic('shrine_bell','+1 choice');
      if(!pool.length){
        S.health = cap(S.health+10, S.maxHealth);
        const t = 'You already hold every relic, so the altar heals 10 instead.';
        logMsg('heal', `${e.name}: ${t}`);
        S.shrineResult = { title: e.name, text: t };
        render(); return;
      }
      // Themed shrines draw from their theme first, topped up from the general pool.
      const themed = effect.theme ? pool.filter(r=>(r.tags||[]).includes(effect.theme) || (effect.theme==='loot' && (r.tags||[]).includes('tempo'))) : pool;
      let picks = pickN(themed, Math.min(want, themed.length));
      if(picks.length < want) picks = picks.concat(pickN(pool.filter(r=>!picks.includes(r)), Math.min(want-picks.length, pool.length-picks.length)));
      if(effect.maxHp){ S.maxHealth += effect.maxHp; S.health = cap(S.health+effect.maxHp, S.maxHealth); logMsg('sys', `${e.name}: Max health +${effect.maxHp}.`); }
      S.relicChoice = { name:e.name, options: picks.map(r=>r.id), left: effect.take||1 }; // Oct 15: some shrines let you take 2
      S.relicChoice.options.forEach(markRelicFound);
      render(); return;
    }
    case 'tradeLoot': {
      S.lootChoice = { options: pickLootNUnused(lootPoolByName(effect.pool), 3 + (hasRelic('shrine_bell') ? 1 : 0)), lootName: effect.pool, overkill:false, fromShrine:true, opened:true, title:e.name };
      if(typeof markDiceDiscovered==='function') S.lootChoice.fresh = peekFreshDice(S.lootChoice.options);
      render(); return;
    }
    case 'randomDieReplace': {
      // Setting S.pendingLootDie is what draws the swap picker now (a
      // pop-up over whichever screen -- here, the Shrine card -- is
      // already showing, see renderSwapModal()/render() in render.js), not
      // a dedicated S.screen value, so the Shrine screen stays visible
      // underneath it.
      S.pendingLootDie = pickLootUnused(lootPoolByName(effect.pool));
      logMsg('sys', `${e.name}: choose a die to replace with a random ${effect.pool} die (${S.pendingLootDie.name}).`);
      render(); return;
    }
    case 'grantToken': {
      if(effect.token==='nullify') S.nullifyTokens += effect.charges;
      else if(effect.token==='freeze') S.freezeTokens += effect.charges;
      else if(effect.token==='swap') S.swapTokens = (S.swapTokens||0) + effect.charges;
      else if(effect.token==='reroll') S.rerollTokens = (S.rerollTokens||0) + effect.charges;
      else if(effect.token==='boost'){ S.boostTokenValue = effect.value; S.boostTokenCharges += effect.charges; }
      const t = `Gained ${effect.charges} use(s) of a ${effect.token==='boost'?'x'+effect.value+' Boost':effect.token} token.`;
      S.shrineFx = {kind:'token', text:`+${effect.charges} ${effect.token==='boost'?'x'+effect.value+' Boost':effect.token.charAt(0).toUpperCase()+effect.token.slice(1)}`};
      logMsg('sys', `${e.name}: ${t}`);
      S.shrineResult = { title: e.name, text: t };
      render(); return;
    }
    case 'bargain': {
      const p = effect.price||{};
      if(p.maxHp){ S.maxHealth = Math.max(1, S.maxHealth-p.maxHp); S.health = Math.min(S.health, S.maxHealth); logMsg('sys', `${e.name}: paid ${p.maxHp} maximum health.`); }
      if(p.skipRest){ S.skipNextRest = true; logMsg('sys', `${e.name}: your next campfire is forfeit.`); }
      teleLog('shrine_bargain', {shrine:e.name, price:p});
      runShrineEffect(e, effect.then); return;
    }
    case 'multi': { // Oct 15: several simple boons at once (heal, max HP, tokens); one combined result message
      const texts = [];
      effect.effects.forEach(f=>{ runShrineEffect(e, f); if(S.shrineResult) texts.push(S.shrineResult.text); });
      S.shrineResult = { title: e.name, text: texts.join(' ') };
      render(); return;
    }
    case 'inverseGaze': { // Nov 25 Easter egg: the reflection that looks back waits on the next floor
      S.inverseFloor = S.floorIdx + 1; S.inverseMet = false; teleLog('inverse_gaze', {floor:S.floorIdx+1});
      S.shrineResult = { title: e.name, text: 'You lean over the water. Your reflection blinks a moment too late, then is gone. Something below waits for you.' };
      render(); return;
    }
    case 'leave': {
      S.shrineResult = { title: e.name, text: 'You leave the offering untouched.' };
      render(); return;
    }
    case 'choice': {
      S.shrineChoice = {
        name: e.name,
        options: effect.options.map(opt=>({ label: opt.label, action: ()=>{ if(!/^(leave|inverseGaze)$/.test(opt.effect.type)) payUnionDues(); runShrineEffect(e, opt.effect); } }))
      };
      render(); return;
    }
    default: {
      const t = `Shrine effect type "${effect.type}" isn't implemented yet.`;
      logMsg('sys', t);
      S.shrineResult = { title: e.name, text: t };
      render(); return;
    }
  }
}

// Test switch (Oct 14 knockout study: a shrine room was worth less than a fight room, because fights give loot).
// true = after its boon, a shrine also offers a loot pick (2 dice of the floor's tier), like a won fight.
let SHRINE_LOOT = false;
function continueFromShrine(){
  S.shrineResult = null;
  if((SHRINE_LOOT || (S.encounter && S.encounter.loot)) && S.encounter && !S.encounter._shrineLoot){ // loot:true = this shrine also gives a loot pick (Oct 15)
    S.encounter._shrineLoot = true;
    if(S.daily) dailyReseed(`loot-${S.floorIdx}-${S.routeStep}`);
    const floor = FLOORS[S.floorIdx];
    const options = pickLootNUnused(floor.lootPool, Math.min(2 + (hasRelic('lucky_coin') ? 1 : 0), floor.lootPool.length));
    S.lootChoice = { options, lootName: floor.lootName, overkill:false, nearMiss:0, fromShrine:true, opened:true, title:S.encounter.name }; // Oct 16: no chest to open at a shrine
    render(); return; // taking the die (or keeping it in the Pocket) finishes the room
  }
  finishStep();
  render();
}

// Union Dues (Depth): a shrine's boon costs 2 Health. At a shrine with options it is paid once you pick one, so walking
// away with nothing is free, as its text says (Dec 23; it used to charge on the way in).
function payUnionDues(){
  if(!depthRank('dues')) return;
  const was = S.health; S.health = Math.max(1, S.health-2); if(S.health<was) logMsg('dmg', `Union Dues: the shrine takes ${was-S.health} Health.`, 'bad');
}
function applyShrineBoon(e){
  if(S.daily) dailyReseed(`shrine-${S.floorIdx}-${S.routeStep}`); // Dec 23: the same offers for everyone, also after closing the game at the shrine
  if(e.effect && e.effect.type!=='choice') payUnionDues();
  if(!e.effect){
    const t = `${e.name} has no coded effect yet (boon: "${e.boon}"); log-only for now.`;
    logMsg('sys', t);
    S.shrineResult = { title: e.name, text: t };
    render();
    return;
  }
  runShrineEffect(e, e.effect);
}

function chooseRelic(id){
  const e = S.encounter, name = (S.relicChoice && S.relicChoice.name) || (e&&e.name) || 'Relic';
  teleLog('relic_pick', {shrine:name, picked:id, offered:(S.relicChoice&&S.relicChoice.options)||null});
  const rc = S.relicChoice; S.relicChoice = null;
  grantRelic(id, {silent:true, via:'shrine'});
  medalNow('first_relic');
  const r = relicById(id);
  if(rc && rc.left>1){ const rest = rc.options.filter(x=>x!==id && !hasRelic(x)); if(rest.length){ S.relicChoice = { name, options: rest, left: rc.left-1 }; render(); return; } }
  if(rc && rc.patron){ logMsg('sys', `Patron's Gift: ${r.name}. ${r.desc}`, 'good'); render(); return; } // Guild Rank: picked at Base Camp
  S.shrineFx = {kind:'relic', id};
  S.shrineResult = { title: name, text: `Gained relic: ${r.name}. ${r.desc}` };
  render();
}

function chooseShrineOption(option){
  teleLog('shrine_choice', {shrine:(S.shrineChoice&&S.shrineChoice.name)||null, picked:option.label, offered:S.shrineChoice?S.shrineChoice.options.map(o=>o.label):null});
  S.shrineChoice = null;
  option.action();
}

function onEncounterDefeated(){
  const e = S.encounter;
  clearAllMinions();
  logMsg('sys', `${e.name} defeated!`);
  S.stats.encountersDefeated++;
  if(e.type==='Boss' || e.type==='Big Boss') S.stats.bossesDefeated = (S.stats.bossesDefeated||0) + 1;
  if((e.exTurns||0) >= EXHAUST_TURNS && (e.exMax||0) <= e.maxHealth * EXHAUST_SHARE) S.stats.exhaustion = (S.stats.exhaustion||0) + 1; // Method of Exhaustion
  if(e.curHealth===0 && typeof showCleverStamp==='function') setTimeout(()=> showCleverStamp('Exact!', 'e'), 60); // exactly lethal: no damage wasted
  dailyMark((e.type==='Boss' || e.type==='Big Boss') ? 'B' : /^(elite|deadly)$/.test(encounterTier(e)) ? 'E' : 'W');
  if(S.daily) dailyReseed(`loot-${S.floorIdx}-${S.routeStep}`); // the same loot offers for everyone
  bestiaryNote(e.name, 'won');
  // loot: draw dice from the floor pool, pick 1. Overkill (10+ damage beyond
  // what was needed) adds one extra option to choose from, per the manual's
  // "+1 to the Encounter Loot Reward value."
  const floor = FLOORS[S.floorIdx];
  const overkill = e.curHealth < (hasRelic('hungry_blade') ? -4 : -9);
  medalNow('first_blood'); if(overkill) medalNow('first_overkill');
  if(overkill && hasRelic('hungry_blade') && e.curHealth >= -9) fireRelic('hungry_blade','Overkill!'); // curHealth is allowed to go negative (see capUpper) so this is measurable
  if(overkill) S.stats.overkills++;
  // Overkill near-miss: a kill that fell 1-3 short of the Overkill line gets
  // told exactly how close it was, on the loot screen.
  const okThr = hasRelic('hungry_blade') ? 4 : 9;
  const overBy = Math.max(0, -e.curHealth);
  if(overBy > (S.stats.bestOverBy||0)){ S.stats.bestOverBy = Math.round(overBy); S.stats.bestOverFoe = e.name; }
  const okMiss = (!overkill && e.curHealth <= 0) ? Math.floor(okThr - overBy) + 1 : 0;
  const nearMiss = (okMiss>=1 && okMiss<=3) ? okMiss : 0;
  if(nearMiss) S.stats.nearMisses = (S.stats.nearMisses||0) + 1;
  const isBoss = e.type==='Boss' || e.type==='Big Boss';
  let drawCount = isBoss ? 3 : 2;
  if(e.forkBonus) drawCount += e.forkBonus; // Nov 4: chose the Elite door at a fork
  if(overkill && !depthRank('slim')) drawCount += 1;
  if(depthRank('slim')) drawCount = Math.max(1, drawCount - depthRank('slim')); // Burden of Choice
  if(hasRelic('lucky_coin')){ drawCount += 1; fireRelic('lucky_coin','+1 option'); }
  if(hasRelic('iron_rations')){ S.health = cap(S.health+3, S.maxHealth); logMsg('heal', relicById('iron_rations').name+': healed 3.', 'good'); fireRelic('iron_rations','+3 HP'); } // Dec 18: was 2
  // Oct 31 (Jeremy): the final boss needs no loot -- its chest opens straight onto the victory screen (openFinalChest)
  const isFinal = e.type==='Big Boss' && S.floorIdx===FLOORS.length-1;
  // Dec 18 (Jeremy, from Grangerer: a boss dropped base-tier loot right after an elite dropped deeper): a floor boss drops
  // the next floor's loot tier.
  const lootFloor = (isBoss && !isFinal && FLOORS[S.floorIdx+1] && FLOORS[S.floorIdx+1].lootPool.length) ? FLOORS[S.floorIdx+1] : floor;
  let options = isFinal ? [] : pickLootNUnused(lootFloor.lootPool, Math.min(drawCount, lootFloor.lootPool.length));
  if(e.inverse && !isFinal) options = [clone(INVERSE_DIE)].concat(options.slice(0, 1)); // Nov 25 Easter egg: its own die (plus one ordinary choice)
  // Nov 4 (Jeremy): the Elite door's extra choice comes from the next floor's better loot (on the last floor it stays Magic).
  const deeper = !isFinal && e.forkBonus && FLOORS[S.floorIdx+1] && FLOORS[S.floorIdx+1].lootPool.length;
  if(deeper){ const d = pickLootNUnused(FLOORS[S.floorIdx+1].lootPool, 1)[0]; if(d){ options = options.slice(0, Math.max(1, options.length-1)).concat([d]); } }
  S.lootChoice = { options, lootName: lootFloor.lootName, overkill, nearMiss, final: isFinal };
  teleLog('room_win', {name:e.name, type:e.type, turns:S.turnNumber+1, ms:(S._roomStartedAt!=null)?Math.max(0,teleActiveMs()-S._roomStartedAt):null, overkill, overBy:Math.max(0,Math.round(-e.curHealth)), nearMiss, offered:options.length, hp:S.health});
  if(isBoss && !isFinal && S.floorIdx >= 1 && hasFullGame()) RATE_PENDING = 'floorBoss'; // never before the unlock (Dec 20: the free part now has the Floor 2 boss)
  // Jan 2, 2027 (Jeremy: "Ask after Floor 1 boss"): free players were never asked, so the game had 1 rating. Beating the
  // Floor 1 boss asks once (at the camp that follows), free or not; it is still never on a loss or at the unlock screen.
  else if(isBoss && !isFinal && S.floorIdx === 0) RATE_PENDING = 'floor1Boss';
  if(!isFinal) teleLog('loot_offer', {tier:(options[0]&&options[0].cat)||null, overkill, offered:options.map(o=>o.name)});
  if(typeof markDiceDiscovered==='function') S.lootChoice.fresh = peekFreshDice(options);
  // A Boss/Big Boss kill or an Overkill each get a distinct sound + a big
  // callout banner, so the moment registers as it happens instead of only
  // as a status chip on the loot screen that follows.
  if(typeof hitStop==='function') hitStop(isBoss ? 180 : 120);
  if(typeof playKillImpact==='function') playKillImpact(isBoss || overkill); // the blow itself, under the impact frame (Nov 14)
  if(typeof impactFrames==='function') impactFrames(isBoss);
  if(isBoss){
    if(typeof playTone==='function') playTone('bossKill');
    if(typeof vibrate==='function') vibrate([50,40,90]);
    const lines = [{text:`${e.name} Defeated`, cls:'boss'}];
    if(overkill) lines.push({text:'Overkill!', cls:'overkill sub'});
    if(typeof showKillCallout==='function') showKillCallout(lines);
    if(typeof screenShake==='function') screenShake('big');
    if(typeof spawnParticleBurstAtPortrait==='function') spawnParticleBurstAtPortrait(['#ffd76a','#ff8a3d','#fff5d6','#d4af64']);
  } else if(overkill){
    if(typeof playTone==='function') playTone('overkill');
    if(typeof vibrate==='function') vibrate([30,30,50]);
    if(typeof showKillCallout==='function') showKillCallout([{text:'Overkill!', cls:'overkill'}]);
    if(typeof screenShake==='function') screenShake('small');
    if(typeof spawnParticleBurstAtPortrait==='function') spawnParticleBurstAtPortrait(['#ff8a3d','#ffd76a']);
  } else {
    // A plain, non-Boss, non-Overkill win previously played no sound at
    // all -- every other kill/combat moment has one, so this closes the
    // gap with a light, satisfying chime of its own (quieter/shorter than
    // Boss/Overkill, which stay the bigger moments).
    if(typeof spawnParticleBurstAtPortrait==='function') spawnParticleBurstAtPortrait(['#ffd76a','#fff5d6']);
  }
  // Victory chime (Jeremy, Oct 13; replaces the old 'encounterKill' ding): in key and on the next bar line of the music.
  { const t = encounterTier(e); if(typeof musicChime==='function') musicChime(isBoss ? 'boss' : (t==='elite'||t==='deadly') ? 'elite' : 'regular'); }
  // Let the enemy visibly die (flash, shake, fade) before the chest takes over the
  // screen -- the beat between the killing blow and the reward is the anticipation.
  // State (S.lootChoice etc.) is already set, so this only delays the redraw.
  const deathCard = (typeof document!=='undefined') ? document.querySelector('#enc-panel .enc-card-col') : null;
  if(deathCard && !(typeof PREFS!=='undefined' && PREFS.reducedMotion) && S.screen==='game'){
    const bossDeath = (e.type==='Boss' || e.type==='Big Boss');
    deathCard.classList.add('enc-death'); if(bossDeath) deathCard.classList.add('enc-death-boss');
    setTimeout(()=>{ if(S && S.lootChoice) render(); }, bossDeath ? 1000 : 700);
  } else {
    render();
  }
}

// Debug-only: instantly clears the current encounter without playing it
// out, for quickly testing later floors/rooms/loot without grinding
// through fights. Only ever wired to a button when S.klass.debug (see
// renderGame() in render.js). Deliberately doesn't set curHealth low
// enough to count as an Overkill -- this is a skip, not a combat result.
function debugWinEncounter(){
  if(!S.klass.debug || !S.encounter || S.transitioning) return;
  S.encounter.curHealth = 0;
  logMsg('sys', `[Debug] ${S.encounter.name} auto-defeated.`);
  onEncounterDefeated();
}

function openFinalChest(){
  if(!S || !S.lootChoice || !S.lootChoice.final) return;
  S.lootChoice = null;
  finishStep(); // past the last room of the last floor: the victory screen
  if(typeof render==='function') render();
}

function chooseLoot(dieOption){
  // Setting S.pendingLootDie is what draws the swap picker (a pop-up over
  // the current screen, see renderSwapModal()/render() in render.js) --
  // there's no dedicated S.screen value for it, so whatever screen was
  // showing (normally 'game') just stays put underneath.
  teleLog('loot_pick', {picked:dieOption.name, tier:dieOption.cat||null, offered:S.lootChoice?S.lootChoice.options.map(o=>o.name):null, shrine:!!(S.lootChoice&&S.lootChoice.fromShrine)});
  S.pendingLootDie = dieOption;
  S.lootChoice = null;
  render();
}

function swapInLootDie(trayIndex){
  const cell = S.tray[trayIndex];
  teleLog('loot_equip', {equipped:S.pendingLootDie.name, replaced:cell.die.name});
  S.backPocket.push(cell.die);
  cell.die = { name: S.pendingLootDie.name, faces: S.pendingLootDie.faces, cat: S.pendingLootDie.cat || 'loot' };
  cell.faceIdx = 0;
  if(firstGame()) cell.freshDie = true;
  // Single chokepoint for every way a Loot die actually gets equipped
  // (a floor drop, a Shrine trade, or a Shrine's random-replace all set
  // S.pendingLootDie and funnel through here) -- recording it here, rather
  // than at each call site, is what lets pickLootUnused()/pickLootNUnused()
  // keep a future draw from handing the player a second copy.
  S.usedLootNames.add(cell.die.name);
  recordDieAcquired(cell.die);
  S.pendingLootDie = null;
  logMsg('sys', `Equipped ${cell.die.name}.`, 'good');
  S.stats.lootCollected++;
  if(typeof maybeShareAskMidRun==='function') setTimeout(maybeShareAskMidRun, 700); // Nov 9: ask after a loot pick, over the next room's closed door (Dec 7: only once fight 2 is won)
  if(typeof playTone==='function') playTone('equip');
  if(typeof spawnParticleBurstAtEl==='function') spawnParticleBurstAtEl('.panel', ['#ffd76a','#8fd0ff','#fff5d6']);
  finishStep();
  render();
}

// "Keep in Pocket" (tester idea, Jeremy approved Oct 14): take the loot die without replacing a tray die;
// it goes straight to the Back Pocket. Same as equipping and swapping it back at camp, minus the trip.
function pocketLootDie(){
  if(!S.pendingLootDie) return;
  const d = { name: S.pendingLootDie.name, faces: S.pendingLootDie.faces, cat: S.pendingLootDie.cat || 'loot' };
  teleLog('loot_equip', {equipped:d.name, replaced:null, pocket:true});
  S.backPocket.push(d);
  S.usedLootNames.add(d.name);
  recordDieAcquired(d);
  S.pendingLootDie = null;
  logMsg('sys', `Kept ${d.name} in your Back Pocket.`, 'good');
  S.stats.lootCollected++;
  if(typeof maybeShareAskMidRun==='function') setTimeout(maybeShareAskMidRun, 700); // Nov 9
  if(typeof playTone==='function') playTone('equip');
  finishStep();
  render();
}

// Revive rule switch (Oct 14 test, off until Jeremy decides). spend: 'one' = today (each roll spends one die; a
// blank rolls again), 'all' = a save spends the whole Pocket, 'half' = a save spends half the Pocket (rounded up).
// hp: Health after a save, a number or 'half' (half your max).
let REVIVE_RULE = {spend:'all', hp:5}; // Jeremy, Oct 14: a save spends the whole Back Pocket ("brings the win rate in line with other roguelikes")
function onPlayerDefeated(){
  teleLog('player_down', {enemy:S.encounter?S.encounter.name:null, enemyHp:S.encounter?Math.round(S.encounter.curHealth):null, backPocket:S.backPocket.length,
    cause: S._downBeat===2 ? 'dot' : 'hit', lethalStart: S._lw?S._lw.start:null, lethalGo: S._lw?S._lw.go:null, maxHp:S.maxHealth});
  const reviveHp = ()=> REVIVE_RULE.hp==='half' ? Math.max(5, Math.ceil(S.maxHealth/2)) : (REVIVE_RULE.hp||5);
  if(S.backPocket.length>0 && REVIVE_RULE.spend!=='one'){
    // Test rule (Oct 14, Jeremy's idea): Pocket dice are rolled in random order; the first non-blank face saves you;
    // then the whole Pocket ('all') or half of it, rounded up, at least the dice rolled ('half') is spent.
    const n = S.backPocket.length;
    const order = S.backPocket.map((d,i)=>i).sort(()=>Math.random()-0.5);
    let rolled = 0, saved = false, saver = null;
    for(const i of order){ rolled++; const d = S.backPocket[i]; const f = d.faces[rand(d.faces.length)]; if(f.type!=='blank'){ saved = true; saver = {name:d.name, cat:d.cat, face:f}; break; } }
    const spendN = !saved ? n : REVIVE_RULE.spend==='all' ? n : Math.max(rolled, Math.ceil(n/2));
    const gone = new Set(order.slice(0, spendN));
    S.backPocket = S.backPocket.filter((d,i)=>!gone.has(i));
    teleLog('pocket_revive', {saved, spent:spendN, left:S.backPocket.length});
    if(saved){
      S.health = Math.min(S.maxHealth, reviveHp());
      logMsg('heal', `Your Back Pocket saves you! (+${S.health} health) ${spendN} spare ${spendN===1?'die is':'dice are'} spent.`, 'good');
      render();
      if(typeof pocketSaveFx==='function') pocketSaveFx(saver, S.health, spendN); // Nov 11: make the save an event
    } else {
      logMsg('sys', `Every die in your Back Pocket came up blank.`, 'bad');
      onPlayerDefeated();
    }
  } else if(S.backPocket.length>0){
    const idx = rand(S.backPocket.length);
    const d = S.backPocket.splice(idx,1)[0];
    const f = d.faces[rand(6)];
    if(f.type!=='blank'){
      S.health = Math.min(S.maxHealth, reviveHp());
      logMsg('heal', `Desperate roll from the Back Pocket saves you! (+${S.health} health)`, 'good');
      render();
      if(typeof pocketSaveFx==='function') pocketSaveFx({name:d.name, cat:d.cat, face:f}, S.health, 1);
    } else {
      logMsg('sys', `A die from the Back Pocket comes up blank and is lost.`, 'bad');
      onPlayerDefeated();
    }
  } else {
    if(S.encounter && S.encounter.type!=='Shrine'){ bestiaryNote(S.encounter.name, 'lost'); S.stats.killedBy = S.encounter.name;
      S.stats.killedByInfo = {name:S.encounter.name, type:S.encounter.type, hp:Math.max(0, S.encounter.curHealth||0), max:S.encounter.maxHealth||0}; }
    S.carryoverOptions = highestTierTrayGroups();
    S.carryoverChosenName = null;
    S.screen='gameover';
    render();
  }
}

/* =========================================================================
   CAMP
   ========================================================================= */
const ROMAN = {1:'I', 2:'II', 3:'III'};

function upgradeAvailability(cat, level){
  const trayCount = S.tray.filter(c=>c.die.cat===cat && c.die.level===level).length;
  const bpCount = S.backPocket.filter(d=>d.cat===cat && d.level===level).length;
  return trayCount + bpCount;
}

// True only if there are 3 matching dice AND enough OTHER spare Back Pocket
// dice to backfill every Tray slot the upgrade would empty (every consumed
// Tray slot beyond the first, which the new upgraded die itself fills).
// Test switch (Oct 14): how many matching dice a combine takes (3 today; 2 is being studied).
let UPGRADE_COST = 3;
function canUpgrade(cat, level){
  const bpMatches = S.backPocket.filter(d=>d.cat===cat && d.level===level).length;
  const trayMatches = S.tray.filter(c=>c.die.cat===cat && c.die.level===level).length;
  if(bpMatches + trayMatches < UPGRADE_COST) return false;
  const bpUsedInRecipe = Math.min(bpMatches, UPGRADE_COST);
  const trayUsed = UPGRADE_COST - bpUsedInRecipe;
  const fillersNeeded = Math.max(0, trayUsed - 1);
  const availableFillers = S.backPocket.length - bpUsedInRecipe;
  return availableFillers >= fillersNeeded;
}

// Combines 3 matching Basic dice (Back Pocket first, then Tray) into 1 die
// of the next level up, per the manual's "1 Attack Die and 1 Maneuver Die"
// per-Camp upgrade limit (tracked in S.campUpgrades). Refuses outright if
// there aren't enough spare Back Pocket dice to fully backfill the Tray
// slots it would empty, rather than padding the gap with fresh dice.
function campUpgrade(cat, level){
  if(S.campUpgrades[cat]) return;
  if(!isBaseCamp() && !dedicated() && (S.campFireOut || S.campChoice==='rest')) return; // the fire went to Rest (or is out); Dedication trains anyway
  if(!canUpgrade(cat, level)){
    logMsg('sys', `Not enough spare dice to fully back that upgrade, so nothing changed.`, 'bad');
    render();
    return;
  }

  const bpMatches = [];
  S.backPocket.forEach((d,i)=>{ if(d.cat===cat && d.level===level) bpMatches.push(i); });
  const trayMatches = [];
  S.tray.forEach((c,i)=>{ if(c.die.cat===cat && c.die.level===level) trayMatches.push(i); });

  let need = UPGRADE_COST;
  const consumedBP = [];
  for(const i of bpMatches){ if(need<=0) break; consumedBP.push(i); need--; }
  const consumedTray = [];
  for(const i of trayMatches){ if(need<=0) break; consumedTray.push(i); need--; }

  consumedBP.sort((a,b)=>b-a).forEach(i=> S.backPocket.splice(i,1));

  const newDie = clone(basic(cat, level+1));
  // Dec 6 (Nick): the upgraded die always lands in the Tray. When every copy came from the Back Pocket, it takes the
  // place of the weakest Tray die of its kind (that die goes to the Pocket); only a Tray with none of its kind keeps it
  // in the Pocket. A Tray slot freed by a consumed copy is refilled from the Pocket with a die of the same kind first.
  const pocketPick = ()=>{ let best = -1;
    S.backPocket.forEach((d,i)=>{ if(d.cat===cat && (best<0 || (d.level||1) > (S.backPocket[best].level||1))) best = i; });
    return best >= 0 ? S.backPocket.splice(best,1)[0] : S.backPocket.pop(); };
  let landIdx = -1;
  if(consumedTray.length===0){
    S.tray.forEach((c,i)=>{ const d = c && c.die; if(d && d.cat===cat && (d.level||1) <= level && (landIdx<0 || (d.level||1) < (S.tray[landIdx].die.level||1))) landIdx = i; });
    if(landIdx >= 0){ S.backPocket.push(S.tray[landIdx].die); S.tray[landIdx].die = newDie; S.tray[landIdx].faceIdx = 0; }
    else S.backPocket.push(newDie);
  } else {
    landIdx = consumedTray[0];
    S.tray[landIdx].die = newDie;
    S.tray[landIdx].faceIdx = 0;
    for(let k=1;k<consumedTray.length;k++){
      const slot = consumedTray[k];
      S.tray[slot].die = pocketPick(); // canUpgrade() already guaranteed enough spares exist
      S.tray[slot].faceIdx = 0;
    }
  }
  S.campUpgrades[cat] = true;
  if(dedicated()) teleLog('camp_train_free', {cat, level}); else campFireUsedBy('train');
  if(typeof META!=='undefined' && META && META.lifetime){ META.lifetime.trainings = (META.lifetime.trainings||0) + 1; try{ saveMeta(); }catch(e){} } // the Knuckleduster unlock
  S.organizeSelection = null; // the Bag/Tray just changed shape; any held selection is now stale
  S._fuseFx = { name:newDie.name, type: landIdx>=0 ? 'tray' : 'bp', idx: landIdx>=0 ? landIdx : S.backPocket.length-1 };
  const label = cat.charAt(0).toUpperCase()+cat.slice(1);
  logMsg('sys', `Upgraded 3 ${label} Die ${ROMAN[level]} into one ${newDie.name}.`, 'good');
  render();
}

// Organize Dice: click one die in the Tray and one in the Back Pocket (in
// either order) to swap them. Clicking two of the same list just changes
// which one is selected.
function selectOrganize(type, idx){
  // A selection can outlive the list it pointed into (e.g. an upgrade
  // consumed Bag dice after one was selected, so its index now runs past
  // the end). Drop stale selections and ignore taps on nothing, rather
  // than swapping a die with `undefined` and corrupting the Tray/Bag.
  const listFor = t => t==='tray' ? S.tray : S.backPocket;
  if(S.organizeSelection && !listFor(S.organizeSelection.type)[S.organizeSelection.idx]) S.organizeSelection = null;
  if(!listFor(type)[idx]){ render(); return; }
  if(!S.organizeSelection){ S.organizeSelection = {type, idx}; render(); return; }
  const sel = S.organizeSelection;
  if(sel.type===type){
    // Tapping the already-selected die (any copy in its stack) backs out of organizing.
    const dieOf = i => { const it = listFor(type)[i]; return it && (type==='tray' ? it.die : it); };
    const a = dieOf(idx), c = dieOf(sel.idx);
    const same = idx===sel.idx || !!(a && c && a.name===c.name);
    S.organizeSelection = same ? null : {type, idx}; render(); return;
  }
  const trayIndex = type==='tray' ? idx : sel.idx;
  const bpIdx = type==='bp' ? idx : sel.idx;
  const trayCell = S.tray[trayIndex];
  const bpDie = S.backPocket[bpIdx];
  if(!trayCell || !trayCell.die || !bpDie){ S.organizeSelection = null; render(); return; }
  // Swapping two identical dice changes nothing -- say so and keep the selection instead of looking like it canceled.
  if(trayCell.die.name===bpDie.name){ if(typeof showToast==='function') showToast('Those two dice are identical. Pick a different one.', null); render(); return; }
  S.backPocket[bpIdx] = trayCell.die;
  trayCell.die = bpDie;
  trayCell.faceIdx = 0;
  logMsg('sys', `Swapped ${bpDie.name} into your Tray for ${S.backPocket[bpIdx].name}.`, true);
  S.organizeSelection = null;
  render();
}


function isBaseCamp(){ return S.floorIdx===0 && S.routeStep===0; }
// Campfire choice (Oct 14, Jeremy: camp had the least agency; "the upgrading should be the fusing"): each Camp
// after Base Camp offers ONE of Rest (heal) or Train (combine 3 matching Basic dice into 1 of the next level, up to
// one Attack and one Maneuver as before). The first combine uses the fire, so no Rest after it, and no combining
// after a Rest. Organize stays free. Base Camp has no fire: combining there is free.
function campFireUsedBy(kind){ // marks the fire used; returns false if the other choice already took it
  if(isBaseCamp()) return true;
  if(S.campFireOut) return false;
  if(S.campChoice && S.campChoice!==kind) return false;
  if(!S.campChoice) teleLog('camp_choice', {choice:kind, hp:S.health, maxHp:S.maxHealth});
  S.campChoice = kind; S.campRested = true;
  return true;
}
// Expected Rest heal (shown on the Rest button so the choice is informed): half the non-blank faces, on average.
function restHealEstimate(){
  let nb = 0; S.tray.forEach(c=>{ const f = c.die.faces; nb += f.filter(x=>x.type!=='blank').length / f.length; });
  let heal = Math.ceil(nb/2) + (hasRelic('kettle') ? 4 : 0);
  if(depthRank('rest')) heal = depthRank('rest')>=2 ? 0 : Math.round(heal/2);
  return Math.min(heal, S.maxHealth - S.health);
}
function campRest(){
  if(S.campRested || isBaseCamp() || S.campFireOut) return;
  if(typeof UIFX!=='undefined') UIFX.flareAt = performance.now();
  scrambleTray();
  let count=0;
  S.tray.forEach(c=>{ if(currentFace(c).type!=='blank') count++; });
  let heal = Math.ceil(count/2) + (hasRelic('kettle') ? 4 : 0);
  if(depthRank('rest')) heal = depthRank('rest')>=2 ? 0 : Math.round(heal/2); // Rationing Rations: half, then nothing
  if(hasRelic('kettle')) fireRelic('kettle','+4 HP');
  const hpFrom = S.health;
  S.health = cap(S.health+heal, S.maxHealth);
  if(typeof UIFX!=='undefined' && S.health>hpFrom) UIFX.campHeal = {from:hpFrom, to:S.health, at:performance.now(), dur:900+Math.min(heal,10)*120};
  campFireUsedBy('rest'); S.campHealed = S.health - hpFrom;
  logMsg('heal', `Rested: +${S.campHealed} Health`, 'good');
  if(heal>0 && typeof playTone==='function') playTone('restChord');
  render();
}
function campLeave(){
  finishStep();
  render();
}

// ---- Progress backup (Oct 21, release prep): saves live only on this device, so Settings -> Back Up Progress gives the
// player a code holding every dungeonScramble* key (unlocks, dice copies, Codex, records, depth bests, settings and any
// saved run) to paste back on a new phone or after reinstalling. Play-data logs, the upload queue, the device id and the
// sharing choice stay per device and are not included.
const BACKUP_SKIP = ['dungeonScrambleTelemetry_v1', 'dungeonScrambleUploadQueue_v1', 'dungeonScrambleUploaded_v1',
  'dungeonScrambleTelePlayer_v1', 'dungeonScrambleShareData_v1', 'dungeonScrambleUploadConfirm_v2',
  'dungeonScrambleFullGame_v1']; // Dec 23: the purchase belongs to the store account (Restore Purchase), so a code neither gives it away nor takes it off
function exportProgressCode(){
  const keys = {};
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(k && k.indexOf('dungeonScramble') === 0 && !BACKUP_SKIP.includes(k)) keys[k] = localStorage.getItem(k);
  }
  const json = JSON.stringify({ app:'dungeon-scramble', v:1, game:GAME_VERSION, at:Date.now(), keys });
  return 'DS1-' + btoa(unescape(encodeURIComponent(json)));
}
// Returns the number of entries restored; throws a player-readable message when the code isn't a backup.
function importProgressCode(code){
  let o;
  try{ o = JSON.parse(decodeURIComponent(escape(atob(String(code||'').trim().replace(/^DS1-/, '').replace(/\s+/g, ''))))); }
  catch(e){ throw new Error("That isn't a Dungeon Scramble backup code."); }
  if(!o || o.app!=='dungeon-scramble' || !o.keys || typeof o.keys!=='object') throw new Error("That isn't a Dungeon Scramble backup code.");
  const ks = Object.keys(o.keys).filter(k=>k.indexOf('dungeonScramble')===0 && !BACKUP_SKIP.includes(k) && typeof o.keys[k]==='string');
  if(!ks.length) throw new Error('That backup is empty.');
  for(let i = localStorage.length - 1; i >= 0; i--){
    const k = localStorage.key(i);
    if(k && k.indexOf('dungeonScramble') === 0 && !BACKUP_SKIP.includes(k)) localStorage.removeItem(k);
  }
  ks.forEach(k=>localStorage.setItem(k, o.keys[k]));
  return ks.length;
}

