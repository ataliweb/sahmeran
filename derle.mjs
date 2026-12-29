// Tüm oyunu tek bir HTML dosyasında toplar: sahmeran.html çift tıklanınca açılır.
import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const VARLIK = ['Soldier', 'boulder_01', 'rock_07', 'rock_09', 'Lantern_01', 'service_pistol', 'ammo_box', 'wooden_crate_01', 'treasure_chest', 'street_rat'].map(a => a + '.glb')
  .concat(['rock_face_03', 'brown_mud_rocks_01'].flatMap(a => ['renk', 'nor', 'arm'].map(b => a + '_' + b + '.jpg')), 'tiger_rock_renk.jpg');
const SURUM = { sahmeran: ['src/main.js', 'src/sayfa.html', []], magara: ['src/magara/oyun.js', 'src/magara/sayfa.html', VARLIK] };

if (!existsSync('varliklar/Soldier.glb')) { console.error('varliklar/Soldier.glb yok. Önce: npm run indir'); process.exit(1); }

async function derle(ad) {
  const [giris, sayfa, varlik] = SURUM[ad];
  const s = await build({ entryPoints: [giris], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, charset: 'utf8' });
  const js = s.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const v = varlik.map(a => `<script type="text/plain" id="v-${a}">${readFileSync('varliklar/' + a).toString('base64')}</script>`).join('\n');
  const html = readFileSync(sayfa, 'utf8').replace('<!--VARLIK-->', () => v).replace('/*OYUN*/', () => js);
  writeFileSync(ad + '.html', html);
  return html;
}
for (const ad in SURUM) console.log(ad + '.html', Math.round((await derle(ad)).length / 1024), 'KB');

if (process.argv.includes('--sun')) {
  createServer(async (q, r) => {
    const ad = q.url.split('?')[0].slice(1) || 'magara'; if (!SURUM[ad]) { r.writeHead(404).end(); return; }
    try { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(await derle(ad)); }
    catch (e) { r.end(String(e)); }
  }).listen(5188, '127.0.0.1', () => console.log('http://localhost:5188'));
}
