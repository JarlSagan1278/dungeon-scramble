// YouTube Playables build (Dec 26), called by `node build.js --playables` once dist/playables/web/ holds the portal demo's
// index.html and art/. It splits the game script out into game.js and gives index.html a small boot script that:
//   1. starts Playgama's Bridge SDK (vendor/playgama-bridge.js; on YouTube it drives YouTube's own SDK, ytgame),
//   2. copies the YouTube cloud save into localStorage BEFORE the game reads it (the game itself only knows localStorage),
//   3. loads game.js, then tells YouTube the game is ready,
//   4. sends every change to a saved key back to YouTube (a second after a change; Bridge batches to one write per 5 s; at once on pause),
//   5. silences sound and music while YouTube pauses or mutes the game (PLATFORM_QUIET, data.js),
//   6. (Dec 27, Jeremy) gives the game window.DSPlatform: betweenRuns(done) asks for an ad when an end screen is left (Dec 29:
//      Bridge decides how often, per each platform's rules, as Playgama's required step 7 says; done() runs when it ends,
//      fails or is skipped), and
//      dailyScore(points) posts a scored Daily try to YouTube's leaderboard (Bridge leaderboard 'daily', the main one).
// Saved keys = every dungeonScramble* key except BACKUP_SKIP (logic.js): the same keys as Settings > Back Up Progress.
const fs = require('fs');
const path = require('path');

