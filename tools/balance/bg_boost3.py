# Dec 18: Boost rules round 3 (Jeremy: no boosted heals is fine; boss win rates; diminishing returns instead of a hard cap).
# Every rule except 'today' also drops Boost from Heal / H.O.T. Same bot and depths as bg_boost2.py.
# Usage: python3 bg_boost3.py [RUNS] [ONLY] -> out_b3_*.json (git-ignored); agg_boost3.py prints the tables.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 100
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
DEPTHS = {'d7': {"foes":1,"fury":1,"rest":1,"swarm":1},
          'd13': {"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1}}
# boostMult always holds the multiplier in use; __INV turns it back into the raw product so the next Boost multiplies that.
DR = {
  'sqrt': ("M<=4?M:2*Math.sqrt(M)", "m<=4?m:(m/2)*(m/2)"),          # full up to x4, then 2*sqrt: x9->6, x16->8, x36->12, x180->27
  'log':  ("M<=3?M:3*(1+Math.log(M/3))", "m<=3?m:3*Math.exp(m/3-1)"),  # full up to x3: x9->6.3, x27->9.6, x180->15.3
}
CHAIN = {'today': None, 'mul': None,
         'add': 'boostMult = boostMult>1 ? boostMult+val : val',
         'cap': 'boostMult = Math.min(10, boostMult*val)',
         'half': 'boostMult = boostMult>1 ? boostMult*(1+(val-1)/2) : val',   # after the first Boost, each adds half its bonus
         'sqrt': 'boostMult = __DR_sqrt(__INV_sqrt(boostMult)*val)',
         'log': 'boostMult = __DR_log(__INV_log(boostMult)*val)',
         'max': 'boostMult = Math.max(boostMult, val)'}   # Dec 18 (Jeremy): Boosts in a row don't stack, the highest one counts
NOHEAL = [["healGain += Math.max(1, val - depthRank('round'))*boostMult", "healGain += Math.max(1, val - depthRank('round'))"],
          ["hotToPlayer += val*boostMult; break;", "hotToPlayer += val; break;"],
          ["step.healGain = Math.max(1, val - depthRank('round'))*boostMult", "step.healGain = Math.max(1, val - depthRank('round'))"],
          ["case 'hot': step.hotToPlayer = val*boostMult;", "case 'hot': step.hotToPlayer = val;"]]
def patch(rule):
    reps = []
    if CHAIN[rule]: reps += [['boostMult *= val', CHAIN[rule]]]
    if rule != 'today': reps += NOHEAL
    pre = ''.join("window.__DR_%s=M=>(%s); window.__INV_%s=m=>(%s); " % (k, a, k, b) for k, (a, b) in DR.items())
    return (pre + "(function(){ const R=%s; for(const fn of ['computePathEffects','computePathSteps']){ let src=window[fn].toString(); "
            "R.forEach(([a,b])=>{ src=src.split(a).join(b); }); (0,eval)(src); } "
            "const all=computePathEffects.toString()+computePathSteps.toString(); R.forEach(([a,b])=>{ if(all.indexOf(a)>=0) throw new Error('patch missed '+a); }); })();") % json.dumps(reps)
cells = []
for rule in ['today','mul','add','cap','half','sqrt','log']:
    for dn, dm in DEPTHS.items():
        for k in ['arcanist','engineer','armsmaster','dungeoneer']:
            cells.append(('b3_%s_%s_%s' % (rule, dn, k), dict(klass=k, origin='gnome', depthMods=dm, boostBias=2, keepTurns=True, patchJs=patch(rule))))
if ONLY: cells = [c for c in cells if ONLY in c[0]]
def run(c):
    label, cfg = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=RUNS, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
