import * as THREE from 'three';
import { kabartma } from '../dunya.js';
import { Havuz } from '../efekt.js';
import { ODA, GOL, engeller, zemin, duvar, uzaklik, normal, isin, orgu, gurultu, gecit } from './sekil.js';
import { model, doku, resim } from './varlik.js';

let tohum = 99; const rnd = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
export const fenerler = [], alinacak = [];
const uzak = []; // {m, x, z, r}: r'den uzakta çizilmez

// Üç eksenden kaplama: duvarda kaya, yere yakın yüzeyde çamur
function tasMalzeme(d, renkli) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: renkli, roughness: 1 });
  m.onBeforeCompile = s => {
    for (const k in d) s.uniforms[k] = { value: d[k] };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>', `#include <project_vertex>
      { mat4 mm=modelMatrix;
      #ifdef USE_INSTANCING
        mm=mm*instanceMatrix;
      #endif
      vWP=(mm*vec4(transformed,1.)).xyz; vWN=normalize(mat3(mm)*objectNormal); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP,vWN; uniform sampler2D kR,kN,kA,cR,cN,cA;`)
      .replace('#include <map_fragment>', `
      vec3 wn=normalize(vWN), b3=pow(abs(wn),vec3(5.)); b3/=b3.x+b3.y+b3.z;
      vec3 P=vWP*.31; float cam=smoothstep(.62,.86,wn.y);
      vec3 rk=texture2D(kR,P.zy).rgb*b3.x+texture2D(kR,P.xz).rgb*b3.y+texture2D(kR,P.xy).rgb*b3.z;
      vec3 ra=texture2D(kA,b3.x>.5?P.zy:b3.y>.5?P.xz:P.xy).rgb;
      vec2 cu=vWP.xz*.42; rk=mix(rk,texture2D(cR,cu).rgb*.8,cam); ra=mix(ra,texture2D(cA,cu).rgb,cam);
      float leke=.5+.5*sin(vWP.x*.37+sin(vWP.z*.51)*1.7+vWP.y*.6); rk*=mix(vec3(.74,.70,.68),vec3(1.06,1.,.92),leke);
      float islak=smoothstep(.45,.9,leke)*.6; rk*=1.-islak*.3;
      diffuseColor.rgb*=rk*mix(.45,1.,ra.r);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ra.g*(1.-islak*.62),.16,1.);')
      .replace('#include <normal_fragment_maps>', `
      vec3 tx=texture2D(kN,P.zy).xyz*2.-1., ty=texture2D(kN,P.xz).xyz*2.-1., tz=texture2D(kN,P.xy).xyz*2.-1.; ty=mix(ty,texture2D(cN,cu).xyz*2.-1.,cam);
      tx=vec3(tx.xy*1.25+wn.zy,abs(tx.z)*wn.x); ty=vec3(ty.xy*1.25+wn.xz,abs(ty.z)*wn.y); tz=vec3(tz.xy*1.25+wn.xy,abs(tz.z)*wn.z);
      normal=normalize((viewMatrix*vec4(normalize(tx.zyx*b3.x+ty.xzy*b3.y+tz.xyz*b3.z),0.)).xyz);`);
  };
  return m;
}
const O = new THREE.Object3D(), YUK = new THREE.Vector3(0, 1, 0);
function serpistir(sahne, geo, malz, liste) {
  const m = new THREE.InstancedMesh(geo, malz, liste.length);
  liste.forEach((l, i) => { O.position.set(l.x, l.y, l.z); O.rotation.set(l.rx || 0, l.ry, l.rz || 0); O.scale.set(l.s * (l.g || 1), l.s, l.s * (l.g || 1)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); sahne.add(m); return m;
}
const tek = g => { const r = []; g.scene.updateMatrixWorld(true); g.scene.traverse(o => o.isMesh && r.push(o)); return r; };
// Odanın duvar dibinden bir nokta
function dip(o, pay = .5) { const a = rnd() * 6.283; for (let r = 1; r < o.r * 1.4; r += .2) { const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, y = zemin(x, z); if (duvar(x, y + .8, z) < pay) return { x, y, z }; } return { x: o.x + Math.cos(a) * o.r * .8, y: zemin(o.x, o.z), z: o.z + Math.sin(a) * o.r * .8 }; }
const KUTU = [[-6, -17.5, .4, 1.5], [-5.6, -19.3, 1.4, 1.5], [2.8, -22, -.5, 1.4], [9, -33, .2, 1.5], [22, -35, 1, 1.5], [24.5, -37, 2.2, 1.5], [6, -52, .8, 1.5], [12, -78, .3, 1.6], [-4, -78.5, 1.9, 1.6]]; // x, z, açı, boy
const kutuda = (x, z, r) => KUTU.some(k => Math.hypot(k[0] - x, k[1] - z) < r);
const uygunsuz = p => ODA.some(o => Math.hypot(p.x - o.x, p.z - o.z) < 1.2);

export async function sahneKur(sahne, bildir) {
  sahne.background = new THREE.Color(0x020304); sahne.fog = new THREE.FogExp2(0x0a0e13, .021);
  sahne.add(new THREE.HemisphereLight(0x7f98b4, 0x5a4632, .62));

  bildir('Taş oyuluyor');
  const d = {}; await Promise.all([['kR', 'rock_face_03_renk', 1], ['kN', 'rock_face_03_nor'], ['kA', 'rock_face_03_arm'], ['cR', 'brown_mud_rocks_01_renk', 1], ['cN', 'brown_mud_rocks_01_nor'], ['cA', 'brown_mud_rocks_01_arm']].map(async ([k, a, s]) => { d[k] = await doku(a, s); }));
  await new Promise(r => setTimeout(r, 30));
  const g = orgu(), P = new THREE.Float32BufferAttribute(g.pos, 3), N = new THREE.Float32BufferAttribute(g.nor, 3), C = new THREE.Float32BufferAttribute(g.renk, 3), tas = tasMalzeme(d, true), tas2 = tasMalzeme(d, false);
  tas.shadowSide = THREE.DoubleSide;
  for (const dl of g.dilim) {
    const b = new THREE.BufferGeometry(); b.setAttribute('position', P); b.setAttribute('normal', N); b.setAttribute('color', C); b.setIndex(dl);
    const k = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < dl.length; i += 3) k.expandByPoint(v.fromBufferAttribute(P, dl[i])); b.boundingSphere = k.expandByScalar(1).getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(b, tas); m.castShadow = m.receiveShadow = true; sahne.add(m);
  }

  // Sarkıt ve dikitler
  const koni = v => { const c = new THREE.CylinderGeometry(.04, 1, 1, 14, 18), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), r = (.05 + Math.pow(1 - y, 1.55) * .95) * (1 + gurultu(Math.cos(a) * 1.4 + v, y * 5, Math.sin(a) * 1.4) * .3); p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); } c.computeVertexNormals(); return c; };
  const ust = [[], []], alt = [[], []];
  for (const o of ODA) for (let i = 0, n = Math.round(o.r * 4.2); i < n; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * o.r * .92, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, y = zemin(x, z), t = isin({ x, y: y + .8, z }, { x: 0, y: 1, z: 0 }), ty = y + .8 + t;
    const b = (.35 + rnd() * rnd() * 2.4) * Math.min(1, o.h / 8); if (t < 1.8) continue;
    ust[i % 2].push({ x, y: ty + .25, z, s: -b, g: -.14 - .06 * rnd(), ry: rnd() * 6 });
    if (rnd() < .3 && gecit(x, z) > 1.9 && !kutuda(x, z, 1.7) && r > o.r * .45 && Math.hypot(x - GOL.x, z - GOL.z) > GOL.r) { const s = b * .75; alt[i % 2].push({ x, y: y - .12, z, s, g: .24, ry: rnd() * 6 }); if (s > .5) engeller.push({ x, z, r: s * .17, y0: y - 1, y1: y + s * .8 }); }
  }
  // Büyük sütunlar
  for (const [x, z, r] of [[8, -36, .9], [21, -36, .7], [40, -56, .55], [6, -48.5, .7]]) {
    const y = zemin(x, z), h = 1.2 + isin({ x, y: y + 1, z }, { x: 0, y: 1, z: 0 }), c = new THREE.CylinderGeometry(1, 1, h + .8, 26, 34), p = c.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getY(i) / (h + .8) + .5), a = Math.atan2(p.getZ(i), p.getX(i)), k = r * (.62 + Math.pow(Math.abs(u - .5) * 2, 3) * 1.1) * (1 + gurultu(Math.cos(a) * 1.7 + x, u * h * .8, Math.sin(a) * 1.7) * .32); p.setX(i, Math.cos(a) * k); p.setZ(i, Math.sin(a) * k); }
    c.computeVertexNormals(); const m = new THREE.Mesh(c, tas2); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; sahne.add(m); engeller.push({ x, z, r: r * .85, y0: y - 1, y1: y + h });
  }
  [0, 1].forEach(i => { serpistir(sahne, koni(i * 7), tas2, ust[i]); serpistir(sahne, koni(i * 7 + 3), tas2, alt[i]); });

  bildir('Eşyalar yerleşiyor');
  const [kaya, k7, k9, fener, kutu, sandik, hazine, fare] = await Promise.all(['boulder_01', 'rock_07', 'rock_09', 'Lantern_01', 'ammo_box', 'wooden_crate_01', 'treasure_chest', 'street_rat'].map(model));
  const tasKoy = (glb, n, s0, s1, carp) => { const l = []; for (let i = 0; i < n; i++) { const p = dip(ODA[i % ODA.length], .35), s = s0 + rnd() * (s1 - s0); if (uygunsuz(p) || kutuda(p.x, p.z, 1.6) || gecit(p.x, p.z) < 1.5 + s * carp * .75) continue; l.push({ ...p, y: p.y - .08 * s * carp, s, ry: rnd() * 6 }); if (s * carp > .5) engeller.push({ x: p.x, z: p.z, r: s * carp * .75, y0: p.y - 1, y1: p.y + s * carp * .8 }); } const m = tek(glb)[0]; for (const q of l) { const n = new THREE.Mesh(m.geometry, m.material); n.position.set(q.x, q.y, q.z); n.rotation.y = q.ry; n.scale.setScalar(q.s); n.castShadow = s1 < 3; n.receiveShadow = true; sahne.add(n); uzak.push({ m: n, x: q.x, z: q.z, r: s1 < 3 ? 34 : 20 }); } };
  tasKoy(kaya, 5, .8, 1.5, .9); tasKoy(k7, 14, 4, 8, .13); tasKoy(k9, 14, 7, 14, .06);

  const koy = (glb, x, z, ry, s = 1, r = 0, yk = 0) => { const m = glb.scene.clone(); const y = zemin(x, z); m.position.set(x, y + yk, z); m.rotation.y = ry; m.scale.setScalar(s); m.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); sahne.add(m); uzak.push({ m, x, z, r: glb === fener ? 13 : glb === hazine ? 18 : 26 }); if (glb === fener) m.traverse(o => { o.castShadow = false; }); if (r) engeller.push({ x, z, r, y0: y - 1, y1: y + .45 * s }); return m; };
  for (const [x, z, a, s] of KUTU) koy(sandik, x, z, a, s, .55 * s);
  const san = koy(hazine, -11.6, -46.5, 1.35, 1.15, .55); san.traverse(o => { if (/lid/.test(o.name)) o.rotation.x = -1.5; });
  // Alınacaklar: cephane kutuları, sandıktaki şifa
  const al = (x, z, tur) => { const m = tur === 'cephane' ? koy(kutu, x, z, rnd() * 6, 1.5) : ilkYardim(sahne, x, zemin(x, z), z); alinacak.push({ x, z, y: m.position.y, tur, m, var: true }); };
  for (const [x, z] of [[-3.5, -23.5], [4, -40], [20, -51.5], [-9.6, -48.3], [35, -57], [31, -80], [14, -81], [-8, -92]]) al(x, z, 'cephane');
  for (const [x, z] of [[-10.2, -44], [25.5, -45], [42, -63], [35, -82], [-2, -100]]) al(x, z, 'can');

  // Fenerler: en yakın dördü gerçek ışık verir
  for (const [x, z, yk] of [[-2.6, 1.8, 0], [-5.9, -18.2, .5], [2.7, -22.3, .47], [9.2, -33.2, .5], [23.8, -36.6, .5], [6.2, -51.6, .5], [-10.4, -47.8, 0], [31, -77.5, 0], [12.1, -78.2, .54], [-4, -78.7, .54], [-5.5, -95, 0], [12.5, -97, 0]]) {
    const m = koy(fener, x, z, rnd() * 6, 1.25, 0, yk); fenerler.push({ x, y: m.position.y + .24, z, f: rnd() * 9 });
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: halka(), color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })); c.position.set(x, m.position.y + .14, z); c.scale.setScalar(.55); sahne.add(c);
  }

  // Yeraltı gölü
  const su = new THREE.Mesh(new THREE.CircleGeometry(GOL.r * 1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x07181a, roughness: .07, metalness: .25, transparent: true, opacity: .84, normalMap: dalga(), normalScale: new THREE.Vector2(.22, .22) }));
  su.position.set(GOL.x, GOL.su, GOL.z); su.receiveShadow = true; sahne.add(su);

  // Gizli Göbeklitepe odası
  const tr = await resim('tiger_rock_renk'), T = ODA[6];
  const oyma = tur => { const yap = kab => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); if (kab) { x.fillStyle = '#777'; x.fillRect(0, 0, 512, 1024); x.globalAlpha = .35; x.filter = 'grayscale(1)'; } x.drawImage(tr, 0, 0, 512, 512); x.drawImage(tr, 0, 512, 512, 512); x.globalAlpha = 1; x.filter = 'none'; if (!kab) { x.fillStyle = 'rgba(196,172,136,.42)'; x.fillRect(0, 0, 512, 1024); } x.save(); x.scale(2, 2); if (tur >= 0) { if (!kab) { x.save(); x.translate(3, 4); x.fillStyle = x.strokeStyle = 'rgba(12,8,5,.7)'; kabartma(x, 256, 512, tur); x.restore(); } x.fillStyle = x.strokeStyle = kab ? '#fff' : 'rgba(190,165,130,.5)'; kabartma(x, 256, 512, tur); } x.restore(); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!kab) t.colorSpace = THREE.SRGBColorSpace; return t; }; return new THREE.MeshStandardMaterial({ map: yap(0), bumpMap: yap(1), bumpScale: 7, roughness: .95, color: 0xd8c8b0 }); };
  const oy = [0, 1, 2, 3].map(oyma), duz = oyma(-1), yanM = duz.clone(); for (const n of ['map', 'bumpMap']) { yanM[n] = duz[n].clone(); yanM[n].wrapS = yanM[n].wrapT = THREE.RepeatWrapping; yanM[n].repeat.set(.32, 1); yanM[n].needsUpdate = true; }
  const dikili = (x, z, a, w, k, h, m) => { const y = zemin(x, z) - .2, s = new THREE.Group(), kt = (A, B, D, mm) => { const o = new THREE.Mesh(new THREE.BoxGeometry(A, B, D, 6, 10, 3), mm), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); p.setXYZ(i, X + gurultu(X * 2 + x, Y * 2, Z * 2) * .07, Y + gurultu(X * 2, Y * 2 + z, Z * 2) * .06, Z + gurultu(X * 2, Y * 2, Z * 2 + x) * .05); } o.geometry.computeVertexNormals(); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
    kt(w, h, k, [yanM, yanM, yanM, yanM, m, m]).position.y = h / 2; kt(w * 1.55, h * .2, k * 1.15, duz).position.y = h * 1.08; s.position.set(x, y, z); s.rotation.y = -a; sahne.add(s);
    const c = Math.cos(a), n = Math.sin(a); for (const u of [-.33, 0, .33]) engeller.push({ x: x + c * u * w, z: z + n * u * w, r: k * .62, y0: y - 1, y1: y + h * 1.18 }); };
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 6.283 + .35; dikili(T.x + Math.cos(a) * 11, T.z + Math.sin(a) * 11, a, 1.5, .5, 3.6 + rnd() * .5, oy[i % 3]); }
  dikili(T.x - 2.6, T.z - 1, Math.PI / 2, 2, .6, 5.6, oy[3]); dikili(T.x + 2.6, T.z - 1, Math.PI / 2, 2, .6, 5.6, oy[3]);

  // Tavandaki yarıktan süzülen ay ışığı
  const ay = new THREE.SpotLight(0x9fc4ee, 900, 26, .34, .7, 1.6); ay.position.set(T.x, T.y + 14, T.z - 1); ay.target.position.set(T.x, T.y, T.z - 1); sahne.add(ay, ay.target);
  const hm = new THREE.Mesh(new THREE.CylinderGeometry(.9, 4.3, 12.5, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;void main(){float k=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(vec3(.36,.5,.68)*k*.2*smoothstep(0.,.35,u.y)*smoothstep(1.,.55,u.y),1.);}' })); hm.position.set(T.x, T.y + 6.6, T.z - 1); sahne.add(hm);

  const isik = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffac66, 0, 17, 1.6); sahne.add(l); return l; });
  const fm = tek(fare)[0], fareler = ODA.slice(1, 5).map(o => { const m = new THREE.Mesh(fm.geometry, fm.material), p = dip(o, .6); m.scale.setScalar(1.5); m.position.set(p.x, p.y, p.z); sahne.add(m); return { m, k: 0, a: 0 }; });
  return { isik, su, fareler };
}
let hk; function halka() { if (hk) return hk; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.18, '#ffffffa0'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return hk = new THREE.CanvasTexture(c); }
function dalga() { const n = 128, D = new Uint8Array(n * n * 4), h = (x, y) => { const a = x / n * 6.283, b = y / n * 6.283; return Math.sin(a * 3 + Math.sin(b * 2)) + Math.sin(b * 4 + Math.sin(a * 3) * 1.5) + .5 * Math.sin(a * 7 + b * 5); }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; D[i] = 128 + (h(x - 1, y) - h(x + 1, y)) * 130; D[i + 1] = 128 + (h(x, y - 1) - h(x, y + 1)) * 130; D[i + 2] = 255; D[i + 3] = 255; } const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }
function ilkYardim(sahne, x, y, z) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#4d5638'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '210,200,160'},.09)`; g.fillRect(rnd() * 128, rnd() * 128, 3, 1.5); } g.fillStyle = '#cfc7b2'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); g.fillStyle = '#9c2219'; g.fillRect(55, 38, 18, 52); g.fillRect(38, 55, 52, 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const duz = new THREE.MeshStandardMaterial({ color: 0x4d5638, roughness: .95 }), m = new THREE.Mesh(new THREE.BoxGeometry(.36, .15, .26), [duz, duz, new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), duz, duz, duz]); m.position.set(x, y + .08, z); m.rotation.y = rnd() * 6; m.castShadow = true; sahne.add(m); return m;
}

