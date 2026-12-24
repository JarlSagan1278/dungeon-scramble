# Dec 24 Floor 1 bosses for newcomers (repeat of the Nov 25 study on 1.42.246): each boss forced, novice and regular bot,
# 4 classes x 2 origins x RUNS. Runs stop at maxTurns 80 (Floor 1 is all we read). agg_f1boss.py prints the table.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 30
BOSSES = {'golem':'Rogue Golemancer', 'heat':'Heating Elemental', 'graft':'Grosteque Grafter'}
PROF = {'nov': dict(skill=60, playerLike=False, tokens=False, lootMode='random', fork='random'),
        'reg': dict(fork='random')}
cells = [(b, p, k, o) for p in PROF for b in BOSSES for k in ['armsmaster','arcanist','engineer','dungeoneer'] for o in ['dwarf','gnome']]
def run(c):
    b, p, k, o = c; label = 'f1_%s_%s_%s_%s' % (b, p, k, o); path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    cfg = dict(runs=RUNS, label=label, klass=k, origin=o, forceBoss=BOSSES[b], maxTurns=80, **PROF[p])
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(cfg)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=7200)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 6))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
