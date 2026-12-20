# Reads bg_buff.py's out_b_*.json: win rate per cell vs its baseline (base, or baseopen for Inductive Step).
import json, glob, collections, math
R = collections.defaultdict(list)
for f in glob.glob('out_b_*.json'):
    lab = f[6:-5]; cell = lab.rsplit('_', 1)[0]; R[cell] += json.load(open(f))['res']
def win(rs): return sum(r['result'] == 'VICTORY' for r in rs) / max(1, len(rs))
def se(p, n): return math.sqrt(p * (1 - p) / max(1, n)) * 100
for b in ['base', 'baseopen']:
    if R.get(b): print('%-24s %4d runs  win %5.1f%%' % (b, len(R[b]), win(R[b]) * 100))
print()
for cell in sorted(R):
    if cell.startswith('base'): continue
    b = 'baseopen' if cell == 'rl_shrine_bell' else 'base'
    rs = R[cell]; d = (win(rs) - win(R[b])) * 100; n = len(rs)
    print('%-24s %4d runs  win %5.1f%%  vs %s %+5.1f  (+-%.0f)' % (cell, n, win(rs) * 100, b, d, 2 * math.hypot(se(win(rs), n), se(win(R[b]), len(R[b])))))
