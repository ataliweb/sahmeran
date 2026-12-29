import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { kemikler, dunyaDondur, kolUzat, elCevir, kivir } from './iskelet.js';
import { zemin, isin, gorur, it, ODA } from './sekil.js';
import { tufekYap } from './silahlar.js';
import { ses } from './ses.js';
const V = () => new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), R = a => (Math.random() * 2 - 1) * a;
const fark = (a, b) => { let d = (a - b) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return d; };
// Işının a-b çubuğuna en yakın geçişi
export function isinCubuk(o, d, a, b, r) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = o.x - a.x, wy = o.y - a.y, wz = o.z - a.z, A = ux * ux + uy * uy + uz * uz, B = ux * d.x + uy * d.y + uz * d.z, D = ux * wx + uy * wy + uz * wz, E = d.x * wx + d.y * wy + d.z * wz, n = A - B * B;
  let s = n > 1e-6 ? Math.max(0, Math.min(1, (D - B * E) / n)) : 0; const t = Math.max(0, B * s - E), x = wx + d.x * t - ux * s, y = wy + d.y * t - uy * s, z = wz + d.z * t - uz * s; return x * x + y * y + z * z < r * r ? Math.max(0, t - r * .7) : Infinity;
}
export class Askerler {
  constructor(sahne, glb, M, efekt) { Object.assign(this, { sahne, glb, M, efekt, l: [] }); glb.scene.traverse(o => { if (o.isMesh) { o.material.roughness = .85; o.material.color.set(0x7d7662); o.material.metalness = .08; } }); this.flas = new THREE.PointLight(0xffb45a, 0, 13, 1.7); sahne.add(this.flas); }
  temizle() { for (const a of this.l) { this.sahne.remove(a.kok, a.s.g); } this.l = []; }
  ekle(x, z, yaw, dev) {
    const kok = new THREE.Group(), m = clone(this.glb.scene); kok.add(m); this.sahne.add(kok); m.updateMatrixWorld(true); const k = kemikler(m);
    if (k.LeftArm.getWorldPosition(V()).x > k.RightArm.getWorldPosition(V()).x) { const i = new THREE.Group(); kok.remove(m); i.add(m); i.rotation.y = Math.PI; kok.add(i); kok.updateMatrixWorld(true); }
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    kivir(k, 'Right', .95, .5); kivir(k, 'Left', .75); const pq = Object.entries(k).filter(([n]) => /Hand(Index|Middle|Ring|Pinky)/.test(n)).map(([n, b]) => [b, b.quaternion.clone()]);
    const mix = new THREE.AnimationMixer(m), h = {}; for (const n of ['Idle', 'Walk', 'Run']) { h[n] = mix.clipAction(this.glb.animations.find(a => a.name === n)); h[n].play(); h[n].setEffectiveWeight(n === 'Idle' ? 1 : 0); } mix.update(Math.random() * 3);
    const s = tufekYap(this.M); s.g.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.sahne.add(s.g);
    this.l.push({ x, z, y: zemin(x, z), vx: 0, vz: 0, yaw, ny: yaw, np: 0, kok, k, pq, mix, h, s, can: 100, durum: 'bekle', t: 0, ates: 1, seri: 0, hx: x, hz: z, gz: 0, tep: 0, sars: 0, son: 0, dal: 0, dev, bas: V(), ko: V(), kal: V(), aL: V(), aR: V(), ev: { x, z } });
  }
  get canli() { return this.l.filter(a => a.durum !== 'oldu').length; }
  uyandir(x, z, r) { for (const a of this.l) if (a.durum === 'bekle' && Math.hypot(a.x - x, a.z - z) < r) { a.durum = 'savas'; a.ates = .5 + Math.random() * .6; } }
  guncelle(dt, oy, iz, vur) {
    this.flas.intensity *= Math.exp(-26 * dt); const G = { x: oy.x, y: oy.y + 1.35, z: oy.z };
    for (const a of this.l) {
      const dx = oy.x - a.x, dz = oy.z - a.z, d = Math.hypot(dx, dz); a.gorT = a.gor ? 1.5 : (a.gorT || 0) - dt; a.kok.visible = a.s.g.visible = d < 46 && (d < 17 || a.gorT > 0); if (d > 46) continue;
      if (a.durum === 'oldu') { this.dus(a, dt); continue; }
      a.gz -= dt; const goz = { x: a.x, y: a.y + 1.55, z: a.z }; if (a.gz <= 0) { a.gz = .18 + Math.random() * .1; a.gor = oy.can > 0 && d < 44 && gorur(goz, G); if (a.gor) a.sonG = { x: oy.x, z: oy.z }; }
      const ha = Math.atan2(-dx, -dz); let hedef = a.yaw, hiz = 0, mx = 0, mz = 0;
      if (a.durum === 'bekle') { a.t += dt; hedef = a.ev.yaw ??= a.yaw; hedef += Math.sin(a.t * .4 + a.ev.x) * .5; if (a.gor && ((d < 17 && Math.abs(fark(ha, a.ny)) < 1.05) || d < 3.5)) { a.farket = (a.farket || 0) + dt * (d < 8 ? 3 : 1.4); if (a.farket > .7) this.uyandir(a.x, a.z, 11); } }
      else if (oy.can > 0) {
        a.dal -= dt; a.ates -= dt;
        if (a.gor) { hedef = ha; if (a.dal <= 0) { a.dal = 1.1 + Math.random() * 1.7; const ac = ha + (Math.random() < .5 ? 1 : -1) * (1 + Math.random() * .7) , u = d > 13 ? 3 : d < 6 ? -3 : 0, b = Math.random() < .3 ? 0 : 1.5 + Math.random() * 2.5; a.hx = a.x - Math.sin(ac) * b - Math.sin(ha) * u; a.hz = a.z - Math.cos(ac) * b - Math.cos(ha) * u; } hiz = 2.7; }
        else { // gölgesini izle: oyuncunun geçtiği, buradan görülen en yeni nokta
          hiz = 3.5; if (a.dal <= 0) { a.dal = .5; for (let i = iz.length - 1; i >= 0 && i > iz.length - 34; i--) { const p = iz[i]; if (Math.hypot(p.x - a.x, p.z - a.z) < 24 && gorur(goz, { x: p.x, y: p.y + 1.2, z: p.z })) { a.hx = p.x; a.hz = p.z; break; } } } hedef = Math.atan2(a.x - a.hx, a.z - a.hz); if (Math.hypot(a.hx - a.x, a.hz - a.z) < .6) hedef = a.ny + dt * 1.5; }
        const ex = a.hx - a.x, ez = a.hz - a.z, e = Math.hypot(ex, ez); if (e > .4) { mx = ex / e * hiz; mz = ez / e * hiz; } else hiz = 0;
        for (const b of this.l) if (b !== a && b.durum !== 'oldu') { const ux = a.x - b.x, uz = a.z - b.z, u = Math.hypot(ux, uz); if (u < 1.6 && u > .01) { mx += ux / u * 2; mz += uz / u * 2; } }
        if (a.gor && a.ates <= 0 && Math.abs(fark(ha, a.ny)) < .25 && a.sars < .3) { if (a.seri <= 0) a.seri = 3 + Math.floor(Math.random() * 3); this.atesEt(a, oy, G, d, vur); a.seri--; a.ates = a.seri > 0 ? .115 : 1 + Math.random() * 1.2; }
      }
      const kk = 1 - Math.exp(-8 * dt); a.vx += (mx - a.vx) * kk; a.vz += (mz - a.vz) * kk; const px = a.x, pz = a.z; a.x += a.vx * dt; a.z += a.vz * dt; it(a, .42); const gh = Math.hypot(a.x - px, a.z - pz) / dt; a.y += (zemin(a.x, a.z) - a.y) * Math.min(1, dt * 14); a.gh = (a.gh || 0) + (Math.min(5, gh) - (a.gh || 0)) * Math.min(1, dt * 9);
      if (hiz > 0 && gh < .5) a.dal = Math.min(a.dal, .15);
      // Bacaklar gidiş yönüne, gövde hedefe
      a.ny += fark(hedef, a.ny) * Math.min(1, dt * 7); let by = a.ny, ters = 1; if (a.gh > .7) { by = Math.atan2(-a.vx, -a.vz); if (Math.abs(fark(by, a.ny)) > 1.85) { by += Math.PI; ters = -1; } } a.yaw += fark(by, a.yaw) * Math.min(1, dt * 8);
      const hr = Math.max(0, Math.min(1, (a.gh - 1.8) / 1.6)), hw = Math.min(1, a.gh / 1) * (1 - hr); a.h.Run.setEffectiveWeight(hr); a.h.Walk.setEffectiveWeight(hw); a.h.Idle.setEffectiveWeight(Math.max(0, 1 - hr - hw)); a.h.Run.timeScale = ters * Math.max(.6, a.gh / 4.2); a.h.Walk.timeScale = ters * Math.max(.6, a.gh / 1.6); a.mix.update(dt);
      a.kok.position.set(a.x, a.y, a.z); a.kok.rotation.y = a.yaw; a.kok.updateMatrixWorld(true);
      this.adimSes(a, oy, dt, d); if (a.kok.visible) this.poz(a, dt, G, d);
    }
  }
  adimSes(a, oy, dt, d) { a.yol = (a.yol || 0) + a.gh * dt; if (a.yol > 1.5) { a.yol = 0; if (d < 18) ses.adim(false, .8 / (1 + d * .2)); } }
  poz(a, dt, G, d) {
    const k = a.k, tw = Math.max(-1.5, Math.min(1.5, fark(a.ny, a.yaw))); a.sars *= Math.exp(-7 * dt); a.tep *= Math.exp(-14 * dt);
    for (const n of ['Spine', 'Spine1', 'Spine2']) { dunyaDondur(k[n], Q.setFromAxisAngle(Y, tw / 3)); if (a.sars > .02 && a.sy) dunyaDondur(k[n], Q.setFromAxisAngle(a.sy, a.sars * .2)); }
    const sv = a.durum === 'savas'; a.kald = (a.kald ?? 0) + ((sv ? 1 : 0) - (a.kald ?? 0)) * Math.min(1, dt * 6); a.np += ((sv && a.gor ? Math.atan2(G.y - a.y - 1.45, d) : 0) - a.np) * Math.min(1, dt * 8);
    const omuz = k.Spine2.getWorldPosition(V()), g = a.s.g, K = a.kald; g.rotation.set(0, 0, 0); g.quaternion.setFromEuler(new THREE.Euler(a.np * K - (1 - K) * .62 + a.tep * .06, a.ny + (1 - K) * .75 + R(a.tep * .02), 0, 'YXZ'));
    const il = V().set(-Math.sin(a.ny), 0, -Math.cos(a.ny)), sg = V().set(-il.z, 0, il.x); g.position.copy(omuz).addScaledVector(il, .36 - (1 - K) * .1 - a.tep * .035).addScaledVector(sg, .1 + (1 - K) * .08); g.position.y += .13 * K - .2 * (1 - K); g.updateMatrixWorld(true);
    const v = p => V().set(...p).applyMatrix4(g.matrixWorld), y = (p) => V().set(...p).transformDirection(g.matrixWorld);
    const el = (yan, tut, par, av, dir) => { const P = y(par), A = y(av); kolUzat(k, yan, tut.addScaledVector(P, -.085).addScaledVector(A, -.03), dir); elCevir(k, yan, P, A); };
    el('Right', v([.012, -.03, .005]), [-.12, -.35, -1], [-1, 0, 0], V().copy(sg).multiplyScalar(.7).addScaledVector(Y, -1)); el('Left', v(a.s.sol), [.62, .1, -.8], [.15, 1, 0], V().copy(sg).multiplyScalar(-.5).addScaledVector(Y, -1));
    for (const [b, q] of a.pq) b.quaternion.copy(q);
    if (sv) { const h = k.Head.getWorldPosition(V()); dunyaDondur(k.Head, Q.setFromAxisAngle(sg, a.np * .6)); }
    a.kok.updateMatrixWorld(true); k.Head.getWorldPosition(a.bas); a.bas.y += .08; k.Neck.getWorldPosition(a.ko); k.Hips.getWorldPosition(a.kal); k.LeftFoot.getWorldPosition(a.aL); k.RightFoot.getWorldPosition(a.aR);
  }
  atesEt(a, oy, G, d, vur) {
    const n = V().set(0, a.s.namluY, -a.s.namlu).applyMatrix4(a.s.g.matrixWorld), s = .022 + Math.min(.035, oy.hiz * .005) + (a.dal > 1 ? 0 : .008), y = V().set(G.x - n.x + R(s * d), G.y - .2 - n.y + R(s * d), G.z - n.z + R(s * d)).normalize(); a.tep = 1;
    const t = isin(n, y), p = isinCubuk(n, y, { x: oy.x, y: oy.y + .35, z: oy.z }, { x: oy.x, y: oy.y + 1.55, z: oy.z }, .3), son = Math.min(t, p), b = V().copy(n).addScaledVector(y, son); this.efekt.cizgi(n, b); this.efekt.namlu(n, y); this.flas.position.copy(n); this.flas.intensity = 45; ses.dusmanAtes(oy.pan(a.x, a.z), d);
    if (p < t) vur(7, a.x, a.z); else { this.efekt.tasa(b.x, b.y, b.z, .8); const u = Math.hypot(b.x - oy.x, b.z - oy.z); ses.tas(oy.pan(b.x, b.z), u); if (u < 4) ses.viz(oy.pan(b.x, b.z)); }
  }
  isin(o, d, en) { let r = { t: en }; for (const a of this.l) { if (a.durum === 'oldu' || !a.kok.visible) continue; const h = isinCubuk(o, d, a.bas, a.ko, .135), g = isinCubuk(o, d, a.kal, a.ko, .23), b = Math.min(isinCubuk(o, d, a.kal, a.aL, .12), isinCubuk(o, d, a.kal, a.aR, .12)); const t = Math.min(h, g, b); if (t < r.t) r = { t, a, kafa: h <= g + .06 && h < Infinity, bacak: b < g && b < h }; } return r; }
  hasar(a, m, yon) {
    a.can -= m; a.sars = Math.min(1.6, a.sars + m / 32); a.sy = V().crossVectors(Y, yon).normalize(); a.vx += yon.x * m * .03; a.vz += yon.z * m * .03; this.uyandir(a.x, a.z, 13); if (a.durum === 'bekle') a.durum = 'savas';
    if (a.can > 0) return false; a.durum = 'oldu'; a.son = 0; a.dk = Math.min(4, 1 + m / 40); a.yon = V().set(yon.x, 0, yon.z).normalize(); a.eks = V().crossVectors(Y, a.yon).normalize(); a.q0 = a.kok.quaternion.clone(); a.bq = {}; for (const n in a.k) a.bq[n] = a.k[n].quaternion.clone(); a.rs = Array.from({ length: 12 }, () => R(1)); a.gv = V().set(yon.x * 1.5 + R(1), 1.6, yon.z * 1.5 + R(1)); a.ga = V().set(R(3), R(3), R(3)); return true;
  }
  dus(a, dt) {
    if (a.son > 2.4) return; const e = a.son; a.son += dt; const t = Math.min(1, a.son / .78), u = t * t * (1.25 - .25 * t); if (e < .78 && a.son >= .78) { ses.dusme(0); this.efekt.golcuk(a.x + a.yon.x * .9, a.z + a.yon.z * .9, 1.3); }
    const k = a.k, sek = a.son > .78 ? Math.sin(Math.min(1, (a.son - .78) / .28) * Math.PI) * .05 : 0; a.kok.quaternion.copy(Q.setFromAxisAngle(a.eks, u * 1.5 - sek)).multiply(a.q0); const f = 1 - Math.pow(1 - t, 2); a.kok.position.set(a.x + a.yon.x * f * .35 * a.dk * .5, a.y - .22 * Math.sin(t * Math.PI) * .6 + u * .13, a.z + a.yon.z * f * .35 * a.dk * .5);
    // kaslar gevşer
    const g = (n, x, y, z) => { const b = k[n]; b.quaternion.copy(a.bq[n]).multiply(Q.setFromEuler(new THREE.Euler(x * f, y * f, z * f))); }, r = a.rs; g('LeftUpLeg', r[0] * .1, 0, r[1] * .22); g('RightUpLeg', r[2] * .1, 0, r[3] * .22); g('Spine1', r[6] * .2, r[7] * .3, r[8] * .2); g('Neck', r[9] * .5, r[10] * .5, 0); g('LeftArm', r[11] * .4, r[0] * .5, r[5] * .5); g('RightArm', r[1] * .4, r[3] * .5, r[2] * .5); g('LeftForeArm', 0, r[4] * .4, r[6] * .4);
    const s = a.s.g; if (!a.yerde) { a.gv.y -= 10 * dt; s.position.addScaledVector(a.gv, dt); s.rotation.x += a.ga.x * dt; s.rotation.y += a.ga.y * dt; const y = zemin(s.position.x, s.position.z) + .03; if (s.position.y < y) { s.position.y = y; s.rotation.set(0, s.rotation.y, Math.PI / 2 * .96); a.yerde = true; } }
  }
}
export const YERLER = [[-4.5, -21, .4], [1.8, -24, -.4], [9, -34, .4], [20, -34.5, .6], [22.5, -39, .9], [6.5, -50, -.2], [-9, -44.5, -1.2], [30, -76, -.5], [12, -80, -.9], [-3, -80, -.6], [13, -94, -.8], [-6, -96, -.5]];
