import * as THREE from 'three';

// Kendi boyutu, rengi ve saydamlığı olan parçacık havuzu
export class Havuz {
  constructor(sahne, adet, toplamali) {
    this.n = adet; this.i = 0;
    this.p = new Float32Array(adet * 3); this.r = new Float32Array(adet * 4); this.b = new Float32Array(adet);
    this.d = Array.from({ length: adet }, () => ({ o: 0 }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('renk', new THREE.BufferAttribute(this.r, 4));
    g.setAttribute('boy', new THREE.BufferAttribute(this.b, 1));
    this.g = g;
    this.m = new THREE.ShaderMaterial({
      uniforms: { olcek: { value: 600 } }, transparent: true, depthWrite: false,
      blending: toplamali ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 renk; attribute float boy; varying vec4 vR; uniform float olcek;
        void main(){ vR=renk; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=boy*olcek/max(.1,-m.z); }`,
      fragmentShader: `varying vec4 vR; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d)*vR.a; if(a<.01)discard; gl_FragColor=vec4(vR.rgb,a); }`,
    });
    const o = new THREE.Points(g, this.m); o.frustumCulled = false; sahne.add(o);
  }
  at(x, y, z, vx, vy, vz, omur, b0, b1, r, gr, b, a, yer = 0, surt = 1) {
    const i = this.i; this.i = (i + 1) % this.n;
    Object.assign(this.d[i], { o: omur, t: omur, vx, vy, vz, b0, b1, a, yer, surt });
    this.p.set([x, y, z], i * 3); this.r.set([r, gr, b, a], i * 4);
  }
  guncelle(dt) {
    const { p, r, b } = this;
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i];
      if (d.o <= 0) { b[i] = 0; continue; }
      d.o -= dt;
      d.vy -= d.yer * dt; const s = Math.exp(-d.surt * dt); d.vx *= s; d.vy *= s; d.vz *= s;
      p[i * 3] += d.vx * dt; p[i * 3 + 1] += d.vy * dt; p[i * 3 + 2] += d.vz * dt;
      if (p[i * 3 + 1] < 0.03 && d.yer > 0) { p[i * 3 + 1] = 0.03; d.vx = d.vy = d.vz = 0; }
      const k = Math.max(0, d.o / d.t);
      b[i] = d.b1 + (d.b0 - d.b1) * k; r[i * 4 + 3] = d.a * Math.min(1, k * 2);
    }
    for (const a of ['position', 'renk', 'boy']) this.g.attributes[a].needsUpdate = true;
  }
}
const R = (a = 1) => (Math.random() * 2 - 1) * a;

export class Efekt {
  constructor(sahne) { this.normal = new Havuz(sahne, 1400, false); this.isik = new Havuz(sahne, 900, true); }
  olcek(v) { this.normal.m.uniforms.olcek.value = this.isik.m.uniforms.olcek.value = v; }
  kan(x, y, z, n, g = 1) {
    for (let i = 0; i < n; i++) { const k = .5 + Math.random() * .5; this.normal.at(x, y, z, R(3.4) * g, 1 + Math.random() * 4 * g, R(3.4) * g, .5 + Math.random() * .7, .13 * g, .05, .30 * k, .46 * k, .06, .95, 13, .6); }
  }
  toz(x, y, z, n, g = 1) {
    for (let i = 0; i < n; i++) this.normal.at(x + R(.2 * g), y, z + R(.2 * g), R(1.1) * g, .3 + Math.random() * 1.3 * g, R(1.1) * g, .6 + Math.random() * .8, .2 * g, .9 * g, .36, .29, .21, .32, 0, 2);
  }
  kivilcim(x, y, z, n) {
    for (let i = 0; i < n; i++) this.isik.at(x, y, z, R(4), Math.random() * 4, R(4), .15 + Math.random() * .25, .06, .02, 1, .65, .25, 1, 9, 1);
  }
  namlu(p, y) {
    for (let i = 0; i < 7; i++) { const s = 2 + Math.random() * 7; this.isik.at(p.x, p.y, p.z, y.x * s + R(.8), y.y * s + R(.8), y.z * s + R(.8), .05 + Math.random() * .05, .42, .12, 1, .6, .2, .8, 0, 3); }
    for (let i = 0; i < 5; i++) this.normal.at(p.x, p.y, p.z, y.x * 2 + R(.4), .4 + R(.3), y.z * 2 + R(.4), .7 + Math.random() * .5, .12, .8, .5, .48, .45, .16, 0, 2.5);
  }
  alev(x, y, z) {
    this.isik.at(x + R(.09), y, z + R(.09), R(.15), 1 + Math.random() * .9, R(.15), .35 + Math.random() * .3, .42, .05, 1, .36 + Math.random() * .18, .08, .55, 0, .4);
    if (Math.random() < .08) this.isik.at(x, y + .3, z, R(.6), 1.5 + Math.random(), R(.6), 1.4, .04, .02, 1, .5, .15, 1, 0, .3);
  }
  guncelle(dt) { this.normal.guncelle(dt); this.isik.guncelle(dt); }
}
