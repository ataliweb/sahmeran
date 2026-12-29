import * as THREE from 'three';
import { ses } from './ses.js';

export const HAZNE = 8, SACMA = 12;
const yum = x => x * x * (3 - 2 * x), ara = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

export class Pompali {
  constructor() {
    this.sahne = new THREE.Scene();
    this.kamera = new THREE.PerspectiveCamera(52, 1, .01, 10);
    this.sahne.add(new THREE.HemisphereLight(0x9ab6cf, 0x6b4a2c, 1.7));
    const ay = new THREE.DirectionalLight(0xbfd8f0, 2.2); ay.position.set(-2, 3, 1);
    const ates = new THREE.DirectionalLight(0xff9a4a, 1.5); ates.position.set(3, .5, -1);
    this.parla = new THREE.PointLight(0xffb050, 0, 4); this.parla.position.set(.15, 0, -1.3);
    this.sahne.add(ay, ates, this.parla);

    const celik = new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: .34, metalness: .75 });
    const koyu = new THREE.MeshStandardMaterial({ color: 0x23252a, roughness: .5, metalness: .5 });
    const ceviz = new THREE.MeshStandardMaterial({ color: 0x7a4322, roughness: .5 });
    const deri = new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: .85 });
    const kol = new THREE.MeshStandardMaterial({ color: 0x4c5138, roughness: 1 });
    const pirinc = new THREE.MeshStandardMaterial({ color: 0xc99a3c, roughness: .3, metalness: .8 });
    const s = this.silah = new THREE.Group();
    const ekle = (g, m, x, y, z, rx = 0, ust = s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; ust.add(o); return o; };
    const sil = (r, l, r2 = r) => new THREE.CylinderGeometry(r, r2, l, 18), Y = Math.PI / 2;
    ekle(sil(.021, .78), celik, 0, .03, -.62, Y); ekle(sil(.015, .01), new THREE.MeshBasicMaterial({ color: 0 }), 0, .03, -1.011, Y);
    ekle(sil(.018, .6), koyu, 0, -.018, -.54, Y); ekle(sil(.023, .03), celik, 0, -.018, -.85, Y);
    ekle(new THREE.BoxGeometry(.012, .03, .03), celik, 0, .005, -.86);
    ekle(new THREE.SphereGeometry(.007, 8, 6), pirinc, 0, .056, -.98);
    ekle(new THREE.BoxGeometry(.056, .092, .27), celik, 0, .004, -.13);
    ekle(new THREE.BoxGeometry(.004, .034, .1), koyu, .029, .014, -.15);
    ekle(new THREE.TorusGeometry(.03, .005, 8, 18), koyu, 0, -.058, -.05).rotation.y = Y;
    ekle(new THREE.BoxGeometry(.044, .075, .15), ceviz, 0, -.03, .06, .5);
    ekle(new THREE.BoxGeometry(.046, .11, .26), ceviz, 0, -.085, .24, .12);
    const el = ekle(new THREE.SphereGeometry(.045, 14, 10), deri, .012, -.05, .04); el.scale.set(1, 1.05, 1.35);
    ekle(sil(.045, .4, .06), kol, .05, -.16, .22, 1.05);
    const p = this.pompa = new THREE.Group(); s.add(p);
    ekle(sil(.034, .19), ceviz, 0, -.018, -.5, Y, p);
    for (let i = 0; i < 6; i++) ekle(new THREE.TorusGeometry(.034, .0035, 6, 18), koyu, 0, -.018, -.575 + i * .03, 0, p);
    const sol = ekle(new THREE.SphereGeometry(.05, 14, 10), deri, -.012, -.045, -.49, 0, p); sol.scale.set(1.05, .85, 1.5);
    const sk = ekle(sil(.045, .5, .065), kol, -.11, -.17, -.3, 1.05, p); sk.rotation.z = -.5;
    this.kovanG = sil(.011, .055); this.kovanM = new THREE.MeshStandardMaterial({ color: 0xb3261a, roughness: .5 }); this.kovanlar = [];
    this.sahne.add(s); this.sifirla();
  }
  sifirla() { this.fisek = HAZNE; this.bekle = 0; this.gecen = 9; this.doldur = false; this.dt = 0; this.istek = 0; this.tep = 0; this.yat = 0; this.sal = 0; this.mx = this.my = 0; this.pomp = true; }
  bas() { this.istek = .18; }
  yenile() { if (this.fisek < HAZNE && !this.doldur) { this.doldur = true; this.dt = -.22 - Math.max(0, this.bekle - .15); } }
  // true dönerse bu karede ateş edildi
  guncelle(dt, basili, hiz, yerde, fx, fy) {
    this.bekle -= dt; this.istek -= dt; this.gecen += dt;
    let ates = false;
    if ((this.istek > 0 || basili) && this.bekle <= 0) {
      if (this.fisek > 0) { ates = true; this.fisek--; this.bekle = .78; this.gecen = 0; this.doldur = false; this.pomp = false; this.tep = 1; this.parla.intensity = 14; this.istek = 0; ses.ates(); }
      else if (!this.doldur) { ses.bos(); this.bekle = .2; this.istek = 0; this.yenile(); this.doldur = true; this.dt = -.22; }
    }
    if (!this.pomp && this.gecen > .27) { this.pomp = true; ses.pompa(); this.kovanAt(); }
    if (this.fisek === 0 && this.gecen > .8 && !this.doldur) { this.doldur = true; this.dt = -.22; }
    if (this.doldur) { this.dt += dt; if (this.dt >= .36) { this.dt = 0; this.fisek++; ses.fisek(); if (this.fisek >= HAZNE) { this.doldur = false; this.bekle = Math.max(this.bekle, .2); } } }

    // hareket
    this.tep *= Math.exp(-9 * dt); this.parla.intensity *= Math.exp(-26 * dt);
    this.yat += ((this.doldur ? 1 : 0) - this.yat) * Math.min(1, dt * 11);
    this.mx += (Math.max(-1, Math.min(1, fx * .02)) - this.mx) * Math.min(1, dt * 12); this.my += (Math.max(-1, Math.min(1, fy * .02)) - this.my) * Math.min(1, dt * 12);
    const h = yerde ? Math.min(1, hiz / 8) : 0; this.sal += dt * 11 * h; this.hh = (this.hh ?? 0) + (h - (this.hh ?? 0)) * Math.min(1, dt * 8);
    const c = yum(ara(this.gecen, .26, .4)) * (1 - yum(ara(this.gecen, .44, .6)));
    const it = this.doldur ? Math.sin(Math.max(0, this.dt / .36) * Math.PI) : 0;
    this.pompa.position.z = c * .13 ;
    this.silah.position.set(.19 + Math.sin(this.sal) * .012 * this.hh - this.mx * .03, -.215 - Math.abs(Math.cos(this.sal)) * .013 * this.hh + this.my * .02 - this.yat * .03, -.4 + this.tep * .15);
    this.silah.rotation.set(this.tep * .24 - c * .05 + this.yat * .3 + it * .05, .045 - this.mx * .05 + this.yat * .28, c * .12 + this.yat * -.45);
    for (let i = this.kovanlar.length - 1; i >= 0; i--) {
      const k = this.kovanlar[i]; k.v.y -= 6 * dt; k.o.position.addScaledVector(k.v, dt); k.o.rotation.x += 14 * dt; k.o.rotation.z += 9 * dt;
      if ((k.t -= dt) < 0) { this.sahne.remove(k.o); this.kovanlar.splice(i, 1); }
    }
    return ates;
  }
  kovanAt() {
    const o = new THREE.Mesh(this.kovanG, this.kovanM); o.position.set(.24, -.17, -.42); o.rotation.z = 1.5; this.sahne.add(o);
    this.kovanlar.push({ o, v: new THREE.Vector3(1.1 + Math.random() * .4, 1.2, .25), t: .9 });
  }
}
