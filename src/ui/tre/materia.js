/**
 * Forme, colori e luci comuni alla citta' e alla griglia in 3D (PO-054).
 * Nessun file da scaricare: ogni forma e' calcolata qui.
 */
import {
  Shape, Path, ExtrudeGeometry, Scene, Mesh, PlaneGeometry, SphereGeometry, MeshBasicMaterial, Color,
  BackSide, DoubleSide, PMREMGenerator, MeshStandardMaterial, Matrix4, Quaternion, Vector3,
} from 'three';

/** Traccia un rettangolo dagli angoli tondi dentro `s` (una forma o il suo buco). */
function tondo(s, a, b, raggio) {
  const q = Math.min(raggio, a, b);
  s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q);
  s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b);
  s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b);
  return s;
}

/** Rettangolo dagli angoli tondi, spesso `h`, disteso: la faccia grande guarda in su (Y). */
export function lastra(w, d, h, raggio, smusso = Math.min(w, d, h) * 0.1, seg = 2, curva = 6) {
  return alza(tondo(new Shape(), w / 2 - smusso, d / 2 - smusso, raggio), h, smusso, seg, curva);
}

/** Lo stesso rettangolo, ma solo il bordo, largo `bordo`. */
export function cornice(w, d, h, raggio, bordo) {
  const smusso = bordo * 0.3;
  const s = tondo(new Shape(), w / 2 - smusso, d / 2 - smusso, raggio);
  s.holes.push(tondo(new Path(), w / 2 - bordo + smusso, d / 2 - bordo + smusso, raggio - bordo));
  return alza(s, h, smusso, 2, 8);
}

function alza(s, h, smusso, seg, curva) {
  const g = new ExtrudeGeometry(s, {
    depth: Math.max(0.001, h - 2 * smusso), bevelEnabled: true, bevelThickness: smusso, bevelSize: smusso,
    bevelSegments: seg, curveSegments: curva,
  });
  g.translate(0, 0, -(h / 2 - smusso));
  g.rotateX(-Math.PI / 2);
  return g;
}

export const cubo = (smusso = 0.1, seg = 2) => lastra(1, 1, 1, 0.13, smusso, seg, 2);

/** Numero fra 0 e 1 sempre uguale per lo stesso `i`: la citta' non cambia a ogni apertura. */
export function fisso(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const opaco = (color, extra = {}) => new MeshStandardMaterial({
  color, roughness: 0.85, envMapIntensity: 0.5, ...extra,
});

/** I pannelli luminosi che si riflettono sui blocchi smaltati. */
export function riflessi(renderer) {
  const stanza = new Scene();
  stanza.add(new Mesh(new SphereGeometry(50), new MeshBasicMaterial({ color: '#4d6478', side: BackSide })));
  for (const [c, k, x, y, z, w, h] of [
    ['#fff4dc', 6, -10, 18, 6, 14, 10], ['#9fd0ff', 2.4, 18, 8, 4, 10, 16], ['#ffb27a', 2, 4, 5, 20, 22, 6],
  ]) {
    const m = new Mesh(new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    stanza.add(m);
  }
  const p = new PMREMGenerator(renderer);
  const t = p.fromScene(stanza, 0.03).texture;
  p.dispose();
  return t;
}

const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const SU = new Vector3(0, 1, 0);
/** Mette l'istanza `i` al suo posto. */
export function posa(mesh, i, x, y, z, sx, sy, sz, giro = 0, asse = SU) {
  mesh.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(asse, giro), S.set(sx, sy, sz)));
}
export function aggiornato(mesh, quanti) {
  mesh.count = quanti;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}
