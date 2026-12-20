# Dec 20 Extruzeon fix study (after the fairness census found 100%-of-health one-turn hits at Depth 7+).
# Every run meets the chosen Big Boss on Floor 3 (forceBoss). Variants are study-only patches (patchJs):
#  asis   Extruzeon as in 1.42.220 (base attack 2, +1 a hit; Meltdown +2 a hit; Atomic Pull 9)
#  m1     Meltdown grows +1 a hit, not +2
#  cap6   layers stop at +6
#  pull6  Atomic Pull 9 -> 6
#  ref_toad / ref_myc  the other two Big Bosses, as they are (what "fair" looks like)
# Usage: DS_HTML=snap.html python3 bg_extru.py [N per class] -> out_ex_*.json; agg_extru.py reads them.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 30
D = {"d0":{},"d7":{"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1},
     "d13":{"foes":3,"rest":2,"frail":2,"swarm":1,"dread":2,"dues":1,"gauntlet":1}}
PAIRS = [('guard','dwarf'),('armsmaster','gnome'),('dungeoneer','halfling'),('arcanist','pixie')]
REG = {"skill":60,"abilityRate":0.35,"trayActRate":0.3,"tokenRate":0.3,"lootRandomRate":0.6}
EX = 'Extruzeon, Co-consul of Waste'
K = "BOSS_KITS['%s']" % EX
V = {
  'asis':  (EX, ''),
  'm1':    (EX, K + ".phase2.each[0].grow=1;"),
  'cap6':  (EX, "(function(){const o=applyEnemyAct; window.applyEnemyAct=function(e,a){const r=o(e,a); if(e.layers>6) e.layers=6; return r;};})();"),
  'pull6': (EX, K + ".phase2.specials[0].acts[0].value=6;"),
  'ref_toad': ('Toadtaur Wizard, Assistant to the Co-consul', ''),
  'ref_myc':  ('Myceleus, Co-consul of Rot', ''),
}
cells = []
for dep in D:
    for prof in ['x', 'r']:
        for v, (boss, js) in V.items():
            for k, o in PAIRS:
                cfg = dict(REG) if prof == 'r' else {}
                cfg.update(klass=k, origin=o, depthMods=D[dep], forceBoss=boss)
                if js: cfg['patchJs'] = js
                cells.append(('ex_%s_%s_%s_%s' % (v, prof, dep, k), cfg, N))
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
