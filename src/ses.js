// Bütün sesler WebAudio ile üretilir, ses dosyası yok.
let ctx, ana, yanki, gurultu;
let seviye = 0.8;

export function sesBaslat() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  const kis = ctx.createDynamicsCompressor();
  kis.threshold.value = -14; kis.ratio.value = 5;
  ana = ctx.createGain(); ana.gain.value = seviye;
  ana.connect(kis).connect(ctx.destination);

  gurultu = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const g = gurultu.getChannelData(0);
  for (let i = 0; i < g.length; i++) g[i] = Math.random() * 2 - 1;

  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = ir.getChannelData(k);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  const conv = ctx.createConvolver(); conv.buffer = ir;
  yanki = ctx.createGain(); yanki.gain.value = 0.35;
  yanki.connect(conv).connect(ana);

  // rüzgâr
  const r = ctx.createBufferSource(); r.buffer = gurultu; r.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = 0.8;
  const rg = ctx.createGain(); rg.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lg = ctx.createGain(); lg.gain.value = 160;
  lfo.connect(lg).connect(f.frequency); lfo.start();
  r.connect(f).connect(rg).connect(ana); r.start();
}
export const sesSeviye = v => { seviye = v; if (ana) ana.gain.value = v; };
export const sesDur = () => ctx?.suspend();

function cikis(pan, yan) {
  const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  p.connect(ana); if (yan) p.connect(yanki);
  return p;
}
function hisir({ sure, kazanc, tip = 'lowpass', f0, f1 = f0, q = 0.7, pan = 0, yan = true, gec = 0, atak = 0.002 }) {
  if (!ctx) return;
  const t = ctx.currentTime + gec;
  const s = ctx.createBufferSource(); s.buffer = gurultu;
  const f = ctx.createBiquadFilter(); f.type = tip; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + sure);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(kazanc, t + atak);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  s.connect(f).connect(g).connect(cikis(pan, yan));
  s.start(t, Math.random()); s.stop(t + sure + 0.02);
}
function ton({ sure, kazanc, f0, f1 = f0, tip = 'sine', pan = 0, yan = true, gec = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + gec;
  const o = ctx.createOscillator(); o.type = tip;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sure);
  const g = ctx.createGain();
  g.gain.setValueAtTime(kazanc, t); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
  o.connect(g).connect(cikis(pan, yan)); o.start(t); o.stop(t + sure + 0.02);
}

export const ses = {
  ates() {
    hisir({ sure: 0.5, kazanc: 1.3, f0: 7000, f1: 220 });
    hisir({ sure: 0.05, kazanc: 0.9, tip: 'highpass', f0: 2500 });
    ton({ sure: 0.28, kazanc: 1.2, f0: 150, f1: 34 });
  },
  pompa() {
    hisir({ sure: 0.07, kazanc: 0.5, tip: 'bandpass', f0: 1700, q: 2.5, yan: false });
    hisir({ sure: 0.08, kazanc: 0.6, tip: 'bandpass', f0: 2500, q: 2.5, yan: false, gec: 0.15 });
  },
  fisek() {
    hisir({ sure: 0.05, kazanc: 0.35, tip: 'bandpass', f0: 2900, q: 4, yan: false });
    ton({ sure: 0.05, kazanc: 0.12, f0: 420, f1: 260, tip: 'square', yan: false });
  },
  bos() { hisir({ sure: 0.03, kazanc: 0.4, tip: 'bandpass', f0: 3400, q: 5, yan: false }); },
  tisla(pan, k = 1) { hisir({ sure: 0.55, kazanc: 0.3 * k, tip: 'highpass', f0: 5200, f1: 2600, pan, atak: 0.12 }); },
  atil(pan) { hisir({ sure: 0.22, kazanc: 0.45, tip: 'bandpass', f0: 900, f1: 3200, pan }); },
  isabet() { hisir({ sure: 0.12, kazanc: 0.6, f0: 1400, f1: 300, yan: false }); ton({ sure: 0.05, kazanc: 0.16, f0: 1300, f1: 900, yan: false }); },
  olum(pan, buyuk) {
    hisir({ sure: 0.35, kazanc: 0.9, f0: 1000, f1: 90, pan });
    ton({ sure: buyuk ? 0.7 : 0.25, kazanc: 0.8, f0: buyuk ? 90 : 190, f1: 30, pan });
    ton({ sure: 0.11, kazanc: 0.18, f0: 1900, f1: 1500, yan: false });
  },
  isirik() { ton({ sure: 0.22, kazanc: 0.9, f0: 210, f1: 50, tip: 'triangle' }); hisir({ sure: 0.15, kazanc: 0.7, f0: 2400, f1: 300 }); },
  toprak(pan) { hisir({ sure: 0.8, kazanc: 0.4, f0: 420, f1: 70, pan, atak: 0.08 }); },
  boru() {
    for (const [f, k] of [[73, .32], [110, .2], [146.8, .13]]) ton({ sure: 2.6, kazanc: k, f0: f, f1: f * 0.985, tip: 'sawtooth' });
  },
  son(iyi) { (iyi ? [146.8, 185, 220, 293.7] : [146.8, 138.6, 110, 73]).forEach((f, i) => ton({ sure: 1.8, kazanc: 0.25, f0: f, tip: 'triangle', gec: i * 0.24 })); },
  adim() { hisir({ sure: 0.07, kazanc: 0.12, f0: 700, f1: 200, yan: false }); },
  dum(k = 1) { ton({ sure: 0.3, kazanc: 0.5 * k, f0: 105, f1: 48 }); },
  tek(k = 1) { hisir({ sure: 0.06, kazanc: 0.16 * k, tip: 'bandpass', f0: 1900, q: 1.5 }); },
};

// 9/8 aksak davul: savaş sürerken çalar
const D = [1, 0, 2, 0, 1, 0, 2, 2, 2];
let vurus = 0, sayac = 0;
export function davul(dt, siddet) {
  if (!ctx || siddet <= 0) return;
  sayac -= dt;
  if (sayac > 0) return;
  sayac += 0.155;
  const v = D[vurus = (vurus + 1) % 9];
  if (v === 1) ses.dum(siddet); else if (v === 2) ses.tek(siddet);
}
