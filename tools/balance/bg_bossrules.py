# Dec 19 boss rule-breakers (boss_rules_patch.js): 1.42.216 as is vs the six rules, Depth 7 and 13, gnome x4 classes.
# Usage: DS_HTML=<1.42.216 html> python3 bg_bossrules.py [RUNS per class] -> out_br_<variant>_<depth>_<class>.json; agg_bossrules.py prints.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 200
PATCH = open(os.path.join(HERE, 'boss_rules_patch.js')).read()
DEPTHS = {'d7': {"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1},
          'd13': {"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1}}
VARIANTS = {'base': {}, 'rules': {'patchJs': PATCH}, 'rules2': {'patchJs': 'window.__BRV=2;' + PATCH}, 'rules3': {'patchJs': 'window.__BRV=3;' + PATCH}}
KEEP = os.environ.get('VARIANTS', ','.join(VARIANTS)).split(',')
cells = [(v, d, k) for d in DEPTHS for v in KEEP for k in ['arcanist', 'engineer', 'armsmaster', 'dungeoneer']]
def run(c):
    v, d, k = c; label = 'br_%s_%s_%s' % (v, d, k); path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    cfg = dict(runs=RUNS, label=label, klass=k, origin='gnome', depthMods=DEPTHS[d], **VARIANTS[v])
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(cfg)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
