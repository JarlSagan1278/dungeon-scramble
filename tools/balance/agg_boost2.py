# Aggregates bg_boost2.py outputs. Usage: python3 agg_boost2.py
import json, glob, os, collections
HERE = os.path.dirname(os.path.abspath(__file__))
def pct(v, q):
    if not v: return 0
    v = sorted(v); return v[min(len(v)-1, int(q*len(v)))]
groups = collections.defaultdict(list)
for p in glob.glob(os.path.join(HERE, 'out_b2_*.json')):
    lab = os.path.basename(p)[6:-5]; parts = lab.split('_')  # b2 rule [noheal] depth class bot
    bot, k, dn = parts[-1], parts[-2], parts[-3]; rule = '_'.join(parts[1:-3])
    d = json.load(open(p)); groups[(rule, dn, bot)].append((k, d)); groups[(rule, dn, bot, k)].append((k, d))
def row(key):
    runs = [r for _, d in groups[key] for r in d['res']]; turns = [t for _, d in groups[key] for t in (d.get('turns') or [])]
    n = len(runs); wins = [r for r in runs if r['result'] == 'VICTORY']
    close = sum(1 for r in wins if any(f.get('minhp', 99) <= 0.25 * f.get('pmax0', 18) for f in r['fights']))
    deaths = collections.Counter(r['floor'] for r in runs if r['result'] == 'GAMEOVER')
    fights = [f for r in runs for f in r['fights'] if f.get('done')]
    one = lambda fl: 100 * sum(1 for f in fights if f['floor'] == fl and f['turns'] == 1) / max(1, sum(1 for f in fights if f['floor'] == fl))
    boss = [f for f in fights if f['type'] in ('Boss', 'Big Boss')]; big = [f for f in fights if f['type'] == 'Big Boss']
    dm = [t['dmg'] for t in turns]; hl = [t['heal'] for t in turns]
    bigheal = 100 * sum(1 for t in turns if t['mx'] and t['heal'] >= 0.5 * t['mx']) / max(1, len(turns))
    nb3 = 100 * sum(1 for t in turns if t['nb'] >= 3) / max(1, len(turns))
    bigT = sorted(f['turns'] for f in big)
    return (f"{n:4} | {100*len(wins)/max(1,n):3.0f}% | {100*close/max(1,len(wins)):3.0f}% | {deaths[1]}/{deaths[2]}/{deaths[3]} | "
            f"{one(1):3.0f}/{one(2):3.0f}/{one(3):3.0f}% | {100*sum(1 for f in boss if f['turns']==1)/max(1,len(boss)):4.1f}% | "
            f"{bigT[len(bigT)//2] if bigT else '-'} | {pct(dm,.5)}/{pct(dm,.9)}/{pct(dm,.99)}/{max(dm) if dm else 0} | "
            f"{pct(hl,.9)}/{pct(hl,.99)}/{max(hl) if hl else 0} | {bigheal:4.1f}% | {nb3:4.1f}%")
H = "cell | runs | win | close wins | deaths F1/F2/F3 | one-turn kills F1/F2/F3 | boss one-turn | final boss turns (median) | turn dmg p50/p90/p99/max | heal p90/p99/max | turns healing 50%+ of max | turns with 3+ Boosts"
print(H); print('|'.join(['---'] * 12))
for dn in ['d7', 'd13']:
    for rule in ['mul', 'add', 'cap', 'mul_noheal', 'cap_noheal']:
        if (rule, dn, 'bb') in groups: print(f"{rule} {dn} | " + row((rule, dn, 'bb')))
    if ('mul', dn, 'b0') in groups: print(f"mul {dn} (no Boost taste) | " + row(('mul', dn, 'b0')))
print(); print('Arcanist only'); print(H)
for dn in ['d7', 'd13']:
    for rule in ['mul', 'add', 'cap', 'mul_noheal', 'cap_noheal']:
        if (rule, dn, 'bb', 'arcanist') in groups: print(f"{rule} {dn} | " + row((rule, dn, 'bb', 'arcanist')))
