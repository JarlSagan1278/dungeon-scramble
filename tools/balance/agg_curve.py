# Prints the bg_curve.py table (win rate and run length by Depth, old vs new) and writes curve.json for charting.
import json, glob, os, collections, statistics as st
rows = collections.defaultdict(list)
for p in glob.glob('out_cv_*.json'):
    _, b, d, k = p[:-5].split('_')[1:]
    rows[(b, int(d[1:]))] += json.load(open(p))['res']
out = []
print('depth | old win  deaths F1/F2/F3  final boss turns | new win  deaths F1/F2/F3  final boss turns')
for d in sorted({k[1] for k in rows}):
    line = 'd%-3d |' % d; rec = {'depth': d}
    for b in ('old', 'new'):
        runs = rows.get((b, d), []); n = len(runs)
        if not n: line += '  -  |'; continue
        w = sum(1 for r in runs if r['result'] == 'VICTORY')
        dth = [sum(1 for r in runs if r['result'] == 'GAMEOVER' and r['floor'] == f) for f in (1, 2, 3)]
        fin = sorted(f['turns'] for r in runs for f in r['fights'] if f['type'] == 'Big Boss' and f.get('done'))
        rec[b] = dict(runs=n, win=round(100*w/n, 1), deaths=[round(100*x/n, 1) for x in dth], finalTurns=st.median(fin) if fin else None)
        line += ' %3.0f%%  %s  %s |' % (100*w/n, '/'.join('%.0f' % (100*x/n) for x in dth), rec[b]['finalTurns'])
    print(line); out.append(rec)
json.dump(out, open(os.environ.get('CURVE_OUT', '/dev/null'), 'w'), indent=1)
