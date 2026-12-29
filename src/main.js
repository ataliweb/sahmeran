import * as THREE from 'three';
import { dunyaKur, dunyaGuncelle, it, isinDunya } from './dunya.js';
import { Efekt } from './efekt.js';
import { Yilanlar } from './yilan.js';
import { Pompali, HAZNE, SACMA } from './silah.js';
import { ses, sesBaslat, sesSeviye, sesDur, davul } from './ses.js';

const DALGA = [[5, 0], [8, 0], [9, 1], [14, 1], [16, 2], [20, 3]];
const TEST = location.hash === '#test';
const $ = id => document.getElementById(id);

const cizer = new THREE.WebGLRenderer({ canvas: $('oyun'), antialias: true, powerPreference: 'high-performance' });
cizer.shadowMap.enabled = true; cizer.toneMapping = THREE.ACESFilmicToneMapping; cizer.toneMappingExposure = 1.15; cizer.autoClear = false;
const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(78, 1, .05, 400);
kamera.rotation.order = 'YXZ';
dunyaKur(sahne);
const efekt = new Efekt(sahne), yilanlar = new Yilanlar(sahne, efekt), silah = new Pompali();
const flas = new THREE.PointLight(0xffb45a, 0, 16, 1.6); sahne.add(flas);

const oy = {
  x: 9, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI / 2, pitch: 0, can: 100, yerde: true, adim: 0,
  pan(x, z) { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz) || 1; return (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / d * .8; },
};
const o = { durum: 'menu', dalga: 0, ara: 0, oldurme: 0, atis: 0, isabet: 0, sure: 0, donma: 0, sars: 0, tepme: 0, olum: 0 };
const tus = new Set(); let basili = false, fareX = 0, fareY = 0;
let ayar = { hassas: 1, ses: .8 };
try { ayar = { ...ayar, ...JSON.parse(localStorage.getItem('sahmeran') || '{}') }; } catch {}
$('hassas').value = ayar.hassas; $('sesA').value = ayar.ses; sesSeviye(ayar.ses);
const kaydet = () => { ayar = { hassas: +$('hassas').value, ses: +$('sesA').value }; sesSeviye(ayar.ses); try { localStorage.setItem('sahmeran', JSON.stringify(ayar)); } catch {} };
$('hassas').oninput = $('sesA').oninput = kaydet;

function yeni() {
  Object.assign(oy, { x: 9, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI / 2, pitch: 0, can: 100, yerde: true });
  Object.assign(o, { dalga: 0, ara: 2.2, oldurme: 0, atis: 0, isabet: 0, sure: 0, donma: 0, sars: 0, tepme: 0, olum: 0 });
  yilanlar.temizle(); silah.sifirla(); hud(true);
}
function dalgaBasla() {
  o.dalga++; const [k, b] = DALGA[o.dalga - 1];
  for (let i = 0; i < k; i++) yilanlar.cagir('kucuk', 1 + i * Math.max(.35, 1.1 - o.dalga * .13), oy);
  for (let i = 0; i < b; i++) yilanlar.cagir('buyuk', 4 + i * 6, oy);
  duyur(`${o.dalga}. dalga`, b ? 'Büyük yılan geliyor' : ''); ses.boru();
}
let duyuruZ;
function duyur(a, b = '') { $('duyuru').innerHTML = `<b>${a}</b><span>${b}</span>`; $('duyuru').classList.add('acik'); clearTimeout(duyuruZ); duyuruZ = setTimeout(() => $('duyuru').classList.remove('acik'), 2300); }

