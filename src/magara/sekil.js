// Mağaranın biçimi: tek bir uzaklık fonksiyonu hem görüntüyü hem çarpışmayı üretir.
export const ODA = [
  { ad: 'giris', x: 0, z: 0, y: 0, r: 5.5, h: 5 },
  { ad: 'nokta', x: -2, z: -20, y: -1.2, r: 7, h: 5.5 },
  { ad: 'gol', x: 14, z: -42, y: -4, r: 14, h: 12 },
  { ad: 'hazine', x: -9, z: -46, y: -3.4, r: 4.5, h: 4 },
  { ad: 'yuva', x: 38, z: -60, y: -7.5, r: 8.5, h: 6.5 },
  { ad: 'donemec', x: 33, z: -80, y: -10, r: 4.5, h: 4.5 },
  { ad: 'tapinak', x: 4, z: -88, y: -13, r: 16, h: 13 },
];
const YOL = [
  [0, 1, 2.5, 3.6], [1, 2, 2.7, 4], [2, 3, 2.1, 3.1], [2, 4, 2.6, 3.8], [4, 5, 2.4, 3.5], [5, 6, 2.8, 4.2],
].map(([a, b, r, h]) => ({ a: ODA[a], b: ODA[b], r, h }));
export const GOL = { x: 19, z: -45, r: 7.5, su: -4.75 };
export const engeller = []; // {x,z,r,y0,y1}

const P = new Uint8Array(512); { let s = 1234; const t = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [t[i], t[j]] = [t[j], t[i]]; } for (let i = 0; i < 512; i++) P[i] = t[i & 255]; }
const yum = t => t * t * (3 - 2 * t);
export function gurultu(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = yum(x - X), v = yum(y - Y), w = yum(z - Z), a = X & 255, b = Y & 255, c = Z & 255;
  const h = (i, j, k) => P[P[P[(a + i) & 255] + ((b + j) & 255)] + ((c + k) & 255)] / 127.5 - 1;
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const izd = (p, x, z) => { // yol üzerindeki en yakın nokta
  const dx = p.b.x - p.a.x, dz = p.b.z - p.a.z, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - p.a.x) * dx + (z - p.a.z) * dz) / L));
  // hafif kıvrım
  const k = Math.sin(t * Math.PI * 2) * 1.6 / Math.sqrt(L), cx = p.a.x + dx * t - dz * k, cz = p.a.z + dz * t + dx * k;
  return [Math.hypot(x - cx, z - cz), p.a.y + (p.b.y - p.a.y) * yum(t)];
};
// Geçit ortasına uzaklık: buraya taş ya da dikit konmaz
export const gecit = (x, z) => Math.min(...YOL.map(p => izd(p, x, z)[0]));
export function zemin(x, z) {
  let w = 1e-9, s = 0;
  for (const o of ODA) { const k = Math.exp(-5 * Math.hypot(x - o.x, z - o.z) / o.r); w += k; s += k * o.y; }
  for (const p of YOL) { const [d, y] = izd(p, x, z), k = Math.exp(-5 * d / p.r); w += k; s += k * y; }
  let f = s / w + gurultu(x * .45, 3.3, z * .45) * .2 + gurultu(x * 1.6, 9.1, z * 1.6) * .05;
  const g = Math.hypot(x - GOL.x, z - GOL.z) / GOL.r; if (g < 1) f -= yum(1 - g) * 1.7;
  return f;
}
function bosluk(x, y, z) { // negatif: içerisi
  let d = 99; const kat = (e) => { const h = Math.max(0, 1.6 - Math.abs(d - e)) / 1.6; d = Math.min(d, e) - h * h * .4; };
  for (const o of ODA) { const a = Math.hypot(x - o.x, z - o.z) / o.r, b = (y - o.y) / o.h; if (a < 2.2) kat((Math.hypot(a, b) - 1) * Math.min(o.r, o.h)); }
  for (const p of YOL) { const [e, f] = izd(p, x, z); if (e < 9) kat((Math.hypot(e / p.r, (y - f) / p.h) - 1) * p.r); }
  return d;
}
export function duvar(x, y, z) { // kayaya uzaklık, zemin hariç
  let d = bosluk(x, y, z);
  if (d > -2.6 && d < 2.6) d += gurultu(x * .32, y * .4, z * .32) * .85 + gurultu(x * .95, y * 1.1, z * .95) * .34 + Math.abs(gurultu(x * 2.1, y * 2.6, z * 2.1)) * .16;
  return -d;
}
export const uzaklik = (x, y, z, f = zemin(x, z)) => Math.min(duvar(x, y, z), y - f);

