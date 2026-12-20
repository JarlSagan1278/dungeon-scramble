# Dec 20 Attack Die I study (1.42.222), queued after bg_buff.py. Same setup: expert bot, Depth 7, relicLock, four pairs.
# Questions (Jeremy): if Attack Die I were weaker instead of buffing loot, how much harder are runs, and how much more
# are Maneuver dice worth? And is weak loot really about Train sets (loot takes an Attack I out of a set of three)?
#  baseline = b_base from bg_buff.py (same build and config)
#  a_nerf        Attack Die I Combo1 -> blank (Hit1 Hit1 blank x4)
#  a_swap        Maneuver dice swapped for Attack dice (Maneuver value = b_base - a_swap)
#  a_nerf_swap   both (Maneuver value with the nerf = a_nerf - a_nerf_swap)
#  a_ga_man / a_bb_man   Greataxe / Blunderbuss replace a Maneuver Die I instead of an Attack Die I (vs b_ld_*)
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 120
D7 = {"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1}
PAIRS = [('guard','dwarf'),('armsmaster','gnome'),('dungeoneer','halfling'),('arcanist','pixie')]
NERF = "BASIC_DICE.find(d=>d.id==='atk1').faces=faces(['Hit1','Hit1','blank','blank','blank','blank']);"
cells = []
def add(label, extra):
    for k, o in PAIRS:
        cfg = dict(klass=k, origin=o, depthMods=D7, relicLock=True); cfg.update(extra)
        cells.append(('b_%s_%s' % (label, k), cfg))
add('a_nerf', dict(patchJs=NERF))
add('a_swap', dict(swapManeuver=True))
add('a_nerf_swap', dict(patchJs=NERF, swapManeuver=True))
add('a_ga_man', dict(forceLoot='Greataxe', lootReplace='Maneuver Die I'))
add('a_bb_man', dict(forceLoot='Blunderbuss', lootReplace='Maneuver Die I'))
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
