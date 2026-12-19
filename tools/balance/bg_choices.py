# Dec 19 run-choice replay: does the bot win more with the humans' run choices? Depth 7 preset, gnome x4 classes.
# Usage: DS_HTML=game.html python3 bg_choices.py [RUNS] -> out_ch_<variant>_<class>.json; prints win rates when done.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 50
D7 = {"foes":2,"rest":1,"frail":1,"swarm":1,"dread":1,"dues":1}
# human pick rate when offered (replay_choices.js, 99 relic picks by the three strongest players)
HUMAN_RELICS = {"echo_chime":73,"combo_gauntlet":72,"bloodletter":67,"banner":64,"flask":64,"gambeson":44,"lucky_coin":38,"warding_bell":33,"whetstone":33,
 "barbed_buckler":33,"venom_vial":33,"hungry_blade":30,"pivot_compass":22,"overflow_chalice":20,"iron_rations":18,"shrine_bell":18,"frost_charm":17,
 "dodger_cloak":17,"tincture":0,"spite_thorns":0,"grave_tally":0,"leaper_spurs":0,"kettle":0}
VARIANTS = {"base":{"faceW":{"heal":1.0,"hot":1.1,"leech":2.1}}, "relics":{"relicPref":HUMAN_RELICS,"faceW":{"heal":1.0,"hot":1.1,"leech":2.1}}, "heal":{}, "fork":{"fork":"smart","faceW":{"heal":1.0,"hot":1.1,"leech":2.1}},
 "all":{"relicPref":HUMAN_RELICS, "faceW":{"heal":2.0,"hot":2.2,"leech":3.0}, "fork":"smart"}}
KEEP = os.environ.get('VARIANTS', ','.join(VARIANTS)).split(',')
cells = [(v, k) for v in KEEP for k in ['arcanist','engineer','armsmaster','dungeoneer']]
def run(c):
    v, k = c; label = 'ch_%s_%s' % (v, k); path = os.path.join(HERE, 'out_' + label + '.json')
    if os.path.exists(path): return
    cfg = dict(runs=RUNS, label=label, klass=k, origin='gnome', depthMods=D7, **VARIANTS[v])
    subprocess.run(['node', os.path.join(HERE, 'study_maneuver.js'), json.dumps(cfg)], cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=14400)
    print('done', label, flush=True)
with ThreadPoolExecutor(int(os.environ.get('PAR', 4))) as ex: list(ex.map(run, cells))
for v in KEEP:
    rs = [r for k in ['arcanist','engineer','armsmaster','dungeoneer'] if os.path.exists(os.path.join(HERE,'out_ch_%s_%s.json'%(v,k)))
          for r in json.load(open(os.path.join(HERE,'out_ch_%s_%s.json'%(v,k))))['res']]
    if rs: print('%-7s %4d runs  win %3.0f%%  died F1/F2/F3 %s' % (v, len(rs), 100*sum(r['result']=='VICTORY' for r in rs)/len(rs),
        '/'.join('%.0f' % (100*sum(r['result']=='GAMEOVER' and r['floor']==f for r in rs)/len(rs)) for f in (1,2,3))), flush=True)
print('ALL DONE', flush=True)
