// The loading picture (Jan 2, Jeremy: "Use my cover art"): a small copy of the title cover inside the page itself, with a bar
// where New Run will be. It comes before the game's styles, so it shows as soon as the first few KB are in, and fades off the
// title once that is up. Used by the web builds (build.js: playtest, itch demo, portal) and the Playgama/YouTube build
// (tools/playables/web.js, whose bar fills with the real download; the others can't measure theirs, so a block slides along).
// If the cover ever changes, redraw tools/cover_small.webp: src/art/COVER_ART.webp at 430 px wide, WebP quality 38.
const fs = require('fs');
const path = require('path');
const CSS = `<style>html{ background:#0d0805; }
#ds-load{ position:fixed; inset:0; z-index:2147483000; background:#0d0805; transition:opacity .2s; }
#ds-load.out{ opacity:0; pointer-events:none; }
#ds-load .c{ position:absolute; top:8px; bottom:8px; left:50%; width:calc(100% - 16px); max-width:395px; max-height:769px; transform:translateX(-50%); box-sizing:border-box; border:3px solid #1a0f08; border-radius:18px; overflow:hidden; background:#1b120b; }
#ds-load img{ display:block; width:128%; max-width:none; height:auto; margin-left:-16.9%; }
#ds-load .b{ position:absolute; left:14px; right:14px; bottom:64px; height:30px; box-sizing:border-box; border:3px solid #1a0f08; border-radius:12px; overflow:hidden; background:#3a2817; }
#ds-load .b i{ display:block; height:100%; background:#ffc933; transform-origin:0 50%; transform:scaleX(.03); transition:transform .25s linear; }
#ds-load .b.slide i{ width:30%; transform:none; border-radius:8px; animation:dsLoadSlide 1.3s ease-in-out infinite alternate; }
@keyframes dsLoadSlide{ to{ transform:translateX(233%); } }
@media (prefers-reduced-motion: reduce){ #ds-load .b.slide i{ animation:none; transform:translateX(116%); } }
</style>`;
// The title is up: the small cover stands in until the full one is here, and the loading picture fades off it.
// Takes the page's own setTimeout (the game's skips a finished run's timers).
const UNVEIL = `function dsUnveil(ST){ var l = document.getElementById('ds-load'); if(!l) return;
    var im = document.querySelector('.title-cover-art'), sm = l.querySelector('img');
    if(im && !(im.complete && im.naturalWidth)){ var full = im.src, pre = new Image(); pre.onload = function(){ im.src = full; }; pre.src = full; im.src = sm.src; }
    l.className = 'out'; ST(function(){ l.remove(); }, 250); }`;
function withLoader(html, slide) {
  const small = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'cover_small.webp')).toString('base64');
  const div = `<div id="ds-load" role="progressbar" aria-label="Loading Dungeon Scramble"><div class="c"><img src="${small}" width="430" height="511" alt=""><div class="b${slide ? ' slide' : ''}"><i></i></div></div></div>\n`;
  const end = html.indexOf('</head>'), a = html.indexOf('<style>'), b = html.lastIndexOf('</style>', end) + 8, body = html.indexOf('<body>', end);
  if (a < 0 || b <= a || end < b || body < 0) throw new Error('loading picture: styles or <body> not found');
  // the game's styles move from <head>, where they hold up the first paint, to just after the picture
  return html.slice(0, a) + CSS + html.slice(b, body) + '<body>\n' + div + html.slice(a, b) + html.slice(body + 6);
}
module.exports = { withLoader, UNVEIL };
