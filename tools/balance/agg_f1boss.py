# Prints the Dec 24 Floor 1 boss table from out_f1_*.json (bg_f1boss.py).
import json, glob, collections
T = collections.defaultdict(lambda: dict(reach=0, died=0, down=0, lost=0.0, arrive=0.0, turns=0))
for p in glob.glob('out_f1_*.json'):
    _, b, prof = p[:-5].split('_')[1:4] if False else p[:-5].split('_')[:3]
    b, prof = p[:-5].split('_')[2], p[:-5].split('_')[3]
    d = json.load(open(p))
    for r in d['res']:
        f = [x for x in r['fights'] if x['floor'] == 1 and x['type'] == 'Boss']
        if not f: continue
        f = f[0]; c = T[(b, prof)]; mx = r.get('maxHp') or 20
        c['reach'] += 1; c['died'] += bool(f.get('died')); c['down'] += f['minhp'] <= 0
        c['lost'] += (f['php0'] - f['minhp']) / mx; c['arrive'] += f['php0'] / mx; c['turns'] += f.get('turns', 0)
print('boss   prof  reached  died%  down%  lost%max  arrive%  turns')
for (b, prof), c in sorted(T.items(), key=lambda x: (x[0][1], x[0][0])):
    n = c['reach']; print('%-6s %-4s %6d %6.1f %6.1f %8.0f %8.0f %6.1f' % (b, prof, n, 100*c['died']/n, 100*c['down']/n, 100*c['lost']/n, 100*c['arrive']/n, c['turns']/n))
