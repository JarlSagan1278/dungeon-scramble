// Turn replay (Dec 19): rebuild each logged human turn (tray faces, foe, health, relics) and ask the study bot
// what it would have played on the same tray. Compares the human path with the bot's best path.
// usage: DS_HTML=<game.html> node replay_turns.js <dir of run record .json> [skill=1500] [deepSkill=15000]
// The run records come from the play data sheet (column Q). Not logged, so set to zero: the foe's Shield, D.O.T.,
// H.O.T., quests already done, boss phase, Boost tokens. Turns whose path touches a Minion are skipped.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const fs = require('fs'), path = require('path');
const dir = process.argv[2]; const skill = +(process.argv[3]||1500), deep = +(process.argv[4]||15000);
if(!dir){ console.error('usage: node replay_turns.js <dir> [skill] [deepSkill]'); process.exit(1); }

// ---- turn contexts from the run records ----
const turns = [];
for(const fn of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const d = JSON.parse(fs.readFileSync(path.join(dir, fn), 'utf8')); const r = d.rec; const ev = r.events||[];
  let relics = [], depthMods = {}, room = null, maxHp = 20;
  const list = [];
  for(const e of ev){
    if(e.e==='run_start') depthMods = e.depthMods||{};
    if(e.e==='relic_gain' && !relics.includes(e.relic)) relics.push(e.relic);
    if(e.e==='room_start'){ room = e; if(e.maxHp) maxHp = e.maxHp; }
    if(e.e==='turn' && e.tray && room && room.name===e.enemy){
      list.push({player:d.player, runId:r.runId, version:r.version, origin:r.origin, klass:r.klass, depthMods, f:e.f, s:e.s, type:room.type,
        enemy:e.enemy, enemyHp:e.enemyHp, enemyMax:room.enemyHp, hp:e.hp, maxHp, block:e.block||0, n:e.n, tray:e.tray.split(' '), path:e.path, relics:relics.slice()});
    }
  }
  // the foe's health at the next turn of the same room = what this turn really did (D.O.T. ticks and foe heals blur it)
  for(let i=0;i<list.length;i++){ const a=list[i], b=list[i+1]; a.actual = (b && b.f===a.f && b.s===a.s && b.enemy===a.enemy) ? a.enemyHp-b.enemyHp : null; a.lastTurnOfRoom = !(b && b.f===a.f && b.s===a.s); }
  turns.push(...list);
}
console.error('turns', turns.length, 'runs', new Set(turns.map(t=>t.runId)).size);