function vur(h, x, z) {
  if (oy.can <= 0) return;
  oy.can = Math.max(0, oy.can - h); o.sars = Math.min(1, o.sars + h / 28); ses.isirik();
  const d = Math.hypot(oy.x - x, oy.z - z) || 1; oy.vx += (oy.x - x) / d * h * .35; oy.vz += (oy.z - z) / d * h * .35;
  const aci = Math.atan2(oy.pan(x, z), -((x - oy.x) * Math.sin(oy.yaw) + (z - oy.z) * Math.cos(oy.yaw)) / d);
  const e = $('yon'); e.style.transform = `rotate(${aci}rad)`; e.classList.remove('v'); void e.offsetWidth; e.classList.add('v');
  $('yara').style.opacity = 1;
  if (oy.can <= 0) bitir(false);
}
function bitir(iyi) {
  o.durum = iyi ? 'kazandi' : 'oldu'; o.olum = 0; ses.son(iyi); basili = false;
  setTimeout(() => {
    $('baslik').textContent = iyi ? 'Taşlar sustu' : 'Yılanlar kazandı';
    $('alt').textContent = iyi ? 'Altı dalgayı da temizledin.' : `${o.dalga}. dalgada düştün.`;
    const dk = Math.floor(o.sure / 60), sn = String(Math.floor(o.sure % 60)).padStart(2, '0');
    $('sonuc').innerHTML = `<div><b>${o.oldurme}</b>yılan</div><div><b>%${o.atis ? Math.round(o.isabet / o.atis * 100) : 0}</b>isabetli atış</div><div><b>${dk}:${sn}</b>süre</div>`;
    $('git').textContent = 'Yeniden oyna'; document.body.className = 'menu son'; document.exitPointerLock?.();
  }, iyi ? 1400 : 1700);
}

const yonV = new THREE.Vector3(), bak = new THREE.Vector3(), sag = new THREE.Vector3(), ust = new THREE.Vector3(), goz = new THREE.Vector3(), nok = new THREE.Vector3();
function atesEt() {
  o.atis++; o.tepme += .05; o.sars = Math.min(1, o.sars + .2);
  kamera.matrix.extractBasis(sag, ust, bak); bak.negate(); goz.copy(kamera.position);
  const toplam = new Map();
  for (let i = 0; i < SACMA; i++) {
    const a = i / SACMA * 6.283 + Math.random() * .5, r = i < 3 ? .012 : .028 + Math.random() * .03;
    yonV.copy(bak).addScaledVector(sag, Math.cos(a) * r).addScaledVector(ust, Math.sin(a) * r).normalize();
    const v = yilanlar.isin(goz, yonV); nok.copy(goz).addScaledVector(yonV, v.t);
    if (v.y) {
      const m = 9 * Math.max(.3, 1 - Math.max(0, v.t - 8) / 26) * (v.bas ? 1.8 : 1);
      const k = toplam.get(v.y) ?? { m: 0, bas: false }; k.m += m; k.bas ||= v.bas; toplam.set(v.y, k);
      efekt.kan(nok.x, nok.y, nok.z, 5);
    } else if (v.t < 60) { efekt.toz(nok.x, nok.y + .03, nok.z, 2, .7); if (nok.y > .1) efekt.kivilcim(nok.x, nok.y, nok.z, 2); }
  }
  nok.copy(goz).addScaledVector(bak, 1.1).addScaledVector(sag, .2).addScaledVector(ust, -.14);
  efekt.namlu(nok, bak); flas.position.copy(nok); flas.intensity = 70;
  let oldu = false;
  const l = Math.hypot(bak.x, bak.z) || 1;
  for (const [y, k] of toplam) if (yilanlar.hasar(y, k.m, bak.x / l, bak.z / l, oy)) { oldu = true; o.oldurme++; o.donma = y.tur === 'buyuk' ? .12 : .035; if (y.tur === 'buyuk') { o.sars = 1; oy.can = Math.min(100, oy.can + 25); } }
  if (toplam.size) { o.isabet++; ses.isabet(); const n = $('nisan'); n.classList.remove('v', 'k'); void n.offsetWidth; n.classList.add(oldu ? 'k' : 'v'); }
}