export function sahneGuncelle(S, dt, t, oy) {
  const y = fenerler.map(f => [Math.hypot(f.x - oy.x, f.y - oy.y, f.z - oy.z), f]).sort((a, b) => a[0] - b[0]);
  S.isik.forEach((l, i) => { const [d, f] = y[i]; l.position.set(f.x, f.y + .4, f.z); const son = y[4]?.[0] ?? 99; l.intensity = 17 * Math.min(1, Math.max(0, (son - d) / 4)) * (.88 + .08 * Math.sin(t * 9 + f.f) + .05 * Math.sin(t * 23 + f.f * 3)); });
  for (const u of uzak) { const a = u.m, g = Math.hypot(u.x - oy.x, u.z - oy.z) < u.r; if (a.userData.alindi) a.visible = false; else a.visible = g; }
  S.yakinFener = Math.max(0, 1 - y[0][0] / 9);
  S.su.material.normalMap.offset.set(t * .012, t * .008);
  for (const f of S.fareler) { const p = f.m.position, dx = p.x - oy.x, dz = p.z - oy.z; f.m.visible = Math.hypot(dx, dz) < 12; if (Math.hypot(dx, dz) < 4.5 && f.k <= 0) { f.k = 1.5 + Math.random(); f.a = Math.atan2(dz, dx) + (Math.random() - .5); } if (f.k > 0) { f.k -= dt; const nx = p.x + Math.cos(f.a) * 3.6 * dt, nz = p.z + Math.sin(f.a) * 3.6 * dt; if (duvar(nx, zemin(nx, nz) + .4, nz) < .25) f.a += 2.4 * dt * 8; else { p.x = nx; p.z = nz; } p.y = zemin(p.x, p.z); f.m.rotation.y = -f.a + Math.PI / 2; } }
}

