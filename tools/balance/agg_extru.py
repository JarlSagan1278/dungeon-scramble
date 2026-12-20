# Reads out_ex_*.json from bg_extru.py: per variant, bot and depth, the forced Big Boss fight's numbers.
import json, glob, collections
R = collections.defaultdict(list)
for f in glob.glob('out_ex_*.json'):
    p = f[7:-5].split('_'); v = '_'.join(p[:-3]); R[(v, p[-3], p[-2])] += json.load(open(f))['res']
BOSS = {'ref_toad':'Toadtaur Wizard', 'ref_myc':'Myceleus'}
for prof in ['x', 'r']:
    for dep in ['d0', 'd7', 'd13']:
        print('\n%s bot, %s' % ('expert' if prof == 'x' else 'regular', dep))
        print('  %-9s %5s %5s %6s %7s %6s %6s %6s %5s' % ('variant','runs','win','met','death','healthy','spike','worst','turns'))
        for v in ['asis','m1','cap6','pull6','ref_toad','ref_myc']:
            rs = R.get((v, prof, dep));
            if not rs: continue
            name = BOSS.get(v, 'Extruzeon')
            fs = [fi for r in rs for fi in r.get('fights', []) if fi['type'] == 'Big Boss' and fi['name'].startswith(name)]
            met = len(fs) or 1; died = sum(bool(f.get('died')) for f in fs)
            healthy = sum(bool(f.get('died')) and f['php0'] >= 0.6 * f['pmax0'] for f in fs)
            mh = [(f.get('maxDrop') or 0) / max(1, f['pmax0']) for f in fs]
            win = sum(r['result'] == 'VICTORY' for r in rs) / len(rs)
            print('  %-9s %5d %4.0f%% %6d %6.1f%% %6.1f%% %5.1f%% %5.0f%% %5.1f' % (v, len(rs), win*100, len(fs), died/met*100,
                  healthy/met*100, sum(x >= 0.4 for x in mh)/met*100, max(mh or [0])*100, sum(f['turns'] for f in fs)/met))
