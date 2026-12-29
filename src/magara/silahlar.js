import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { kemikler, kolUzat, elCevir, kivir } from './iskelet.js';
import { ses } from './ses.js';
import { toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cizim = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const Z = Math.random;
function malzemeler() {
  const cizik = (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${Z() < .5 ? '0,0,0' : '255,255,255'},.06)`; const r = Z() * 9; g.fillRect(Z() * w, Z() * h, r, r * .5); } for (let i = 0; i < 130; i++) { g.strokeStyle = `rgba(${Z() < .6 ? '30,30,30' : '235,235,235'},${.1 + Z() * .3})`; g.lineWidth = .5 + Z(); g.beginPath(); const x = Z() * w, y = Z() * h, a = Z() * 6.3, l = Z() * 50; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  const pr = cizim(256, 256, cizik, false); pr.repeat.set(5, 5);
  const ah = cizim(256, 256, (g, w, h) => { g.fillStyle = '#6a3b1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 230; i++) { const y = Z() * h, a = Z(); g.strokeStyle = `rgba(${a < .6 ? '34,14,5' : '176,108,58'},${.08 + Z() * .22})`; g.lineWidth = .6 + Z() * 2.4; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .0245 + a * 9) * 7); g.stroke(); } }); ah.repeat.set(4, 9);
  const S = (color, metalness, roughness, x = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...x });
  return { celik: S(0x33363b, .9, .74, { roughnessMap: pr, bumpMap: pr, bumpScale: .12 }), koyu: S(0x191a1d, .8, .8, { roughnessMap: pr, bumpMap: pr, bumpScale: .15 }), parlak: S(0x9a9da2, 1, .35), ahsap: S(0xffffff, 0, .48, { map: ah, bumpMap: ah, bumpScale: .4 }), bakalit: S(0x2a1c16, .05, .45, { bumpMap: pr, bumpScale: .3 }), siyah: S(0x050505, .2, .9), pirinc: S(0xc08f3a, 1, .3), kirmizi: S(0x8c1d14, 0, .5) };
}
// (ileri, yukarı) noktalarından pahlı parça
function kesit(ust, m, n, en, pah = .003, x = 0, egri) { const s = new THREE.Shape(); if (egri) egri(s); else s.setFromPoints(n.map(a => new THREE.Vector2(...a))); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.0005, en - pah * 2), bevelThickness: pah, bevelSize: pah, bevelOffset: -pah, bevelSegments: 3, curveSegments: 22 }); g.translate(0, 0, -(en - pah * 2) / 2); g.rotateY(Math.PI / 2); const o = new THREE.Mesh(toCreasedNormals(g, .62), m); o.position.x = x; ust.add(o); return o; }
function boru(ust, m, r, a, b, y, x = 0, r2 = r) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, b - a, 20), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, -(a + b) / 2); ust.add(o); return o; }
const halka = (ust, m, r, k, f, y, yan = true) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, k, 8, 22), m); if (yan) o.rotation.y = Math.PI / 2; o.position.set(0, y, -f); ust.add(o); return o; };

// Aynı malzemeli parçaları tek ağda toplar, hareketli alt gruplar ayrı kalır
function birlestir(g) {
  const m = new Map(); for (const o of [...g.children]) { if (o.isGroup) { birlestir(o); continue; } if (!o.isMesh) continue; o.updateMatrix(); const k = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); if (!m.has(o.material)) m.set(o.material, []); m.get(o.material).push(k); g.remove(o); }
  for (const [ma, l] of m) g.add(new THREE.Mesh(mergeGeometries(l), ma)); return g;
}
export function tufekYap(M) {
  const g = new THREE.Group();
  kesit(g, M.celik, [[-.09, .002], [.18, .002], [.18, .046], [.02, .05], [-.09, .046]], .035);
  kesit(g, M.celik, 0, .031, .009, 0, s => { s.moveTo(-.085, .04); s.lineTo(.155, .04); s.lineTo(.155, .066); s.lineTo(-.06, .07); s.quadraticCurveTo(-.085, .068, -.085, .04); });
  for (let i = 0; i < 7; i++) boru(g, M.koyu, .0168, -.045 + i * .024, -.04 + i * .024, .0545);
  kesit(g, M.siyah, [[.03, .044], [.105, .044], [.105, .06], [.03, .06]], .004, .001, .0158);
  const kol = new THREE.Group(); g.add(kol); kesit(kol, M.parlak, [[.03, .046], [.1, .046], [.1, .057], [.03, .057]], .004, .001, .0166); const kk = new THREE.Mesh(new THREE.CapsuleGeometry(.0045, .02, 4, 10), M.koyu); kk.rotation.z = 1.4; kk.position.set(.03, .05, -.1); kol.add(kk);
  kesit(g, M.bakalit, 0, .029, .009, 0, s => { s.moveTo(-.018, .004); s.lineTo(.03, .004); s.quadraticCurveTo(.012, -.04, .006, -.1); s.lineTo(-.04, -.094); s.quadraticCurveTo(-.034, -.04, -.018, .004); });
  halka(g, M.koyu, .026, .0024, .056, -.012); kesit(g, M.parlak, [[.05, .004], [.058, .004], [.064, -.024], [.058, -.024]], .006, .001);
  const sar = new THREE.Group(); g.add(sar);
  kesit(sar, M.koyu, 0, .025, .005, 0, s => { s.moveTo(.088, .01); s.lineTo(.152, .01); s.quadraticCurveTo(.162, -.1, .222, -.178); s.lineTo(.166, -.212); s.quadraticCurveTo(.1, -.12, .088, .01); });
  for (let i = 0; i < 3; i++) kesit(sar, M.celik, 0, .0275, .002, 0, s => { const k = i * .017; s.moveTo(.1 + k, -.02); s.quadraticCurveTo(.108 + k, -.11, .163 + k, -.182); s.lineTo(.169 + k, -.179); s.quadraticCurveTo(.114 + k, -.11, .106 + k, -.02); });
  kesit(g, M.ahsap, 0, .046, .012, 0, s => { s.moveTo(.18, .002); s.quadraticCurveTo(.27, -.012, .355, .008); s.lineTo(.355, .042); s.lineTo(.18, .044); });
  kesit(g, M.ahsap, 0, .034, .012, 0, s => { s.moveTo(.185, .047); s.lineTo(.345, .047); s.lineTo(.34, .076); s.quadraticCurveTo(.27, .083, .19, .078); });
  boru(g, M.celik, .0088, .18, .6, .029); boru(g, M.koyu, .0085, .34, .45, .06); kesit(g, M.koyu, [[.425, .018], [.462, .018], [.462, .04], [.442, .072], [.425, .072]], .02);
  boru(g, M.koyu, .0125, .585, .645, .029); boru(g, M.siyah, .0075, .6455, .646, .029); boru(g, M.parlak, .003, .36, .58, .012);
  kesit(g, M.koyu, [[.53, .018], [.565, .018], [.556, .072], [.54, .072]], .017); halka(g, M.koyu, .0125, .0022, .548, .085, false); boru(g, M.parlak, .0013, .547, .549, .08).rotation.x = 0; g.children.at(-1).scale.y = 7;
  kesit(g, M.koyu, [[.165, .06], [.205, .06], [.2, .082], [.165, .086]], .022, .002); for (const x of [-.006, .006]) kesit(g, M.koyu, [[.163, .084], [.17, .084], [.17, .0925], [.163, .0925]], .008, .001, x);
  kesit(g, M.ahsap, 0, .036, .013, 0, s => { s.moveTo(-.085, .044); s.lineTo(-.085, .002); s.quadraticCurveTo(-.16, -.02, -.31, -.092); s.lineTo(-.325, .018); s.quadraticCurveTo(-.2, .03, -.085, .044); }); kesit(g, M.koyu, [[-.309, -.094], [-.322, -.096], [-.337, .02], [-.323, .02]], .037, .002);
  birlestir(g); return { g, sar, kol, namlu: .66, namluY: .029, goz: .0915, sag: [0, -.03, .005], sol: [0, .008, -.27], sars: [0, -.12, -.14] };
}
function pompaliYap(M) {
  const g = new THREE.Group();
  kesit(g, M.celik, 0, .038, .008, 0, s => { s.moveTo(-.07, .0); s.lineTo(.15, -.004); s.lineTo(.15, .06); s.lineTo(-.04, .06); s.quadraticCurveTo(-.075, .05, -.07, 0); });
  kesit(g, M.siyah, [[.035, .018], [.11, .018], [.11, .044], [.035, .044]], .004, .001, .0176); kesit(g, M.siyah, [[.03, -.006], [.115, -.006], [.115, .0], [.03, .0]], .022, .001);
  boru(g, M.celik, .0122, .15, .64, .043); boru(g, M.siyah, .0098, .64, .641, .043); boru(g, M.koyu, .0125, .15, .56, .012); boru(g, M.celik, .0145, .545, .58, .012); kesit(g, M.koyu, [[.53, .012], [.545, .012], [.545, .05], [.53, .05]], .01);
  for (let i = 0; i < 9; i++) kesit(g, M.koyu, [[.17 + i * .05, .054], [.18 + i * .05, .054], [.18 + i * .05, .062], [.17 + i * .05, .062]], .006, .0008); kesit(g, M.koyu, [[.15, .0605], [.63, .0605], [.63, .0635], [.15, .0635]], .007, .0008); const bn = new THREE.Mesh(new THREE.SphereGeometry(.0034, 10, 8), M.pirinc); bn.position.set(0, .067, -.625); g.add(bn);
  halka(g, M.koyu, .027, .003, .035, -.02); kesit(g, M.parlak, [[.028, -.002], [.036, -.002], [.042, -.032], [.036, -.032]], .007, .001);
  kesit(g, M.ahsap, 0, .037, .013, 0, s => { s.moveTo(-.06, .05); s.lineTo(-.06, .0); s.quadraticCurveTo(-.09, -.05, -.14, -.05); s.quadraticCurveTo(-.24, -.07, -.33, -.105); s.lineTo(-.345, .005); s.quadraticCurveTo(-.2, .0, -.14, .018); s.quadraticCurveTo(-.09, .05, -.06, .05); }); kesit(g, M.siyah, [[-.328, -.107], [-.345, -.109], [-.361, .006], [-.343, .006]], .038, .003);
  const kol = new THREE.Group(); g.add(kol); kesit(kol, M.ahsap, 0, .046, .014, 0, s => { s.moveTo(.27, -.012); s.quadraticCurveTo(.35, -.02, .43, -.012); s.lineTo(.43, .032); s.lineTo(.27, .032); }); for (let i = 0; i < 9; i++) kesit(kol, M.bakalit, [[.285 + i * .016, -.004], [.288 + i * .016, -.004], [.288 + i * .016, .022], [.285 + i * .016, .022]], .0475, .001);
  birlestir(g); return { g, kol, namlu: .66, namluY: .043, goz: .0725, sag: [0, -.03, .055], sol: [0, -.012, -.33], sars: [.0, -.03, -.09] };
}
function tabancaYap(glb) {
  const g = new THREE.Group(), i = new THREE.Group(); g.add(i); const kol = new THREE.Group(), sar = new THREE.Group(); i.add(kol, sar); i.rotation.y = Math.PI / 2;
  const al = (ad, u) => { const o = glb.scene.getObjectByName(ad).clone(); u.add(o); return o; }; al('service_pistol_pistol_a', i); const sl = al('service_pistol_slide_a', kol); al('service_pistol_hammer_a', i); al('service_pistol_trigger_a', i); const sj = al('service_pistol_magazine_loaded', sar); sj.position.set(-.012, 0, 0); sj.visible = false; i.traverse(o => { if (o.isMesh) { o.material.envMapIntensity = .55; o.material.roughnessMap = null; o.material.roughness = .5; o.material.color.set(0x9a9a9a); } });
  return { g, sar, kol, kolEksen: 'x', namlu: .178, namluY: .061, goz: .083, sag: [0, .004, .022], sol: [-.012, -.012, .016], sars: [0, -.09, .02], tab: true };
}

const TANIM = {
  tufek: { ad: 'Otomatik tüfek', haz: 30, yed: 120, ara: .098, oto: true, hasar: 31, sacma: 1, yay: .011, tep: .017, yan: .006, geri: .05, dol: 2.25, kalca: [.115, -.155, -.27], sars: .16, guc: 1 },
  pompali: { ad: 'Pompalı', haz: 8, yed: 32, ara: .88, hasar: 15, sacma: 11, yay: .034, tep: .075, yan: .012, geri: .13, dol: .5, tek: true, kalca: [.12, -.15, -.24], sars: .55, guc: 2.1 },
  tabanca: { ad: 'Tabanca', haz: 12, yed: 48, ara: .15, hasar: 36, sacma: 1, yay: .008, tep: .026, yan: .006, geri: .045, dol: 1.55, kalca: [.085, -.135, -.42], sars: .2, guc: .9 },
};
const y0 = x => x * x * (3 - 2 * x), ar = (t, a, b) => y0(Math.max(0, Math.min(1, (t - a) / (b - a)))), S1 = (a, b, k) => a + (b - a) * k;

export class Silahlar {
  constructor(cizer, asker, tabanca) {
    this.sahne = new THREE.Scene(); this.kamera = new THREE.PerspectiveCamera(56, 1, .02, 10);
    const pm = new THREE.PMREMGenerator(cizer); this.sahne.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
    this.gok = new THREE.HemisphereLight(0x9fb4c8, 0x5a4028, .5); this.fener = new THREE.DirectionalLight(0xffe9cf, 1.5); this.fener.position.set(.5, 1.1, 1.6); this.sicak = new THREE.DirectionalLight(0xff9040, 0); this.sicak.position.set(-1, .4, -.3); this.parla = new THREE.PointLight(0xffb45a, 0, 3); this.sahne.add(this.gok, this.fener, this.sicak, this.parla);
    const M = this.M = malzemeler(); this.ornek = tufekYap(M);
    this.tur = { tufek: tufekYap(M), pompali: pompaliYap(M), tabanca: tabancaYap(tabanca) }; this.kok = new THREE.Group(); this.sahne.add(this.kok);
    for (const k in this.tur) { this.tur[k].g.visible = false; this.kok.add(this.tur[k].g); }
    this.kollar(asker); this.alev();
    this.kovan = [new THREE.CylinderGeometry(.0045, .005, .032, 10), new THREE.CylinderGeometry(.01, .01, .05, 12)]; this.kovanlar = [];
    this.sifirla();
  }
  kollar(asker) { // Aynı askerin yalnızca kol ve elleri
    const k = this.beden = clone(asker.scene); this.k = kemikler(k); this.sahne.add(k); k.rotation.y = 0; k.updateMatrixWorld(true);
    k.traverse(o => { if (!o.isSkinnedMesh) return; o.frustumCulled = false; const B = o.skeleton.bones.map(b => /(Arm|Hand)/.test(b.name)), g = o.geometry = o.geometry.clone(), I = g.attributes.skinIndex, W = g.attributes.skinWeight, ix = g.index, n = []; const kol = v => { let t = 0; for (let j = 0; j < 4; j++) if (B[I.getComponent(v, j)]) t += W.getComponent(v, j); return t > .5; }; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (kol(a) && kol(b) && kol(c)) n.push(a, b, c); } if (n.length) g.setIndex(n); else o.visible = false; o.material = o.material.clone(); o.material.roughness = .9; o.material.color.set(0x77705c); o.material.metalness = .05; o.material.envMapIntensity = .55; });
    const a = this.k.LeftArm.getWorldPosition(new THREE.Vector3()), b = this.k.RightArm.getWorldPosition(new THREE.Vector3());
    if (a.x > b.x) { k.rotation.y = Math.PI; k.updateMatrixWorld(true); this.k.LeftArm.getWorldPosition(a); this.k.RightArm.getWorldPosition(b); }
    k.position.set(-(a.x + b.x) / 2, -.29 - (a.y + b.y) / 2, .1 - (a.z + b.z) / 2); k.updateMatrixWorld(true);
    kivir(this.k, 'Right', .95, .55); kivir(this.k, 'Left', 1.05);
  }
  alev() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { g.rotate(.7 + Z() * .3); const l = 34 + Z() * 28, w = 6 + Z() * 9, d = g.createLinearGradient(0, 0, l, 0); d.addColorStop(0, '#fff3c8'); d.addColorStop(.4, '#ff9a30a0'); d.addColorStop(1, '#ff500000'); g.fillStyle = d; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * .6, -w * .4, l, 0); g.quadraticCurveTo(l * .6, w * .4, 0, w); g.fill(); }
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(5, 3.6, 2.4) }); this.al = new THREE.Group(); const p = new THREE.PlaneGeometry(1, 1), a = new THREE.Mesh(p, m); this.al.add(a); for (const r of [0, Math.PI / 2]) { const y = new THREE.Mesh(p, m); y.rotation.set(0, Math.PI / 2, 0); y.rotateX(r); y.scale.set(1.5, .55, 1); y.position.z = -.35; this.al.add(y); } this.kok.add(this.al); this.al.visible = false;
  }
  sifirla() { this.d = {}; for (const k in TANIM) this.d[k] = { sar: TANIM[k].haz, yed: TANIM[k].yed }; this.simdi = 'tufek'; this.sonraki = null; this.gec = .4; this.bekle = .3; this.dol = -1; this.geri = this.gv = 0; this.yuk = this.yv = 0; this.nis = 0; this.sal = this.hh = 0; this.sx = this.sy = 0; this.son = 9; this.istek = 0; this.isit = 0; this.goster(); }
  goster() { for (const k in this.tur) this.tur[k].g.visible = k === this.simdi; }
  get T() { return TANIM[this.simdi]; } get D() { return this.d[this.simdi]; }
  sec(k) { if (!TANIM[k] || (k === this.simdi && !this.sonraki) || this.sonraki === k) return; this.sonraki = k; this.gec = -.2; this.dol = -1; ses.degis(); }
  tekerlek(y) { const a = Object.keys(TANIM), i = a.indexOf(this.sonraki || this.simdi); this.sec(a[(i + (y > 0 ? 1 : 2)) % 3]); }
  yenile() { if (this.dol >= 0 || this.sonraki || this.D.sar >= this.T.haz || this.D.yed <= 0) return; this.dol = 0; this.adim = 0; this.dolBek = this.T.tek ? Math.max(0, this.bekle) + .3 : Math.max(0, this.bekle); }
  cephane() { this.d.tufek.yed = Math.min(240, this.d.tufek.yed + 45); this.d.pompali.yed = Math.min(48, this.d.pompali.yed + 8); this.d.tabanca.yed = Math.min(96, this.d.tabanca.yed + 18); }
  guncelle(dt, g) { // g: basili, nisan, hiz, yerde, fx, fy, yakin
    const T = this.T, D = this.D; let ates = null; this.bekle -= dt; this.istek -= dt; this.son += dt; this.isit = Math.max(0, this.isit - dt * 2.2);
    if (this.sonraki) { this.gec += dt; if (this.gec >= 0) { this.simdi = this.sonraki; this.sonraki = null; this.gec = 0; this.bekle = .28; this.son = 9; this.goster(); } } else this.gec = Math.min(.3, this.gec + dt);
    const ister = T.oto ? g.basili || this.istek > 0 : this.istek > 0;
    if (ister && this.bekle <= 0 && !this.sonraki && (this.dol < 0 || (T.tek && D.sar > 0))) {
      if (D.sar > 0) { D.sar--; this.dol = -1; this.bekle = T.ara; this.son = 0; this.istek = 0; this.pomp = false; this.gv += T.geri * 22; this.yv += T.tep * 24; this.al.visible = true; this.al.rotation.z = Z() * 6.3; this.al.scale.setScalar((this.simdi === 'tabanca' ? .1 : .17) * (.8 + Z() * .5) * (T.sacma > 1 ? 1.5 : 1)); this.parla.intensity = 5 * T.guc; this.isit = Math.min(1, this.isit + (T.oto ? .13 : .3)); ses.ates(this.simdi); ates = { T, yay: T.yay * (1 - this.nis * .72) * (1 + this.isit * 1.3 + Math.min(1, g.hiz / 6) * .8) }; if (!T.tek) this.kovanAt(); }
      else { this.istek = 0; this.bekle = .25; ses.bos(); this.yenile(); }
    }
    if (T.tek && !this.pomp && this.son > .3 && this.son < 5) { this.pomp = true; ses.pompa(); this.kovanAt(); }
    if (D.sar === 0 && this.son > .55 && this.dol < 0 && D.yed > 0) this.yenile();
    let dt1 = 0; // doldurma ilerlemesi 0-1
    if (this.dol >= 0) {
      if (this.dolBek > 0) this.dolBek -= dt; else { this.dol += dt; dt1 = this.dol / T.dol;
        const s = [[.16, 'cikar'], [.58, 'tak'], [.84, 'kur']]; if (!T.tek) { if (this.adim < 3 && dt1 > s[this.adim][0]) ses[s[this.adim++][1]](); if (dt1 >= 1) { const n = Math.min(T.haz - D.sar, D.yed); D.sar += n; D.yed -= n; this.dol = -1; dt1 = 0; } }
        else if (dt1 >= 1) { D.sar++; D.yed--; ses.fisek(); this.dol = D.sar < T.haz && D.yed > 0 ? 0 : -1; if (this.dol < 0) this.bekle = Math.max(this.bekle, .2); } }
    }
    const doluyor = this.dol >= 0;
    // yaylar
    this.gv += (-this.geri * 420 - this.gv * 26) * dt; this.geri += this.gv * dt; this.yv += (-this.yuk * 300 - this.yv * 22) * dt; this.yuk += this.yv * dt;
    this.nis += ((g.nisan && !doluyor && !this.sonraki ? 1 : 0) - this.nis) * Math.min(1, dt * 13); const h = g.yerde ? Math.min(1, g.hiz / 6) : 0; this.sal += dt * (4 + h * 7); this.hh += (h - this.hh) * Math.min(1, dt * 7); const kl = v => Math.max(-1, Math.min(1, v)); this.sx += (kl(g.fx * .02) - this.sx) * Math.min(1, dt * 11); this.sy += (kl(g.fy * .02) - this.sy) * Math.min(1, dt * 11);
    this.dy = (this.dy ?? 0) + ((doluyor ? 1 : 0) - (this.dy ?? 0)) * Math.min(1, dt * 8);
    const S = this.tur[this.simdi], n = y0(this.nis), as = 1 - n * .85, ind = this.sonraki ? ar(this.gec, -.2, 0) : 1 - ar(this.gec, 0, .25), K = T.kalca, yk = (g.yakin || 0) * (1 - n);
    this.kok.position.set(S1(K[0], 0, n) + Math.sin(this.sal) * (.0025 + .011 * this.hh) * as - this.sx * .022 * as, S1(K[1], -S.goz, n) - Math.abs(Math.cos(this.sal)) * (.002 + .012 * this.hh) * as + this.sy * .016 * as - ind * .26 - this.dy * (S.tab ? -.02 : .015) - yk * .05, S1(K[2], S.tab ? -.36 : -.2, n) + this.geri * (1 - n * .45) + yk * .12);
    this.kok.rotation.set(this.yuk * (1 - n * .55) + ind * -.7 + this.dy * .2 + yk * .35, (S.tab ? .015 : .035) * (1 - n) - this.sx * .06 * as + this.dy * .2, this.hh * Math.sin(this.sal) * .012 * as - this.dy * (S.tab ? .25 : .32) + this.gv * .006);
    // hareketli parçalar
    const e = S.kolEksen || 'z', yn = e === 'x' ? -1 : 1; let ks = T.tek ? ar(this.son, .27, .4) * (1 - ar(this.son, .46, .62)) * .085 : Math.max(0, 1 - this.son / .07) * (S.tab ? .032 : .055); if (!T.tek && doluyor) ks = ar(dt1, .78, .85) * (1 - ar(dt1, .87, .91)) * (S.tab ? .034 : .06); if (S.tab && D.sar === 0) ks = .03; S.kol.position[e] = ks * yn;
    let cik = 0; if (S.sar) { cik = doluyor && !T.tek ? ar(dt1, .14, .32) * (1 - ar(dt1, .42, .58)) : 0; S.sar.position.y = -cik * .3; S.sar.rotation.x = cik * .3; S.sar.visible = !(doluyor && dt1 > .33 && dt1 < .41); if (S.tab) S.sar.children[0].visible = cik > .02; }
    if (this.son > .045) this.al.visible = false; this.al.position.set(0, S.namluY, -S.namlu - .03); this.parla.position.set(this.kok.position.x, this.kok.position.y + .05, this.kok.position.z - S.namlu); this.parla.intensity *= Math.exp(-30 * dt); this.sicak.intensity = (g.sicak || 0) * 1.6;
    // eller
    if (this.by === undefined) this.by = this.beden.position.y; this.beden.position.y = this.by - (S.tab ? .13 : 0) - n * .05; this.beden.updateMatrixWorld(true);
    this.kok.updateMatrixWorld(true); const v = a => new THREE.Vector3(...a).applyMatrix4(this.kok.matrixWorld), yon = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(this.kok.matrixWorld);
    const el = (yan, tut, parmak, avuc, dirsek) => { const P = yon(...parmak), A = yon(...avuc); kolUzat(this.k, yan, tut.addScaledVector(P, -.082).addScaledVector(A, -.03), dirsek); elCevir(this.k, yan, P, A); };
    el('Right', v([S.sag[0] + .012, S.sag[1], S.sag[2]]), [-.12, S.tab ? -.12 : -.35, -1], [-1, 0, 0], new THREE.Vector3(S.tab ? .25 : .75, -1, .25));
    let sl = v([S.sol[0] + (S.tab ? 0 : .034), S.sol[1] + (S.tab ? 0 : .012), S.sol[2]]).add(yon(0, 0, T.tek ? S.kol.position.z : 0)), par = S.tab ? [.45, -.2, -1] : [.62, .1, -.8], av = S.tab ? [1, .1, .25] : [.15, 1, 0];
    if (doluyor) { const a = T.tek ? ar(dt1, .05, .35) * (1 - ar(dt1, .75, 1)) : ar(dt1, .02, .14) * (1 - ar(dt1, .62, .74)), hd = v(S.sars).add(yon(0, -cik * .3 - (T.tek ? (1 - ar(dt1, .3, .7)) * .1 : 0), 0)); sl.lerp(hd, a); if (!T.tek && !S.tab) { const b = ar(dt1, .7, .79) * (1 - ar(dt1, .9, 1)); sl.lerp(v([.0, .1, -.05 + ks]), b); } }
    el('Left', sl, par, av, new THREE.Vector3(S.tab ? -.3 : -.8, -1, .1));
    for (let i = this.kovanlar.length - 1; i >= 0; i--) { const c = this.kovanlar[i]; c.v.y -= 7 * dt; c.o.position.addScaledVector(c.v, dt); c.o.rotation.x += c.d * dt; c.o.rotation.y += c.d * .6 * dt; if ((c.t -= dt) < 0) { this.sahne.remove(c.o); this.kovanlar.splice(i, 1); } }
    return ates;
  }
  kovanAt() { const p = this.T.tek, o = new THREE.Mesh(this.kovan[+p], p ? this.M.kirmizi : this.M.pirinc); o.position.set(.025, .05, this.simdi === 'tabanca' ? -.03 : -.07).applyMatrix4(this.kok.matrixWorld); o.rotation.x = 1.5; this.sahne.add(o); this.kovanlar.push({ o, v: new THREE.Vector3(1.3 + Z() * .7, .9 + Z() * .5, .3 + Z() * .3), t: .7, d: 15 + Z() * 15 }); setTimeout(() => ses.kovan(), 380 + Z() * 150); }
}
