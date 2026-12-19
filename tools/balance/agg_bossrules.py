# Prints bg_bossrules.py results: win rate, deaths by floor, and per boss: fights, % lost, average turns, lowest health.
import json, glob, os, collections
HERE = os.path.dirname(os.path.abspath(__file__))
for d in ['d7', 'd13']:
    print('==', d)
    per = {}
    for v in ['base', 'rules2', 'rules3']:
        runs = []; extra = collections.Counter()
        for f in glob.glob(os.path.join(HERE, 'out_br_%s_%s_*.json' % (v, d))):
            j = json.load(open(f)); runs += j['res']; extra.update(j.get('extra') or {})
        if not runs: continue
        w = sum(r['result'] == 'VICTORY' for r in runs)
        deaths = [sum(r['result'] == 'GAMEOVER' and r['floor'] == fl for r in runs) for fl in (1, 2, 3)]
        print('%-5s %4d runs win %3.0f%%  deaths F1/F2/F3 %s  rule events %s' % (v, len(runs), 100 * w / len(runs), '/'.join('%.0f' % (100 * x / len(runs)) for x in deaths), dict(extra)))
        b = collections.defaultdict(list)
        for r in runs:
            for f in r['fights']:
                if f['type'] in ('Boss', 'Big Boss'): b[f['name'].split(',')[0]].append(f)
        per[v] = b
    names = sorted(set(per.get('base', {})) | set(per.get('rules', {})))
    print('%-22s | %-24s | %-24s | %-24s' % ('boss', 'base: n lost turns minHP', 'rules2', 'rules3'))
    for n in names:
        row = []
        for v in ['base', 'rules2', 'rules3']:
            fs = per.get(v, {}).get(n, [])
            if not fs: row.append('-'); continue
            lost = sum(f.get('died', False) for f in fs); done = [f for f in fs if f.get('done')]
            t = sum(f['turns'] for f in done) / max(1, len(done)); mh = sorted(f['minhp'] for f in fs)[len(fs) // 2]
            row.append('%4d %5.1f%% %4.1f %3d' % (len(fs), 100 * lost / len(fs), t, mh))
        print('%-22s | %-24s | %-24s | %-24s' % (n, *row))
