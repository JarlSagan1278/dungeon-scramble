# Dec 20: aggregates bg_health.py (relic census, loot census, fairness) into a printed summary and out_health.json.
import json, glob, os, collections, math
HERE = os.path.dirname(os.path.abspath(__file__))
def load(label):
    p = os.path.join(HERE, 'out_' + label + '.json')
    return json.load(open(p))['res'] if os.path.exists(p) else None
def win(rs): return sum(r['result'] == 'VICTORY' for r in rs) / max(1, len(rs))
PAIRS = [('guard','dwarf'),('armsmaster','gnome'),('dungeoneer','halfling'),('arcanist','pixie')]
CAT = json.load(open(os.environ['CAT']))
out = {}
# baselines
B = {}
for k, o in PAIRS:
    r = load('bs_%s_%s' % (k, o))
    if r: B[(k, o)] = win(r)
for f in glob.glob(os.path.join(HERE, 'out_bo_*.json')):
    _, k, o = os.path.basename(f)[4:-5].split('_')
    B[(k, o)] = win(json.load(open(f))['res'])
bavg = sum(B[p] for p in PAIRS if p in B) / max(1, sum(p in B for p in PAIRS))
print('baseline (standard four, Depth 7, no relics):', ' '.join('%s %.0f%%' % (k, B[(k, o)]*100) for k, o in PAIRS if (k, o) in B), ' avg %.0f%%' % (bavg*100))
def census(prefix, items):
    rows = []
    for key, name, origin in items:
        ds, n, w = [], 0, 0
        for k, o in PAIRS:
            o2 = origin or o
            r = load('%s_%s_%s_%s' % (prefix, key, k, o2))
            if not r or (k, o2) not in B: continue
            ds.append((k, win(r) - B[(k, o2)])); n += len(r); w += sum(x['result'] == 'VICTORY' for x in r)
        if len(ds) < 4: continue
        d = sum(x for _, x in ds) / len(ds)
        rows.append(dict(name=name, origin=origin, delta=d, n=n, byClass={k: round(x*100) for k, x in ds}))
    rows.sort(key=lambda x: -x['delta'])
    return rows
def slug(s): return ''.join(ch if ch.isalnum() else '-' for ch in s.lower())
out['relics'] = census('rl', CAT['relics'])
print('\nRELICS (win-rate change vs no relic, 400 runs each; noise ~ +-5):')
for x in out['relics']: print('  %+5.1f  %-22s %-9s %s' % (x['delta']*100, x['name'], x['origin'], x['byClass']))
loot = [(slug(n), n, t) for t in ['alloy','gilded','magic'] for n in CAT[t]]
rows = census('ld', [(s, n, '') for s, n, t in loot]); tier = {n: t for s, n, t in loot}
for x in rows: x['tier'] = tier[x['name']]
out['loot'] = rows
print('\nLOOT DICE (replaces one Attack I from the start):')
for t in ['alloy','gilded','magic']:
    rs = [x for x in rows if x['tier'] == t]; med = sorted(x['delta'] for x in rs)[len(rs)//2] if rs else 0
    print(' %s (median %+.1f):' % (t, med*100))
    for x in rs: print('  %+5.1f  %-26s %s' % (x['delta']*100, x['name'], x['byClass']))
# fairness
print('\nFAIRNESS (per encounter; healthy death = died after entering at >=60% health; spike = one hit >= 40% of max health)')
fair = {}
for prof in ['r', 'x']:
    for dep in ['d0', 'd7', 'd13']:
        E = collections.defaultdict(lambda: dict(met=0, died=0, healthy=0, spike=0, maxhit=0, type='', floor=0))
        runs = []
        for f in glob.glob(os.path.join(HERE, 'out_fr_%s_%s_*.json' % (prof, dep))): runs += json.load(open(f))['res']
        if not runs: continue
        for r in runs:
            fs = r['fights']
            for j, fi in enumerate(fs):
                e = E[fi['name']]; e['met'] += 1; e['type'] = fi['type']; e['floor'] = fi['floor']
                died = j == len(fs) - 1 and r['result'] == 'GAMEOVER'
                e['died'] += died; e['healthy'] += died and fi['php0'] >= 0.6 * fi['pmax0']
                mh = (fi.get('maxDrop') or 0) / max(1, fi['pmax0']); e['spike'] += mh >= 0.4; e['maxhit'] = max(e['maxhit'], mh)
        rows = sorted(({'name': n, **e} for n, e in E.items()), key=lambda x: -x['died'] / max(1, x['met']))
        fair['%s_%s' % (prof, dep)] = dict(runs=len(runs), win=win(runs), rows=rows)
        print('\n %s bot, %s: %d runs, win %.0f%%' % ('regular' if prof == 'r' else 'expert', dep, len(runs), win(runs)*100))
        for x in rows[:14]:
            print('  %-34s F%d %-9s met %4d  death %4.1f%%  healthy %3d  spike %4.1f%%  worst hit %3.0f%%' % (x['name'][:34], x['floor'], x['type'], x['met'], x['died']/x['met']*100, x['healthy'], x['spike']/x['met']*100, x['maxhit']*100))
        sp = sorted(rows, key=lambda x: -x['spike'] / max(1, x['met']))[:5]
        print('  most spikes:', ', '.join('%s %.1f%%' % (x['name'], x['spike']/x['met']*100) for x in sp))
out['fair'] = fair
json.dump(out, open(os.path.join(HERE, 'out_health.json'), 'w'))
