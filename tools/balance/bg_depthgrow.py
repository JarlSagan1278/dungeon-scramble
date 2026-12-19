# Dec 19 (Jeremy): "Depth that grows by floor" with "highest Boost only". Depth's foe Health bonus (Tougher Scuffs, and
# Dread on Elite/Deadly foes, cap included) is multiplied per floor by GROW; Depth 0 is untouched (no bonus to grow).
# Depths are the game's own presets (depthPreset). Plain expert bot, gnome, four classes.
# Usage: python3 bg_depthgrow.py [RUNS] [ONLY] -> out_dg_*.json (git-ignored); agg_depthgrow.py prints the tables.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 100
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
g = {'__file__': os.path.join(HERE, 'bg_boost3.py')}; exec(open(os.path.join(HERE, 'bg_boost3.py')).read().split('cells = []')[0].replace('RUNS = int', 'RUNS_ = int').replace('ONLY = sys', 'ONLY_ = sys'), g)
DEPTHS = {'d7': {"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1},
          'd13': {"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1},
          'd19': {"foes":3,"rest":2,"frail":2,"swarm":2,"dread":3,"dues":1,"gauntlet":1,"slim":1,"round":1}}
GROW = {'flat': None, 'g15': [1, 1.5, 2], 'g25': [1, 1.75, 2.5]}
def grow_js(m):
    return ("(function(){ const G=%s; "
            "window.floorHpMul=function(f){ return (BASE_HP_MUL[f]||1) * (1 + 0.15*depthRank('foes')*G[f]); }; "
            "window.strongFoeHpMul=function(f){ return (BASE_HP_MUL[f]||1) * (1 + Math.min(STRONG_FOE_DEPTH_CAP*G[f], (0.15*depthRank('foes') + DREAD_HP*depthRank('dread'))*G[f])); }; })();") % json.dumps(m)
cells = []
for rule, grow in [('today', 'flat'), ('max', 'flat'), ('max', 'g15'), ('max', 'g25')]:
    for dn, dm in DEPTHS.items():
        for k in ['arcanist', 'engineer', 'armsmaster', 'dungeoneer']:
            js = g['patch'](rule) + (grow_js(GROW[grow]) if GROW[grow] else '')
            cells.append(('dg_%s_%s_%s_%s' % (rule, grow, dn, k), dict(klass=k, origin='gnome', depthMods=dm, patchJs=js)))
if ONLY: cells = [c for c in cells if ONLY in c[0]]
def run(c):
    label, cfg = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=RUNS, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
