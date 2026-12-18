# Prints the bg_boost3.py tables: per rule and depth, then boss by boss.
import json, glob, collections, statistics as st
rows = collections.defaultdict(lambda: {'runs': [], 'turns': []})
for p in glob.glob('out_b3_*.json'):
    _, rule, dep, k = p[:-5].split('_')[1:]
    d = json.load(open(p)); r = rows[(rule, dep)]; r['runs'] += d['res']; r['turns'] += d.get('turns') or []
RULES = ['today','mul','add','cap','half','sqrt','log']
def pct(a, b): return '%3.0f%%' % (100*a/b) if b else '  - '
def q(a, f): a = sorted(a); return a[min(len(a)-1, int(len(a)*f))] if a else 0
print('rule dep | runs win | boss fights lost F1/F2/F3 | boss HP lost (avg %% of max) | boss 1-turn kills | final boss turns | turn dmg p90/p99/max | heal max | 3+ Boost turns')
for dep in ['d7','d13']:
    for rule in RULES:
        r = rows.get((rule, dep))
        if not r or not r['runs']: continue
        runs = r['runs']; n = len(runs); w = sum(x['result']=='VICTORY' for x in runs)
        bf = [f for x in runs for f in x['fights'] if f['type'] in ('Boss','Big Boss')]
        lost = []
        for fl in (1,2,3):
            fs = [f for f in bf if f['floor']==fl]; lost.append(pct(sum(1 for f in fs if f.get('died')), len(fs)))
        hpl = [100*(f['php0']-f['minhp'])/max(1,f['pmax0']) for f in bf]
        one = [f for f in bf if f.get('done') and f['turns']<=1]
        fin = [f['turns'] for f in bf if f['type']=='Big Boss' and f.get('done')]
        dm = [t['dmg'] for t in r['turns']]; hl = [t['heal'] for t in r['turns']]
        print('%-5s %-3s | %4d %3.0f%% | %s | %4.0f%% | %s | %s | %d/%d/%d | %d | %s' % (rule, dep, n, 100*w/n, '/'.join(lost), st.mean(hpl) if hpl else 0,
              pct(len(one), len([f for f in bf if f.get('done')])), st.median(fin) if fin else '-', q(dm,.9), q(dm,.99), max(dm or [0]), max(hl or [0]),
              pct(sum(1 for t in r['turns'] if t['nb']>=3), len(r['turns']))))
    print()
print('Boss by boss: share of fights lost (fights) per rule')
for dep in ['d7','d13']:
    names = sorted({f['name'] for (ru, de), r in rows.items() if de==dep for x in r['runs'] for f in x['fights'] if f['type'] in ('Boss','Big Boss')})
    print(dep, ' '.join('%-6s' % ru for ru in RULES))
    for nm in names:
        cells = []
        for ru in RULES:
            r = rows.get((ru, dep)); fs = [f for x in (r['runs'] if r else []) for f in x['fights'] if f['name']==nm]
            cells.append('%s(%d)' % (pct(sum(1 for f in fs if f.get('died')), len(fs)).strip(), len(fs)))
        print('  %-34s %s' % (nm[:34], ' '.join('%-9s' % c for c in cells)))
