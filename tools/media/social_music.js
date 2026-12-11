// Music bed for social clips (Dec 11, 2026): renders N seconds of the game's own fight music offline (the 'act'
// version with drums, the boss-fight sound), full volume from the first beat, fading out over the last second.
// usage (from tools/media, after node build.js --release): node social_music.js SECONDS OUT.wav [mode]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const T = +process.argv[2] || 15, OUT = process.argv[3] || 'music.wav', MODE = process.argv[4] || 'act';
(async()=>{
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '../../dist/release/dungeon_scramble.html')); await p.waitForTimeout(800);
  const wav = await p.evaluate(async ({ T, MODE })=>{
    const SR = 44100, off = new OfflineAudioContext(2, Math.ceil(T*SR), SR);
    audioCtx = off; sfxBus = null; PREFS.sound = true; PREFS.music = true; PREFS.musicVol = 1;
    newGame('dwarf','arcanist');
    const q = t => Math.max(0, Math.round(t*SR/128)*128/SR), cues = [];
    cues.push({ t:q(0.02), run:()=>{ musicStart('dungeon', MODE); clearInterval(Music.timer); if(MODE==='act') musicSetDrums(true);
      const bl = Music.blockBeats*musicSpb(); Music.origin = 0.02 - 2*bl; const v = musicVolume(), G = Music.gain.gain;
      G.cancelScheduledValues(0); G.setValueAtTime(v, 0); G.setValueAtTime(v, Math.max(0.1, T-1.2)); G.linearRampToValueAtTime(0.0001, T-0.05); } });
    for(let t = 0.1; t < T; t += 0.2) cues.push({ t:q(t), run:()=>{ if(Music.on) musicTick(); } });
    cues.forEach(c=> off.suspend(c.t).then(()=>{ try{ c.run(); }catch(e){} off.resume(); }));
    const buf = await off.startRendering();
    const n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), out = new DataView(new ArrayBuffer(44 + n*4));
    const w = (o, s)=>{ for(let i=0;i<s.length;i++) out.setUint8(o+i, s.charCodeAt(i)); };
    w(0,'RIFF'); out.setUint32(4, 36+n*4, true); w(8,'WAVE'); w(12,'fmt '); out.setUint32(16,16,true); out.setUint16(20,1,true); out.setUint16(22,2,true);
    out.setUint32(24,SR,true); out.setUint32(28,SR*4,true); out.setUint16(32,4,true); out.setUint16(34,16,true); w(36,'data'); out.setUint32(40,n*4,true);
    for(let i=0;i<n;i++){ out.setInt16(44+i*4, Math.max(-1,Math.min(1,L[i]))*32767, true); out.setInt16(46+i*4, Math.max(-1,Math.min(1,R[i]))*32767, true); }
    const bytes = new Uint8Array(out.buffer); let s = ''; for(let i=0;i<bytes.length;i+=0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i+0x8000));
    return btoa(s);
  }, { T, MODE });
  fs.writeFileSync(OUT, Buffer.from(wav, 'base64')); console.log(OUT, T + 's', MODE); await b.close();
})();
