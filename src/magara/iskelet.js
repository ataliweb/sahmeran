import * as THREE from 'three';
// Kolları hedefe uzatan ve parmakları kapatan ortak iskelet işleri (Mixamo kemik adları)
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), r = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
export const kemikler = kok => { const k = {}; kok.traverse(o => { if (o.isBone || o.name.startsWith("mixamorig")) k[o.name.replace(/^mixamorig:?/, '')] = o; }); return k; };
export function dunyaDondur(kemik, d) { kemik.parent.getWorldQuaternion(p); kemik.getWorldQuaternion(q); kemik.quaternion.copy(p.invert().multiply(r.copy(d).multiply(q))); kemik.updateMatrixWorld(true); }
const D1 = new THREE.Quaternion();
export function kolUzat(k, yan, hedef, dirsek) {
  const a = k[yan + 'Arm'], b = k[yan + 'ForeArm'], c = k[yan + 'Hand'];
  a.getWorldPosition(A); b.getWorldPosition(B); c.getWorldPosition(C);
  const l1 = A.distanceTo(B), l2 = B.distanceTo(C); D.subVectors(hedef, A); const L = Math.min(D.length(), (l1 + l2) * .995); D.normalize();
  const x = (L * L + l1 * l1 - l2 * l2) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  U.copy(dirsek).addScaledVector(D, -dirsek.dot(D)).normalize(); E.copy(A).addScaledVector(D, x).addScaledVector(U, y);
  D1.setFromUnitVectors(U.subVectors(B, A).normalize(), V.subVectors(E, A).normalize()); dunyaDondur(a, D1);
  b.getWorldPosition(B); c.getWorldPosition(C); D1.setFromUnitVectors(U.subVectors(C, B).normalize(), V.copy(A).addScaledVector(D, L).sub(B).normalize()); dunyaDondur(b, D1);
}
function elTaban(k, yan, m) { // z: parmak yönü, y: avuç içinin baktığı yön
  k[yan + 'Hand'].getWorldPosition(A); k[yan + 'HandMiddle1'].getWorldPosition(B); k[yan + 'HandIndex1'].getWorldPosition(C); k[yan + 'HandPinky1'].getWorldPosition(D);
  U.subVectors(B, A).normalize(); V.subVectors(C, D); W.crossVectors(U, V).multiplyScalar(yan === 'Right' ? -1 : 1).normalize(); V.crossVectors(W, U).normalize(); return m.makeBasis(V, W, U);
}
export function elCevir(k, yan, parmak, avuc) {
  elTaban(k, yan, M); U.copy(parmak).normalize(); W.copy(avuc).addScaledVector(U, -avuc.dot(U)).normalize(); V.crossVectors(W, U); M2.makeBasis(V, W, U);
  D1.setFromRotationMatrix(M2.multiply(M.transpose())); dunyaDondur(k[yan + 'Hand'], D1);
}
export function kivir(k, yan, miktar, tetik = miktar) {
  for (const ad of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) {
    elTaban(k, yan, M); const z = new THREE.Vector3().setFromMatrixColumn(M, 0); D1.setFromAxisAngle(z, -(ad === 'Index' ? tetik : miktar) * [0, .8, 1.15, .8][i]); dunyaDondur(k[`${yan}Hand${ad}${i}`], D1);
  }
}