(async()=>{
const b = await chromium.launch(); const page = await b.newPage();
page.on('pageerror', e=>console.error('PAGEERR', e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, r=>r.abort());
await page.goto('file://' + path.resolve(__dirname, process.env.DS_HTML || '../../dist/dungeon_scramble.html'));
const out = await page.evaluate(({turns, skill, deep})=>{
  const noop=()=>{};
  ['render','showToast','playTone','playDiceRollSound','teleLog','logMsg','maybeAutosave','saveGame','autosave','musicUpdate'].forEach(n=>{ try{ window[n]=noop; }catch(e){} });
  try{ PREFS.reducedMotion=true; }catch(e){}
  const cfg = {playerLike:true}; // questBonus copied from study_maneuver.js
  function questBonus(ef){
    const e=S.encounter; if(!e||!e.quests) return 0;
    let room = (e.questHealth!=null?e.questHealth:1e9) - (e.questDamageDealt||0), bonus=0;
    e.quests.forEach((q,i)=>{
      if(e.questsDone[i] || room<=0) return;
      const {rewardText, cond} = parseQuestSpec(q); if(!rewardText) return;
      const low=rewardText.toLowerCase();
      if(!cfg.playerLike && (low.includes('dot')||low.includes('hot')||low.includes('nullify'))) return;
      const amt0=parseFloat((rewardText.match(/(\d+(\.\d+)?)/)||[0,0])[1]);
      // playerLike: non-damage rewards get a damage-equivalent value
      const amt = !cfg.playerLike ? amt0 : low.includes('dot') ? amt0*1.2 : low.includes('hot') ? amt0*0.8*((S.maxHealth-S.health)>4?1:0.4) : low.includes('nullify') ? 2.5*(amt0||1) : low.includes('freeze') ? 4*(amt0||1) : amt0;
      const flatReward = !cfg.playerLike || !/dot|hot|nullify|freeze/.test(low);
      let m, done=false;
      if((m=cond.match(/(\d+)\+?\s*damage in a single (round|turn)/))) done = ef.totalDamage>=+m[1];
      else if((m=cond.match(/any (\d+)(?:\s*or fewer)? actions/))) done = cond.includes('or fewer') ? (ef.totalActions>0&&ef.totalActions<=+m[1]) : ef.totalActions>=+m[1];
      else if((m=cond.match(/(\d+)\s*blanks/))) done = ef.blankCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*maneuvers/))) done = ef.maneuverCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*dodge/))) done = ef.dodgeCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*leap/))) done = ef.leapCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*pivot/))) done = ef.pivotCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*heal/))) done = ef.healCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*block/))) done = ef.blockCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*boost/))) done = ef.boostCount>=+m[1];
      else if((m=cond.match(/(\d+)\s*support/))) done = ef.supportCount>=+m[1];
      else if((m=cond.match(/^route (.+)$/))) done = typeof routeGoalMet==='function' && routeGoalMet(m[1].trim(), {pathIdx:ef.pathIdx||[], pathTypes:ef.pathTypes||[]}); // Nov 8 route goals
      if(done){ const a=flatReward?Math.min(amt,room):amt; bonus+=a; if(flatReward) room-=a; }
    });
    return bonus;
  }
  // ---- the study bot's scoring (study_maneuver.js defaults: questAware, intentAware, playerLike) ----
  function pathValue(path){
    if((S.fetchArmed || (S.klass && S.klass.pet)) && path.length && typeof petFetchSteps==='function') path = path.concat(petFetchSteps(path));
    const ef = computePathEffects(path); const e = S.encounter;
    const missing = S.maxHealth - S.health, need = e.curHealth + (e.curShield||0);
    let dmg = ef.totalDamage + questBonus(ef); const overshoot = Math.max(0, dmg-need);
    let blockV = (ef.blockGain||0)*0.45;
    if(typeof enemyNextTurnPreview==='function' && dmg<need){ const inc = Math.max(0, enemyNextTurnPreview(e).dmg - (S.playerBlock||0)); blockV = Math.min(ef.blockGain||0, inc)*1.0 + Math.max(0,(ef.blockGain||0)-inc)*0.1; }
    const okBonus = overshoot >= (hasRelic('hungry_blade') ? 5 : 10) ? 4 : 0;
    let v = dmg - 0.3*overshoot + okBonus + (ef.dotToEncounter||0)*1.2 + Math.min(ef.healGain||0, missing)*0.9*(missing>3?1:0.5) + blockV + (ef.hotToPlayer||0)*0.8;
    if(dmg>=need) v += 6;
    return v;
  }
  function bestPath(budget){
    let best=[], bestV=-1e9, nodes=0;
    const dfs=()=>{ if(nodes>=budget) return; nodes++;
      if(S.path.length){ const v=pathValue(S.path.slice()); if(v>bestV){ bestV=v; best=S.path.slice(); } }
      const legal=[]; for(let i=0;i<16;i++) if(canSelect(i)) legal.push(i);
      for(let i=legal.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [legal[i],legal[j]]=[legal[j],legal[i]]; }
      for(const i of legal){ if(nodes>=budget) return; S.path.push(i); dfs(); S.path.pop(); } };
    S.path=[]; dfs(); S.path=[]; return best;
  }
  // ---- rebuild a turn ----
  const CAT = {A:'attack', V:'maneuver', O:'origin', L:'alloy', G:'gilded', X:'magic'};
  const FT = {h:'hit', c:'combo', '+':'heal', b:'block', s:'shield', B:'boost', l:'leap', d:'dodge', p:'pivot', n:'nullify', z:'freeze', w:'swap', r:'reroll', t:'dot', o:'hot', e:'leech', f:'fumble', _:'blank'};
  const allCards = () => [].concat(...FLOORS.map(f=>[].concat(f.enemies||[], f.traps||[], f.bosses||[])), BIG_BOSSES);
  let runKey = null; const miss = {};
  function setup(t){
    if(runKey!==t.runId){
      const o = (ORIGINS.find(x=>x.name===t.origin)||{}).id || t.origin.toLowerCase();
      const k = (CLASSES.find(x=>x.name===t.klass)||{}).id || t.klass.toLowerCase();
      newGame(o, k, null, '', t.depthMods); runKey = t.runId;
    }
    S.floorIdx = t.f-1; S.relics = t.relics.slice();
    const card = (FLOORS[S.floorIdx] && [].concat(FLOORS[S.floorIdx].enemies||[], FLOORS[S.floorIdx].traps||[], FLOORS[S.floorIdx].bosses||[]).find(c=>c.name===t.enemy)) || allCards().find(c=>c.name===t.enemy);
    if(!card){ miss[t.enemy]=(miss[t.enemy]||0)+1; return false; }
    const e = clone(card); e.health = t.enemyMax||t.enemyHp; if(e.maxHealth!==undefined) e.maxHealth = e.health;
    e.curHealth = t.enemyHp; e.curDOT=0; e.curHOT=0; e.curShield=0; e.turn=t.n; e.questsDone=(e.quests||[]).map(()=>false); e.minionsSpawned=0;
    initEnemyTurnState(e); if(e.turnsActed!==undefined) e.turnsActed = t.n;
    S.encounter = e; S.health = t.hp; S.maxHealth = t.maxHp; S.playerBlock = t.block; S.turnNumber = t.n;
    S.playerDOT=0; S.playerHOT=0; S.classAbilityUsed=true; S.trayAct=null; S.fetchArmed=false; S.pendingFreeBoost=0; S.swapLog=[]; S.path=[];
    S.tray = t.tray.map(tok=>{
      if(tok==='M') return {die:{name:'?',cat:'attack',faces:[{type:'blank'}]}, faceIdx:0, minion:true, coveredDie:{name:'?',cat:'attack',faces:[{type:'blank'}]}};
      const [c, f] = tok.split(':'); const m = f.match(/^(.)(\d*)$/); const face = {type:FT[m[1]]||m[1]}; if(m[2]) face.value = +m[2];
      return {die:{name:c+'-die', cat:CAT[c]||'attack', faces:[face]}, faceIdx:0, minion:false, coveredDie:null};
    });
    return true;
  }
  const faceAt = i => currentFace(S.tray[i])||{};
  const describe = p => { const ef = computePathEffects(p); const fs = p.map(faceAt);
    return {len:p.length, dmg:Math.round(ef.totalDamage), q:Math.round(questBonus(ef)), blk:Math.round(ef.blockGain||0), heal:Math.round((ef.healGain||0)+(ef.hotToPlayer||0)), dot:Math.round(ef.dotToEncounter||0),
      man:fs.filter(f=>MANEUVER_TYPES.includes(f.type)).length, boost:fs.filter(f=>f.type==='boost').length, v:+pathValue(p).toFixed(2)}; };
  const res = [];
  for(const t of turns){
    if(!setup(t)) continue;
    if(t.path.some(i=>S.tray[i] && S.tray[i].minion)){ res.push({skip:'minion'}); continue; }
    // is the logged path legal on the rebuilt tray? (checks the rebuild)
    S.path=[]; let legal = true; for(const i of t.path){ if(!canSelect(i)){ legal=false; break; } S.path.push(i); } S.path=[];
    if(!legal){ res.push({skip:'illegal', id:t.runId, n:t.n, tray:t.tray.join(' '), path:t.path}); continue; }
    const need = S.encounter.curHealth + (S.encounter.curShield||0);
    const h = describe(t.path), bp = bestPath(skill), bd = describe(bp), dp = bestPath(deep), dd = describe(dp);
    const inc = (typeof enemyNextTurnPreview==='function') ? enemyNextTurnPreview(S.encounter).dmg : 0;
    res.push({player:t.player, runId:t.runId, f:t.f, type:t.type, n:t.n, need, hp:t.hp, maxHp:t.maxHp, inc, actual:t.actual, last:t.lastTurnOfRoom, h, b:bd, d:dd,
      same: bp.join()===t.path.join(), sameSet: [...bp].sort().join()===[...t.path].sort().join(), hPath:t.path, bPath:bp, tray:t.tray.join(' ')});
  }
  return {res, miss};
}, {turns, skill, deep});
await b.close();
const R = out.res.filter(r=>!r.skip), skipped = out.res.filter(r=>r.skip);
fs.writeFileSync(path.join(__dirname, 'out_replay.json'), JSON.stringify(out));
const m = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0, pct = (a,n) => (100*a/Math.max(1,n)).toFixed(0)+'%';
const summary = (rows, label) => {
  const n = rows.length; if(!n) return;
  const kp = rows.filter(r=>r.d.dmg + r.d.q >= r.need), hk = kp.filter(r=>r.h.dmg + r.h.q >= r.need), bk = kp.filter(r=>r.b.dmg + r.b.q >= r.need);
  const act = rows.filter(r=>r.actual!=null && r.actual>=0);
  console.log(`\n== ${label} (${n} turns)`);
  console.log(`path length    human ${m(rows.map(r=>r.h.len)).toFixed(1)}  bot ${m(rows.map(r=>r.b.len)).toFixed(1)}  deep bot ${m(rows.map(r=>r.d.len)).toFixed(1)}`);
  console.log(`damage         human ${m(rows.map(r=>r.h.dmg)).toFixed(1)}  bot ${m(rows.map(r=>r.b.dmg)).toFixed(1)}  deep ${m(rows.map(r=>r.d.dmg)).toFixed(1)}`);
  console.log(`block          human ${m(rows.map(r=>r.h.blk)).toFixed(1)}  bot ${m(rows.map(r=>r.b.blk)).toFixed(1)}  deep ${m(rows.map(r=>r.d.blk)).toFixed(1)}`);
  console.log(`heal           human ${m(rows.map(r=>r.h.heal)).toFixed(1)}  bot ${m(rows.map(r=>r.b.heal)).toFixed(1)}  deep ${m(rows.map(r=>r.d.heal)).toFixed(1)}`);
  console.log(`maneuvers      human ${m(rows.map(r=>r.h.man)).toFixed(2)}  bot ${m(rows.map(r=>r.b.man)).toFixed(2)}   boosts human ${m(rows.map(r=>r.h.boost)).toFixed(2)}  bot ${m(rows.map(r=>r.b.boost)).toFixed(2)}`);
  console.log(`bot value      human path ${m(rows.map(r=>r.h.v)).toFixed(1)}  bot ${m(rows.map(r=>r.b.v)).toFixed(1)}  deep ${m(rows.map(r=>r.d.v)).toFixed(1)}   human >= bot: ${pct(rows.filter(r=>r.h.v>=r.b.v-0.01).length,n)}`);
  console.log(`same path ${pct(rows.filter(r=>r.same).length,n)}  same dice ${pct(rows.filter(r=>r.sameSet).length,n)}`);
  console.log(`kill possible ${kp.length}: human path kills on paper ${pct(hk.length,kp.length)}, foe really died that turn ${pct(kp.filter(r=>r.last).length,kp.length)}, bot ${pct(bk.length,kp.length)}`);
  { const nk = rows.filter(r=>!(r.d.dmg + r.d.q >= r.need)); console.log(`no kill possible ${nk.length}: block human ${m(nk.map(r=>r.h.blk)).toFixed(1)} bot ${m(nk.map(r=>r.b.blk)).toFixed(1)}, damage human ${m(nk.map(r=>r.h.dmg)).toFixed(1)} bot ${m(nk.map(r=>r.b.dmg)).toFixed(1)}, D.O.T. human ${m(nk.map(r=>r.h.dot)).toFixed(1)} bot ${m(nk.map(r=>r.b.dot)).toFixed(1)}`); }
  if(act.length) console.log(`rebuild check: logged damage vs next turn's foe health drop, mean |diff| ${m(act.map(r=>Math.abs(r.actual-r.h.dmg))).toFixed(1)} over ${act.length} turns (exact on ${pct(act.filter(r=>r.actual===r.h.dmg).length, act.length)})`);
};
console.log('skipped', JSON.stringify(skipped.reduce((a,r)=>(a[r.skip]=(a[r.skip]||0)+1,a),{})), 'unknown foes', JSON.stringify(out.miss));
summary(R, 'all');
const players = [...new Set(R.map(r=>r.player))]; players.forEach(p=>summary(R.filter(r=>r.player===p), 'player '+p.slice(0,6)));
[1,2,3].forEach(f=>summary(R.filter(r=>r.f===f), 'floor '+f));
summary(R.filter(r=>/Boss/.test(r.type)), 'bosses');
})();
