import * as THREE from 'three';
import { it, isinDunya } from './dunya.js';
import { ses } from './ses.js';

export const TUR = {
  kucuk: { can: 48, hiz: 6.4, r: .15, n: 20, ara: .2, bas: .42, menzil: 3.6, atilHiz: 13, hasar: 12, kur: .42, donus: 4.2, a: 0x6f7a35, b: 0xc9b06a, goz: 0xffb52e },
  buyuk: { can: 300, hiz: 4.6, r: .34, n: 24, ara: .42, bas: 1.25, menzil: 5.6, atilHiz: 15, hasar: 28, kur: .7, donus: 2.6, a: 0x2b2024, b: 0xa8331f, goz: 0xff4a1c },
};
const EN_COK = 1700, V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), YUK = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
const kelepce = (v, a, b) => Math.max(a, Math.min(b, v));

export class Yilanlar {
  constructor(sahne, efekt) {
    this.efekt = efekt; this.liste = []; this.parca = []; this.bekleyen = [];
    const mal = new THREE.MeshStandardMaterial({ roughness: .38, metalness: .12 });
    this.govde = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mal, EN_COK);
    // Baş: arkası geniş, burnu yassı ok biçimi
    const bg = new THREE.SphereGeometry(1, 16, 12), p = bg.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0 ? 1 - z * .42 : 1; p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * (z > 0 ? 1 - z * .5 : 1)); }
    bg.computeVertexNormals();
    this.kafa = new THREE.InstancedMesh(bg, mal, 80);
    this.goz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), 160);
    for (const m of [this.govde, this.kafa, this.goz]) {
      m.frustumCulled = false; m.castShadow = m !== this.goz; m.receiveShadow = m !== this.goz;
      m.setColorAt(0, C.set(0xffffff)); m.count = 0; sahne.add(m);
    }
  }
  temizle() { this.liste.length = this.parca.length = this.bekleyen.length = 0; }
  get kalan() { return this.liste.length + this.bekleyen.length; }
  cagir(tur, gec, oyuncu) {
    let a; do a = Math.random() * Math.PI * 2; while (Math.hypot(Math.cos(a) * 21.8 - oyuncu.x, Math.sin(a) * 21.8 - oyuncu.z) < 9);
    this.bekleyen.push({ tur, gec, x: Math.cos(a) * 21.8, z: Math.sin(a) * 21.8, a });
  }
  dogur(b) {
    const T = TUR[b.tur];
    const y = { T, tur: b.tur, can: T.can, yon: b.a + Math.PI, t: Math.random() * 9, durum: 'cik', ds: 0, kalk: 0, flas: 0, itx: 0, itz: 0, cep: (Math.random() - .5) * 2, vurdu: false, p: [] };
    // Gövde yerin altında, deliğin içinde başlar
    for (let i = 0; i < T.n; i++) y.p.push({ x: b.x + Math.cos(b.a) * i * .02, y: -.4 - i * T.ara * .5, z: b.z + Math.sin(b.a) * i * .02, r: 0 });
    this.liste.push(y);
  }
  guncelle(dt, oy, vur) {
    for (let i = this.bekleyen.length - 1; i >= 0; i--) {
      const b = this.bekleyen[i], once = b.gec; b.gec -= dt;
      if (b.gec < .8) { if (once >= .8) ses.toprak(oy.pan(b.x, b.z)); if (Math.random() < dt * 40) this.efekt.toz(b.x, .1, b.z, 1, b.tur === 'buyuk' ? 1.8 : 1.1); }
      if (b.gec <= 0) { this.bekleyen.splice(i, 1); this.dogur(b); this.efekt.toz(b.x, .2, b.z, 14, b.tur === 'buyuk' ? 2 : 1.2); }
    }
    let kuran = 0; for (const y of this.liste) if (y.durum === 'kur' || y.durum === 'atil') kuran++;

    for (const y of this.liste) {
      const { T, p } = y, h = p[0];
      y.t += dt; y.ds += dt; y.flas = Math.max(0, y.flas - dt * 7);
      const dx = oy.x - h.x, dz = oy.z - h.z, uz = Math.hypot(dx, dz), hedefAci = Math.atan2(dz, dx);
      let hiz = 0, kalk = T.bas, sapma = 0, hx = dx / (uz || 1), hz = dz / (uz || 1);

      if (y.durum === 'cik') { hiz = T.hiz * .8; kalk = T.bas * 1.2; if (y.ds > .7) y.durum = 'gel'; }
      else if (y.durum === 'gel') {
        hiz = T.hiz; sapma = Math.sin(y.t * 6.5) * .6;
        // Etrafını sarmak için yandan yaklaş
        const yan = kelepce(uz - 4, 0, 6) * .11 * y.cep; hx += -dz / (uz || 1) * yan; hz += dx / (uz || 1) * yan;
        for (const d of this.liste) if (d !== y) { const ex = h.x - d.p[0].x, ez = h.z - d.p[0].z, e = ex * ex + ez * ez; if (e < 5 && e > 1e-4) { hx += ex / e * .9; hz += ez / e * .9; } }
        if (uz < T.menzil && kuran < 3 && Math.abs(fark(hedefAci, y.yon)) < .8) { y.durum = 'kur'; y.ds = 0; kuran++; ses.tisla(oy.pan(h.x, h.z), T.r > .3 ? 2 : 1); }
        else if (uz < T.menzil * .7) { hiz *= .25; }
      } else if (y.durum === 'kur') {
        kalk = T.bas * 1.9; hiz = -1.1;
        if (y.ds > T.kur) { y.durum = 'atil'; y.ds = 0; y.vurdu = false; y.yon = Math.atan2(dz + oy.vz * uz * .055, dx + oy.vx * uz * .055); ses.atil(oy.pan(h.x, h.z)); }
      } else if (y.durum === 'atil') {
        hiz = T.atilHiz * (1 - y.ds * 1.4); kalk = T.bas * (1.7 - y.ds * 2);
        if (!y.vurdu && uz < .62 + T.r * 1.6 && oy.y < h.y + T.r + .15) { y.vurdu = true; vur(T.hasar, h.x, h.z); hiz = 0; y.ds = 1; }
        if (y.ds > .36) { y.durum = 'dinlen'; y.ds = 0; }
      } else { hiz = T.hiz * .35; hx = -hx; hz = -hz; if (y.ds > .75) { y.durum = 'gel'; y.cep = (Math.random() - .5) * 2; } }

      if (y.durum !== 'atil') {
        const don = kelepce(fark(Math.atan2(hz, hx), y.yon), -1, 1) * T.donus * dt * (y.durum === 'kur' ? 2.2 : 1.6);
        y.yon += don;
      }
      const a = y.yon + sapma;
      h.x += (Math.cos(a) * hiz + y.itx) * dt; h.z += (Math.sin(a) * hiz + y.itz) * dt;
      const s = Math.exp(-7 * dt); y.itx *= s; y.itz *= s;
      const onx = h.x, onz = h.z; it(h, T.r + .15, .5);
      // Sütuna takılırsa çevresinden dolan
      if (y.durum === 'gel' && Math.hypot(h.x - onx, h.z - onz) > .001) y.yon += (y.cep >= 0 ? 1 : -1) * 5 * dt;
      y.kalk += (kalk - y.kalk) * Math.min(1, dt * (y.durum === 'atil' ? 9 : 7));

      // Gövde başı izler
      for (let i = 0; i < T.n; i++) {
        const q = p[i], u = i / (T.n - 1);
        q.r = T.r * (i === 0 ? .9 : (.72 + Math.sin(Math.min(1, u * 1.7) * Math.PI * .5) * .36) * (u > .55 ? 1 - (u - .55) / .45 * .85 : 1));
        const e = Math.max(0, 1 - i / 6.5), hy = q.r * .9 + y.kalk * e * e * (3 - 2 * e);
        q.y += (hy - q.y) * Math.min(1, dt * 12);
        if (!i) continue;
        const o = p[i - 1]; let ex = q.x - o.x, ez = q.z - o.z; const d = Math.hypot(ex, ez) || 1e-4;
        const dy = Math.min(T.ara * .92, Math.abs(o.y - q.y)), l = Math.sqrt(T.ara * T.ara - dy * dy);
        q.x = o.x + ex / d * l; q.z = o.z + ez / d * l;
        if (y.durum !== 'cik') it(q, q.r * .8, .3);
      }
    }
    for (let i = this.parca.length - 1; i >= 0; i--) {
      const g = this.parca[i]; g.o -= dt; g.vy -= 17 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
      if (g.y < g.r) { g.y = g.r; g.vy = Math.abs(g.vy) * .32; if (g.vy < .5) g.vy = 0; const s = Math.exp(-7 * dt); g.vx *= s; g.vz *= s; }
      it(g, g.r, .3);
      if (g.o <= 0) this.parca.splice(i, 1);
    }
    this.ciz();
  }
  ciz() {
    let n = 0, k = 0, e = 0;
    const { govde, kafa, goz } = this;
    for (const y of this.liste) {
      const { T, p } = y, tak = y.durum === 'kur' || y.durum === 'atil' ? 1 : y.durum === 'gel' ? .35 : 0;
      y.kapus = (y.kapus ?? 0) + (tak - (y.kapus ?? 0)) * .2;
      for (let i = 1; i < T.n && n < EN_COK; i++, n++) {
        const q = p[i], o = p[i - 1]; W.set(o.x - q.x, o.y - q.y, o.z - q.z);
        yonel(W); const kp = i < 5 ? 1 + y.kapus * [0, 1.1, 1.7, 1.3, .5][i] : 1;
        M.compose(V.set(q.x, q.y, q.z), Q, S.set(q.r * kp, q.r * (kp > 1.2 ? .75 : .9), T.ara * .95));
        govde.setMatrixAt(n, M);
        C.set((i % 5) < 2 ? T.b : T.a); if (y.flas > 0) C.lerp(BEYAZ, y.flas); govde.setColorAt(n, C);
      }
      const h = p[0]; W.set(Math.cos(y.yon), y.durum === 'kur' ? .05 : -.18, Math.sin(y.yon)); yonel(W);
      M.compose(V.set(h.x + W.x * T.r * .6, h.y + T.r * .15, h.z + W.z * T.r * .6), Q, S.set(T.r * 1.3, T.r * .85, T.r * 1.9));
      kafa.setMatrixAt(k, M); C.set(T.a).lerp(BEYAZ, y.flas); kafa.setColorAt(k++, C);
      for (const s of [-1, 1]) {
        W.set(s * T.r * .82, T.r * .42, T.r * .75).applyQuaternion(Q).add(V);
        M.compose(W, Q, S.setScalar(T.r * .26)); goz.setMatrixAt(e, M); goz.setColorAt(e++, C.set(T.goz).multiplyScalar(y.durum === 'kur' ? 2.2 : 1.2));
      }
    }
    for (const g of this.parca) {
      if (n >= EN_COK) break;
      M.compose(V.set(g.x, g.y, g.z), Q.setFromAxisAngle(YUK, g.a), S.set(g.r, g.r, g.u).multiplyScalar(Math.min(1, g.o * 1.5)));
      govde.setMatrixAt(n, M); govde.setColorAt(n++, C.set(g.c));
    }
    govde.count = n; kafa.count = k; goz.count = e;
    for (const m of [govde, kafa, goz]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  // Tek saçma: en yakın yılan boğumunu bulur
  isin(o, d) {
    const dunya = isinDunya(o, d); let en = dunya, y = null, bas = false;
    for (const s of this.liste) for (let i = 0; i < s.T.n; i++) {
      const q = s.p[i], x = q.x - o.x, yy = q.y - o.y, z = q.z - o.z, t = x * d.x + yy * d.y + z * d.z;
      if (t < 0 || t > en) continue;
      const r = i === 0 ? s.T.r * 1.7 : q.r * 1.3 + .03;
      if (x * x + yy * yy + z * z - t * t < r * r) { en = Math.max(0, t - r * .5); y = s; bas = i === 0; }
    }
    return { t: en, y, bas };
  }
  hasar(y, m, yx, yz, oy) {
    y.can -= m; y.flas = 1;
    const k = Math.min(1, m / 60) * (y.tur === 'buyuk' ? 3 : 11); y.itx += yx * k; y.itz += yz * k;
    if (y.can > 0) { if (m > y.T.can * .3 && (y.durum === 'kur' || y.durum === 'atil')) { y.durum = 'dinlen'; y.ds = .2; } return false; }
    this.liste.splice(this.liste.indexOf(y), 1);
    const f = Math.min(1.6, m / 50);
    y.p.forEach((q, i) => {
      const r = () => (Math.random() - .5);
      if (i % 2 === 0) this.parca.push({ x: q.x, y: Math.max(q.r, q.y), z: q.z, r: q.r, u: y.T.ara * 1.25, a: Math.random() * 6, c: (i % 5) < 2 ? y.T.b : y.T.a, vx: yx * 5 * f + r() * 5, vy: 2 + Math.random() * 5 * f, vz: yz * 5 * f + r() * 5, o: 2.2 + Math.random() * 1.6 });
      if (i % 2 === 0) this.efekt.kan(q.x, q.y + .1, q.z, 4, y.tur === 'buyuk' ? 1.7 : 1);
    });
    if (this.parca.length > 420) this.parca.splice(0, this.parca.length - 420);
    ses.olum(oy.pan(y.p[0].x, y.p[0].z), y.tur === 'buyuk');
    return true;
  }
}
const BEYAZ = new THREE.Color(2.2, 1.9, 1.5), SIFIR = new THREE.Vector3(), L = new THREE.Matrix4();
function yonel(v) { if (v.lengthSq() < 1e-9) v.set(0, 0, 1); v.normalize(); L.lookAt(v, SIFIR, YUK); Q.setFromRotationMatrix(L); }
function fark(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
