// Asker modelini three.js deposundan indirir. --hepsi: Poly Haven (CC0) dosyalarını da yeniden indirir. md5 doğrulanır.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const K = path.resolve(import.meta.dirname), H = { headers: { 'user-agent': 'asset-browser' } };
const MODEL = ['boulder_01', 'rock_07', 'rock_09', 'Lantern_01', 'service_pistol', 'ammo_box', 'wooden_crate_01', 'treasure_chest', 'street_rat'];
const DOKU = ['rock_face_03', 'tiger_rock', 'brown_mud_rocks_01'];
const HEPSI = process.argv.includes('--hepsi');
let toplam = 0;
async function al(url, md5, hedef) {
  const h = new URL(url).hostname; if (!['dl.polyhaven.org', 'raw.githubusercontent.com'].includes(h)) throw 'beklenmeyen adres ' + h;
  const y = await fetch(url, H); if (!y.ok) throw y.status + ' ' + url;
  const b = Buffer.from(await y.arrayBuffer()); toplam += b.length;
  if (md5 && createHash('md5').update(b).digest('hex') !== md5) throw 'özet tutmadı ' + url;
  fs.mkdirSync(path.dirname(hedef), { recursive: true }); fs.writeFileSync(hedef, b); return b;
}
const bilgi = async i => (await fetch('https://api.polyhaven.com/files/' + i, H)).json();
function paketle(g, oku) {
  const p = []; let n = 0; const ekle = b => { const o = n; const d = Buffer.alloc((4 - b.length % 4) % 4); p.push(b, d); n += b.length + d.length; return o; };
  const bas = g.buffers.map(b => ekle(oku(b.uri))); for (const v of g.bufferViews) { v.byteOffset = (v.byteOffset || 0) + bas[v.buffer]; v.buffer = 0; }
  for (const im of g.images || []) { const b = oku(im.uri); im.bufferView = g.bufferViews.push({ buffer: 0, byteOffset: ekle(b), byteLength: b.length }) - 1; im.mimeType = im.uri.endsWith('png') ? 'image/png' : 'image/jpeg'; delete im.uri; }
  g.buffers = [{ byteLength: n }]; let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]);
  const u = (...a) => { const b = Buffer.alloc(a.length * 4); a.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
  return Buffer.concat([u(0x46546C67, 2, 28 + j.length + n, j.length, 0x4E4F534A), j, u(n, 0x004E4942), ...p]);
}
await Promise.all([
  ...(HEPSI ? MODEL : []).map(async i => {
    const f = (await bilgi(i)).gltf['1k'].gltf, d = path.join(K, 'ham', i);
    const g = JSON.parse(await al(f.url, f.md5, path.join(d, 'model.gltf')));
    for (const u of Object.keys(f.include)) if (path.relative(d, path.join(d, u)).startsWith('..')) throw 'yol ' + u;
    await Promise.all(Object.entries(f.include).map(([u, x]) => al(x.url, x.md5, path.join(d, u))));
    const b = paketle(g, u => fs.readFileSync(path.join(d, decodeURIComponent(u)))); fs.writeFileSync(path.join(K, i + '.glb'), b);
    const ucgen = g.meshes.flatMap(m => m.primitives).reduce((a, p) => a + g.accessors[p.indices].count / 3, 0);
    console.log(i, (b.length / 1e6).toFixed(1) + 'MB', ucgen + ' üçgen', g.nodes.map(n => n.name + JSON.stringify(n.translation ?? '')).join(' '), JSON.stringify(g.meshes.map(m => { const a = g.accessors[m.primitives[0].attributes.POSITION]; return [a.min, a.max].map(v => v.map(x => +x.toFixed(2))); })));
  }),
  ...(HEPSI ? DOKU : []).map(async i => { const f = await bilgi(i); for (const [a, k] of [['renk', 'Diffuse'], ['nor', 'nor_gl'], ['arm', 'arm']]) { const x = f[k]['1k'].jpg; await al(x.url, x.md5, path.join(K, `${i}_${a}.jpg`)); } }),
  al('https://raw.githubusercontent.com/mrdoob/three.js/r188/examples/models/gltf/Soldier.glb', '0998e2b4baf1dfd2e0877805fe1f5f5b', path.join(K, 'Soldier.glb')).then(b => { const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); console.log('Soldier.glb', g.animations.map(a => a.name).join(', ')); }),
]);
console.log('indirilen', (toplam / 1e6).toFixed(1), 'MB');
