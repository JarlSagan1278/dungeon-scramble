// Dec 19 boss rule-breaker study (Jeremy: "simulate all six"). Study-only patch, eval'd by study_maneuver.js
// (cfg.patchJs); the game is untouched. window.__BR = list of rules to switch on (all six by default):
//   golem  Rogue Golemancer, Load-Bearing: half path damage while any Minion stands; each Minion you clear deals 2 to it.
//   graft  Grosteque Grafter, Grafted Limbs: breaking 2/3 and 1/3 of its health removes Harvest, then Grafted Plate.
//   necro  The Necrorancher, Herd Mentality: each Minion you clear deals 1 to it.
//   brittle Ceramic Golem, Brittle: the player turn after Shatterpour drops its Shield, path damage is doubled.
//   blink  Toadtaur Wizard, Blink: dice before the path's first Maneuver (Leap/Dodge/Pivot) deal half.
//   rot    Myceleus, Rot Clock: each turn the next edge die (clockwise) rots blank; at most 4 at a time, oldest regrows.
// Round 2 (window.__BRV=2): Grafter's broken specials become a do-nothing 'Limp' (removing them made Pruning come every
// turn); Blink is x0.75 before the first Maneuver and x1.25 after (like Odd Permutation); Rot Clock keeps at most 2 dice.
// Round 3 (window.__BRV=3, round 2 rules plus): Myceleus Spore Bloom (heals 1 per Minion on your tray each turn) instead of
// Rot Clock; Heating Elemental Exothermic (D.O.T. and its H.O.T. tick double); Bellicose Biomancer Mutation (x1.5 from one
// face type, Hit -> Combo -> D.O.T., changing each turn).
(function(){
  window.__brFx = window.__studyExtra = {};
  const V3 = window.__BRV===3; const ON = new Set(window.__BR || ['golem','graft','necro','brittle','blink','rot','bloom','exo','mut']);
  const RULE = { 'Rogue Golemancer':'golem', 'Grosteque Grafter':'graft', 'The Necrorancher':'necro', 'Ceramic Golem':'brittle',
    'Toadtaur Wizard, Assistant to the Co-consul':'blink', 'Myceleus, Co-consul of Rot':(V3?'bloom':'rot') };
  if(V3){ RULE['Heating Elemental']='exo'; RULE['Bellicose Biomancer']='mut'; }
  const MUT = ['hit','combo','dot'];
  const rule = () => { const e = S && S.encounter; const r = e && RULE[e.name]; return r && ON.has(r) ? r : null; };
  const MAN = /^(leap|dodge|pivot)$/;
  const half = x => Math.ceil((x||0)/2); const V2 = window.__BRV>=2;
  const minionsNow = () => S.tray.filter(c=>c.minion).length;
  // ---- per-step damage (planning and resolution both use computePathSteps) ----
  const origSteps = computePathSteps;
  window.computePathSteps = function(path){
    const out = origSteps(path); const r = rule(); if(!r) return out;
    if(r==='golem' || r==='necro'){
      let m = minionsNow();
      out.forEach(st=>{
        if(r==='golem' && m>0 && st.dmg>0) st.dmg = half(st.dmg);
        const cl = Math.min(m, st.dmg||0) + (st.leapClearIdx!=null && m>0 ? 1 : 0); m -= Math.min(m, cl);
        st.ruleBonus = cl * (r==='golem' ? 2 : 1); // planning estimate; resolution counts real clears
      });
    }
    if(r==='mut'){ const w = MUT[(S.encounter._mutN||0) % 3];
      out.forEach(st=>{ if(w==='dot'){ if(st.type==='dot' && st.dotToEncounter>0) st.dotToEncounter = Math.round(st.dotToEncounter*1.5); }
        else if(st.type===w && st.dmg>0) st.dmg = Math.round(st.dmg*1.5); }); }
    if(r==='brittle' && S.encounter._brittle) out.forEach(st=>{ if(st.dmg>0) st.dmg *= 2; });
    if(r==='blink'){
      const types = path.map(i=>pathFaceForIdx(i).type); const first = types.findIndex(t=>MAN.test(t));
      if(V2){ out.forEach((st,k)=>{ const m = (first>=0 && k>first) ? 1.25 : 0.75; if(st.dmg>0) st.dmg *= m; if(st.dotToEncounter>0) st.dotToEncounter *= m; });
        ['dmg','dotToEncounter'].forEach(f=>{ const tot = Math.round(out.reduce((a,x)=>a+(x[f]||0),0)); out.forEach(x=>{ if(x[f]) x[f]=Math.floor(x[f]); }); let left = tot - out.reduce((a,x)=>a+(x[f]||0),0); for(const x of out){ if(left<=0) break; if(x[f]>0){ x[f]++; left--; } } }); }
      else out.forEach((st,k)=>{ if(first<0 || k<first){ if(st.dmg>0) st.dmg = half(st.dmg); if(st.dotToEncounter>0) st.dotToEncounter = half(st.dotToEncounter); } });
    }
    return out;
  };
  const origEff = computePathEffects;
  window.computePathEffects = function(path){
    const ef = origEff(path); const r = rule(); if(!r) return ef;
    const st = window.computePathSteps(path);
    ef.totalDamage = st.reduce((a,x)=>a+(x.dmg||0)+(x.ruleBonus||0),0);
    ef.dotToEncounter = st.reduce((a,x)=>a+(x.dotToEncounter||0),0);
    return ef;
  };
  const origApply = applyPathStep;
  window.applyPathStep = function(step){
    const r = rule(); const e = S.encounter; const m0 = (r==='golem'||r==='necro') ? minionsNow() : 0;
    origApply(step);
    if(r==='golem' || r==='necro'){
      const cl = Math.max(0, m0 - minionsNow()); const bonus = cl * (r==='golem' ? 2 : 1);
      if(bonus>0 && e.curHealth>0){ e.curHealth = Math.max(0, e.curHealth - absorbWithShield(e, bonus)); S.stats.damageDealt += bonus; window.__brFx[r]=(window.__brFx[r]||0)+bonus; }
    }
    if(r==='graft') graftCheck(e);
    if(r==='exo'){ e._preDot = e.curDOT||0; e._preHot = e.curHOT||0; }
  };
  function graftCheck(e){
    if(!e.kit || e.curHealth<=0) return; const broke = e.curHealth <= e.maxHealth/3 ? 2 : e.curHealth <= e.maxHealth*2/3 ? 1 : 0;
    while((e._limbs||0) < broke){ e._limbs = (e._limbs||0) + 1; const drop = e._limbs===1 ? 'Harvest' : 'Grafted Plate';
      if(V2){ e.kit.specials = e.kit.specials.map(s=>s.name===drop ? {name:'Limp', acts:[]} : s); }
      else { const nextName = bossNextSpecial(e).name; e.kit.specials = e.kit.specials.filter(s=>s.name!==drop);
      const ni = e.kit.specials.findIndex(s=>s.name===nextName); e.specialIdx = ni>=0 ? ni : 0; } // keep the telegraphed move unless it was cut
      window.__brFx.graft=(window.__brFx.graft||0)+1; }
  }
  // ---- boss turns: Brittle lasts one player turn; Grafter checks after D.O.T. ticks ----
  const origBoss = bossTakeTurn;
  window.bossTakeTurn = function(e, frozen){
    if(rule()==='graft') graftCheck(e);
    if(rule()==='brittle') e._brittle = false;
    if(rule()==='exo'){ // the turn's ticks already landed once: land them again
      if(e._preDot>0){ e.curHealth = Math.max(0, e.curHealth - e._preDot); S.stats.damageDealt += e._preDot; window.__brFx.exoDot=(window.__brFx.exoDot||0)+e._preDot; }
      if(e._preHot>0 && e.curHealth>0){ e.curHealth = Math.min(e.maxHealth, e.curHealth + e._preHot); window.__brFx.exoHot=(window.__brFx.exoHot||0)+e._preHot; }
      e._preDot = e._preHot = 0; if(e.curHealth<=0) return `${e.name} burns out.`; }
    if(rule()==='mut') e._mutN = (e._mutN||0) + 1;
    if(rule()==='bloom'){ const n = minionsNow(); if(n>0 && e.curHealth>0){ e.curHealth = Math.min(e.maxHealth, e.curHealth + n); window.__brFx.bloom=(window.__brFx.bloom||0)+n; } }
    return origBoss(e, frozen);
  };
  const origAct = applyEnemyAct;
  window.applyEnemyAct = function(e, act){
    const t = origAct(e, act);
    if(act.type==='dropShield' && rule()==='brittle'){ e._brittle = true; window.__brFx.brittle=(window.__brFx.brittle||0)+1; }
    return t;
  };
  // ---- Rot Clock: after each roll, the rotted edge dice read blank ----
  const EDGE = [0,1,2,3,7,11,15,14,13,12,8,4];
  const origScr = scrambleTray;
  window.scrambleTray = function(gate){
    const res = origScr(gate);
    if(rule()==='rot'){ const e = S.encounter; e._rotN = (e._rotN||0); e._rot = e._rot || [];
      e._rot.push(EDGE[e._rotN % EDGE.length]); e._rotN++; if(e._rot.length > (V2 ? 2 : 4)) e._rot.shift();
      e._rot.forEach(i=>{ const c = S.tray[i]; if(c && !c.minion) c.blank = true; }); window.__brFx.rot=(window.__brFx.rot||0)+1; }
    return res;
  };
})();
