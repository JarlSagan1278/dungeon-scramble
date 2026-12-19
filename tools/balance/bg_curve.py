# Dec 19 difficulty curve: plain expert bot win rate by Depth preset (depthPreset(n)), old build vs new build.
# Usage: DS_OLD=old.html DS_NEW=new.html python3 bg_curve.py [RUNS] -> out_cv_<build>_d<n>_<class>.json; agg_curve.py prints/JSONs it.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 50
PRESETS = {"d0":{},"d1":{"foes":1},"d3":{"foes":1,"rest":1,"frail":1},"d5":{"foes":1,"rest":1,"frail":1,"swarm":1,"dread":1},
 "d7":{"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1},"d9":{"foes":2,"rest":1,"frail":2,"swarm":1,"dread":1,"dues":1,"gauntlet":1},
 "d11":{"foes":2,"rest":2,"frail":2,"swarm":1,"dread":1,"dues":1,"gauntlet":1},"d13":{"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1},
 "d15":{"foes":3,"rest":2,"frail":2,"swarm":1,"dread":3,"dues":1,"gauntlet":1,"slim":1},"d17":{"foes":3,"rest":2,"frail":2,"swarm":1,"dread":3,"dues":1,"gauntlet":1,"slim":1,"round":1},
 "d19":{"foes":3,"rest":2,"frail":2,"swarm":2,"dread":3,"dues":1,"gauntlet":1,"slim":1,"round":1}}
BUILDS = {b: p for b, p in {'old': os.environ.get('DS_OLD'), 'new': os.environ.get('DS_NEW')}.items() if p}  # a build left unset is skipped
KEEP = os.environ.get('DEPTHS', ','.join(PRESETS)).split(',')
cells = [(b, d, k) for d in KEEP for b in BUILDS for k in ['arcanist', 'engineer', 'armsmaster', 'dungeoneer']]
def run(c):
    b, d, k = c; label = 'cv_%s_%s_%s' % (b, d, k); path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    cfg = dict(runs=RUNS, label=label, klass=k, origin='gnome', depthMods=PRESETS[d])
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(cfg)], cwd=HERE, env=dict(os.environ, DS_HTML=BUILDS[b]),
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
if os.environ.get('LAST'): cells.sort(key=lambda c: ('_'.join(c[:2]) == os.environ['LAST']))
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
