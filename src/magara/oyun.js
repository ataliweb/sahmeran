import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { ODA, GOL, zemin, isin, it, gorur } from './sekil.js';
import { sahneKur, sahneGuncelle, Efekt, alinacak } from './sahne.js';
import { model } from './varlik.js';
import { Silahlar } from './silahlar.js';
import { Askerler, YERLER } from './asker.js';
import { Yilanlar, YUVA } from './yilan.js';
import { ses, sesAc, sesKapa, sesSeviye, sesKur } from './ses.js';

const TEST = location.hash === '#test', $ = i => document.getElementById(i), kl = (v, a, b) => Math.max(a, Math.min(b, v)), R = a => (Math.random() * 2 - 1) * a, V = () => new THREE.Vector3();
const cizer = new THREE.WebGLRenderer({ canvas: $('oyun'), antialias: false, powerPreference: 'high-performance' });
cizer.shadowMap.enabled = true; cizer.shadowMap.type = THREE.PCFShadowMap; cizer.toneMapping = THREE.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.25;
const sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(74, 1, .05, 120); kam.rotation.order = 'YXZ';
let S, efekt, silah, asker, yilan, comp, bloom, film, hazir = false;
const isik = new THREE.SpotLight(0xfff0d8, 42, 60, .62, .8, .5); isik.castShadow = true; isik.shadow.mapSize.set(1024, 1024); isik.shadow.camera.near = .35; isik.shadow.bias = -.0009; isik.shadow.normalBias = .035; sahne.add(isik, isik.target);
{ const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(.2, '#eee'); r.addColorStop(.3, '#a9a9a9'); r.addColorStop(.62, '#8a8a8a'); r.addColorStop(.72, '#707070'); r.addColorStop(1, '#1a1a1a'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); isik.map = new THREE.CanvasTexture(c); }
const sek = new THREE.PointLight(0xffe2bd, 0, 16, 1.3), flas = new THREE.PointLight(0xffb866, 0, 24, 1.55); sahne.add(sek, flas);
const yonIsik = V().set(0, 0, -1);

const oy = { x: 0, y: 0, z: 1.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, can: 100, yerde: true, yol: 0, hiz: 0, fener: true, pan(x, z) { const a = x - this.x, b = z - this.z, d = Math.hypot(a, b) || 1; return (a * Math.cos(this.yaw) - b * Math.sin(this.yaw)) / d * .8; } };
const o = { durum: 'menu', sure: 0, oldurme: 0, atis: 0, isabet: 0, sars: 0, kx: 0, ky: 0, kvx: 0, kvy: 0, fov: 0, oda: 0, eniyi: 0, olum: 0, donma: 0, damla: 2, nabiz: 0, izT: 0 }; let iz = [], fx = 0, fy = 0, basili = false, nisan = false, durak = false; const tus = new Set();
let ayar = { hassas: 1, ses: .8, kalite: 1 }; try { ayar = { ...ayar, ...JSON.parse(localStorage.getItem('sahmeran2') || '{}') }; } catch { }
for (const k of ['hassas', 'ses', 'kalite']) { $('a-' + k).value = ayar[k]; $('a-' + k).oninput = () => { ayar[k] = +$('a-' + k).value; sesSeviye(ayar.ses); try { localStorage.setItem('sahmeran2', JSON.stringify(ayar)); } catch { } if (k === 'kalite') boyut(); }; } sesSeviye(ayar.ses);
const HEDEF = ['Mağaranın derinine in', 'Nöbetçileri geç', 'Yeraltı gölünü aş', 'Sandığı ara', 'Yuvadan sağ çık', 'Aşağı devam et', 'Taşların uyandırdığını öldür'];