function adim(ham) {
  let dt = Math.min(ham, 1 / 25);
  if (o.donma > 0) { o.donma -= dt; dt *= .08; }
  o.sure += oy.can > 0 && o.durum === 'oyun' ? dt : 0;
  const canli = o.durum === 'oyun' || o.durum === 'kazandi';

  if (canli) {
    oy.yaw -= fareX * .0021 * ayar.hassas; oy.pitch = Math.max(-1.5, Math.min(1.5, oy.pitch - fareY * .0021 * ayar.hassas));
    const ile = (tus.has('KeyW') || tus.has('ArrowUp')) - (tus.has('KeyS') || tus.has('ArrowDown')), yan = (tus.has('KeyD') || tus.has('ArrowRight')) - (tus.has('KeyA') || tus.has('ArrowLeft'));
    const n = Math.hypot(ile, yan) || 1, s = Math.sin(oy.yaw), c = Math.cos(oy.yaw);
    const hx = (-s * ile + c * yan) / n * 8.6, hz = (-c * ile - s * yan) / n * 8.6, k = 1 - Math.exp(-(oy.yerde ? 13 : 3.5) * dt);
    oy.vx += (hx - oy.vx) * k; oy.vz += (hz - oy.vz) * k;
    if (tus.has('Space') && oy.yerde) { oy.vy = 7.4; oy.yerde = false; }
  } else { oy.vx *= .9; oy.vz *= .9; }
  oy.vy -= 20 * dt; oy.x += oy.vx * dt; oy.y += oy.vy * dt; oy.z += oy.vz * dt;
  if (oy.y <= 0) { if (!oy.yerde && oy.vy < -4) { o.sars = Math.min(1, o.sars + .1); ses.adim(); } oy.y = 0; oy.vy = 0; oy.yerde = true; }
  it(oy, .42, .7);
  const hiz = Math.hypot(oy.vx, oy.vz);
  if (oy.yerde && hiz > 2) { oy.adim += hiz * dt; if (oy.adim > 2.7) { oy.adim = 0; ses.adim(); } }

  // kamera
  o.sars *= Math.exp(-6 * dt); o.tepme *= Math.exp(-10 * dt);
  if (o.durum === 'oldu') o.olum = Math.min(1, o.olum + dt * 1.6);
  const q = o.sars * o.sars * .06, dus = o.olum * o.olum;
  kamera.position.set(oy.x, oy.y + 1.68 - dus * 1.35 + Math.sin(oy.adim / 2.7 * 6.283) * .03 * Math.min(1, hiz / 8), oy.z);
  kamera.rotation.set(oy.pitch + o.tepme + (Math.random() - .5) * q, oy.yaw + (Math.random() - .5) * q, (Math.random() - .5) * q + dus * 1.1);
  kamera.updateMatrix(); kamera.updateMatrixWorld();

  flas.intensity *= Math.exp(-28 * dt);
  if (silah.guncelle(dt, basili && canli, hiz, oy.yerde, fareX, fareY) && canli) atesEt();
  fareX = fareY = 0;

  yilanlar.guncelle(dt, oy, vur);
  if (o.durum === 'oyun') {
    if (o.ara > 0) { o.ara -= dt; if (o.ara <= 0) dalgaBasla(); }
    else if (!yilanlar.kalan) {
      if (o.dalga >= DALGA.length) bitir(true);
      else { o.ara = 4; oy.can = Math.min(100, oy.can + 35); duyur('Sessizlik', 'Nefes al, doldur'); }
    }
    davul(dt, o.ara > 0 ? 0 : .35 + Math.min(.65, yilanlar.liste.length * .08));
  }
  dunyaGuncelle(dt, performance.now() / 1000, efekt); efekt.guncelle(dt);
  hud();
}
let eski = '';
function hud(zorla) {
  const c = Math.ceil(oy.can), y = o.ara > 0 ? 0 : yilanlar.kalan, a = [c, silah.fisek, y, o.dalga].join();
  if (parseFloat($('yara').style.opacity || 0) > 0) $('yara').style.opacity = Math.max(oy.can < 30 && oy.can > 0 ? .45 : 0, $('yara').style.opacity - .025);
  if (a === eski && !zorla) return; eski = a;
  $('can').textContent = c; $('canC').style.transform = `scaleX(${c / 100})`; $('sol').classList.toggle('az', c < 30);
  $('fisek').innerHTML = Array.from({ length: HAZNE }, (_, i) => `<i class="${i < silah.fisek ? 'd' : ''}"></i>`).join('');
  $('dalga').textContent = o.dalga ? `Dalga ${o.dalga} / ${DALGA.length}` : ''; $('kalan').textContent = y ? `${y} yılan` : '';
}
function ciz() { cizer.clear(); cizer.render(sahne, kamera); if (o.durum !== 'menu' && o.durum !== 'oldu') { cizer.clearDepth(); cizer.render(silah.sahne, silah.kamera); } }

