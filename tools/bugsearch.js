#!/usr/bin/env node
// Bug-hunt harness: random games with per-tick invariants, DOM + layout-overflow sanity, save/resume round-trips, all-relics stress. Usage: node tools/bugsearch.js [file] [runs] [maxTicks]
const path=require('path');const { chromium } = require('playwright');
const FILE=path.resolve(process.argv[2]||path.join(__dirname,'..','dist','dungeon_scramble.html'));
const RUNS=parseInt(process.argv[3]||'24',10), MAXT=parseInt(process.argv[4]||'1500',10);
const TICK_FN = () => {
  // `S` is a top-level `let` in the page's own <script>, not a property of
  // `window` -- but top-level let/const share one global lexical scope
  // across all scripts in a document, so plain `S` (no window. prefix) is
  // visible here too.
  if (typeof S === 'undefined' || !S) return { done: false, note: 'no-state' };

  if (S.screen === 'victory') return { done: true, result: 'VICTORY' };
  if (S.screen === 'gameover') return { done: true, result: 'GAMEOVER' };
  if (S.screen === 'demoEnd') return { done: true, result: 'DEMOEND' }; // demo build: Floor 1 cleared
  if (S.screen === 'unlock') return { done: true, result: 'UNLOCK' }; // store app: Floor 1 cleared, waiting for the unlock

  if (S.needRoll && S.screen === 'game' && !S.transitioning) { scrambleRoll(0, -1); return { done: false, note: 'flick-roll' }; } // chest lid (1.41.83+), on when FLICK=1

  if (S.transitioning) {
    skipTransition();
    return { done: false, note: 'skip-transition' };
  }
  if (S.lootChoice && S.lootChoice.final) { openFinalChest(); return { done: false, note: 'final chest' }; }
  if (S.lootChoice) {
    const opts = S.lootChoice.options;
    chooseLoot(opts[Math.floor(Math.random() * opts.length)]);
    return { done: false, note: 'loot' };
  }
  if (S.shrineChoice) {
    const opts = S.shrineChoice.options;
    chooseShrineOption(opts[Math.floor(Math.random() * opts.length)]);
    return { done: false, note: 'shrine-choice' };
  }
  if (S.relicChoice) {
    const opts = S.relicChoice.options;
    chooseRelic(opts[Math.floor(Math.random() * opts.length)]);
    return { done: false, note: 'relic' };
  }
  if (S.shrineResult) {
    continueFromShrine();
    return { done: false, note: 'shrine-continue' };
  }
  if (S.pendingLootDie) {
    // The swap picker is now a pop-up over whatever screen is showing
    // (see renderSwapModal(), render.js) rather than its own S.screen
    // value, so this checks the die itself instead of S.screen === 'swap'.
    // swapInLootDie replaces a random tray slot with the pending loot die.
    // Expectation (Dec 7): the new die is in the Tray and the die it replaced is in the Back Pocket
    const nd = S.pendingLootDie, wi = Math.floor(Math.random() * 16), old = S.tray[wi] && S.tray[wi].die, pk = (S.backPocket||[]).length;
    swapInLootDie(wi);
    const fails = [];
    if (nd && nd.name && !S.tray.some(c => c.die && c.die.name === nd.name)) fails.push('loot die ' + nd.name + ' not in the Tray after equipping');
    if (old && (S.backPocket||[]).length !== pk + 1) fails.push('equipping loot: the replaced die did not go to the Back Pocket (' + pk + ' -> ' + (S.backPocket||[]).length + ')');
    return { done: false, note: 'swap', expect: fails };
  }
  if (S.screen === 'camp') {
    // Randomly rest (once), randomly attempt an upgrade, then always leave
    // eventually so the run doesn't stall forever in camp.
    if (!S.campRested && Math.random() < 0.7) {
      campRest();
      return { done: false, note: 'camp-rest' };
    }
    if (Math.random() < 0.3) {
      const cat = Math.random() < 0.5 ? 'attack' : 'maneuver';
      const level = S.campUpgrades[cat] ? null : 1;
      if (level && typeof canUpgrade === 'function' && canUpgrade(cat, level)) {
        // Expectation (Dec 7, Nick's bug): the upgraded die always lands in the Tray, never only in the Back Pocket
        const cnt = () => S.tray.filter(c => c.die && c.die.cat === cat && (c.die.level||1) === level + 1).length, before = cnt(), room = S.tray.some(c => c.die && c.die.cat === cat && (c.die.level||1) <= level);
        campUpgrade(cat, level);
        return { done: false, note: 'camp-upgrade', expect: (cnt() > before || !room || !S.campUpgrades[cat]) ? [] : [cat + ' upgrade to level ' + (level + 1) + ' did not land in the Tray (Tray had a ' + cat + ' die to replace; ' + JSON.stringify({fx:S._fuseFx, tray:S.tray.filter(c=>c.die&&c.die.cat===cat).map(c=>c.die.name+'/'+c.die.level), pocket:(S.backPocket||[]).filter(d=>d.cat===cat).map(d=>d.name+'/'+d.level), relicFx:(S.relics||[]).length}) + ')'] }; // no die of its kind at that level or lower in the Tray: the Pocket keeps it, by design
      }
    }
    campLeave();
    return { done: false, note: 'camp-leave' };
  }
  if (S.forkChoice) { pickForkDoor(Math.random() < 0.5 ? 0 : 1); return { done: false, note: 'fork' }; } // Nov 4 forks: a random door
  if (S.screen === 'shrine') {
    // No pending shrine UI: a player would hold the shrine to activate it
    // (v1.36.0 ritual), so trigger the boon directly.
    if (!S.relicChoice && !S.lootChoice && !S.pendingLootDie) { applyShrineBoon(S.encounter); return { done: false, note: 'shrine-activate' }; }
    return { done: false, note: 'shrine-wait' };
  }
  if (S.screen === 'game') {
    // Build a path: pick a random legal next die each step, for a random
    // path length, then resolve. If no first move is legal, end turn with
    // an empty path (some tray states / class zones can be very
    // restrictive, but resolvePath on an empty path is a no-op turn).
    // v1.38.0: sometimes spend Swap/Reroll tokens, and sometimes Clear (undoes swaps).
    if (S.guide && S.guide.stage === 't1') { // guided first turn (QUICK=1): only the planned dice are tappable
      for (const i of S.guide.plan) if (!S.path.includes(i)) toggleSelect(i);
      endTurnButton(); return { done: false, note: 'guide-turn' };
    }
    if ((S.swapTokens||0) > 0 && Math.random() < 0.4) { armTrayAct('swap', null, true); }
    else if ((S.rerollTokens||0) > 0 && Math.random() < 0.4) { armTrayAct('reroll', null, true); }
    for (let k = 0; k < 6 && S.trayAct; k++) toggleSelect(Math.floor(Math.random() * 16));
    if (S.trayAct) cancelTrayAct();
    // Nov 25: class Skills (every class: conversions, Print, Sleight of Hand, Fetch), before the path, sometimes aimed at a path die
    if (!S.classAbilityUsed && (S.klass.convertTo || S.klass.skill) && Math.random() < 0.5) {
      useClassAbility(S.path.length && Math.random() < 0.3 ? S.path[0] : Math.floor(Math.random() * 16));
      for (let k = 0; k < 6 && S.trayAct; k++) toggleSelect(Math.floor(Math.random() * 16));
      if (S.trayAct) cancelTrayAct();
    }
    if ((S.swapLog||[]).length && Math.random() < 0.3) clearPathAll();
    if ((S.freezeTokens||0) > 0 && Math.random() < 0.3) { // Dec 7: the Freeze token, as its button does (it waits while the foe thaws)
      const btnOk = !(typeof foeThawing === 'function' && foeThawing());
      if (btnOk) { const n0 = S.freezeTokens; S.freezeTokens--; S.freezeNext = true; if (S.freezeTokens !== n0 - 1) return { done: false, note: 'freeze-token', expect: ['Freeze token not spent'] }; }
    }
    const maxLen = 1 + Math.floor(Math.random() * 4);
    let steps = 0;
    while (S.path.length < maxLen && steps < 20) {
      steps++;
      const legal = [];
      for (let i = 0; i < 16; i++) if (canSelect(i)) legal.push(i);
      if (!legal.length) break;
      toggleSelect(legal[Math.floor(Math.random() * legal.length)]);
      // an armed Swap/Reroll face (tapped as the first die) takes the next tap(s)
      for (let k = 0; k < 6 && S.trayAct; k++) toggleSelect(Math.floor(Math.random() * 16));
      if (S.trayAct) cancelTrayAct();
    }
    endTurnButton();
    return { done: false, note: 'turn' };
  }
  return { done: false, note: 'unknown-screen:' + S.screen };
};


