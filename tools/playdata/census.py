#!/usr/bin/env python3
"""Dungeon Census numbers (Jan 2, 2027) for dungeonscramble.com/census: counts from the shared run records, the same
ones funnel.py reads (Drive "Dungeon Scramble Play Data (runs)" files, or tester exports). Writes docs/release/census.json,
which tools/site.js puts into the page. Testers are included, as in the 2026 Wrapped. Rerun it with fresh records to
update the page (then push to main with Jeremy's OK; site.yml deploys on changes to census.json).

usage: python3 tools/playdata/census.py <dir-or-files...> [--out docs/release/census.json]
"""
import json, sys, os, collections, argparse, datetime
sys.path.insert(0, os.path.dirname(__file__))
from funnel import load

ap = argparse.ArgumentParser(); ap.add_argument('paths', nargs='+'); ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '../../docs/release/census.json'))
a = ap.parse_args()
runs = [r for _, _, r in load(a.paths)]
if not runs: sys.exit('no run records found')
st = lambda r, k: (r.get('stats') or {}).get(k) or 0
ev = lambda r, name: [e for e in (r.get('events') or []) if e.get('e') == name]
norm = lambda s: (s or '').strip().title() if s and s.islower() else (s or '')
downs = collections.Counter(e.get('enemy') for r in runs for e in ev(r, 'player_down') if e.get('enemy'))
loot = collections.Counter(e.get('picked') for r in runs for e in ev(r, 'loot_pick') if e.get('picked'))
origins = collections.Counter(norm(r.get('origin')) for r in runs if r.get('origin'))
classes = collections.Counter(norm(r.get('klass')) for r in runs if r.get('klass') and r.get('klass') != 'debug')
t0 = min(r.get('startedAt') or 9e15 for r in runs); t1 = max(r.get('endedAt') or r.get('startedAt') or 0 for r in runs)
day = lambda ms: datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).strftime('%Y-%m-%d')
out = { 'from': day(t0), 'to': day(t1), 'weeks': max(1, round((t1 - t0) / 864e5 / 7)),
  'runs': len(runs), 'turns': sum(st(r, 'turnsTaken') for r in runs), 'damage': round(sum(st(r, 'damageDealt') for r in runs)),
  'foes': sum(st(r, 'encountersDefeated') for r in runs), 'bosses': sum(st(r, 'bossesDefeated') for r in runs),
  'wins': sum(1 for r in runs if r.get('outcome') == 'victory'), 'downsTotal': sum(downs.values()),
  'pocketSaves': sum(1 for r in runs for e in ev(r, 'pocket_revive') if e.get('saved')), 'closeCalls': sum(len(ev(r, 'close_call')) for r in runs),
  'longestPath': max(st(r, 'longestPath') for r in runs),
  'downs': downs.most_common(4), 'loot': loot.most_common(4), 'lootPicks': sum(loot.values()),
  'origins': origins.most_common(), 'classes': classes.most_common() }
json.dump(out, open(a.out, 'w'), indent=1)
print(json.dumps(out)[:900])
