# Dec 18 (Jeremy): what if one fight per floor becomes a relic room ("pick one of three relics")? Fewer loot dice, more relics.
# The relic room takes route slot 5 (the first Standard room after the mid-floor camp) on every floor; it counts as that
# segment's shrine, so no other shrine rolls there. Plain expert bot (no Boost taste), today's Boost rule and the sqrt +
# no-boosted-heals rule from bg_boost3.py. Usage: python3 bg_relicroom.py [RUNS] [ONLY] -> out_rr_*.json; agg_relicroom.py.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util
spec = importlib.util.spec_from_file_location('b3', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bg_boost3.py'))
HERE = os.path.dirname(os.path.abspath(__file__))
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 100
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
src = open(os.path.join(HERE, 'bg_boost3.py')).read().split('cells = []')[0]
g = {'__file__': os.path.join(HERE, 'bg_boost3.py')}; exec(src.replace('RUNS = int', 'RUNS_ = int').replace('ONLY = sys', 'ONLY_ = sys'), g)
DEPTHS = dict(d0={}, **g['DEPTHS'])
RELIC_ROOM = ("(function(){ const orig=window.drawRoomCard; window.drawRoomCard=function(floor){ "
              "if(S.routeStep===5){ const c=enc('Department Spore','Shrine',0,{boon:'Pick one of three relics', effect:{type:'relicChoice'}}); window.__rr=(window.__rr||0)+1; return c; } "
              "return orig(floor); }; })();")
# Dec 19 (Jeremy, "the exact version"): each floor's first fight in a Standard slot (route slot 2, else 5) becomes the
# relic room; shrine rolls everywhere stay as they are (the relic room does not use up the stretch's shrine), so every
# floor loses exactly one fight and its loot. A floor whose slots 2 and 5 both roll shrines gets no relic room.
RELIC_SWAP = ("(function(){ const oRC=window.drawRoomCard, oDE=window.drawEncounter; window.__rrF={}; "
              "window.drawRoomCard=function(floor){ const c=oRC(floor); "
              "if(c.type!=='Shrine' && (S.routeStep===2||S.routeStep===5) && !window.__rrF[S.floorIdx]){ window.__rrF[S.floorIdx]=1; window.__rrHit=1; "
              "return enc('Department Spore','Shrine',0,{boon:'Pick one of three relics', effect:{type:'relicChoice'}}); } return c; }; "
              "window.drawEncounter=function(kind){ const prev=S.segmentShrineUsed; window.__rrHit=0; const e=oDE(kind); if(window.__rrHit) S.segmentShrineUsed=prev; return e; }; "
              "const oNG=window.newGame; window.newGame=function(){ window.__rrF={}; return oNG.apply(this, arguments); }; })();")
cells = []
for rule in ['today', 'sqrt', 'max']:
    for room in ['base', 'rr', 'rrx']:
        for dn, dm in DEPTHS.items():
            for k in ['arcanist', 'engineer', 'armsmaster', 'dungeoneer']:
                js = g['patch'](rule) + {'base': '', 'rr': RELIC_ROOM, 'rrx': RELIC_SWAP}[room]
                cells.append(('rr_%s_%s_%s_%s' % (rule, room, dn, k), dict(klass=k, origin='gnome', depthMods=dm, patchJs=js)))
if ONLY: cells = [c for c in cells if ONLY in c[0]]
def run(c):
    label, cfg = c; path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    full = dict(runs=RUNS, label=label); full.update(cfg)
    r = subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(full)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=14400)
    print('done', label, os.path.exists(path), (r.stderr or '')[-300:] if not os.path.exists(path) else '', flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
print('ALL DONE', flush=True)