const CHECK=()=>{
  const bad=[];const f=(n)=>Number.isFinite(n);
  if(typeof S==='undefined'||!S) return bad;
  if(S.screen==='game'||S.screen==='camp'){
    if(!f(S.health)||S.health>S.maxHealth+1e-9) bad.push('health '+S.health+'/'+S.maxHealth);
    if(f(S.health)&&S.health<=0&&!S.transitioning) bad.push('alive at '+S.health+' HP (a defeat was skipped)'); // Nov 11: the both-down bug
    if(!f(S.playerBlock)||S.playerBlock<0) bad.push('block '+S.playerBlock);
    if(!f(S.playerDOT)||S.playerDOT<0) bad.push('pDOT '+S.playerDOT);
    if(!f(S.playerHOT)||S.playerHOT<0||S.playerHOT>PLAYER_HOT_CAP) bad.push('pHOT '+S.playerHOT);
    if(!Array.isArray(S.tray)||S.tray.length!==16) bad.push('tray len '+(S.tray&&S.tray.length));
    else S.tray.forEach((c,i)=>{ if(!c||!c.die||!Array.isArray(c.die.faces)) bad.push('tray die '+i); else if(c.faceIdx==null||!c.die.faces[c.faceIdx]) bad.push('face idx '+i+' '+c.faceIdx); });
    if(Array.isArray(S.backPocket)&&S.backPocket.some(x=>!x)) bad.push('pocket hole');
    const e=S.encounter;
    if(e&&S.screen==='game'){
      if(!f(e.curHealth)||e.curHealth>e.maxHealth+1e-9) bad.push('enemy hp '+e.name+' '+e.curHealth+'/'+e.maxHealth);
      ['curShield','curDOT','curHOT'].forEach(k=>{ if(!f(e[k])||e[k]<0) bad.push(k+' '+e.name+' '+e[k]); });
      if(!(e.maxHealth>0)) bad.push('maxHealth '+e.name);
    }
    if(S.path&&new Set(S.path).size!==S.path.length) bad.push('dup path');
    // Expectations (Dec 7): rules the player relies on
    if(e&&S.screen==='game'&&e.thaw&&S.freezeNext) bad.push('Freeze queued on a thawing foe '+e.name);
    ['freezeTokens','nullifyTokens','swapTokens','rerollTokens'].forEach(k=>{ if(S[k]!=null&&(!f(S[k])||S[k]<0)) bad.push(k+' '+S[k]); });
  }
  const vw=innerWidth; const off=[];
  document.querySelectorAll('#app *').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0&&(r.right>vw+3||r.left<-3)){ const cs=getComputedStyle(el); if(cs.position==='fixed'||el.closest('#room-floor')||el.closest('.hall-fx')||el.closest('svg')||el.closest('.rb-ghost')||/glow|ghost|particle|confetti|sunray|delta-float|torch|sconce|fo-fig|enc-art|fo-img/.test(el.className&&el.className.baseVal===undefined?el.className:'')) return; off.push((el.className||el.tagName)+''); } });
  if(off.length) bad.push('OFFSCREEN@'+vw+' '+off.slice(0,3).join(' | '));
  if(document.documentElement.scrollWidth>vw+2) bad.push('H-SCROLL '+document.documentElement.scrollWidth+'>'+vw+' ('+S.screen+')');
  const txt=document.getElementById('app')?document.getElementById('app').innerText:'';
  const m=/NaN|undefined|\[object|null\b|Infinity/.exec(txt); if(m) bad.push('DOM text "'+m[0]+'" ('+S.screen+')');
  return bad;
};
(async()=>{
  // Nov 4: served over http, like tools/tests/test_ui.js -- on a file:// page headless Chromium sometimes drops the
  // session's localStorage writes on reload, which showed up here as a "resume failed" on random runs.
  const http=require('http'), fs=require('fs'), DIR=path.dirname(FILE);
  const server=http.createServer((req,res)=>{ const f=path.join(DIR, decodeURIComponent(req.url.split('?')[0])); if(!f.startsWith(DIR)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200,{'Content-Type': f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.js')?'text/javascript':f.endsWith('.webp')?'image/webp':f.endsWith('.png')?'image/png':'application/octet-stream'}); fs.createReadStream(f).pipe(res); });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const URL_=`http://127.0.0.1:${server.address().port}/${encodeURIComponent(path.basename(FILE))}`;
  const browser=await chromium.launch(); const out=[]; const seen=new Set();
  const combos=[]; 
  const probe=await browser.newPage(); await probe.goto(URL_);
  const lists=await probe.evaluate(()=>({o:ORIGINS.map(o=>o.id),c:CLASSES.map(c=>c.id)})); await probe.close();
  for(let r=0;r<RUNS;r++) combos.push([lists.o[r%lists.o.length],lists.c[(r*3+Math.floor(r/lists.o.length))%lists.c.length],process.env.RELICS?true:r%2===1,r%3===0]); // RELICS=1 (Nov 11): every run with every relic + spare Pocket dice
  let n=0;
  for(const [o,c,relics,resume] of combos){
    const VPS=[[360,740],[390,844],[411,785],[375,667]]; const vp=VPS[n%VPS.length]; const page=await browser.newPage({viewport:{width:vp[0],height:vp[1]}}); const errs=[];
    page.on('pageerror',e=>errs.push('pageerror: '+e.message)); page.on('console',m=>{ if(m.type()==='error' && !/Failed to load resource|ERR_TUNNEL/.test(m.text())) errs.push('console: '+m.text()); });
    if(process.env.FLICK) await page.addInitScript(()=>{ try{ localStorage.setItem('dungeonScrambleRollTest','1'); }catch(e){} });
    if(process.env.QUICK) await page.addInitScript(()=>{ try{ ['dungeonScrambleGuideTest','dungeonScrambleTipsTest'].forEach(k=>localStorage.setItem(k,'1')); }catch(e){} });
    if(process.env.RELICS) await page.addInitScript(()=>{ window.__pocket=true; });
    await page.goto(URL_);
    if(process.env.QUICK && n%2===0){ await page.click('#title-newrun-btn'); await page.waitForTimeout(600); } // Oct 28 quick start: a fresh device's first New Run (every other run)
    else await page.evaluate(({o,c,relics})=>{META.lifetime.victories=1;META.lifetime.bestFloorReached=3;META.achievements['origin_duo']={date:Date.now()};newGame(o,c);if(relics)RELICS.forEach(r=>grantRelic(r.id,{silent:true}));if(relics&&window.__pocket)for(let k=0;k<4;k++)S.backPocket.push(clone(basic('attack',1)));},{o,c,relics});
    const quick=!!(process.env.QUICK && n%2===0);
    let result='TIMEOUT'; const label=quick?'quickstart dwarf/armsmaster'+(resume?'+resume':''):`${o}/${c}${relics?'+relics':''}${resume?'+resume':''}`;
    for(let t=0;t<MAXT&&!errs.length;t++){
      let tk; try{ tk=await page.evaluate(TICK_FN); }catch(e){ errs.push('eval: '+e.message); break; }
      if(tk.expect&&tk.expect.length) tk.expect.forEach(x=>{ const k='EXPECT '+x.replace(/[\d.]+/g,'#'); if(!seen.has(k)){ seen.add(k); errs.push('EXPECT '+x+' @tick '+t); } });
      if(tk.done){ result=tk.result;
        if(result==='VICTORY'||result==='GAMEOVER'){ await page.waitForTimeout(400); await page.evaluate(()=>{ const k=document.querySelector('#carryover-list .swap-item'); if(k) k.click(); }); await page.waitForTimeout(600); const menu=await page.evaluate(()=>{ if(document.querySelector('.defeat-keep')) return 'stuck on Keep a die after tapping one'; const b=document.getElementById('end-menu-btn'); if(!b) return 'no Menu button'; const r=b.getBoundingClientRect(); return (r.width>0&&r.bottom<=innerHeight+1&&r.top>=-1)?'':'Menu button off screen'; }); if(menu) errs.push('EXPECT end screen ('+result+'): '+menu); } if(result==='DEMOEND'){ await page.waitForTimeout(1500); (await page.evaluate(CHECK)).forEach(b=>errs.push('INVARIANT '+b+' on demo end')); } break; }
      if(t%3===0){ const bad=await page.evaluate(CHECK); bad.forEach(b=>{ if(!seen.has(b.replace(/[\d.]+/g,'#'))){ seen.add(b.replace(/[\d.]+/g,'#')); errs.push('INVARIANT '+b+' @tick '+t+' note '+tk.note); } }); }
      if(resume && t>0 && t%40===0){ // save, reload the page, resume, and keep going
        const ok=await page.evaluate(()=>{ if(S.transitioning||S.lootChoice||S.shrineChoice||S.relicChoice||S.pendingLootDie||S.shrineResult) return false; try{saveGame();return hasSave();}catch(e){return false;} });
        if(ok){ await page.waitForTimeout(3500); await page.goto(URL_); /* the 3.5 s wait (1.5 s was not always enough) lets Chromium commit localStorage first: an instant reload of a file:// page can read storage from before the save (Oct 25: false resume failures on 1 in 6 Debug runs) */ const lg=await page.evaluate(()=>{ try{ const r=loadGame(); if(r) render(); return r; }catch(e){ return 'ERR '+e.message; } }); if(lg!==true) errs.push('resume failed '+lg); else await page.waitForTimeout(80); }
      }
      if(t%25===0) await page.waitForTimeout(30);
    }
    n++; console.log(`${errs.length?'BUG ':'ok  '} ${label.padEnd(34)} ${result}${errs.length?'\n    '+errs.slice(0,6).join('\n    '):''}`);
    out.push(...errs.map(e=>label+': '+e)); await page.close();
  }
  await browser.close(); server.close(); console.log('\n'+(out.length?out.length+' finding(s)':'No findings')); 
})();