// Parçacık, mermi izi ve yüzey izleri
const R = (a = 1) => (Math.random() * 2 - 1) * a;
export class Efekt {
  constructor(sahne) {
    this.n = new Havuz(sahne, 1500, false); this.i = new Havuz(sahne, 900, true); this.sahne = sahne;
    const iz = (ciz, adet, renk) => { const c = document.createElement('canvas'); c.width = c.height = 128; ciz(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: renk }), adet); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; sahne.add(m); return { m, s: 0, adet }; };
    this.delik = iz(x => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 60); g.addColorStop(0, '#000'); g.addColorStop(.2, '#0b0908f0'); g.addColorStop(.32, '#8f8474c0'); g.addColorStop(1, '#8f847400'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1a1512b0'; for (let i = 0; i < 9; i++) { const a = i * .7 + Math.random() * .5; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * (22 + Math.random() * 28), 64 + Math.sin(a) * (22 + Math.random() * 28)); x.stroke(); } }, 140, 1);
    this.leke = iz(x => { for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, r = Math.pow(Math.random(), 1.6) * 56; x.fillStyle = `rgba(${50 + Math.random() * 25},3,4,.85)`; x.beginPath(); x.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1 + (1 - r / 56) * 15 * Math.random(), 0, 7); x.fill(); } }, 70, .28);
    this.cg = new THREE.BufferGeometry(); this.cp = new Float32Array(60 * 6); this.cg.setAttribute('position', new THREE.BufferAttribute(this.cp, 3)); this.cz = new THREE.LineSegments(this.cg, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 1.9, .8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.cz.frustumCulled = false; sahne.add(this.cz); this.ci = Array(60).fill(null); this.ck = 0;
  }
  olcek(v) { this.n.m.uniforms.olcek.value = this.i.m.uniforms.olcek.value = v; }
  yapistir(l, x, y, z, b, bas) { const N = normal(x, y, z), n = bas || new THREE.Vector3(...N); O.position.set(x + n.x * .012, y + n.y * .012, z + n.z * .012); O.scale.setScalar(b); O.up.copy(Math.abs(n.y) > .9 ? new THREE.Vector3(1, 0, 0) : YUK); O.lookAt(O.position.x + n.x, O.position.y + n.y, O.position.z + n.z); O.rotateZ(Math.random() * 6.3); O.updateMatrix(); l.m.setMatrixAt(l.s % l.adet, O.matrix); l.s++; l.m.count = Math.min(l.s, l.adet); l.m.instanceMatrix.needsUpdate = true; O.up.copy(YUK); return n; }
  tasa(x, y, z, guc = 1) {
    if (uzaklik(x, y, z) < .3) { const n = this.yapistir(this.delik, x, y, z, .16 + .09 * guc); for (let i = 0; i < 6 * guc; i++) { const k = 1 + Math.random() * 3.5; this.n.at(x, y, z, n.x * k + R(1.1), n.y * k + R(1.1), n.z * k + R(1.1), .7 + Math.random() * .9, .12, .75 * guc, .2, .175, .15, .42, 0, 3.2); } for (let i = 0; i < 6; i++) this.n.at(x, y, z, n.x * 3 + R(2.4), n.y * 3 + 1 + R(2), n.z * 3 + R(2.4), .6 + Math.random() * .5, .035, .02, .17, .15, .13, 1, 12, .4); }
    for (let i = 0; i < 6; i++) this.i.at(x, y, z, R(4.5), R(3) + 1.5, R(4.5), .1 + Math.random() * .22, .035, .01, 2.4, 1.3, .5, 1, 9, 1);
  }
  kan(x, y, z, d, g = 1) {
    for (let i = 0; i < 16 * g; i++) { const k = Math.random() * 4.5; this.n.at(x, y, z, d.x * k + R(1.6), d.y * k + Math.random() * 1.8, d.z * k + R(1.6), .35 + Math.random() * .5, .035 + Math.random() * .06 * g, .02, .2, .008, .01, .95, 11, .8); }
    for (let i = 0; i < 7 * g; i++) this.n.at(x, y, z, d.x * 1.6 + R(.8), R(.6), d.z * 1.6 + R(.8), .22 + Math.random() * .25, .12, .55 * g, .26, .015, .015, .5, 0, 3);
    if (Math.random() < .55 * g) { const t = isin({ x: x + d.x * .4, y, z: z + d.z * .4 }, d, 4); if (t < 3.6) this.yapistir(this.leke, x + d.x * (t + .4), y + d.y * t, z + d.z * (t + .4), .5 + Math.random() * .7 * g); }
  }
  golcuk(x, z, b) { this.yapistir(this.leke, x, zemin(x, z), z, b); }
  duman(p, d, n = 4) { for (let i = 0; i < n; i++) this.n.at(p.x, p.y, p.z, d.x * 2 + R(.3), .35 + R(.2), d.z * 2 + R(.3), .8 + Math.random() * .7, .07, .75, .23, .22, .21, .13, -.2, 2.6); }
  namlu(p, d, g = 1) { for (let i = 0; i < 7; i++) { const k = Math.random() * 7; this.i.at(p.x, p.y, p.z, d.x * k + R(.7), d.y * k + R(.7), d.z * k + R(.7), .035 + Math.random() * .035, .28 * g, .08, 2.6, 1.4, .45, .8, 0, 2); } this.duman(p, d, 2); }
  cizgi(a, b) { const i = this.ck = (this.ck + 1) % 60; this.ci[i] = { a, b, t: 0, l: Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) }; }
  toz(o) { const a = Math.random() * 6.3, r = 1 + Math.random() * 6, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; this.i.at(x, o.y + .3 + Math.random() * 2.4, z, R(.12), R(.06), R(.12), 4, .012, .012, .42, .4, .36, .5, 0, 0); }
  guncelle(dt) {
    this.n.guncelle(dt); this.i.guncelle(dt);
    this.ci.forEach((c, i) => { const p = this.cp, k = i * 6; if (!c) { p.fill(0, k, k + 6); return; } c.t += dt * 190; if (c.t > c.l) { this.ci[i] = null; p.fill(0, k, k + 6); return; } const u = c.t / c.l, v = Math.min(1, (c.t + 3.2) / c.l); for (const [j, w] of [[0, u], [3, v]]) { p[k + j] = c.a.x + (c.b.x - c.a.x) * w; p[k + j + 1] = c.a.y + (c.b.y - c.a.y) * w; p[k + j + 2] = c.a.z + (c.b.z - c.a.z) * w; } }); this.cg.attributes.position.needsUpdate = true;
  }
}
