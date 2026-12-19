# Prints the bg_depthgrow.py tables.
import json, glob, collections, statistics as st
rows = collections.defaultdict(list)
for p in glob.glob('out_dg_*.json'):
    _, rule, grow, dep, k = p[:-5].split('_')[1:]
    rows[(rule, grow, dep)] += json.load(open(p))['res']
def pct(a, b): return '%3.0f%%' % (100*a/b) if b else '  - '
print('rule  grow dep | runs win | deaths F1/F2/F3 (share of runs) | boss fights lost F1/F2/F3 | lowest HP in run (median %% of max) | close wins (<=25%%) | final boss turns')
for dep in ['d7','d13','d19']:
    for rule, grow in [('today','flat'),('max','flat'),('max','g15'),('max','g25')]:
        runs = rows.get((rule, grow, dep))
        if not runs: continue
        n = len(runs); wins = [r for r in runs if r['result']=='VICTORY']
        deaths = '/'.join(pct(sum(1 for r in runs if r['result']=='GAMEOVER' and r['floor']==f), n).strip() for f in (1,2,3))
        bf = [f for r in runs for f in r['fights'] if f['type'] in ('Boss','Big Boss')]
        bl = '/'.join(pct(sum(1 for f in bf if f['floor']==fl and f.get('died')), sum(1 for f in bf if f['floor']==fl)).strip() for fl in (1,2,3))
        low = [min(100*f['minhp']/max(1,f['pmax0']) for f in r['fights']) for r in wins if r['fights']]
        fin = sorted(f['turns'] for f in bf if f['type']=='Big Boss' and f.get('done'))
        print('%-5s %-4s %-3s | %4d %3.0f%% | %-13s | %-13s | %3.0f%% | %s | %s' % (rule, grow, dep, n, 100*len(wins)/n, deaths, bl,
              st.median(low) if low else 0, pct(sum(1 for x in low if x<=25), len(low)), fin[len(fin)//2] if fin else '-'))
    print()
