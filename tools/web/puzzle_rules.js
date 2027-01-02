// The path and damage rules of the browser path puzzle (docs/release/puzzle_site, tools/web/puzzle_export.js), a copy of
// the game's canSelect + computePathEffects for plain trays: no relics, no class, no foe rule, no Minions, no Swap/Reroll.
// tools/web/puzzle_export.js checks it against the real game on every legal path of every puzzle.
(function (root) {
  const RC = i => ({ r: Math.floor(i / 4), c: i % 4 });
  const N = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1, D = (a, b) => Math.abs(a.r - b.r) === 1 && Math.abs(a.c - b.c) === 1;
  const L = (a, b) => (a.r === b.r && Math.abs(a.c - b.c) === 2) || (a.c === b.c && Math.abs(a.r - b.r) === 2);
  const NEIGH = new Set(['hit', 'combo', 'block', 'hot', 'dot']), MAN = new Set(['dodge', 'leap', 'pivot']);
  function canStep(tray, path, i) {
    if (path.includes(i) || tray[i].type === 'blank') return false;
    if (!path.length) return true;
    const last = path[path.length - 1], t = tray[last].type, a = RC(last), b = RC(i);
    return t === 'dodge' ? D(a, b) : t === 'leap' ? L(a, b) : t === 'pivot' ? (N(a, b) || D(a, b)) : N(a, b);
  }
  function neighbors(tray, i) { const { r, c } = RC(i), out = [];
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => { if (y >= 0 && y < 4 && x >= 0 && x < 4 && NEIGH.has(tray[y * 4 + x].type)) out.push(y * 4 + x); }); return out; }
  function steps(tray, path) { let mult = 1;
    return path.map(i => { const f = tray[i], v = f.value || 0; let dmg = 0, mul = mult, nb = [];
      if (f.type === 'hit') dmg = v * mult; else if (f.type === 'combo') { nb = neighbors(tray, i); dmg = v * (1 + nb.length) * mult; }
      if (f.type === 'boost') mult = v; else if (!MAN.has(f.type)) mult = 1;
      return { i, type: f.type, dmg, mul, nb }; }); }
  const damage = (tray, path) => steps(tray, path).reduce((a, s) => a + s.dmg, 0);
  root.PuzzleRules = { canStep, steps, damage, neighbors };
})(typeof window !== 'undefined' ? window : globalThis);
