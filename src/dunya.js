import * as THREE from 'three';

export const DUVAR = 24.6;       // arena duvarının iç yarıçapı
export const sutunlar = [];      // çarpışma kutuları
const mesaleler = [];

let tohum = 7;
const rnd = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };

function tuval(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// Renk dokusu (kabartma dokusundan farklı olarak sRGB)
function renkli(t) {
  t.colorSpace = THREE.SRGBColorSpace; return t;
}
function benek(g, w, h, taban, n, guc) {
  g.fillStyle = taban; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const a = rnd() * guc, r = 0.6 + rnd() * rnd() * w * 0.045;
    g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,240,215,${a})`;
    g.beginPath(); g.ellipse(rnd() * w, rnd() * h, r, r * (.5 + rnd() * .6), rnd() * 3, 0, 7); g.fill();
  }
}
// Göbeklitepe kabartmaları: yılanlar, tilki, akbaba, sütunun kolları ve kemeri
function yilanCiz(g, x, y0, y1, gen) {
  g.lineWidth = gen; g.lineCap = 'round'; g.beginPath();
  for (let y = y0; y <= y1; y += 4) { const xx = x + Math.sin(y * .05) * gen * .9; y === y0 ? g.moveTo(xx, y) : g.lineTo(xx, y); }
  g.stroke();
  g.beginPath(); g.ellipse(x + Math.sin(y1 * .05) * gen * .9, y1 + gen * .6, gen * .95, gen * 1.3, 0, 0, 7); g.fill();
}
export function kabartma(g, w, h, tur) {
  if (tur === 0) for (let i = 0; i < 4; i++) yilanCiz(g, w * (.2 + i * .2), h * (.3 + rnd() * .1), h * (.68 + rnd() * .15), 13);
  if (tur === 1) { // tilki
    g.beginPath(); g.ellipse(w * .5, h * .5, 58, 22, -.25, 0, 7); g.fill();
    g.beginPath(); g.moveTo(w * .7, h * .44); g.lineTo(w * .9, h * .45); g.lineTo(w * .72, h * .5); g.lineTo(w * .7, h * .39); g.fill();
    g.lineWidth = 9; for (const x of [.36, .43, .6, .66]) { g.beginPath(); g.moveTo(w * x, h * .52); g.lineTo(w * (x + .03), h * .6); g.stroke(); }
    g.lineWidth = 16; g.beginPath(); g.moveTo(w * .3, h * .53); g.quadraticCurveTo(w * .12, h * .56, w * .14, h * .46); g.stroke();
    yilanCiz(g, w * .3, h * .66, h * .86, 12); yilanCiz(g, w * .6, h * .66, h * .82, 12);
  }
  if (tur === 2) { // akbaba ve taşıdığı daire
    g.beginPath(); g.ellipse(w * .5, h * .46, 26, 46, .2, 0, 7); g.fill();
    g.beginPath(); g.moveTo(w * .5, h * .4); g.quadraticCurveTo(w * .08, h * .3, w * .1, h * .5); g.lineTo(w * .45, h * .5); g.fill();
    g.beginPath(); g.moveTo(w * .5, h * .4); g.quadraticCurveTo(w * .92, h * .3, w * .9, h * .5); g.lineTo(w * .55, h * .5); g.fill();
    g.beginPath(); g.arc(w * .62, h * .33, 15, 0, 7); g.fill(); g.beginPath(); g.arc(w * .82, h * .27, 17, 0, 7); g.fill();
    yilanCiz(g, w * .5, h * .62, h * .84, 14);
  }
  if (tur === 3) { // ortadaki ikizler: kol, el, kemer
    g.lineWidth = 26; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w * .3, h * .28); g.lineTo(w * .42, h * .52); g.lineTo(w * .86, h * .64); g.stroke();
    g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * .84, h * .625 + i * 8); g.lineTo(w * .99, h * .64 + i * 9); g.stroke(); }
    g.lineWidth = 6; for (const y of [.71, .755]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w * (.08 + i * .17), h * .733, 9, .3, 5); g.stroke(); }
  }
}
function tasMalzeme(tur) {
  const t0 = tohum;
  const ciz = (taban, kab, golge) => (g, w, h) => {
    tohum = t0; benek(g, w, h, taban, 1500, .09);
    if (tur < 0) return;
    if (golge) { g.save(); g.translate(4, 5); g.fillStyle = g.strokeStyle = golge; kabartma(g, w, h, tur); g.restore(); }
    g.fillStyle = g.strokeStyle = kab; kabartma(g, w, h, tur);
  };
  return new THREE.MeshStandardMaterial({
    map: renkli(tuval(256, 512, ciz('#b3a084', '#cdb996', 'rgba(38,28,18,.75)'))),
    bumpMap: tuval(256, 512, ciz('#707070', '#f4f4f4')), bumpScale: 5, roughness: .93,
  });
}

function sutun(sahne, x, z, aci, hx, hz, h, malz, duz) {
  const s = new THREE.Group();
  const kutu = (a, b, c, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), m); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
  const govde = kutu(hx * 2, h - .9, hz * 2, [duz, duz, duz, duz, malz, malz]); govde.position.y = (h - .9) / 2;
  const bas = kutu(hx * 3.1, 1, hz * 2.25, duz); bas.position.set(hx * .12, h - .45, 0); bas.rotation.z = (rnd() - .5) * .03;
  s.position.set(x, 0, z); s.rotation.y = -aci; sahne.add(s);
  sutunlar.push({ x, z, c: Math.cos(aci), s: Math.sin(aci), hx, hz, h, bx: hx * 1.55, bz: hz * 1.12 });
}

export function dunyaKur(sahne) {
  sahne.fog = new THREE.FogExp2(0x16212c, .017);
  sahne.background = new THREE.Color(0x16212c);

  // gök: gradyan, yıldız, ay
  const ay = new THREE.Vector3(-.55, .42, -.72).normalize();
  const gok = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ay: { value: ay } },
    vertexShader: `varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 v; uniform vec3 ay;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 d=normalize(v); float y=max(d.y,0.);
        vec3 r=mix(vec3(.075,.115,.155),vec3(.012,.02,.045),smoothstep(0.,.55,y));
        float m=dot(d,ay); r+=vec3(.20,.26,.30)*pow(max(m,0.),24.)*.7;
        vec3 q=d*170.; vec3 c=floor(q); float s=step(.9965,h(c))*smoothstep(.5,.1,length(fract(q)-.5)); r+=s*smoothstep(.04,.3,y)*.9;
        float dk=smoothstep(.99885,.9991,m); vec3 k=d*95.; float lk=smoothstep(.1,1.4,sin(k.x*1.3+2.)*sin(k.y*1.7)+sin(k.z*2.1+k.x)*.6); r=mix(r,vec3(.95,.93,.82)*(1.-.22*lk),dk);
        gl_FragColor=vec4(r,1.); }`,
  }));
  sahne.add(gok);

  sahne.add(new THREE.HemisphereLight(0x7d9cb8, 0x4a3a28, 1.15));
  const g = new THREE.DirectionalLight(0xa9c8e6, 2.1);
  g.position.copy(ay).multiplyScalar(60); g.castShadow = true;
  g.shadow.mapSize.set(2048, 2048); g.shadow.bias = -.0006; g.shadow.normalBias = .04;
  Object.assign(g.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 10, far: 110 });
  sahne.add(g);

  // zemin ve çevre tepeler
  const zg = new THREE.PlaneGeometry(260, 260, 130, 130); zg.rotateX(-Math.PI / 2);
  const zp = zg.attributes.position;
  for (let i = 0; i < zp.count; i++) {
    const x = zp.getX(i), z = zp.getZ(i), r = Math.hypot(x, z), k = Math.max(0, r - 28);
    zp.setY(i, k > 0 ? Math.min(k * .16, 6) + (Math.sin(x * .07) + Math.cos(z * .09 + x * .03)) * Math.min(k * .09, 4) : 0);
  }
  zg.computeVertexNormals();
  const zt = renkli(tuval(512, 512, (c, w, h) => benek(c, w, h, '#a98c64', 5000, .1))); zt.repeat.set(34, 34);
  const zemin = new THREE.Mesh(zg, new THREE.MeshStandardMaterial({ map: zt, bumpMap: zt, bumpScale: 2.5, roughness: 1 }));
  zemin.receiveShadow = true; sahne.add(zemin);

  // kuru taş duvar
  const duz = tasMalzeme(-1);
  const sira = 6, adet = 104, duvar = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x9c8868, roughness: 1 }), sira * adet);
  const o = new THREE.Object3D(), renk = new THREE.Color();
  for (let s = 0, i = 0; s < sira; s++) for (let k = 0; k < adet; k++, i++) {
    const a = (k + (s % 2) * .5 + rnd() * .2) / adet * Math.PI * 2, r = DUVAR + .55 + rnd() * .22 + s * .05;
    o.position.set(Math.cos(a) * r, s * .5 + .22, Math.sin(a) * r); o.rotation.set((rnd() - .5) * .07, -a, (rnd() - .5) * .07);
    o.scale.set(1, .46 + rnd() * .08, 1.35 + rnd() * .3); if (s === sira - 1 && rnd() < .35) o.scale.setScalar(.01);
    o.updateMatrix(); duvar.setMatrixAt(i, o.matrix); duvar.setColorAt(i, renk.setScalar(.72 + rnd() * .4));
  }
  duvar.castShadow = duvar.receiveShadow = true; sahne.add(duvar);

  // on iki tanık ve ortadaki ikizler
  const m = [0, 1, 2].map(tasMalzeme), ikiz = tasMalzeme(3);
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) / 12 * Math.PI * 2;
    sutun(sahne, Math.cos(a) * 16.5, Math.sin(a) * 16.5, a + Math.PI, .85, .3, 4.1 + rnd() * .7, m[i % 3], duz);
  }
  sutun(sahne, 0, -3.1, 0, 1.05, .36, 6.2, ikiz, duz);
  sutun(sahne, 0, 3.1, 0, 1.05, .36, 6.2, ikiz, duz);

  // meşaleler
  const ahsap = new THREE.MeshStandardMaterial({ color: 0x3a2616, roughness: 1 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 20.5, z = Math.sin(a) * 20.5;
    const d = new THREE.Mesh(new THREE.CylinderGeometry(.09, .06, 2.3, 7), ahsap); d.position.set(x, 1.15, z); d.castShadow = true;
    const isik = new THREE.PointLight(0xff9c50, 60, 22, 1.5); isik.position.set(x, 2.8, z);
    sahne.add(d, isik); mesaleler.push({ x, z, isik, f: i * 7 });
  }
}

let alevSayac = 0;
export function dunyaGuncelle(dt, t, efekt) {
  alevSayac += dt; const cik = alevSayac > .035; if (cik) alevSayac = 0;
  for (const m of mesaleler) {
    m.isik.intensity = 58 + Math.sin(t * 11 + m.f) * 7 + Math.sin(t * 23 + m.f * 2) * 6;
    if (cik) efekt.alev(m.x, 2.4, m.z);
  }
}

// Noktayı sütunlardan ve duvardan dışarı iter
export function it(p, r, duvarPay = r) {
  for (const s of sutunlar) {
    const dx = p.x - s.x, dz = p.z - s.z;
    if (dx * dx + dz * dz > 4) continue;
    const lx = dx * s.c + dz * s.s, lz = -dx * s.s + dz * s.c;
    const cx = Math.max(-s.hx, Math.min(s.hx, lx)), cz = Math.max(-s.hz, Math.min(s.hz, lz));
    let ex = lx - cx, ez = lz - cz, d = Math.hypot(ex, ez), nx = lx, nz = lz;
    if (d >= r) continue;
    if (d > 1e-5) { nx = cx + ex / d * r; nz = cz + ez / d * r; }
    else if (s.hz - Math.abs(lz) < s.hx - Math.abs(lx)) nz = (Math.sign(lz) || 1) * (s.hz + r);
    else nx = (Math.sign(lx) || 1) * (s.hx + r);
    p.x = s.x + nx * s.c - nz * s.s; p.z = s.z + nx * s.s + nz * s.c;
  }
  const d = Math.hypot(p.x, p.z), m = DUVAR - duvarPay;
  if (d > m) { p.x *= m / d; p.z *= m / d; }
}

function kutuIsin(ox, oy, oz, dx, dy, dz, hx, hz, y0, y1) {
  let a = 0, b = 1e9;
  for (const [o, d, l, h] of [[ox, dx, -hx, hx], [oy, dy, y0, y1], [oz, dz, -hz, hz]]) {
    if (Math.abs(d) < 1e-7) { if (o < l || o > h) return Infinity; continue; }
    let t0 = (l - o) / d, t1 = (h - o) / d; if (t0 > t1) [t0, t1] = [t1, t0];
    a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return Infinity;
  }
  return a;
}
// Işının zemin, duvar ya da sütuna uzaklığı
export function isinDunya(o, d) {
  let t = d.y < -1e-5 ? -o.y / d.y : 200;
  const a = d.x * d.x + d.z * d.z, b = o.x * d.x + o.z * d.z, c = o.x * o.x + o.z * o.z - DUVAR * DUVAR;
  if (a > 1e-6) { const k = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a; if (k > 0 && o.y + d.y * k < 3) t = Math.min(t, k); }
  for (const s of sutunlar) {
    const x = o.x - s.x, z = o.z - s.z;
    const lx = x * s.c + z * s.s, lz = -x * s.s + z * s.c, ax = d.x * s.c + d.z * s.s, az = -d.x * s.s + d.z * s.c;
    t = Math.min(t, kutuIsin(lx, o.y, lz, ax, d.y, az, s.hx, s.hz, 0, s.h - .9), kutuIsin(lx, o.y, lz, ax, d.y, az, s.bx, s.bz, s.h - .95, s.h));
  }
  return t;
}
