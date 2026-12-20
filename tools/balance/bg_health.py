# Dec 20 game-health studies on 1.42.220 (after last-Boost-counts, Depth by floor, boss rules, H.O.T. cap 9):
#  rl_*  forced-relic census: each relic from the start, relic shrines declined (relicLock), expert bot, Depth 7 preset
#  ld_*  forced-loot census: each loot die replaces one Attack I at the start, same setup
#  bs_*  baselines for both (no forced piece); origin relics get their own origin's baseline (bo_*)
#  fr_*  fairness: regular + expert bot, every class x origin pair of the standard four, Depth 0 / 7 / 13, per-fight max hit
# Usage: DS_HTML=snap.html CAT=catalog.json python3 bg_health.py [N] -> out_*.json (git-ignored); agg_health.py reads them.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 60   # runs per class per relic; baselines get 2N
LN = int(os.environ.get('LOOTN', 40)); FN = int(os.environ.get('FAIRN', 30))  # per class per loot die; per fairness cell
CAT = json.load(open(os.environ['CAT']))
D = {"d0":{},"d7":{"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1},
     "d13":{"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1}}
PAIRS = [('guard','dwarf'),('armsmaster','gnome'),('dungeoneer','halfling'),('arcanist','pixie')]
REG = {"skill":60,"abilityRate":0.35,"trayActRate":0.3,"tokenRate":0.3,"lootRandomRate":0.6}
base = dict(relicLock=True, depthMods=D['d7'])
def slug(s): return ''.join(ch if ch.isalnum() else '-' for ch in s.lower())
cells = []
for k, o in PAIRS:
    cells.append(('bs_%s_%s' % (k, o), dict(base, klass=k, origin=o), N * 2))
for rid, name, origin in CAT['relics']:
    for k, o in PAIRS:
        o2 = origin or o
        cells.append(('rl_%s_%s_%s' % (rid, k, o2), dict(base, klass=k, origin=o2, forceRelics=[rid]), N))
        if origin: cells.append(('bo_%s_%s' % (k, o2), dict(base, klass=k, origin=o2), N * 2))
for tier in ['alloy', 'gilded', 'magic']:
    for name in CAT[tier]:
        for k, o in PAIRS:
            cells.append(('ld_%s_%s_%s' % (slug(name), k, o), dict(base, klass=k, origin=o, forceLoot=name), LN))
for dep in D:
    for prof in ['r', 'x']:
        for k, _ in PAIRS:
            for _, o in PAIRS:
                cfg = dict(REG) if prof == 'r' else {}
                cfg.update(klass=k, origin=o, depthMods=D[dep])
                cells.append(('fr_%s_%s_%s_%s' % (prof, dep, k, o), cfg, FN))
order = {'bs':0,'bo':0,'rl':1,'fr':2,'ld':3}; cells.sort(key=lambda c: order[c[0][:2]])
seen = set(); cells = [c for c in cells if not (c[0] in seen or seen.add(c[0]))]
def run(c):
    label, cfg, runs = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=runs, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, env=os.environ,
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=20000)
    print('done', label, os.path.exists(path), '' if os.path.exists(path) else (r.stderr or '')[-300:], flush=True)
print(len(cells), 'cells', sum(c[2] for c in cells), 'runs', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