function duyur(a, b = '') { $('duyuru').innerHTML = `<b>${a}</b><span>${b}</span>`; $('duyuru').classList.add('acik'); clearTimeout(duyur.z); duyur.z = setTimeout(() => $('duyuru').classList.remove('acik'), 3200); }
function yeni() {
  asker.temizle(); yilan.temizle(); for (const [x, z, y] of YERLER) asker.ekle(x, z, y); for (const y of YUVA) yilan.ekle(...y); for (const a of alinacak) { a.var = true; a.m.visible = true; a.m.userData.alindi = false; }
  Object.assign(oy, { x: 0, z: 1.5, y: zemin(0, 1.5), vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, can: 100, fener: true }); Object.assign(o, { sure: 0, oldurme: 0, atis: 0, isabet: 0, oda: 0, eniyi: 0, olum: 0, sars: 0 }); iz = []; silah.sifirla(); duyur('Şahmeran', HEDEF[0]);
}
function dirilt() { const n = ODA[Math.max(0, o.eniyi - 1)]; Object.assign(oy, { x: n.x, z: n.z, y: zemin(n.x, n.z), vx: 0, vy: 0, vz: 0, can: 100, pitch: 0 }); it(oy, .5); o.olum = 0; iz = []; for (const k in silah.d) if (silah.d[k].yed < 20) silah.d[k].yed += 24; }
oy.anaCikti = () => { o.sars = 1; duyur('Meran uyandı', HEDEF[6]); };
function vur(h, x, z) {
  if (oy.can <= 0 || o.durum !== 'oyun') return; oy.can = Math.max(0, oy.can - h); o.sars = Math.min(1, o.sars + h / 34); o.kvx += R(h * .05); ses.yara(); const d = Math.hypot(oy.x - x, oy.z - z) || 1; oy.vx += (oy.x - x) / d * h * .1; oy.vz += (oy.z - z) / d * h * .1;
  const e = $('yon'); e.style.transform = `rotate(${Math.atan2(oy.pan(x, z), -((x - oy.x) * Math.sin(oy.yaw) + (z - oy.z) * Math.cos(oy.yaw)) / d)}rad)`; e.classList.remove('v'); void e.offsetWidth; e.classList.add('v'); $('yara').style.opacity = 1; if (oy.can <= 0) bitir(false);
}
function bitir(iyi) {
  o.durum = iyi ? 'kazandi' : 'oldu'; ses.bitti(iyi); basili = nisan = false; setTimeout(() => { $('baslik').textContent = iyi ? 'Taşlar sustu' : 'Karanlıkta kaldın'; $('alt').textContent = iyi ? 'Meran öldü. Ama duvardaki yılanlar hâlâ sana bakıyor.' : 'Son geçtiğin bölümden devam edebilirsin.'; $('sonuc').innerHTML = `<div><b>${o.oldurme}</b>düşman</div><div><b>%${o.atis ? Math.round(o.isabet / o.atis * 100) : 0}</b>isabet</div><div><b>${Math.floor(o.sure / 60)}:${String(Math.floor(o.sure % 60)).padStart(2, '0')}</b>süre</div>`; $('git').textContent = iyi ? 'Baştan oyna' : 'Devam et'; document.body.className = 'menu son'; document.exitPointerLock?.(); }, iyi ? 3800 : 2000);
}
const sg = V(), us = V(), bk = V(), gz = V(), yn = V(), nk = V();
function atesEt(a) {
  o.atis++; const T = a.T; kam.matrixWorld.extractBasis(sg, us, bk); bk.negate(); gz.copy(kam.position); const na = silah.nis; nk.copy(gz).addScaledVector(bk, .75).addScaledVector(sg, .11 * (1 - na)).addScaledVector(us, -.11);
  const top = new Map(); let tn = 0;
  for (let i = 0; i < T.sacma; i++) {
    const w = Math.random() * 6.283, r = Math.sqrt(Math.random()) * a.yay; yn.copy(bk).addScaledVector(sg, Math.cos(w) * r).addScaledVector(us, Math.sin(w) * r).normalize(); const y = yn.clone(), t = isin(gz, y); let h = asker.isin(gz, y, t), h2 = yilan.isin(gz, y, h.t); if (h2.y) h = h2; const n = gz.clone().addScaledVector(y, h.t); if (T.sacma === 1 || i % 3 === 0) efekt.cizgi(nk.clone(), n);
    const c = h.a || h.y; if (c) { const m = T.hasar * (T.sacma > 1 ? kl(1.15 - h.t / 26, .25, 1) : 1) * (h.kafa ? (h.a ? 3.6 : 1.9) : h.bacak ? .7 : 1), k = top.get(c) || { m: 0, kafa: false, y }; k.m += m; k.kafa ||= h.kafa; top.set(c, k); efekt.kan(n.x, n.y, n.z, y, T.sacma > 1 ? .5 : h.kafa ? 1.6 : 1); }
    else if (h.t < 60) { efekt.tasa(n.x, n.y, n.z, T.sacma > 1 ? .7 : 1.1); if (!tn++) ses.tas(oy.pan(n.x, n.z), h.t); }
  }
  let ol = false, kf = false; for (const [c, k] of top) { const v = c.kok ? asker.hasar(c, k.m, k.y) : yilan.hasar(c, k.m, k.y); kf ||= k.kafa; if (v) { ol = true; o.oldurme++; if (c.T?.ana) { o.donma = .5; o.sars = 1; bitir(true); } } }
  if (top.size) { o.isabet++; ses.et(kf); if (ol) ses.oldu(); o.donma = Math.max(o.donma, ol ? .05 : T.sacma > 1 ? .035 : .012); const n = $('nisan'); n.classList.remove('v', 'k'); void n.offsetWidth; n.classList.add(ol ? 'k' : 'v'); }
  // tepme: kamera yukarı vurur, sonra kısmen geri iner
  const e = 1 - na * .35; o.kvy += T.tep * 19 * e; o.kvx += R(T.yan * 20) * e; oy.pitch = Math.min(1.5, oy.pitch + T.tep * .22 * e); oy.yaw += R(T.yan * .35); o.sars = Math.min(1, o.sars + T.sars); o.fov = Math.min(7, o.fov + T.guc * 1.9); if (T.sacma > 1) { oy.vx -= bk.x * 2.4; oy.vz -= bk.z * 2.4; }
  efekt.namlu(nk, bk, T.guc * .55); flas.position.copy(nk); flas.intensity = 34 * T.guc; asker.uyandir(oy.x, oy.z, 19); yilan.uyandir(oy.x, oy.z, 12);
}
function adim(ham) {
  let dt = Math.min(ham, 1 / 25); if (o.donma > 0) { o.donma -= dt; dt *= .12; } const canli = o.durum === 'oyun' || o.durum === 'kazandi', su = Math.hypot(oy.x - GOL.x, oy.z - GOL.z) < GOL.r && oy.y < GOL.su - .15; if (o.durum === 'oyun') o.sure += dt;
  if (canli) {
    const h = .0021 * ayar.hassas * (1 - silah.nis * .45); oy.yaw -= fx * h; oy.pitch = kl(oy.pitch - fy * h, -1.5, 1.5); const il = tus.has('KeyW') - tus.has('KeyS'), ya = tus.has('KeyD') - tus.has('KeyA'), n = Math.hypot(il, ya) || 1, s = Math.sin(oy.yaw), c = Math.cos(oy.yaw), kos = tus.has('ShiftLeft') && il > 0 && !nisan && !basili, hz = (kos ? 6.6 : 4.4) * (1 - silah.nis * .42) * (su ? .6 : 1), k = 1 - Math.exp(-(oy.yerde ? 11 : 2.5) * dt); oy.vx += ((-s * il + c * ya) / n * hz - oy.vx) * k; oy.vz += ((-c * il - s * ya) / n * hz - oy.vz) * k; if (tus.has('Space') && oy.yerde && !su) { oy.vy = 5.2; oy.yerde = false; }
  } else { oy.vx *= .88; oy.vz *= .88; }
  oy.vy -= 15 * dt; oy.x += oy.vx * dt; oy.z += oy.vz * dt; it(oy, .45); oy.y += oy.vy * dt; const f = zemin(oy.x, oy.z); if (oy.y <= f || (oy.yerde && oy.y < f + .35)) { if (!oy.yerde) { if (oy.vy < -3) { o.kvy -= .6; ses.adim(su); } } oy.y += (f - oy.y) * (oy.y < f ? Math.min(1, dt * 22) : Math.min(1, dt * 16)); if (oy.y < f - .3) oy.y = f; oy.vy = 0; oy.yerde = true; } else oy.yerde = false;
  oy.hiz = Math.hypot(oy.vx, oy.vz); if (oy.yerde && oy.hiz > 1) { oy.yol += oy.hiz * dt; const b = oy.hiz > 5.4 ? 2.1 : 1.6; if (oy.yol > b) { oy.yol -= b; oy.sag = !oy.sag; ses.adim(su, oy.hiz > 5.4 ? 1.2 : .8); } }
  o.izT -= dt; if (o.izT <= 0) { o.izT = .35; iz.push({ x: oy.x, y: oy.y, z: oy.z }); if (iz.length > 90) iz.shift(); }
  // kamera yayı
  o.kvy += (-o.ky * 170 - o.kvy * 19) * dt; o.ky += o.kvy * dt; o.kvx += (-o.kx * 170 - o.kvx * 19) * dt; o.kx += o.kvx * dt; o.sars *= Math.exp(-6.5 * dt); o.fov *= Math.exp(-11 * dt); if (o.durum === 'oldu') o.olum = Math.min(1, o.olum + dt * 1.25); const q = o.sars * o.sars * .045, du = o.olum * o.olum, ad = oy.yol / (oy.hiz > 5.4 ? 2.1 : 1.6) * Math.PI, am = Math.min(1, oy.hiz / 5) * (oy.yerde ? 1 : 0) * (1 - silah.nis * .7);
  kam.position.set(oy.x, oy.y + 1.66 - Math.sin(ad) * .045 * am - du * 1.4, oy.z); kam.rotation.set(oy.pitch + o.ky + R(q), oy.yaw + o.kx + R(q), R(q) + (oy.sag ? 1 : -1) * Math.sin(ad) * .005 * am + du * 1.15); const fv = 74 - silah.nis * 20 + o.fov * (1 - silah.nis * .5); if (Math.abs(fv - kam.fov) > .01) { kam.fov = fv; kam.updateProjectionMatrix(); } kam.updateMatrixWorld(true);
  kam.matrixWorld.extractBasis(sg, us, bk); bk.negate(); const yk = isin(kam.position, bk, 30), yd = Math.min(yk, asker.isin(kam.position, bk, yk).t, yilan.isin(kam.position, bk, yk).t);
  const a = silah.guncelle(dt, { basili: basili && canli, nisan, hiz: oy.hiz, yerde: oy.yerde, fx, fy, yakin: kl(1 - (yk - .45) / .5, 0, 1), sicak: S.yakinFener }); if (a && canli) atesEt(a); fx = fy = 0;
  silah.fener.intensity = .35 + (oy.fener ? 1.15 * kl(1.4 - yk / 14, .35, 1.2) : 0); silah.gok.intensity = .22 + S.yakinFener * .5;
  // el feneri: hafif gecikir, çarptığı yerden etrafa ışık seker
  yonIsik.lerp(bk, 1 - Math.exp(-17 * dt)).normalize(); isik.position.copy(kam.position).addScaledVector(sg, .2).addScaledVector(us, -.14).addScaledVector(bk, .1); isik.target.position.copy(isik.position).addScaledVector(yonIsik, 5); isik.target.updateMatrixWorld(); o.goz = (o.goz ?? 1) + (kl(Math.sqrt(yd / 10), .22, 1.1) - (o.goz ?? 1)) * Math.min(1, dt * 9); isik.intensity = oy.fener ? 42 * o.goz : 0; sek.position.copy(kam.position).addScaledVector(bk, Math.max(.2, yk - .9)); sek.intensity = oy.fener ? 15 / (1 + yk * .18) * kl(yk / 8, .05, 1) : 0; flas.intensity *= Math.exp(-30 * dt);
  asker.guncelle(dt, oy, iz, vur); yilan.guncelle(dt, oy, iz, vur);
  const t = performance.now() / 1000; sahneGuncelle(S, dt, t, oy); if (Math.random() < dt * 14) efekt.toz(oy); efekt.guncelle(dt); o.damla -= dt; if (o.damla <= 0) { o.damla = .6 + Math.random() * 3; ses.damla(); }
  if (oy.can > 0 && oy.can < 30) { o.nabiz -= dt; if (o.nabiz <= 0) { o.nabiz = .85; ses.nabiz(); } }
  for (const p of alinacak) if (p.var && Math.hypot(p.x - oy.x, p.z - oy.z) < 1.25 && canli) { if (p.tur === 'can' && oy.can >= 100) continue; p.var = false; p.m.visible = false; p.m.userData.alindi = true; ses.al(); if (p.tur === 'can') { oy.can = Math.min(100, oy.can + 50); duyur('', 'İlk yardım: +50 can'); } else { silah.cephane(); duyur('', 'Cephane alındı'); } }
  const od = ODA.findIndex(r => Math.hypot(r.x - oy.x, r.z - oy.z) < r.r * .85); if (od > o.eniyi && o.durum === 'oyun') { o.eniyi = od; if (od !== 6) duyur('', HEDEF[od]); }
  hud(dt);
}
let eski = '';
function hud(dt) {
  const D = silah.D, c = Math.ceil(oy.can), A = yilan.ana, an = A && A.durum !== 'uyku' ? A.can / A.T.can : 0, k = [c, D.sar, D.yed, silah.simdi, an.toFixed(2)].join(), y = $('yara').style; y.opacity = Math.max(oy.can < 30 && oy.can > 0 ? .5 : 0, (+y.opacity || 0) - dt * 1.4); const ac = 7 + silah.T.yay * 420 * (1 + silah.isit + Math.min(1, oy.hiz / 6)); $('nisan').style.setProperty('--a', ac.toFixed(1) + 'px'); $('nisan').style.setProperty('--o', (1 - silah.nis * 1.4).toFixed(2));
  if (k === eski) return; eski = k; $('can').textContent = c; $('canC').style.transform = `scaleX(${c / 100})`; $('sol').classList.toggle('az', c < 30); $('sar').textContent = D.sar; $('yed').textContent = D.yed; $('sad').textContent = silah.T.ad; $('sagA').classList.toggle('az', D.sar <= silah.T.haz * .25); $('ana').style.display = an > 0 ? 'block' : 'none'; $('anaC').style.transform = `scaleX(${an})`;
}
let olcek = 1;
function boyut() { const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio, 1.5) * [.65, 1, 1.25][ayar.kalite] * olcek; cizer.setPixelRatio(p); cizer.setSize(w, h, false); comp?.setPixelRatio(p); comp?.setSize(w, h); for (const c of [kam, silah?.kamera]) if (c) { c.aspect = w / h; c.updateProjectionMatrix(); } efekt?.olcek(h * p / 2 / Math.tan(37 * Math.PI / 180)); }
const ciz = () => { comp.passes[1].enabled = o.durum !== 'menu' && o.durum !== 'oldu'; film.uniforms.t.value = (performance.now() / 1000) % 10; comp.render(); };
let sn = performance.now(), mt = 0, ort = 16;
function menuKare(dt) { mt += dt; const T = ODA[2]; kam.position.set(T.x - 9 + Math.sin(mt * .07) * 1.5, T.y + 2.4, T.z + 8); kam.lookAt(T.x + 5, T.y + 2.2, T.z - 3); kam.updateMatrixWorld(); isik.position.copy(kam.position); isik.target.position.set(T.x + 4 + Math.sin(mt * .3) * 5, T.y + 1.5, T.z - 4); isik.target.updateMatrixWorld(); isik.intensity = 26; sahneGuncelle(S, dt, mt, { x: T.x, y: T.y, z: T.z }); efekt.guncelle(dt); }
function kare(t) {
  requestAnimationFrame(kare); const dt = (t - sn) / 1000; sn = t; if (TEST || !hazir) return; if (o.durum === 'menu') menuKare(Math.min(dt, .05)); else if (!durak) { adim(dt); // yavaş bilgisayarda çözünürlük kendiliğinden iner
    if (dt < .2) ort += (dt * 1000 - ort) * .02; if (ort > 24 && olcek > .6) { olcek *= .85; ort = 16; boyut(); } } ciz();
}
function devam() { document.body.className = ''; durak = false; sn = performance.now(); if (o.durum === 'menu' || o.durum === 'kazandi') { yeni(); o.durum = 'oyun'; } else if (o.durum === 'oldu') { dirilt(); o.durum = 'oyun'; } }
$('git').onclick = async () => { if (!hazir) return; sesAc(); $('not').textContent = ''; if (TEST) return devam(); try { await $('oyun').requestPointerLock(); } catch (h) { console.warn('Fare kilidi:', h.name); $('not').textContent = 'Fare kilitlenemedi. Bir saniye bekleyip yeniden tıkla. Olmazsa oyunu Chrome ya da Edge penceresinde aç.'; } };
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) devam(); else if (o.durum === 'oyun') { durak = true; basili = nisan = false; tus.clear(); sesKapa(); $('baslik').textContent = 'Durdu'; $('alt').textContent = ''; $('git').textContent = 'Devam et'; document.body.className = 'menu'; } });
const kl2 = () => document.pointerLockElement; addEventListener('mousemove', e => { if (kl2()) { fx += e.movementX; fy += e.movementY; } }); addEventListener('mousedown', e => { if (!kl2()) return; if (e.button === 0) { basili = true; silah.istek = .16; } if (e.button === 2) nisan = true; }); addEventListener('mouseup', e => { if (e.button === 0) basili = false; if (e.button === 2) nisan = false; }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (kl2()) silah.tekerlek(e.deltaY); }, { passive: true });
addEventListener('keydown', e => { if (!kl2()) return; e.preventDefault(); if (e.repeat) return; tus.add(e.code); const s = { Digit1: 'tufek', Digit2: 'pompali', Digit3: 'tabanca' }[e.code]; if (s) silah.sec(s); if (e.code === 'KeyR') silah.yenile(); if (e.code === 'KeyF') { oy.fener = !oy.fener; ses.fener(); } }); addEventListener('keyup', e => tus.delete(e.code)); addEventListener('blur', () => { tus.clear(); basili = nisan = false; }); addEventListener('resize', boyut);

