# Dec 18: Boost rules round 2 (Grangerer: Boost chains dominate, boosted heals refill you). A bot that chases Boost dice
# (boostBias) at Depth 7 and Depth 13 (his Dec 18 run's mods), every rule patched into computePathEffects/Steps.
# Usage: python3 bg_boost2.py [RUNS] -> out_b2_*.json (git-ignored)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 40
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
DEPTHS = {'d7': {"foes":1,"fury":1,"rest":1,"swarm":1},
          'd13': {"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1}}
CHAIN = {'mul': None, 'add': 'boostMult = boostMult>1 ? boostMult+val : val', 'cap': 'boostMult = Math.min(10, boostMult*val)'}
NOHEAL = [["healGain += Math.max(1, val - depthRank('round'))*boostMult", "healGain += Math.max(1, val - depthRank('round'))"],
          ["hotToPlayer += val*boostMult; break;", "hotToPlayer += val; break;"],
          ["step.healGain = Math.max(1, val - depthRank('round'))*boostMult", "step.healGain = Math.max(1, val - depthRank('round'))"],
          ["case 'hot': step.hotToPlayer = val*boostMult;", "case 'hot': step.hotToPlayer = val;"]]
def patch(rule):
    chain, noheal = rule.split('_')[0], rule.endswith('_noheal')
    reps = []
    if CHAIN[chain]: reps += [['boostMult *= val', CHAIN[chain]]]
    if noheal: reps += NOHEAL
    if not reps: return ''
    return ("(function(){ const R=%s; for(const fn of ['computePathEffects','computePathSteps']){ let src=window[fn].toString(); "
            "R.forEach(([a,b])=>{ src=src.split(a).join(b); }); (0,eval)(src); } "
            "const all=computePathEffects.toString()+computePathSteps.toString(); R.forEach(([a,b])=>{ if(all.indexOf(a)>=0) throw new Error('patch missed '+a); }); })();") % json.dumps(reps)
cells = []
for rule in ['mul','add','cap','mul_noheal','cap_noheal']:
    for dn, dm in DEPTHS.items():
        for k in ['arcanist','engineer','armsmaster','dungeoneer']:
            cells.append(('b2_%s_%s_%s_bb' % (rule, dn, k), dict(klass=k, origin='gnome', depthMods=dm, boostBias=2, keepTurns=True, patchJs=patch(rule))))
for k in ['arcanist','engineer','armsmaster','dungeoneer']:  # control: the same bot without the Boost taste
    cells.append(('b2_mul_d13_%s_b0' % k, dict(klass=k, origin='gnome', depthMods=DEPTHS['d13'], boostBias=0, keepTurns=True)))
if ONLY: cells = [c for c in cells if ONLY in c[0]]
def run(c):
    label, cfg = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=RUNS, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