let menuT = 0, son = performance.now();
function kare(t) {
  requestAnimationFrame(kare);
  const dt = (t - son) / 1000; son = t;
  if (TEST) return;
  if (o.durum === 'menu') menuKare(Math.min(dt, .05));
  else if (!duraklat) adim(dt);
  ciz();
}
function menuKare(dt) {
  menuT += dt * .06; kamera.position.set(Math.cos(menuT + 2.2) * 11.5, 1.5, Math.sin(menuT + 2.2) * 11.5); kamera.lookAt(0, 3.4, 0);
  dunyaGuncelle(dt, performance.now() / 1000, efekt); efekt.guncelle(dt);
}

let duraklat = false;
function devam() { document.body.className = ''; duraklat = false; son = performance.now(); if (o.durum !== 'oyun') { yeni(); o.durum = 'oyun'; } }
function dur() { duraklat = true; basili = false; tus.clear(); sesDur(); $('baslik').textContent = 'Durdu'; $('alt').textContent = ''; $('git').textContent = 'Devam et'; document.body.className = 'menu'; }
$('git').onclick = async () => {
  sesBaslat(); $('not').textContent = '';
  if (TEST) return devam();
  try { await $('oyun').requestPointerLock(); } catch (h) { console.warn('Fare kilidi:', h.name, h.message); $('not').textContent = 'Fare kilitlenemedi. Bir saniye bekleyip yeniden tıkla. Olmazsa oyunu Chrome ya da Edge penceresinde aç.'; }
};
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) devam(); else if (o.durum === 'oyun') dur(); });
addEventListener('mousemove', e => { if (document.pointerLockElement) { fareX += e.movementX; fareY += e.movementY; } });
addEventListener('mousedown', e => { if (e.button === 0 && document.pointerLockElement) { basili = true; silah.bas(); } });
addEventListener('mouseup', e => { if (e.button === 0) basili = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!document.pointerLockElement) return; e.preventDefault(); tus.add(e.code); if (e.code === 'KeyR') silah.yenile(); });
addEventListener('keyup', e => tus.delete(e.code));
addEventListener('blur', () => { tus.clear(); basili = false; });

function boyut() {
  const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio, 1.5);
  cizer.setPixelRatio(p); cizer.setSize(w, h, false);
  for (const k of [kamera, silah.kamera]) { k.aspect = w / h; k.updateProjectionMatrix(); }
  efekt.olcek(h * p / 2 / Math.tan(kamera.fov * Math.PI / 360));
}
addEventListener('resize', boyut); boyut(); hud(true);
requestAnimationFrame(kare);

// Yalnız #test adresinde: oyunu elle kare kare yürütmek için
if (TEST) window.test = { o, oy, tus, silah, yilanlar, kamera, cizer, adim, ciz, menuKare, isinDunya, bas: v => { basili = v; if (v) silah.bas(); } };