(async () => {
  const bil = m => { $('git').textContent = m + '…'; }; await new Promise(r => setTimeout(r, 40)); S = await sahneKur(sahne, bil); bil('Silahlar hazırlanıyor'); const [as, tb] = await Promise.all([model('Soldier'), model('service_pistol')]); efekt = new Efekt(sahne); silah = new Silahlar(cizer, as, tb); asker = new Askerler(sahne, as, silah.M, efekt); yilan = new Yilanlar(sahne, efekt);
  comp = new EffectComposer(cizer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(sahne, kam)); const g = new RenderPass(silah.sahne, silah.kamera); g.clear = false; g.clearDepth = true; comp.addPass(g); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .22, .5, 1.1); comp.addPass(bloom); comp.addPass(new OutputPass());
  film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D tDiffuse;uniform float t;void main(){vec2 c=u-.5;float r=dot(c,c);vec2 k=c*r*.006;vec3 a=vec3(texture2D(tDiffuse,u+k).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-k).b);a*=1.-r*.75;float n=fract(sin(dot(u*vec2(917.,613.)+t,vec2(12.9898,78.233)))*43758.5453);a+=(n-.5)*.028;gl_FragColor=vec4(a,1.);}' }); comp.addPass(film);
  boyut(); yeni(); $('duyuru').classList.remove('acik'); for (const k in silah.tur) silah.tur[k].g.visible = true; silah.al.visible = true; o.durum = 'isin'; for (const [x, z] of [[-2, -16], [38, -56], [4, -86]]) { oy.x = x; oy.z = z; oy.y = zemin(x, z); kam.position.set(x, oy.y + 1.6, z); kam.updateMatrixWorld(); for (const y of yilan.l) y.go.visible = y.b.visible = true; sahneGuncelle(S, .016, 0, oy); ciz(); } o.durum = 'menu'; silah.goster(); silah.al.visible = false; hazir = true; $('git').textContent = 'Oyna'; $('git').disabled = false; menuKare(.016); ciz(); if (TEST) window.test = { it, dirilt, gorur, o, oy, tus, silah, asker, yilan, kam, cizer, adim, ciz, menuKare, S, ODA, zemin, gir: v => { if ('basili' in v) { basili = v.basili; if (basili) silah.istek = .1; } if ('nisan' in v) nisan = v.nisan; } }; requestAnimationFrame(kare);
})().catch(h => { console.error(h); $('git').textContent = 'Açılamadı'; $('not').textContent = String(h.message || h); });
if (TEST) window.sesOlc = async k => { const c = new OfflineAudioContext(2, 48000 * 1.2, 48000); sesKur(c); ses.ates(k); const b = (await c.startRendering()).getChannelData(0); let t = 0, e = 0; for (let i = 0; i < b.length; i++) { t = Math.max(t, Math.abs(b[i])); if (i < 14400) e += b[i] * b[i]; } return { k, tepe: +t.toFixed(2), rms300ms: +Math.sqrt(e / 14400).toFixed(3) }; };