export function normal(x, y, z, e = .12) {
  const a = uzaklik(x + e, y, z) - uzaklik(x - e, y, z), b = uzaklik(x, y + e, z) - uzaklik(x, y - e, z), c = uzaklik(x, y, z + e) - uzaklik(x, y, z - e), l = Math.hypot(a, b, c) || 1;
  return [a / l, b / l, c / l];
}
// Işın: ilk kaya, zemin ya da engele uzaklık
export function isin(o, d, en = 80) {
  let t = .02;
  const yakin = engeller.filter(e => { const x = e.x - o.x, z = e.z - o.z, k = Math.max(0, x * d.x + z * d.z), u = x - d.x * k / (d.x * d.x + d.z * d.z || 1), v = z - d.z * k / (d.x * d.x + d.z * d.z || 1); return u * u + v * v < e.r * e.r + .01; });
  for (let i = 0; i < 110 && t < en; i++) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; let s = uzaklik(x, y, z);
    for (const e of yakin) s = Math.min(s, Math.max(Math.hypot(x - e.x, z - e.z) - e.r, y - e.y1, e.y0 - y));
    if (s < .025) return t; t += Math.max(.03, s * .62);
  }
  return Math.min(t, en);
}
export function gorur(a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; return isin(a, { x: x / l, y: y / l, z: z / l }, l) >= l - .15; }
// Yürüyen gövdeyi duvar ve engellerden uzak tutar
export function it(p, r) {
  for (const e of engeller) { const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), m = r + e.r; if (d < m && d > 1e-5) { p.x = e.x + dx / d * m; p.z = e.z + dz / d * m; } }
  for (let k = 0; k < 3; k++) {
    const f = zemin(p.x, p.z), D = (x, z) => Math.min(duvar(x, f + .7, z), duvar(x, f + 1.6, z)), s = D(p.x, p.z);
    if (s >= r) break;
    const gx = D(p.x + .1, p.z) - D(p.x - .1, p.z), gz = D(p.x, p.z + .1) - D(p.x, p.z - .1), l = Math.hypot(gx, gz) || 1;
    p.x += gx / l * (r - s) * .8; p.z += gz / l * (r - s) * .8;
  }
}

// Yüzey ağı (surface nets)
export function orgu(H = .46) {
  const x0 = -18, y0 = -17, z0 = -108, nx = Math.ceil(68 / H), ny = Math.ceil(27 / H), nz = Math.ceil(117 / H);
  const S = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * H, z = z0 + k * H; let en = 99; for (const o of ODA) en = Math.min(en, Math.hypot(x - o.x, z - o.z) - o.r); for (const p of YOL) en = Math.min(en, izd(p, x, z)[0] - p.r);
    if (en > 3) { for (let j = 0; j < ny; j++) S[I(i, j, k)] = -1; continue; }
    const f = zemin(x, z); for (let j = 0; j < ny; j++) { const y = y0 + j * H; S[I(i, j, k)] = y < f - 1.5 ? -1 : uzaklik(x, y, z, f); }
  }
  const no = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], renk = [], KOSE = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2 & 1]), KEN = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) KEN.push([a, a | b]);
  const v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { v[c] = S[I(i + KOSE[c][0], j + KOSE[c][1], k + KOSE[c][2])]; if (v[c] > 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let n = 0, a = 0, b = 0, c = 0; for (const [p, q] of KEN) if ((v[p] > 0) !== (v[q] > 0)) { const t = v[p] / (v[p] - v[q]); a += KOSE[p][0] + (KOSE[q][0] - KOSE[p][0]) * t; b += KOSE[p][1] + (KOSE[q][1] - KOSE[p][1]) * t; c += KOSE[p][2] + (KOSE[q][2] - KOSE[p][2]) * t; n++; }
    const x = x0 + (i + a / n) * H, y = y0 + (j + b / n) * H, z = z0 + (k + c / n) * H; no[I(i, j, k)] = pos.length / 3; pos.push(x, y, z);
    const N = normal(x, y, z, .16); nor.push(...N);
    let ao = 1; for (const u of [.45, 1.1, 2.2]) ao -= Math.max(0, u - uzaklik(x + N[0] * u, y + N[1] * u, z + N[2] * u)) / u * .3; ao = Math.max(.12, ao); renk.push(ao, ao, ao);
  }
  const dilim = Array.from({ length: 9 }, () => []);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = S[I(i, j, k)] > 0;
    for (const [q, A, B, C, D] of [
      [I(i + 1, j, k), I(i, j - 1, k - 1), I(i, j, k - 1), I(i, j, k), I(i, j - 1, k)],
      [I(i, j + 1, k), I(i - 1, j, k - 1), I(i - 1, j, k), I(i, j, k), I(i, j, k - 1)],
      [I(i, j, k + 1), I(i - 1, j - 1, k), I(i, j - 1, k), I(i, j, k), I(i - 1, j, k)]]) {
      if ((S[q] > 0) === s) continue; const a = no[A], b = no[B], c = no[C], d = no[D]; if (a < 0 || b < 0 || c < 0 || d < 0) continue;
      dilim[Math.floor(k / nz * 9)].push(...(s ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    }
  }
  return { pos, nor, renk, dilim: dilim.filter(d => d.length) };
}
