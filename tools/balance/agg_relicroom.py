# Prints the bg_relicroom.py tables.
import json, glob, collections, statistics as st
rows = collections.defaultdict(list)
for p in glob.glob('out_rr_*.json'):
    _, rule, room, dep, k = p[:-5].split('_')[1:]
    rows[(rule, room, dep)] += json.load(open(p))['res']
def pct(a, b): return '%3.0f%%' % (100*a/b) if b else '  - '
print('rule  room dep | runs win | deaths F1/F2/F3 (share of runs) | boss fights lost F1/F2/F3 | relics/run | loot offers/run | fights/run | max HP at end')
for rule in ['today','sqrt','max']:
    for dep in ['d0','d7','d13']:
        for room in ['base','rr','rrx']:
            runs = rows.get((rule, room, dep))
            if not runs: continue
            n = len(runs); w = sum(r['result']=='VICTORY' for r in runs)
            deaths = '/'.join(pct(sum(1 for r in runs if r['result']=='GAMEOVER' and r['floor']==f), n).strip() for f in (1,2,3))
            bf = [f for r in runs for f in r['fights'] if f['type'] in ('Boss','Big Boss')]
            bl = '/'.join(pct(sum(1 for f in bf if f['floor']==fl and f.get('died')), sum(1 for f in bf if f['floor']==fl)).strip() for fl in (1,2,3))
            print('%-5s %-4s %-3s | %4d %3.0f%% | %-14s | %-14s | %.1f | %.1f | %.1f | %.0f' % (rule, room, dep, n, 100*w/n, deaths, bl,
                  st.mean(len(r.get('relicsEnd') or []) for r in runs), st.mean(len(r.get('offers') or []) for r in runs),
                  st.mean(len(r['fights']) for r in runs), st.mean(r.get('maxHp') or 0 for r in runs)))
        print()
