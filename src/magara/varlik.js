import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
// Dosyalar derlemede HTML içine gömülür
function baytlar(ad) { const e = document.getElementById('v-' + ad), s = atob(e.textContent.trim()); e.remove(); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
export async function model(ad) { return new GLTFLoader().parseAsync(baytlar(ad + '.glb').buffer, ''); }
export async function resim(ad) { return createImageBitmap(new Blob([baytlar(ad + '.jpg')], { type: 'image/jpeg' })); }
export async function doku(ad, srgb) {
  const t = new THREE.Texture(await resim(ad)); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
