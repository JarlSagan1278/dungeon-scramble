# Dec 20 buff study (1.42.222): confirm the pieces the census found below "nothing" with 3x the runs, and try one buff each.
# Expert bot, Depth 7, the four standard pairs, 4N runs per cell. Loot replaces one Attack I from the start (forceLoot).
#  base      no relic, relic shrines declined (relicLock)        base_open  same, relic shrines taken
#  rl_*      forced relic (relicLock), except Inductive Step, which mostly adds a relic choice, so it runs with shrines open
#  ld_*      loot die as is; bf_* the buffed version (patchJs changes its faces)
# Usage: DS_HTML=snap.html python3 bg_buff.py [N per class] -> out_bf*/out_b_*.json; agg_buff.py reads them.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 120
D7 = {"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1}
PAIRS = [('guard','dwarf'),('armsmaster','gnome'),('dungeoneer','halfling'),('arcanist','pixie')]
def face(name, fs): return "[...ALLOY,...GILDED,...MAGIC].find(x=>x.name===%s).faces=faces(%s);" % (json.dumps(name), json.dumps(fs))
BUFF = {  # loot die: (buffed faces, what changed)
  'Greataxe':      (['Hit2','Hit2','DOT2','Hit1','blank','blank'], 'a blank -> Hit 1'),
  'Blunderbuss':   (['Hit2','Hit2','Boost2','Hit1','Leap','Hit2'], 'Fumble 1 -> Hit 1'),
  'Acid Potion':   (['Hit1','Hit2','DOT2','DOT2','Fumble1','DOT1'], 'the blank -> D.O.T. 1'),
  'Winged Boots':  (['Combo3','Dodge','Leap','Pivot','Block2','Boost1'], 'Nullify -> Block 2'),
  'Warp Crossbow': (['Hit3','Hit3','Boost4','Pivot','Pivot','Hit2'], 'the blank -> Hit 2'),
}
cells = []
def add(label, extra):
    for k, o in PAIRS:
        cfg = dict(klass=k, origin=o, depthMods=D7); cfg.update(extra)
        cells.append(('b_%s_%s' % (label, k), cfg))
add('base', dict(relicLock=True))
add('baseopen', {})
add('rl_shrine_bell', dict(forceRelics=['shrine_bell']))
add('rl_hungry_blade', dict(relicLock=True, forceRelics=['hungry_blade']))
add('rl_pivot_compass', dict(relicLock=True, forceRelics=['pivot_compass']))
for name, (fs, _) in BUFF.items():
    s = ''.join(ch if ch.isalnum() else '-' for ch in name.lower())
    add('ld_' + s, dict(relicLock=True, forceLoot=name))
    add('bf_' + s, dict(relicLock=True, forceLoot=name, patchJs=face(name, fs)))
def run(c):
    label, cfg = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=N, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, env=os.environ,
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=20000)
    print('done', label, os.path.exists(path), '' if os.path.exists(path) else (r.stderr or '')[-300:], flush=True)
print(len(cells), 'cells', len(cells) * N, 'runs', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
