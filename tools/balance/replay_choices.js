// Run-choice replay (Dec 19): every logged human decision outside the fight (loot pick, which die it replaces, relic pick,
// camp Rest/Train, fork door, shrine option, Skill/Reroll/Swap use) next to what the study bot (study_maneuver.js) would pick.
// usage: DS_HTML=<game.html> node replay_choices.js <dir of run record .json>
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const fs = require('fs'), path = require('path');
const dir = process.argv[2]; if(!dir){ console.error('usage: node replay_choices.js <dir>'); process.exit(1); }
(async()=>{
const b = await chromium.launch(); const p = await b.newPage(); await p.route(/fonts\.(googleapis|gstatic)\.com/, r=>r.abort());
await p.goto('file://' + path.resolve(__dirname, process.env.DS_HTML || '../../dist/dungeon_scramble.html'));
const G = await p.evaluate(()=>({dice:[...ALLOY,...GILDED,...MAGIC,...BASIC_DICE].map(x=>({name:x.name,cat:x.cat,faces:x.faces})),
  relics:RELICS.map(r=>({id:r.id,name:r.name}))}));
await b.close();
const DIE = Object.fromEntries(G.dice.map(d=>[d.name,d]));
// the bot's scores (study_maneuver.js, lootV2 and RELIC_PREF)
const FV = {hit:1, combo:1.5, dot:1.25, leech:2.1, heal:1.0, hot:1.1, block:1.0, shield:1.0, dodge:0.5, leap:0.6, pivot:0.6, fumble:-1.2, blank:0};
const FLAT = {freeze:3.2, nullify:1.6, swap:1.4, reroll:1.4};
const faceV = f => FLAT[f.type]!=null ? FLAT[f.type] : f.type==='boost' ? Math.max(0,(f.value||2)-1)*1.7 : (FV[f.type]!=null?FV[f.type]:0.3)*(f.value||1);
const dieScore = n => { const d = DIE[n]; return d ? d.faces.reduce((a,f)=>a+faceV(f),0)/(d.faces.length||1) : null; };
const RELIC_PREF = {bloodletter:48,dodger_cloak:35,gambeson:34,banner:28,echo_chime:27,whetstone:20,iron_rations:17,barbed_buckler:17,
  tincture:16,combo_gauntlet:14,frost_charm:13,leaper_spurs:12,grave_tally:10,warding_bell:9,flask:9,lucky_coin:8,venom_vial:6,kettle:5,
  pivot_compass:3,compound_interest:20,shrine_bell:2,spite_thorns:6,overflow_chalice:2,hungry_blade:1};
const faceTally = n => { const d = DIE[n]; if(!d) return {}; const t = {}; d.faces.forEach(f=>{ const k = f.type==='boost' ? 'boost' : /dodge|leap|pivot/.test(f.type) ? 'maneuver' : /heal|hot|leech/.test(f.type) ? 'heal' : /block|shield/.test(f.type) ? 'block' : /hit|combo|dot/.test(f.type) ? 'damage' : f.type; t[k]=(t[k]||0)+1; }); return t; };

const L = { loot:[], equip:[], relic:[], camp:[], fork:[], shrine:[], skill:[], reroll:0, swap:0, turns:0, runs:0, boostDice:{h:0,b:0,n:0} };
for(const fn of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
  const r = JSON.parse(fs.readFileSync(path.join(dir, fn), 'utf8')).rec; L.runs++;
  let tray = [], hp = 20, maxHp = 20;
  for(const e of r.events){
    if(e.e==='run_start') tray = (e.tray||[]).slice();
    if(e.hp!=null && e.maxHp) { hp = e.hp; maxHp = e.maxHp; }
    if(e.e==='turn') L.turns++;
    if(e.e==='loot_pick' && e.offered && e.offered.length>1){
      const sc = e.offered.map(n=>({n, s:dieScore(n)})); if(sc.some(x=>x.s==null)) continue;
      const bot = sc.slice().sort((a,b)=>b.s-a.s)[0].n;
      L.loot.push({f:e.f, tier:e.tier, picked:e.picked, bot, same:bot===e.picked, offered:e.offered, gap:sc.find(x=>x.n===bot).s - sc.find(x=>x.n===e.picked).s,
        boostH:(faceTally(e.picked).boost||0)>0, boostB:(faceTally(bot).boost||0)>0, anyBoost:e.offered.some(n=>(faceTally(n).boost||0)>0)});
    }
    if(e.e==='loot_equip'){
      // the bot replaces the Tray die it scores lowest
      const cand = tray.map(n=>({n, s:dieScore(n)})).filter(x=>x.s!=null);
      const bot = cand.length ? cand.sort((a,b)=>a.s-b.s)[0].n : null;
      L.equip.push({f:e.f, equipped:e.equipped, replaced:e.replaced, bot, same: bot===e.replaced || (bot && dieScore(bot)===dieScore(e.replaced))});
      const i = tray.indexOf(e.replaced); if(i>=0) tray[i] = e.equipped;
    }
    if(e.e==='relic_pick' && e.offered){ const bot = e.offered.slice().sort((a,b)=>(RELIC_PREF[b]||5)-(RELIC_PREF[a]||5))[0]; L.relic.push({picked:e.picked, bot, same:bot===e.picked, offered:e.offered}); }
    if(e.e==='camp_choice'){ L.camp.push({f:e.f, choice:e.choice, share:e.hp/e.maxHp, bot: e.hp <= 0.6*e.maxHp ? 'rest' : 'train'}); }
    if(e.e==='fork_pick') L.fork.push({f:e.f, picked:e.picked, other:e.other});
    if(e.e==='shrine_choice') L.shrine.push({shrine:e.shrine, picked:e.picked, offered:e.offered, hpShare:hp/maxHp});
    if(e.e==='class_ability') L.skill.push(r.klass);
    if(e.e==='tray_reroll') L.reroll++;
    if(e.e==='tray_swap') L.swap++;
  }
}
const pct = (a,n) => (100*a/Math.max(1,n)).toFixed(0)+'%', cnt = (a,k) => a.reduce((m,x)=>(m[k(x)]=(m[k(x)]||0)+1,m),{});
const top = (o,n=8) => Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>`${k} ${v}`).join(', ');
console.log(`${L.runs} runs, ${L.turns} turns`);
// loot
const lb = L.loot.filter(x=>x.anyBoost && !x.offered.every(n=>(faceTally(n).boost||0)>0));
console.log(`\nLOOT PICKS (${L.loot.length} with a real choice): bot agrees ${pct(L.loot.filter(x=>x.same).length, L.loot.length)}`);
['alloy','gilded','magic'].forEach(t=>{ const a=L.loot.filter(x=>x.tier===t); if(a.length) console.log(`  ${t}: ${a.length}, agree ${pct(a.filter(x=>x.same).length,a.length)}`); });
console.log(`  offers with a Boost die vs none (${lb.length}): human took the Boost die ${pct(lb.filter(x=>x.boostH).length, lb.length)}, bot ${pct(lb.filter(x=>x.boostB).length, lb.length)}`);
const tally = (names) => { const t={}; names.forEach(n=>{ const f=faceTally(n); const s=Object.values(f).reduce((a,b)=>a+b,0)||1; Object.entries(f).forEach(([k,v])=>t[k]=(t[k]||0)+v/s); }); return Object.entries(t).map(([k,v])=>`${k} ${(100*v/names.length).toFixed(0)}%`).join(', '); };
console.log(`  faces of the dice picked, human: ${tally(L.loot.map(x=>x.picked))}`);
console.log(`  faces of the dice picked, bot:   ${tally(L.loot.map(x=>x.bot))}`);
console.log(`  disagreements, human pick > bot pick: ${top(cnt(L.loot.filter(x=>!x.same), x=>`${x.picked} over ${x.bot}`), 12)}`);
console.log(`  most picked by humans: ${top(cnt(L.loot, x=>x.picked), 12)}`);
// equip
console.log(`\nLOOT INTO THE TRAY (${L.equip.length}): replaced ${top(cnt(L.equip, x=>x.replaced), 8)}`);
console.log(`  bot would replace the same die ${pct(L.equip.filter(x=>x.same).length, L.equip.length)}; bot's choice: ${top(cnt(L.equip, x=>x.bot||'?'), 6)}`);
// relics
console.log(`\nRELIC PICKS (${L.relic.length}): bot agrees ${pct(L.relic.filter(x=>x.same).length, L.relic.length)}`);
console.log(`  human picks: ${top(cnt(L.relic, x=>x.picked), 14)}`);
console.log(`  bot would pick: ${top(cnt(L.relic, x=>x.bot), 14)}`);
const offeredN = cnt(L.relic.flatMap(x=>x.offered), x=>x), pickedN = cnt(L.relic, x=>x.picked);
console.log(`  pick rate when offered: ${Object.keys(offeredN).filter(k=>offeredN[k]>=4).map(k=>[k,(pickedN[k]||0)/offeredN[k],offeredN[k]]).sort((a,b)=>b[1]-a[1]).map(([k,r,n])=>`${k} ${(100*r).toFixed(0)}% of ${n}`).join(', ')}`);
// camp
const c = L.camp; console.log(`\nCAMP (${c.length}): ${top(cnt(c, x=>x.choice))}; bot rule (rest at <=60% health) agrees ${pct(c.filter(x=>x.choice===x.bot).length, c.length)}`);
[[0,0.4],[0.4,0.6],[0.6,0.8],[0.8,1.01]].forEach(([lo,hi])=>{ const a=c.filter(x=>x.share>=lo&&x.share<hi); if(a.length) console.log(`  health ${Math.round(lo*100)}-${Math.round(Math.min(hi,1)*100)}%: ${a.length}, rested ${pct(a.filter(x=>x.choice==='rest').length,a.length)}`); });
// forks
console.log(`\nFORKS (${L.fork.length}): picked ${top(cnt(L.fork, x=>`${x.picked} over ${x.other}`), 10)}`);
const hard = x => /Elite|Deadly/.test(x.picked) && !/Elite|Deadly/.test(x.other), easy = x => !/Elite|Deadly/.test(x.picked) && /Elite|Deadly/.test(x.other);
console.log(`  harder door ${pct(L.fork.filter(hard).length, L.fork.length)}, easier ${pct(L.fork.filter(easy).length, L.fork.length)} (the bot always takes the harder door)`);
[1,2,3].forEach(f=>{ const a=L.fork.filter(x=>x.f===f); if(a.length) console.log(`  floor ${f}: harder ${pct(a.filter(hard).length,a.length)} of ${a.length}`); });
// shrines
console.log(`\nSHRINE OPTIONS (${L.shrine.length}): ${top(cnt(L.shrine, x=>`${x.shrine}: ${x.picked}`), 12)}`);
// skills, rerolls, swaps
console.log(`\nSKILLS ${L.skill.length} uses in ${L.turns} turns (${pct(L.skill.length, L.turns)}): ${top(cnt(L.skill, x=>x))}`);
console.log(`REROLLS ${L.reroll} (${(L.reroll/L.runs).toFixed(1)} a run), SWAPS ${L.swap} (${(L.swap/L.runs).toFixed(1)} a run)`);
})();