module.exports = function buildPlayables(WEB, webHtml, webScriptParts, logicSrc) {
  const m = logicSrc.match(/const BACKUP_SKIP = (\[[^\]]*\])/);
  if (!m) throw new Error('playables: BACKUP_SKIP not found in logic.js');
  const SKIP = JSON.parse(m[1].replace(/'/g, '"').replace(/\s+/g, ' '));
  const vm = webScriptParts.match(/GAME_VERSION\s*=\s*['"]([^'"]+)['"]/); const ver = vm ? vm[1] : '';
  const cm = webScriptParts.match(/COVER_ART\s*=\s*["'](art[/][^"']+)["']/); if (!cm) throw new Error('playables: title cover not found'); const cover = cm[1];
  const inline = '<script>\n' + webScriptParts + '\n</script>';
  if (webHtml.split(inline).length !== 2) throw new Error('playables: game script not found once in index.html');
  fs.writeFileSync(path.join(WEB, 'game.js'), webScriptParts, 'utf8');
  fs.copyFileSync(path.join(__dirname, 'vendor', 'playgama-bridge.js'), path.join(WEB, 'playgama-bridge.js'));
  fs.writeFileSync(path.join(WEB, 'playgama-bridge-config.json'), JSON.stringify({
    sendAnalyticsEvents: false, disableLoadingLogo: true, showLoadingText: false, game: { adaptToSafeArea: false },
    advertisement: { useAdvertisementErrorPopup: false }, // Dec 29: no gap of our own; Bridge keeps each platform's ad interval
    leaderboards: [{ id: 'daily', isMain: true }]
    // Jan 2 (Jeremy: "Use my cover art"): no Bridge logo anywhere (it covered the finished title for ~1.5 s); LOADER below
  }, null, 2), 'utf8');
  // The loading picture: a small copy of the title cover inside the page itself, with a bar where New Run will be. It comes
  // before the styles, so it shows as soon as the first few KB are in. Redraw cover_small.webp if the cover ever changes:
  // COVER_ART.webp at 430 px wide, WebP quality 38.
  const small = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'cover_small.webp')).toString('base64');
  const loaderCss = `<style>html{ background:#0d0805; }
#ds-load{ position:fixed; inset:0; z-index:2147483000; background:#0d0805; transition:opacity .2s; }
#ds-load.out{ opacity:0; pointer-events:none; }
#ds-load .c{ position:absolute; top:8px; bottom:8px; left:50%; width:calc(100% - 16px); max-width:395px; max-height:769px; transform:translateX(-50%); box-sizing:border-box; border:3px solid #1a0f08; border-radius:18px; overflow:hidden; background:#1b120b; }
#ds-load img{ display:block; width:128%; max-width:none; height:auto; margin-left:-16.9%; }
#ds-load .b{ position:absolute; left:14px; right:14px; bottom:64px; height:30px; box-sizing:border-box; border:3px solid #1a0f08; border-radius:12px; overflow:hidden; background:#3a2817; }
#ds-load .b i{ display:block; height:100%; background:#ffc933; transform-origin:0 50%; transform:scaleX(.03); transition:transform .25s linear; }
</style>`;
  const loader = `<div id="ds-load" role="progressbar" aria-label="Loading Dungeon Scramble"><div class="c"><img src="${small}" width="430" height="511" alt=""><div class="b"><i></i></div></div></div>\n`;
  const boot = `<script>
(function(){
  var GAME_VER = ${JSON.stringify(ver)}, COVER = ${JSON.stringify(cover)}, SKIP = ${JSON.stringify(SKIP)}, KEY = 'ds_save', ready = false, last = '', timer = 0, started = false;
  var ST = window.setTimeout.bind(window); // the game later makes setTimeout skip a finished run's timers (data.js); saves must not be skipped
  function synced(k){ return !!k && k.indexOf('dungeonScramble')===0 && SKIP.indexOf(k)<0; }
  function snapshot(){ var o = {}; for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(synced(k)) o[k] = localStorage.getItem(k); } return o; }
  function saveNow(flush){ clearTimeout(timer); timer = 0; if(!ready) return; try{ var b = window.bridge, s = JSON.stringify(snapshot());
    if(s!==last){ last = s; b.storage.set(KEY, s).catch(function(){ last = ''; }); }
    if(flush) b.storage.flush(); }catch(e){} } // Bridge sends what it holds to YouTube at most every 5 s, and at once on flush()
  function saveSoon(){ if(ready && !timer) timer = ST(saveNow, 1000); } // a second after the first change, even while the player keeps tapping
  var P = Storage.prototype, set = P.setItem, rem = P.removeItem, clr = P.clear;
  P.setItem = function(k, v){ set.call(this, k, v); if(this===window.localStorage && synced(String(k))) saveSoon(); };
  P.removeItem = function(k){ rem.call(this, k); if(this===window.localStorage && synced(String(k))) saveSoon(); };
  P.clear = function(){ clr.call(this); if(this===window.localStorage) saveSoon(); };
  var inAd = false;
  function applyQuiet(){ try{ var b = window.bridge, q = inAd || !b.platform.isAudioEnabled || b.platform.isPaused; if(q===window.PLATFORM_QUIET) return; window.PLATFORM_QUIET = q;
    if(q){ if(typeof musicStop==='function') musicStop(true); if(typeof audioCtx!=='undefined' && audioCtx && audioCtx.state==='running') audioCtx.suspend().catch(function(){}); }
    else { if(typeof audioCtx!=='undefined' && audioCtx && audioCtx.state==='suspended') audioCtx.resume().catch(function(){}); if(typeof musicUpdate==='function') musicUpdate(); } }catch(e){} }
  window.DSPlatform = {
    betweenRuns: function(done){
      var b = window.bridge, fin = false, t1 = 0, t2 = 0;
      function end(){ if(fin) return; fin = true; clearTimeout(t1); clearTimeout(t2); try{ b.off(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState); }catch(e){} if(inAd){ inAd = false; applyQuiet(); } done(); }
      function onState(s){ if(s==='opened' || s==='loading'){ clearTimeout(t1); if(s==='opened'){ inAd = true; applyQuiet(); } } else if(s==='closed' || s==='failed') end(); }
      try{ if(!ready || !b.advertisement.isInterstitialSupported) return done();
        b.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, onState);
        t1 = ST(end, 2500); t2 = ST(end, 75000); // nothing started: go on; an ad that never reports its end: go on anyway
        b.advertisement.showInterstitial('between_runs'); }catch(e){ end(); } },
    // Dec 30: the run's funnel for Playgama's telemetry (portalFunnel in logic.js picks a few bounded events)
    event: function(name, data){ try{ var b = window.bridge; if(ready && b.analytics) b.analytics.send(name, data||{}); }catch(e){} },
    dailyScore: function(points){ try{ var b = window.bridge; if(ready && b.leaderboards && b.leaderboards.type!=='not_available') b.leaderboards.setScore('daily', Math.round(points)).catch(function(){}); }catch(e){} }
  };
  function bar(n){ var i = document.querySelector('#ds-load i'); if(i) i.style.transform = 'scaleX(' + Math.max(.03, n/100) + ')'; }
  // the title is up: the small cover stands in until the full one is here, and the loading picture fades off it
  function unveil(){ var l = document.getElementById('ds-load'); if(!l) return;
    var im = document.querySelector('.title-cover-art'), sm = l.querySelector('img');
    if(im && !(im.complete && im.naturalWidth)){ var full = im.src, pre = new Image(); pre.onload = function(){ im.src = full; }; pre.src = full; im.src = sm.src; }
    l.className = 'out'; ST(function(){ l.remove(); }, 250); }
  function prog(n){ bar(n); try{ if(window.bridge && window.bridge.isInitialized) window.bridge.setGameLoadingProgress(n); }catch(e){} } // Dec 29: Playgama's required startup order
  // Dec 30: one retry if the download fails (Playgama logged a failed game.js load on Dec 27; that player never got in)
  // Jan 2: the download starts at once, next to the SDK's own start-up, and the code waits for whichever is last. Before,
  // game.js was only asked for after the SDK and the save had answered, so a slow SDK held up the title by all its time.
  var pct = 10, code = null, ran = false;
  function step(id){ try{ var b = window.bridge; if(b && b.isInitialized) b.analytics.send('loading_step', { step_id: id, seconds: Math.min(60, Math.round(performance.now()/100)/10) }); }catch(e){} } // where players leave while loading
  function start(){ if(started) return; started = true; prog(pct); step('sdk_ready'); go(); }
  function go(){ if(ran || !started || code===null) return; ran = true; step('code_ready'); run(code); }
  function got(text){ code = text; if(text && COVER) new Image().src = COVER; go(); } // the title's picture can load while the SDK is still busy
  function fetchGame(tries){
    try{ var x = new XMLHttpRequest(); x.open('GET', 'game.js'); x.onprogress = function(e){ if(e.lengthComputable) prog(pct = Math.min(90, 10 + Math.round(80 * e.loaded / e.total))); };
      x.onloadend = function(){ var ok = x.status===200 && x.responseText; if(!ok && tries < 1) return ST(function(){ fetchGame(tries + 1); }, 1500); got(ok ? x.responseText : ''); }; x.send(); }catch(e){ got(''); } }
  fetchGame(0);
  // Dec 30: run the code the progress download fetched. A script tag asked for game.js again, and without cache headers
  // the browser downloaded it twice (~2 s more to the title on a 1.5 Mbps phone). sourceURL keeps errors under game.js.
  function run(code){
    var s = document.createElement('script');
    var loaded = function(){ ready = !!(window.bridge && window.bridge.isInitialized); applyQuiet(); step('title'); prog(100); unveil();
      try{ var b = window.bridge, E = b.EVENT_NAME;
        b.on(E.AUDIO_STATE_CHANGED, applyQuiet);
        setInterval(function(){ try{ b.storage.flush(); }catch(e){} }, 15000); // Bridge's own 5 s timer can be skipped with a finished run's timers
        b.on(E.PAUSE_STATE_CHANGED, function(){ applyQuiet(); if(b.platform.isPaused) saveNow(true); });
        var told = false, tell = function(){ if(told) return; told = true; b.platform.sendMessage('game_ready').catch(function(){}); };
        requestAnimationFrame(function(){ requestAnimationFrame(tell); }); ST(tell, 1000); // a page in a background tab draws no frames
      }catch(e){} };
    if(code){ s.text = code + '\\n//# sourceURL=' + new URL('game.js', location.href).href; document.body.appendChild(s);
      if(typeof window.render==='function') return loaded(); s = document.createElement('script'); } // a page rule refused fetched code: load the file instead
    s.src = 'game.js'; s.onload = loaded;
    s.onerror = function(){ ST(function(){ var r = document.createElement('script'); r.src = 'game.js?r=1'; r.onload = loaded; document.body.appendChild(r); }, 1500); };
    document.body.appendChild(s); }
  document.addEventListener('visibilitychange', function(){ if(document.hidden) saveNow(true); });
  ST(start, 12000); // the SDK never answered: play anyway on this device's own storage (no cloud save this time)
  function boot(){
    try{ window.bridge.gameVersion = GAME_VER; }catch(e){} // Dec 29: errors in the console carry the build
    window.bridge.initialize().then(function(){ return window.bridge.storage.get(KEY, false); }).then(function(v){
      var o = null; if(typeof v==='string' && v){ try{ o = JSON.parse(v); }catch(e){} } else if(v && typeof v==='object') o = v;
      if(o && !started){ // the cloud save wins: it is the newest record of this player's progress
        var drop = []; for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(synced(k) && !(k in o)) drop.push(k); }
        drop.forEach(function(k){ rem.call(localStorage, k); });
        Object.keys(o).forEach(function(k){ if(synced(k) && typeof o[k]==='string') set.call(localStorage, k, o[k]); });
        last = JSON.stringify(snapshot()); }
    }).catch(function(){}).then(start); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
</script>`;
  // YouTube's own SDK must load before anything else, and only on YouTube (Bridge spots it by the host it serves games from)
  const ytsdk = `<script>if(/usercontent[.]goog$/.test(location.hostname)) document.write('<script src="https://www.youtube.com/game_api/v1"><\\/script>');</script>
<script src="playgama-bridge.js" defer></script>`;
  let html = webHtml.replace(inline, () => boot).replace(/<head>\n?/, h => h + ytsdk + '\n' + loaderCss + '\n');
  // the loading picture first in <body>, then the game's styles (they were in <head>, which holds up the first paint)
  const sa = html.indexOf('<style>', html.indexOf(loaderCss) + loaderCss.length), sb = html.lastIndexOf('</style>', html.indexOf('</head>')) + 8;
  if (sa < 0 || sb <= sa || html.split('<body>').length !== 2) throw new Error('playables: styles or <body> not found');
  const css = html.slice(sa, sb); html = (html.slice(0, sa) + html.slice(sb)).replace('<body>', () => '<body>\n' + loader + css);
  if (!html.includes('playgama-bridge.js') || html.includes(webScriptParts.slice(0, 2000))) throw new Error('playables: index.html not rewritten');
  fs.writeFileSync(path.join(WEB, 'index.html'), html, 'utf8');
  const files = []; (function walk(d){ fs.readdirSync(d).forEach(f => { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); }); })(WEB);
  const bytes = files.reduce((n, p) => n + fs.statSync(p).size, 0);
  console.log(`Built ${WEB}/ (YouTube Playables: index.html + game.js + playgama-bridge.js + art/; ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB)`);
};
