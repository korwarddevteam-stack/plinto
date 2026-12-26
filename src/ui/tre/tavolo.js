/**
 * La griglia e i pezzi in 3D, nello stile «Cantiere» scelto dal PO il 24 dicembre 2026 (PO-054):
 * pieno giorno, blocchi lucidi come giocattoli, un simbolo in rilievo per ogni colore, i prossimi
 * tre pezzi su un carretto, e in alto Plinto che guarda il dito, esulta e si preoccupa.
 *
 * QUI SI DISEGNA SOLTANTO. Le caselle, i pezzi e la testata veri sono quelli della pagina: la
 * tela ne legge il posto a ogni fotogramma e ci disegna sotto. Un blocco alto si vede spostato
 * per la prospettiva: `sotto` calcola dove metterlo perche' appaia sulla sua casella.
 *
 * Il caso delle schegge e' una funzione fissa del numero: niente numeri presi dal motore.
 */
import {
  Scene, Camera, HemisphereLight, DirectionalLight, Group, Mesh, InstancedMesh, SphereGeometry, CylinderGeometry,
  DodecahedronGeometry, PlaneGeometry, TorusGeometry, ExtrudeGeometry, Shape, Path, MeshPhysicalMaterial,
  MeshStandardMaterial, MeshBasicMaterial, DataTexture, Color, Vector3, LinearFilter, WebGLRenderTarget,
  HalfFloatType,
} from 'three';
import { coloreDi, eBomba, eMasso, eGradino, eMattone, ACQUA, SABBIA, FONTANA, MATTONE, PICCIONE } from '../../core/grid.js';
import { haNovita, tempiDelFilm, ospiteDelPezzo, rampa } from '../../core/novita.js';
import { ritardoOnda } from '../../feel/onda.js';
import { VOLO_FINALE } from '../../feel/useFinale.js';
import { cubo, lastra, cornice, fisso, opaco, posa, aggiornato } from './materia.js';

const ALTO = 0.7;
const TANTI = 260;
const SCHEGGE = 620;
const CADUTA = 0.28;
const BIANCO = new Color('#fff');
const ROSSO = new Color('#ff2d46');
/** Prototipo PO-058: il fiume sotto il Ponte, le teste degli spettatori. */
const FIUME = { chiaro: '#7fd0f5', scuro: '#66c0ec', fondo: '#3f9bd6', rampa: '#ffb84d' };
const PELLE = ['#ffd8b0', '#f0b27e', '#a86f48', '#ffe0c4'].map((x) => new Color(x));
const CAPELLI = ['#5a3216', '#1d1a22', '#c9502a', '#e8b93a', '#7a4a9a'].map((x) => new Color(x));
const NERO = new Color('#241a10');
/** La Piazza (PO-092): i mattoncini visti dall'alto, [x, z, larghezza]; nel mattone crepato ne mancano tre. */
const MATTONCINI = [[-0.24, -0.29, 0.42], [0.24, -0.29, 0.42], [-0.36, 0, 0.2], [0, 0, 0.42], [0.36, 0, 0.2], [-0.24, 0.29, 0.42], [0.24, 0.29, 0.42]];
const CADUTI = [1, 3, 5];
const PIUMA = { corpo: new Color('#dfe5f2'), ala: new Color('#8e9cbd'), testa: new Color('#5d6f9c'), collo: new Color('#2fb48f'), becco: new Color('#ff9a2e') };
const ASSE = new Vector3(0.5, 0.7, 0.5).normalize();

/** Gli stessi colori di `--pl-block-*` in src/styles/cantiere.css: li confronta tests/tre.test.js. */
const TINTE = ['#ff7414', '#22b544', '#8b35f5', '#ffc107', '#e8202f', '#1668f5'];
const colori = TINTE.map((x) => new Color(x));
const S = {
  chiaro: '#c3d4f7', scuro: '#a9c0ee', fondo: '#7f9de0', bordo: '#f59a1b', testata: '#1c55b8',
  nicchia: '#8fe0ff', posto: '#fff3d6', carro: '#b9733a', elmetto: '#ff7414',
};
/** Da fermo Plinto si muove un momento ogni tanto, poi si smette di disegnare: la batteria. */
const RIPOSO_MS = 3200;
const RESPIRO = 1.1;

/* --------------------------------------------------------------- le forme --- */
/**
 * Un simbolo per colore, tutti presi dal cantiere (PO, 24 dicembre 2026: «I simboli devono essere
 * correlati ai cantieri»): cono, martello, ingranaggio, casco, mattoni, chiave inglese. Si
 * distinguono anche senza vedere i colori. Niente piccone: quello e' un attrezzo del gioco.
 */
function simboli() {
  const forma = (punti) => { const s = new Shape(); punti.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
  const riquadro = (x, y, w, h) => forma([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const buco = (r) => { const p = new Path(); p.absarc(0, 0, r, 0, Math.PI * 2, true); return p; };
  const girato = (punti, a) => punti.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);

  const cono = [
    riquadro(-0.29, -0.29, 0.58, 0.09),
    forma([[-0.21, -0.15], [0.21, -0.15], [0.155, -0.01], [-0.155, -0.01]]),
    forma([[-0.13, 0.06], [0.13, 0.06], [0.055, 0.29], [-0.055, 0.29]]),
  ];
  const martello = [
    girato([[-0.045, -0.33], [0.045, -0.33], [0.045, 0.1], [-0.045, 0.1]], -0.6),
    girato([[-0.25, 0.1], [0.17, 0.1], [0.29, 0.17], [0.2, 0.28], [-0.25, 0.28]], -0.6),
  ].map(forma);
  const denti = 8;
  const ruota = forma(Array.from({ length: denti * 4 }, (_, i) => {
    const a = ((i - 0.5) / (denti * 4)) * Math.PI * 2; const r = i % 4 < 2 ? 0.3 : 0.215;
    return [Math.cos(a) * r, Math.sin(a) * r];
  }));
  ruota.holes.push(buco(0.095));
  // La calotta in tre pezzi, con la costola alta in mezzo: intera sembrava una campana.
  const fianco = (v) => {
    const p = Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * 1.21; return [v * Math.cos(a) * 0.26, -0.1 + Math.sin(a) * 0.3]; });
    return forma(v > 0 ? [[0.092, -0.1], ...p] : [[-0.092, -0.1], ...p].reverse());
  };
  const casco = [fianco(-1), forma([[-0.052, -0.1], [0.052, -0.1], [0.052, 0.27], [-0.052, 0.27]]), fianco(1), riquadro(-0.33, -0.23, 0.66, 0.085)];
  const mattoni = [
    riquadro(-0.29, 0.1, 0.33, 0.14), riquadro(0.11, 0.1, 0.18, 0.14),
    riquadro(-0.29, -0.09, 0.14, 0.13), riquadro(-0.08, -0.09, 0.37, 0.13),
    riquadro(-0.29, -0.28, 0.33, 0.13), riquadro(0.11, -0.28, 0.18, 0.13),
  ];
  const chiave = [forma(girato([
    [-0.055, -0.1], [-0.055, 0.08], [-0.15, 0.15], [-0.15, 0.29], [-0.07, 0.34], [-0.07, 0.2], [0.07, 0.2], [0.07, 0.34], [0.15, 0.29], [0.15, 0.15], [0.055, 0.08],
    [0.055, -0.1], [0.15, -0.17], [0.15, -0.31], [0.07, -0.36], [0.07, -0.22], [-0.07, -0.22], [-0.07, -0.36], [-0.15, -0.31], [-0.15, -0.17],
  ].reverse(), -0.7))];
  return [cono, martello, [ruota], casco, mattoni, chiave].map((s) => {
    const g = new ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
}
function macchia(forza) {
  const n = 64; const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const r = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5);
    d.set([255, 255, 255, 255 * (1 - r) ** forza], (y * n + x) * 4);
  }
  const t = new DataTexture(d, n, n); t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true;
  return t;
}
const piatto = () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const luce = (mappa, extra = {}) => new MeshBasicMaterial({ map: mappa, transparent: true, depthWrite: false, toneMapped: false, ...extra });

export function creaTavolo(ambiente, citta) {
  const scena = new Scene();
  scena.environment = ambiente;
  scena.environmentIntensity = 0.5;
  const camera = new Camera();
  const cielo = new HemisphereLight('#fff', '#9a9ab8', 1.25);
  const sole = new DirectionalLight('#fff', 2.3);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  sole.shadow.bias = -0.0008;
  scena.add(cielo, sole, sole.target);
  const nebbia = macchia(2.2); const punta = macchia(5);
  const nuovo = (g, m, n, ombra = true) => {
    const x = new InstancedMesh(g, m, n);
    for (let i = 0; i < n; i += 1) x.setColorAt(i, BIANCO);
    x.castShadow = x.receiveShadow = ombra; x.frustumCulled = false; x.count = 0;
    scena.add(x);
    return x;
  };
  const blocchi = nuovo(cubo(0.12, 4), new MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.6 }), TANTI);
  const segni = simboli().map((g) => nuovo(g, new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, envMapIntensity: 0.6 }), TANTI));
  const caselle = nuovo(cubo(0.07, 2), opaco('#fff', { roughness: 0.5, envMapIntensity: 0.3 }), 81);
  caselle.castShadow = false;
  const fantasmi = nuovo(cubo(0.12, 4), new MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), 25, false);
  const gradini = nuovo(cubo(0.06, 2), opaco('#fff', { roughness: 0.7 }), 81);
  const massi = nuovo(new DodecahedronGeometry(0.57, 0), opaco('#fff', { flatShading: true, roughness: 0.85 }), 81);
  const bombe = nuovo(new SphereGeometry(0.25, 18, 14), new MeshPhysicalMaterial({ color: '#1b1d2a', roughness: 0.12, clearcoat: 1 }), 60);
  const micce = nuovo(new CylinderGeometry(0.05, 0.05, 0.22, 8), new MeshStandardMaterial({ color: '#ffd23d', emissive: '#ffb21f', emissiveIntensity: 2.5 }), 60);
  const schegge = nuovo(cubo(0.12, 1), new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.6 }), SCHEGGE);
  const scintille = nuovo(piatto(), luce(punta, { depthTest: false }), 320, false);
  const fasci = nuovo(piatto(), luce(nebbia, { depthTest: false }), 40, false);
  const acque = nuovo(cubo(0.05, 2), new MeshPhysicalMaterial({ transparent: true, opacity: 0.86, roughness: 0.08, clearcoat: 1, envMapIntensity: 1 }), 81, false);
  const sabbie = nuovo(cubo(0.2, 3), opaco('#fff', { roughness: 0.95 }), 81);
  const teste = nuovo(new SphereGeometry(0.5, 20, 14), new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.6, envMapIntensity: 0.5 }), 900);
  const mosaici = nuovo(cubo(0.08, 1), new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.5 }), 81 * 9, false);
  mosaici.receiveShadow = true;
  const vasche = nuovo(new CylinderGeometry(0.5, 0.5, 1, 32), new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5, envMapIntensity: 0.5 }), 81);
  const mattoncini = nuovo(cubo(0.06, 1), opaco('#fff', { roughness: 0.9 }), 81 * 8);
  fasci.renderOrder = 5; scintille.renderOrder = 6;

  const mat = {
    fondo: new MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.5, envMapIntensity: 0.4 }),
    bordo: new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, envMapIntensity: 0.8 }),
    posto: new MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.4, envMapIntensity: 0.4 }),
    testata: new MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.7, envMapIntensity: 0.4 }),
    nicchia: new MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.6 }),
    carro: new MeshPhysicalMaterial({ roughness: 0.55, clearcoat: 0.4, envMapIntensity: 0.4 }),
    ruota: new MeshStandardMaterial({ color: '#3b2b2b', roughness: 0.6 }),
  };
  const mobili = new Group();
  scena.add(mobili);

  /* --- Plinto, disteso: la sua faccia guarda la camera, che sta sopra. --- */
  const plinto = new Group(); const testa = new Group();
  const pl = {};
  {
    const giallo = new MeshPhysicalMaterial({ color: '#ffc21f', roughness: 0.28, clearcoat: 1, envMapIntensity: 0.6 });
    const nero = new MeshPhysicalMaterial({ color: '#241a10', roughness: 0.12, clearcoat: 1 });
    const mesh = (g, m, x, y, z, sx, sy = sx, sz = sx) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; testa.add(o); return o; };
    const palla = new SphereGeometry(0.5, 24, 18);
    mesh(lastra(1, 1, 1, 0.24, 0.16, 5, 6).rotateX(Math.PI / 2), giallo, 0, 0, 0, 1, 0.94, 0.8);
    for (const s of [-1, 1]) {
      pl[`o${s}`] = mesh(palla, new MeshPhysicalMaterial({ color: '#fff', roughness: 0.15, clearcoat: 1 }), s * 0.2, 0.03, 0.38, 0.27, 0.33, 0.16);
      pl[`p${s}`] = mesh(palla, nero, s * 0.2, 0.03, 0.46, 0.14, 0.18, 0.08);
      pl[`l${s}`] = mesh(palla, new MeshBasicMaterial({ color: '#fff' }), s * 0.2 + 0.03, 0.08, 0.5, 0.045);
      mesh(palla, new MeshStandardMaterial({ color: '#ff8a5c', roughness: 0.9 }), s * 0.35, -0.16, 0.37, 0.16, 0.1, 0.06);
      pl[`s${s}`] = mesh(cubo(0.2, 2), new MeshStandardMaterial({ color: '#9a5b12' }), s * 0.21, 0.27, 0.41, 0.2, 0.055, 0.06);
      pl[`m${s}`] = mesh(palla, giallo, s * 0.57, -0.2, 0.1, 0.2);
    }
    pl.bocca = mesh(new TorusGeometry(0.5, 0.12, 8, 18, Math.PI), nero, 0, -0.18, 0.41, 0.2);
    pl.o = mesh(palla, new MeshStandardMaterial({ color: '#7a2130' }), 0, -0.22, 0.4, 0.16, 0.18, 0.06);
    pl.elmo = new MeshPhysicalMaterial({ color: '#ff7414', roughness: 0.25, clearcoat: 1, envMapIntensity: 0.7 });
    mesh(new SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), pl.elmo, 0, 0.38, 0, 0.98, 0.72, 0.84);
    mesh(new CylinderGeometry(0.5, 0.52, 0.09, 32), pl.elmo, 0, 0.39, 0.06, 1.12, 1, 1.05);
    mesh(cubo(0.2, 2), pl.elmo, 0, 0.6, 0.02, 0.16, 0.34, 0.8);
    plinto.add(testa); plinto.rotation.x = -Math.PI / 2;
    scena.add(plinto);
  }

  /* --- Il carro del Ponte: assi, ruote, e un piccolo Plinto alla guida. Guarda a destra. --- */
  const carro = new Group(); const bandiera = new Group();
  {
    const legno = new MeshPhysicalMaterial({ color: '#c47a35', roughness: 0.5, clearcoat: 0.5 });
    const scuro = new MeshStandardMaterial({ color: '#3b2b2b', roughness: 0.6 });
    const giallo = new MeshPhysicalMaterial({ color: '#ffc21f', roughness: 0.28, clearcoat: 1 });
    const elmo = new MeshPhysicalMaterial({ color: '#ff7414', roughness: 0.25, clearcoat: 1 });
    const occhio = new MeshBasicMaterial({ color: '#241a10' });
    const pezzo = (dove, g, m, x, y, z, sx, sy, sz) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; dove.add(o); return o; };
    pezzo(carro, cubo(0.1, 2), legno, 0, 0.3, 0, 1.1, 0.22, 0.72);
    for (const x of [-0.32, 0.32]) for (const z of [-0.42, 0.42]) { const o = pezzo(carro, new CylinderGeometry(0.2, 0.2, 0.13, 18), scuro, x, 0.2, z, 1, 1, 1); o.rotation.x = Math.PI / 2; }
    for (const [x, z] of [[-0.38, -0.17], [-0.38, 0.17], [-0.12, -0.17], [-0.12, 0.17]]) pezzo(carro, cubo(0.12, 2), new MeshPhysicalMaterial({ color: '#e8543a', roughness: 0.6 }), x, 0.5, z, 0.23, 0.2, 0.29);
    pezzo(carro, cubo(0.2, 3), giallo, 0.27, 0.6, 0.02, 0.46, 0.44, 0.44);
    pezzo(carro, cubo(0.2, 3), elmo, 0.27, 0.78, -0.17, 0.52, 0.2, 0.2);
    for (const x of [0.18, 0.36]) pezzo(carro, new SphereGeometry(0.5, 12, 10), occhio, x, 0.83, 0.05, 0.08, 0.04, 0.11);
    pezzo(bandiera, new CylinderGeometry(0.06, 0.06, 1, 10), legno, 0, 0.3, 0.05, 1, 1, 1).rotation.x = Math.PI / 2;
    pezzo(bandiera, cubo(0.1, 2), elmo, 0.24, 0.34, -0.24, 0.5, 0.12, 0.36);
    carro.visible = bandiera.visible = false;
    scena.add(carro, bandiera);
  }

  let radice = null; let W = 1; let H = 1; let D = 1; let occhioZ = 0;
  let st = null; let host = null; let geo = null; let firmaGeo = ''; let foto = null; let firmaFoto = '';
  let griglia = null; let mossa = 0; let partita = null; let nati = new Map(); let morenti = []; let frammenti = []; let strisce = []; let volano = [];
  let inclina = [0, 0]; let ultimaPresa = null; let gioia = 0; let ditoX = 0; let ditoZ = 0; let sguardo = [0, 0];
  // Il film di una novita': i passi ancora da mostrare, chi sta scivolando, il carro in viaggio.
  let coda = []; let vista = null; let discese = new Map(); let viaggio = null; let carriVisti = 0;
  let ospiti = []; let seduti = 0; let siedono = [];
  let finaleVisto = 0;
  // La Piazza: le tessere gia' scoperte (casella -> quando), le fontane accese, i piccioni in volo.
  let messe = new Map(); let accese = new Set(); let inVolo = [];
  let vita = 0; let attivoFino = 0; let dormeDa = 0;
  const c = new Color(); const c2 = new Color();
  const q = [0, 0, 1];
  const sotto = (px, pz, y) => { const k = (D - y) / D; q[0] = W / 2 + (px - W / 2) * k; q[1] = occhioZ + (pz - occhioZ) * k; q[2] = k; return q; };

  function geometria() {
    const g = radice?.querySelector('.pl-plancia');
    if (!g) return false;
    const base = host.getBoundingClientRect();
    const r = (n) => { if (!n) return null; const b = n.getBoundingClientRect(); return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height }; };
    const celle = g.querySelectorAll('.pl-cella');
    const [a, z] = [r(celle[0]), r(celle[80])];
    const posti = [...radice.querySelectorAll('.pl-tray__posto')];
    geo = {
      g: r(g), cella: a.w, x0: a.x + a.w / 2, y0: a.y + a.h / 2, passo: (z.x - a.x) / 8,
      posti: posti.map(r), pezzi: posti.map((n) => r(n.querySelector('.pl-pezzo'))),
      coda: r(radice.querySelector('.pl-anteprima__pezzi')), inCoda: [...radice.querySelectorAll('.pl-anteprima__pezzo')].map(r),
      testata: r(radice.querySelector('.pl-testata')), plinto: r(radice.querySelector('.pl-testata__plinto')), meta: r(radice.querySelector('.pl-testata__carta')), mosse: r(radice.querySelector('.pl-testata__carta:last-child')),
    };
    return true;
  }
  const centro = (i) => [geo.x0 + (i % 9) * geo.passo, geo.y0 + Math.floor(i / 9) * geo.passo];

  function arreda() {
    const arr = (p) => (p ? `${p.x.toFixed(0)},${p.y.toFixed(0)},${p.w.toFixed(0)},${p.h.toFixed(0)}` : '-');
    const firma = `${arr(geo.g)}|${geo.posti.map(arr)}|${arr(geo.testata)}|${arr(geo.plinto)}|${arr(geo.coda)}|${st.novita?.tipi}|${st.novita?.rampe ? [rampa({ ...st.novita, carri: carriVisti })] : ''}`;
    if (firma === firmaGeo) return;
    firmaGeo = firma;
    mobili.children.forEach((m) => m.geometry.dispose());
    mobili.clear();
    const { g, cella } = geo;
    const fiume = haNovita(st.novita, 'carro') || haNovita(st.novita, 'fiume') ? FIUME : null;
    const ora = st.novita?.rampe ? rampa({ ...st.novita, carri: carriVisti }) : null;
    const piano = -cella * ALTO / 2;
    mat.fondo.color.set(fiume?.fondo ?? S.fondo); mat.bordo.color.set(S.bordo); mat.posto.color.set(S.posto); mat.testata.color.set(S.testata); mat.nicchia.color.set(S.nicchia); mat.carro.color.set(S.carro);
    mat.nicchia.emissive.set(S.nicchia); mat.nicchia.emissiveIntensity = 0.35;
    const metti = (forma, m0, px, py, y) => {
      const m = new Mesh(forma, m0); sotto(px, py, y);
      m.position.set(q[0], y, q[1]); m.receiveShadow = m.castShadow = true; mobili.add(m); return m;
    };
    const [gx, gy] = [g.x + g.w / 2, g.y + g.h / 2];
    const k = (D - piano) / D;
    const tondo = cella * 0.45;
    metti(lastra((g.w - 3) * k, (g.h - 3) * k, cella * 0.5, tondo, cella * 0.05, 3, 10), mat.fondo, gx, gy, piano - cella * 0.32);
    metti(cornice(g.w, g.h, cella * 0.55, tondo, 5.5), mat.bordo, gx, gy, -cella * 0.28);
    for (let i = 0; i < 81; i += 1) {
      const [px, py] = centro(i);
      const chiara = (Math.floor(i / 27) + Math.floor((i % 9) / 3)) % 2 === 0;
      sotto(px, py, piano);
      const s = cella * k;
      posa(caselle, i, q[0], piano - cella * 0.06, q[1], s, cella * 0.12, s);
      caselle.setColorAt(i, c.set(ora && (i === ora[0] * 9 || i === ora[1] * 9 + 8) ? FIUME.rampa : chiara ? (fiume ?? S).chiaro : (fiume ?? S).scuro));
    }
    aggiornato(caselle, 81);
    const h = cella * 0.4;
    for (const p of geo.posti) {
      metti(lastra(p.w, p.h, h, 16, h * 0.3, 4, 12), mat.posto, p.x + p.w / 2, p.y + p.h / 2, -h * 1.5 - 1);
      metti(cornice(p.w, p.h, h * 1.1, 16, 4), mat.bordo, p.x + p.w / 2, p.y + p.h / 2, -h * 1.5);
    }
    if (geo.coda) {
      const p = geo.coda;
      // I prossimi tre arrivano su un carretto: si vede che stanno venendo, non che sono un'etichetta.
      const largo = p.w + 26; const alto = p.h + 10;
      metti(lastra(largo, alto, h * 0.7, 9, h * 0.16, 3, 8), mat.carro, p.x + p.w / 2, p.y + p.h / 2, -h * 1.4);
      for (const s of [-1, 1]) for (const v of [-1, 1]) {
        const ruota = metti(new CylinderGeometry(9, 9, 9, 20), mat.ruota, p.x + p.w / 2 + s * largo * 0.36, p.y + p.h / 2 + v * alto * 0.5, -h * 1.9);
        ruota.rotation.x = Math.PI / 2;
      }
    }
    if (geo.testata) {
      const p = geo.testata;
      const alto = p.h + 60;
      metti(lastra(p.w + 40, alto, h * 2, 26, h * 0.3, 3, 10), mat.testata, p.x + p.w / 2, p.y + p.h - alto / 2, -h * 2.2);
      const b = metti(lastra(p.w + 40, 6, h * 2.2, 3, 1.5, 2, 4), mat.bordo, p.x + p.w / 2, p.y + p.h - 2, -h * 2.1); b.castShadow = true;
      const n = geo.plinto;
      metti(lastra(n.w, n.h, h, n.w * 0.42, h * 0.1, 3, 14), mat.nicchia, n.x + n.w / 2, n.y + n.h / 2, -h * 1.3);
      metti(cornice(n.w + 6, n.h + 6, h * 1.4, n.w * 0.44, 5), mat.bordo, n.x + n.w / 2, n.y + n.h / 2, -h * 1.1);
    }
    const raggio = Math.max(H, W) * 0.62;
    sole.target.position.set(W / 2, 0, H / 2);
    sole.position.set(W / 2 - raggio * 0.5, raggio * 1.7, H / 2 + raggio * 0.35);
    const o = sole.shadow.camera;
    o.left = -raggio; o.right = raggio; o.top = raggio; o.bottom = -raggio; o.near = raggio * 0.4; o.far = raggio * 3.2;
    o.updateProjectionMatrix();
    sole.shadow.normalBias = cella * 0.03;
  }

  function sfondo(renderer) {
    const firma = `${st.opera}|${JSON.stringify(st.avanzamento)}|${W}x${H}`;
    if (firma === firmaFoto) return;
    firmaFoto = firma;
    const l = Math.round(Math.min(W * 2, 1600)); const h = Math.round(l * H / W);
    foto?.dispose();
    foto = new WebGLRenderTarget(l, h, { type: HalfFloatType, samples: 4 });
    citta.fotografa(renderer, foto, { opera: st.opera, avanzamento: st.avanzamento, sguardo: 'opera', centro: W > H ? 0 : -0.25, distanza: 1.05 }, W, H);
    scena.background = foto.texture;
  }

  /** Un passo del film di una novita' (core/novita.js): la griglia di quel momento e chi si muove. */
  function gira(p, t) {
    griglia = p.grid;
    p.cadute?.forEach(([da, a]) => discese.set(a, { da, t0: t, piano: p.tipo === 'vento' }));
    p.nate?.forEach((i, k) => nati.set(i, t + (p.tipo === 'acqua' ? 0 : k * 0.04)));
    if (p.tipo === 'carro') viaggio = { via: p.via, t0: t };
    if (p.tipo === 'sparisce') { carriVisti += 1; gioia = t + 1.6; }
    if (p.morti && p.prima) morenti.push(...p.morti.map((i) => ({ i, colore: eMattone(p.prima[i]) ? 5 : coloreDi(p.prima[i]) || 4, quando: t + 0.1 + (p.tipo === 'sparisce' ? p.morti.indexOf(i) * 0.02 : 0), forza: 1.2 + (p.volta ?? 0) * 0.25 })));
    p.gruppi?.forEach((g, n) => {
      const righe = new Set(g.cells.map((i) => Math.floor(i / 9))); const col = new Set(g.cells.map((i) => i % 9));
      strisce.push({ a: Math.min(...g.cells), z: Math.max(...g.cells), tipo: righe.size === 1 ? 'riga' : col.size === 1 ? 'colonna' : 'quadro', t0: t + n * 0.07 });
      gioia = t + 1.4;
    });
    if (p.tipo === 'vento') for (const r of [1, 4, 7]) strisce.push({ a: r * 9, z: r * 9 + 8, tipo: 'riga', t0: t + r * 0.03, vento: true });
    p.accese?.forEach((i) => { accese.add(i); gioia = t + 1.6; });
    p.tessere?.forEach((i, k) => messe.set(i, t + k * 0.05));
    if (p.finito) gioia = t + 2;
    p.volano?.forEach((i) => inVolo.push({ i, t0: t }));
    p.posano?.forEach((i) => nati.set(i, t));
    if (p.tipo === 'siedono') {
      p.siedono.forEach((i, k) => siedono.push({ da: i, posto: p.da + k, t0: t + k * 0.06, chi: i }));
      p.persi.forEach((i) => siedono.push({ da: i, posto: -1, t0: t, chi: i }));
      ospiti = st.novita.ospiti; if (p.siedono.length) gioia = t + 1.5;
    }
  }

  function mossaNuova(s, t) {
    const m = s.lastMove;
    const pronta = () => { coda = []; discese = new Map(); viaggio = null; siedono = []; nati = new Map(); morenti = []; carriVisti = s.novita?.carri ?? 0; messe = new Map(s.novita?.messe?.map((i) => [i, 0])); accese = new Set(s.novita?.accese); inVolo = []; ospiti = s.novita?.ospiti ?? []; seduti = s.novita?.seduti ?? 0; griglia = vista = s.grid; };
    if (s.partita !== partita) { partita = s.partita; mossa = m?.moveNumber ?? 0; pronta(); return; }
    if (vista === s.grid) return;
    const prima = coda.length ? vista : griglia;
    if (!m || m.moveNumber <= mossa || !s.animazioni) { mossa = m?.moveNumber ?? 0; pronta(); return; }
    // Chi muove prima della fine del film lo salta: la griglia torna subito quella vera.
    coda = []; discese = new Map(); viaggio = null; siedono = [];
    griglia = vista = s.grid;
    if (s.novita) {
      const film = m.film ?? [];
      const chi = film.find((p) => p.tipo === 'siedono');
      ospiti = [...s.novita.ospiti, ...(chi ? [...chi.siedono, ...chi.persi] : [])];
      seduti = chi ? chi.da : s.novita.seduti;
      const dopo = new Set(film.flatMap((p) => p.tessere ?? []));
      messe = new Map((s.novita.messe ?? []).filter((i) => !dopo.has(i)).map((i) => [i, 0]));
      const poi = new Set(film.flatMap((p) => p.accese ?? [])); accese = new Set((s.novita.accese ?? []).filter((i) => !poi.has(i))); inVolo = [];
      carriVisti = s.novita.carri - (film.some((p) => p.tipo === 'carro') ? 1 : 0);
      if (film.length) {
        // Finche' il carro deve passare la strada resta, anche se la mossa ha chiuso una sua riga.
        griglia = film[0].tipo === 'carro' ? film[0].grid : m.dopoEliminazione;
        const { quando } = tempiDelFilm(film, m.groups.length > 0);
        coda = film.map((p, k) => ({ p, quando: t + quando[k] / 1000 }));
      }
    }
    mossa = m.moveNumber;
    const posate = new Set(m.placedCells);
    m.placedCells.forEach((i, k) => nati.set(i, t + k * 0.025));
    (m.righePosate ?? []).forEach((r) => { for (let k = 0; k < 9; k += 1) nati.set(r * 9 + k, t + 0.12 + k * 0.03); });
    const uniti = Math.max(0, m.groups.length - 1);
    morenti = m.clearedCells.map((i) => ({
      i, colore: posate.has(i) ? m.color : eMattone(prima[i]) ? 5 : (coloreDi(prima[i]) || m.color), quando: t + 0.12 + ritardoOnda(i, m.placedCells) / 1000,
      forza: m.celleEsplose?.includes(i) ? 1.7 : 1 + Math.min(3, uniti) * 0.22,
    }));
    if (m.groups.length) {
      gioia = t + 1.2 + uniti * 0.3;
      // Una scia di luce lungo ogni riga e colonna chiusa, un lampo nel quadrante.
      m.groups.forEach((g, n) => {
        const righe = new Set(g.cells.map((i) => Math.floor(i / 9))); const col = new Set(g.cells.map((i) => i % 9));
        const lista = [...g.cells];
        const [a, z] = [Math.min(...lista), Math.max(...lista)];
        strisce.push({ a, z, tipo: righe.size === 1 ? 'riga' : col.size === 1 ? 'colonna' : 'quadro', t0: t + 0.06 + n * 0.07 });
      });
      for (let k = 0; k < Math.min(14, m.clearedCells.length); k += 1) volano.push({ i: m.clearedCells[k * Math.floor(m.clearedCells.length / Math.min(14, m.clearedCells.length))], t0: t + 0.3 + k * 0.045 });
    }
  }

  /**
   * Il finale di un livello vinto (PO-070, feel/useFinale.js): per ogni mossa avanzata una scintilla
   * parte dal numero delle mosse e fa scoppiare un po' di blocchi.
   */
  function contaFinale(s, t) {
    const tolte = s.finale?.tolte ?? [];
    if (tolte.length <= finaleVisto) { finaleVisto = tolte.length; return; }
    const ora = tolte.slice(finaleVisto);
    finaleVisto = tolte.length;
    ora.forEach((i, k) => {
      morenti.push({ i, colore: coloreDi(griglia[i]) || 4, quando: t + VOLO_FINALE / 1000 + k * 0.02, forza: 1.3 });
      if (k < 3) volano.push({ i, t0: t, dalle: true });
    });
    griglia = s.finale.grid;
    gioia = t + 2;
  }

  function rompi(x) {
    const [px, py] = centro(x.i); const { cella } = geo;
    const colore = colori[x.colore - 1] ?? BIANCO;
    for (let k = 0; k < 7 && frammenti.length < SCHEGGE; k += 1) {
      const a = fisso(x.i * 31 + k + mossa) * 6.283; const f = cella * (2.5 + fisso(x.i + k * 17 + mossa) * 6) * x.forza;
      frammenti.push({
        x: px + ((k % 3) - 1) * cella * 0.28, z: py + (Math.floor(k / 3) - 1) * cella * 0.28, y: 0, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: cella * (9 + fisso(k + x.i * 7) * 10) * x.forza,
        s: cella * (0.2 + fisso(k * 3 + x.i) * 0.17), r: a, w: (fisso(k + 5) - 0.5) * 18, c: k % 3 === 2 ? BIANCO : colore,
      });
    }
  }

  return {
    entra(h) { host = h; radice = h.parentElement; firmaGeo = ''; partita = null; frammenti = []; strisce = []; volano = []; coda = []; },
    misura(l, h) {
      W = l; H = h; firmaGeo = '';
      const coricato = W > H;
      D = Math.max(W, H) * (coricato ? 1.05 : 1.5); occhioZ = H * (coricato ? 1.35 : 1.08);
      const n = D * 0.2; const f = D * 4; const k = n / D;
      camera.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, occhioZ * k, (occhioZ - H) * k, n, f);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.position.set(W / 2, D, occhioZ); camera.rotation.set(-Math.PI / 2, 0, 0);
    },
    stato(s) { st = s; const t = performance.now() / 1000; mossaNuova(s, t); contaFinale(s, t); attivoFino = t + 2; },
    /** Quando si muove solo Plinto bastano trenta immagini al secondo. */
    calma: () => !st?.preso && !coda.length && !discese.size && !siedono.length && !inVolo.length && !viaggio && !morenti.length && !frammenti.length && !strisce.length && !volano.length && !nati.size,
    passo(dt, t, renderer) {
      if (!st || !geometria()) return true;
      // Un fotogramma chiesto dopo il riposo: Plinto respira un momento, poi si torna a dormire.
      if (dormeDa && t - dormeDa > RIPOSO_MS / 1000 - 0.3) attivoFino = Math.max(attivoFino, t + RESPIRO);
      dormeDa = 0;
      while (coda.length && t >= coda[0].quando) gira(coda.shift().p, t);
      if (st.animazioni) vita += dt;
      arreda(); sfondo(renderer);
      const { cella } = geo; const h = cella * ALTO;
      let ac = 0; let sa = 0; let te = 0; let mo = 0; let va = 0; let mt = 0;
      let b = 0; let bo = 0; let gr = 0; let ma = 0; const se = [0, 0, 0, 0, 0, 0];

      // Dove guardano tutti: il dito, se c'e'; altrimenti in giro, piano.
      const base = host.getBoundingClientRect();
      if (st.preso) { ditoX = st.preso.x - base.left + st.preso.cella; ditoZ = st.preso.y - base.top + st.preso.cella; } else { ditoX = W / 2 + Math.sin(vita * 0.5) * W * 0.5; ditoZ = H * 0.6 + Math.cos(vita * 0.37) * H * 0.25; }
      const festa = t < gioia;

      const metteBomba = (x, y, z, s) => { posa(bombe, bo, x, y + s * 0.4, z, s, s, s); posa(micce, bo, x + s * 0.13, y + s * 0.68, z - s * 0.05, s, s, s); bo += 1; };
      // Uno spettatore visto dall'alto, con la faccia verso di noi: testa, capelli, occhi, bocca.
      const metteOspite = (x, y, z, s, chi) => {
        if (te > 880) return;
        const parte = (dx, dy, dz, w, h1, d, col) => { posa(teste, te, x + dx * s, y + dy * s, z + dz * s, s * w, s * h1, s * d); teste.setColorAt(te, col); te += 1; };
        parte(0, 0.05, 0.02, 0.76, 0.5, 0.76, PELLE[chi % PELLE.length]);
        parte(0, 0.03, -0.14, 0.82, 0.5, 0.6, CAPELLI[(chi * 7 + 3) % CAPELLI.length]);
        for (const l of [-1, 1]) parte(l * 0.14, 0.26, 0.05, 0.12, 0.08, 0.15, NERO);
        parte(0, 0.24, 0.23, 0.22, 0.06, 0.08, c2.set('#8e2b22'));
      };
      const conOspiti = haNovita(st.novita, 'spettatori');
      const sede = (n) => (8 - Math.floor(n / 9)) * 9 + (n % 9);
      const metteBlocco = (x, y, z, s, sy, k, o = {}) => {
        if (b >= TANTI) return;
        c.copy(colori[k] ?? BIANCO);
        if (o.morto) c.lerp(c2.set('#8f94a5'), 0.82).multiplyScalar(0.75);
        if (o.acceso) c.lerp(BIANCO, o.acceso);
        posa(blocchi, b, x, y, z, s, sy, s, o.giro ?? 0); blocchi.setColorAt(b, c); b += 1;
        const cima = y + sy / 2;
        if (o.bomba) { metteBomba(x, y, z, s); return; }
        if (o.ospite) { metteOspite(x, cima, z, s, o.chi ?? 0); return; }
        if (k >= 0) { posa(segni[k], se[k], x, cima - s * 0.012, z, s * 1.14, s, s * 1.14); segni[k].setColorAt(se[k], c.lerp(BIANCO, k === 3 ? 0.62 : 0.35)); se[k] += 1; }
      };

      const palla = (x, y, z, sx, sy, sz, col, giro = 0) => { if (te < 890) { posa(teste, te, x, y, z, sx, sy, sz, giro); teste.setColorAt(te, col); te += 1; } };
      const tondo = (x, y, z, largo, alto, col) => { posa(vasche, va, x, y, z, largo, alto, largo); vasche.setColorAt(va, c2.set(col)); va += 1; };
      /** La fontana vista dall'alto: vasca, acqua, colonna. Accesa, l'acqua e' azzurra e zampilla. */
      const metteFontana = (x, z, viva) => {
        const s = cella;
        tondo(x, -h * 0.1, z, s * 0.98, h * 0.8, '#f1e6d2'); tondo(x, h * 0.24, z, s * 0.76, h * 0.2, viva ? '#1f9bff' : '#a99f8f');
        tondo(x, h * 0.4, z, s * 0.4, h * 0.5, '#f1e6d2'); tondo(x, h * 0.62, z, s * 0.26, h * 0.12, viva ? '#8fdcff' : '#a99f8f');
        if (!viva) return;
        for (let k = 0; k < 12; k += 1) {
          const u = (vita * 0.9 + k / 12) % 1; const a = k * 2.4; const l = s * 0.42 * u;
          const su = h * 0.7 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * s * 0.5; const g = s * 0.13 * (1 - u * 0.4);
          palla(x + Math.cos(a) * l, su, z + Math.sin(a) * l, g, g, g, c2.set(k % 3 ? '#bfeaff' : '#fff'));
        }
      };
      /** Il mattone: un pezzo di muro. Crepato, ha perso dei mattoncini e si vede la calce scura. */
      const metteMattone = (x, y, z, intero, chi) => {
        const s = cella * 0.96; const pezzo = (dx, dy, dz, w, a, d, col) => { posa(mattoncini, mt, x + dx * s, y + dy, z + dz * s, w * s, a, d * s); mattoncini.setColorAt(mt, col); mt += 1; };
        pezzo(0, 0, 0, 1, h * (intero ? 0.9 : 0.7), 1, c2.set(intero ? '#efe2cb' : '#5d4a40'));
        MATTONCINI.forEach(([dx, dz, w], k) => {
          if (!intero && CADUTI.includes(k)) return;
          pezzo(dx, h * (intero ? 0.4 : 0.3), dz, w, h * 0.3, 0.24, c2.set('#b4623f').multiplyScalar(0.88 + fisso(chi * 9 + k) * 0.24));
        });
      };
      /** Il piccione. `volo` da 0 a 1: batte le ali e se ne va. */
      const mettePiccione = (x, y, z, s, volo = 0) => {
        const ali = volo ? 0.34 + Math.abs(Math.sin(volo * 26)) * 0.3 : 0.27;
        palla(x, y, z + s * 0.08, s * 0.52, s * 0.4, s * 0.66, PIUMA.corpo);
        for (const l of [-1, 1]) palla(x + l * s * ali, y + s * 0.06, z + s * 0.12, s * (volo ? 0.6 : 0.24), s * 0.2, s * 0.5, PIUMA.ala, l * (volo ? 0.2 : -0.18));
        palla(x, y - s * 0.02, z - s * 0.36, s * 0.26, s * 0.14, s * 0.3, PIUMA.ala);
        palla(x, y + s * 0.14, z + s * 0.24, s * 0.36, s * 0.34, s * 0.34, PIUMA.collo);
        palla(x, y + s * 0.26, z + s * 0.3, s * 0.36, s * 0.34, s * 0.36, PIUMA.testa);
        palla(x, y + s * 0.32, z + s * 0.5, s * 0.13, s * 0.12, s * 0.2, PIUMA.becco);
        for (const l of [-1, 1]) { palla(x + l * s * 0.11, y + s * 0.42, z + s * 0.34, s * 0.12, s * 0.08, s * 0.12, BIANCO); palla(x + l * s * 0.11, y + s * 0.46, z + s * 0.36, s * 0.06, s * 0.05, s * 0.06, NERO); }
      };
      /* Il mosaico sta sul pavimento: un rombo dove manca la tessera, nove tesserine dove c'e'. */
      if (haNovita(st.novita, 'mosaico')) {
        const pavimento = -h * 0.5; const k = (D - pavimento) / D;
        st.novita.disegno.forEach((colore, i) => {
          if (!colore) return;
          const [px, py] = centro(i); sotto(px, py, pavimento); const [x, z] = q; const nata = messe.get(i);
          if (nata === undefined) {
            posa(mosaici, mo, x, pavimento + h * 0.02, z, cella * 0.42, h * 0.1, cella * 0.42, Math.PI / 4); mosaici.setColorAt(mo, c.copy(colori[colore - 1]).lerp(BIANCO, 0.15)); mo += 1; return;
          }
          const e = Math.max(0, Math.min(1, (t - nata) / 0.35)); const l = cella * k * 0.31 * (0.4 + 0.6 * e);
          for (let n = 0; n < 9; n += 1) {
            posa(mosaici, mo, x + ((n % 3) - 1) * cella * k * 0.325, pavimento + h * 0.03 + Math.sin(e * Math.PI) * cella * 0.5, z + (Math.floor(n / 3) - 1) * cella * k * 0.325, l, h * 0.12, l);
            mosaici.setColorAt(mo, c.copy(colori[colore - 1]).lerp(BIANCO, fisso(i * 9 + n) * 0.16)); mo += 1;
          }
        });
      }

      const prossimi = st.anteprima?.incandidate;
      for (let i = 0; i < 81; i += 1) {
        const valore = griglia[i];
        if (!valore) continue;
        let [px, py] = centro(i);
        const d = discese.get(i); let salto = 0;
        if (d) {
          const u = (t - d.t0) / 0.36; const [ax, ay] = centro(d.da);
          if (u >= 1.25) discese.delete(i);
          // Cadendo accelera e in fondo rimbalza appena; col vento scivola e rallenta.
          const e = d.piano ? 1 - (1 - Math.min(1, u)) ** 3 : Math.min(1, u * u);
          px = ax + (px - ax) * e; py = ay + (py - ay) * e;
          if (u > 1 && u < 1.25 && !d.piano) py -= Math.sin((u - 1) * 4 * Math.PI) * cella * 0.09;
          salto = d.piano ? 0 : Math.sin(Math.min(1, u) * Math.PI) * cella * 0.25;
        }
        const eta = nati.has(i) ? (t - nati.get(i)) / CADUTA : 1;
        if (eta >= 1) nati.delete(i);
        const e = Math.max(0, Math.min(1, eta));
        // Prima cade, poi si schiaccia e torna su: il peso si sente in quel rimbalzo.
        const alto = Math.max(0, 1 - e * 2.2) ** 2 * cella * 1.1;
        const molla = e < 1 ? 1 - Math.sin(Math.max(0, e - 0.4) / 0.6 * Math.PI * 2) * 0.24 * (1 - e) : 1;
        if (eMasso(valore)) {
          posa(massi, ma, px, -h * 0.05, py, cella * 0.92, cella * 0.8, cella * 0.92, i * 1.7);
          massi.setColorAt(ma, c.set('#8b93a3')); ma += 1; continue;
        }
        if (valore === FONTANA) { metteFontana(px, py, accese.has(i)); continue; }
        if (eMattone(valore)) {
          const su = prossimi?.has(i) ? cella * 0.1 : 0; sotto(px, py, su); metteMattone(q[0], su, q[1], valore === MATTONE, i); continue;
        }
        if (valore === PICCIONE) {
          const giu = 1 - Math.min(1, e * 1.1); const su = giu * cella * 3; sotto(px + giu * W * 0.25, py - giu * cella * 2, su);
          mettePiccione(q[0], su + Math.abs(Math.sin(vita * 2.6 + i)) * cella * 0.05, q[1], cella * 1.3, giu); continue;
        }
        if (valore === ACQUA) {
          posa(acque, ac, px, -h * 0.12 + Math.sin(vita * 2 + i * 0.9) * h * 0.05, py, geo.passo, h * 0.6 * Math.max(0.1, e), geo.passo);
          acque.setColorAt(ac, c.set(i % 2 ? '#1458b8' : '#1c66c8')); ac += 1; continue;
        }
        if (valore === SABBIA) {
          sotto(px, py, alto * 2);
          posa(sabbie, sa, q[0], alto * 2 - h * 0.05, q[1], cella * 0.96, h * 0.8, cella * 0.96); sabbie.setColorAt(sa, c.set('#eccb7a').multiplyScalar(0.92 + fisso(i) * 0.12)); sa += 1; continue;
        }
        if (eGradino(valore)) {
          if (eta < 0) continue;
          posa(gradini, gr, px, alto * 1.6, py, geo.passo, h * 1.05, cella * 0.98); gradini.setColorAt(gr, c.set('#e9d3a6').multiplyScalar(0.94 + fisso(i) * 0.1)); gr += 1; continue;
        }
        const trema = prossimi?.has(i);
        const inViaggio = viaggio?.via.includes(i);
        sotto(px, py, alto + salto + (trema ? cella * (0.1 + 0.05 * Math.sin(t * 14 + i)) : 0));
        metteBlocco(q[0], alto + salto + (trema ? cella * 0.1 : 0), q[1], cella / molla ** 0.5, h * molla, coloreDi(valore) - 1, { bomba: eBomba(valore), ospite: conOspiti && ospiti.includes(i), chi: i, acceso: trema ? 0.18 + 0.12 * Math.sin(t * 10) : inViaggio ? 0.35 : 0 });
      }
      morenti = morenti.filter((x) => {
        if (t >= x.quando) { rompi(x); return false; }
        const [px, py] = centro(x.i); const s = 1 + Math.max(0, 1 - (x.quando - t) / 0.12) * 0.14;
        metteBlocco(px, 0, py, cella * s, h * s, x.colore - 1, { acceso: 0.45 });
        return true;
      });
      const pezzo = (p, r, i, o) => {
        const lato = r.w / p.shape.width;
        p.shape.cells.forEach(([rr, cc], k) => {
          const su = o.su + (o.onda ? Math.sin(vita * 2.2 + i * 1.3) * lato * 0.12 : 0);
          sotto(r.x + (cc + 0.5) * lato, r.y + (rr + 0.5) * (r.h / p.shape.height), su);
          metteBlocco(q[0], su, q[1], lato * 0.98, lato * ALTO, p.color - 1, { morto: o.morto, bomba: p.bombe?.includes(k), ospite: conOspiti && ospiteDelPezzo(p) === k, chi: p.color + k });
        });
      };
      st.mano.forEach((p, i) => {
        const r = geo.pezzi[i];
        if (!p || !r || st.preso?.handIndex === i) return;
        pezzo(p, r, i, { su: st.selezionato === i ? cella * 0.7 + Math.sin(t * 5) * cella * 0.08 : cella * 0.12, onda: st.animazioni, morto: st.pezziMorti.includes(i) });
      });
      st.coda?.forEach((p, i) => { if (p && geo.inCoda[i]) pezzo(p, geo.inCoda[i], i + 3, { su: 0, onda: false }); });

      if (st.preso && st.mano[st.preso.handIndex]) {
        const p = st.mano[st.preso.handIndex]; const lato = st.preso.cella; const passo = lato + 2;
        const vel = ultimaPresa && dt ? [(st.preso.x - ultimaPresa[0]) / dt, (st.preso.y - ultimaPresa[1]) / dt] : [0, 0];
        ultimaPresa = [st.preso.x, st.preso.y];
        for (const k of [0, 1]) inclina[k] += (Math.max(-1, Math.min(1, vel[k] / 1400)) - inclina[k]) * Math.min(1, dt * 12);
        p.shape.cells.forEach(([rr, cc], k) => {
          const dx = cc - (p.shape.width - 1) / 2; const dz = rr - (p.shape.height - 1) / 2;
          const su = cella * 1.05 + (st.animazioni ? -(inclina[0] * dx + inclina[1] * dz) * lato * 0.18 : 0);
          sotto(st.preso.x - base.left + cc * passo + lato / 2, st.preso.y - base.top + rr * passo + lato / 2, su);
          metteBlocco(q[0], su, q[1], lato * q[2], lato * ALTO, p.color - 1, { bomba: p.bombe?.includes(k), ospite: conOspiti && ospiteDelPezzo(p) === k, chi: p.color + k });
        });
      } else { ultimaPresa = null; inclina = [0, 0]; }
      if (conOspiti) {
        for (let n = 0; n < seduti; n += 1) { const [px, py] = centro(sede(n)); metteOspite(px, h * 0.5 + (festa ? Math.abs(Math.sin(t * 9 + n)) * cella * 0.25 : 0), py, cella * 0.95, n * 3 + 1); }
        siedono = siedono.filter((x) => {
          const u = (t - x.t0) / 0.65;
          if (u >= 1) { if (x.posto >= 0) seduti = Math.max(seduti, x.posto + 1); return false; }
          const [ax, ay] = centro(x.da); const e = Math.max(0, u);
          const [zx, zy] = x.posto >= 0 ? centro(sede(x.posto)) : [ax + (ax < W / 2 ? -W : W) * 0.6, ay - cella];
          const su = h * 0.6 + Math.sin(e * Math.PI) * cella * 2.2;
          sotto(ax + (zx - ax) * e, ay + (zy - ay) * e, su); metteOspite(q[0], su, q[1], cella * (1 + Math.sin(e * Math.PI) * 0.25), x.posto >= 0 ? x.posto * 3 + 1 : x.chi);
          return true;
        });
      }
      inVolo = inVolo.filter((x) => {
        const u = (t - x.t0) / 0.8; if (u >= 1) return false;
        const [ax, ay] = centro(x.i); const su = h * 0.4 + u * cella * 3.4; sotto(ax + (ax < W / 2 ? -1 : 1) * u * u * W * 0.6, ay - u * cella * 3, su);
        mettePiccione(q[0], su, q[1], cella * (1.3 + u * 0.4), Math.max(0.01, u)); return true;
      });
      /* Il carro: aspetta alla rampa, e quando la strada c'e' la percorre tutta. */
      carro.visible = bandiera.visible = haNovita(st.novita, 'carro');
      if (carro.visible) {
        const [da, a] = rampa({ ...st.novita, carri: carriVisti });
        const s = cella * 0.95; let [x, z] = centro(da * 9); x -= cella * 0.62; let su = h * 0.45; let giro = 0; let grande = 0.8;
        if (viaggio) {
          const u = Math.min(1, (t - viaggio.t0) / 1.15); const passi = viaggio.via.map(centro);
          const [p0, p1] = [passi[0], passi[passi.length - 1]];
          const tutti = [[p0[0] - geo.passo, p0[1]], ...passi, [p1[0] + geo.passo * 2, p1[1]]];
          const f = u * (tutti.length - 1); const k = Math.min(tutti.length - 2, Math.floor(f)); const [m0, m1] = [tutti[k], tutti[k + 1]];
          x = m0[0] + (m1[0] - m0[0]) * (f - k); z = m0[1] + (m1[1] - m0[1]) * (f - k);
          giro = -Math.atan2(m1[1] - m0[1], m1[0] - m0[0]); su = h * 0.6 + Math.abs(Math.sin(f * Math.PI)) * cella * 0.12; grande = 1.15;
          if (u >= 1) viaggio = null;
        } else su += st.animazioni ? Math.abs(Math.sin(vita * 3)) * cella * 0.05 : 0;
        sotto(x, z, su); carro.position.set(q[0], su, q[1]); carro.scale.setScalar(s * grande); carro.rotation.y = giro;
        const [fx, fz] = centro(a * 9 + 8); sotto(fx + cella * 0.42, fz, h * 0.6);
        bandiera.position.set(q[0], h * 0.6, q[1]); bandiera.scale.setScalar(cella * 0.9);
      }
      aggiornato(mosaici, mo); aggiornato(vasche, va); aggiornato(mattoncini, mt);
      aggiornato(acque, ac); aggiornato(sabbie, sa); aggiornato(teste, te);
      aggiornato(blocchi, b); aggiornato(bombe, bo); aggiornato(micce, bo); aggiornato(massi, ma); aggiornato(gradini, gr);
      segni.forEach((m, k) => aggiornato(m, se[k]));

      let fa = 0;
      if (st.anteprima) for (const i of st.anteprima.celle) {
        const [px, py] = centro(i); sotto(px, py, -h * 0.36);
        posa(fantasmi, fa, q[0], -h * 0.36, q[1], cella * 0.98, h * 0.2, cella * 0.98);
        fantasmi.setColorAt(fa, st.anteprima.valida ? c.copy(colori[st.anteprima.colore - 1]).lerp(BIANCO, 0.35) : ROSSO); fa += 1;
      }
      aggiornato(fantasmi, fa);

      if (frammenti.length) {
        const g = geo.g; const suolo = -h / 2;
        frammenti = frammenti.filter((f) => f.y > -cella * 9 && f.s > 0.6);
        frammenti.forEach((f, i) => {
          f.vy -= cella * 46 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.w * dt;
          if (f.y < suolo && f.vy < 0 && f.y > suolo - cella && f.x > g.x && f.x < g.x + g.w && f.z > g.y && f.z < g.y + g.h) { f.y = suolo; f.vy *= -0.4; f.vx *= 0.7; f.vz *= 0.7; f.w *= 0.6; f.s *= 0.78; }
          posa(schegge, i, f.x, f.y, f.z, f.s, f.s, f.s, f.r, ASSE); schegge.setColorAt(i, f.c);
        });
      }
      aggiornato(schegge, frammenti.length);

      /* Scie, lampi e scintille che volano verso l'obiettivo. */
      let fs = 0; let sc = 0;
      strisce = strisce.filter((f) => {
        const u = (t - f.t0) / 0.5;
        if (u >= 1) return false;
        if (u < 0) return true;
        const [ax, ay] = centro(f.a); const [zx, zy] = centro(f.z);
        const [mx, my] = [(ax + zx) / 2, (ay + zy) / 2]; const cresce = 1 - (1 - Math.min(1, u * 3)) ** 3; const via = 1 - Math.max(0, (u - 0.35) / 0.65);
        const L = geo.passo * 13 * cresce; const l = geo.passo * (f.tipo === 'quadro' ? 5.5 * cresce : 2.1 * via);
        const w = f.tipo === 'colonna' ? l : f.tipo === 'quadro' ? l : L; const d = f.tipo === 'riga' ? l : f.tipo === 'quadro' ? l : L;
        for (const [k, cc] of [[1, c.set(f.vento ? '#cfe9ff' : '#ffb000')], [0.42, c2.set('#fff6d8')]]) {
          posa(fasci, fs, mx, cella * 1.2, my, f.tipo === 'colonna' ? w * k : w, 1, f.tipo === 'riga' ? d * k : f.tipo === 'quadro' ? d * k : d); fasci.setColorAt(fs, cc); fs += 1;
        }
        for (let k = 0; k < 10 && sc < 300; k += 1) {
          const v = fisso(k * 7 + f.a) - 0.5; const z = (fisso(k + f.z) - 0.5) * cella * 3 * u;
          const s = cella * 0.8 * via * (0.4 + fisso(k * 3)); posa(scintille, sc, mx + (f.tipo === 'colonna' ? z : v * L), cella * 1.5, my + (f.tipo === 'colonna' ? v * L : z), s, 1, s); scintille.setColorAt(sc, c.set('#ffc21a')); sc += 1;
        }
        return true;
      });
      const obiettivo = geo.meta ?? { x: W * 0.2, y: 60, w: 0, h: 0 };
      volano = volano.filter((f) => {
        const arrivo = f.dalle ? geo.mosse ?? obiettivo : obiettivo;
        const u = (t - f.t0) / (f.dalle ? VOLO_FINALE / 1000 : 0.75);
        if (u >= 1) return false;
        if (u < 0) return true;
        const [px, py] = centro(f.i); const e = u * u * (3 - 2 * u); const ex = arrivo.x + arrivo.w / 2; const ey = arrivo.y + arrivo.h * 0.6;
        for (let k = 0; k < 4 && sc < 318; k += 1) {
          const w = Math.max(0, e - k * 0.035); const v = f.dalle ? 1 - w : w; const curva = Math.sin(v * Math.PI) * W * 0.16; const s = cella * (0.75 - k * 0.14);
          posa(scintille, sc, px + (ex - px) * v + curva, cella * 2, py + (ey - py) * v, s, 1, s); scintille.setColorAt(sc, c.set('#ffb400')); sc += 1;
        }
        return true;
      });
      fasci.material.opacity = strisce.length ? Math.min(1, 1.3 * (1 - Math.max(0, (t - strisce[strisce.length - 1].t0 - 0.2) / 0.3))) : 1;
      aggiornato(fasci, fs); aggiornato(scintille, sc);

      /* Plinto. */
      plinto.visible = Boolean(geo.plinto);
      if (geo.plinto) {
        const n = geo.plinto; const s = Math.min(n.w * 0.7, n.h * 0.62);
        const paura = !festa && st.mosse !== null && st.mosse <= 3;
        const salto = festa && st.animazioni ? Math.abs(Math.sin((gioia - t) * 9)) : 0;
        const y = s * 0.25; sotto(n.x + n.w / 2, n.y + n.h * 0.6 - salto * n.h * 0.1, y);
        plinto.position.set(q[0], y, q[1]); plinto.scale.setScalar(s);
        const gx = Math.max(-1, Math.min(1, (ditoX - n.x - n.w / 2) / (W * 0.5))); const gz = Math.max(-1, Math.min(1, (ditoZ - n.y) / H));
        sguardo[0] += (gx - sguardo[0]) * Math.min(1, dt * 9); sguardo[1] += (gz - sguardo[1]) * Math.min(1, dt * 9);
        testa.rotation.set(sguardo[1] * 0.28, sguardo[0] * 0.5, (paura ? Math.sin(t * 34) * 0.025 : Math.sin(vita * 1.3) * 0.04) + (festa ? Math.sin(t * 12) * 0.12 : 0));
        testa.scale.set(1 + Math.sin(vita * 2.4) * 0.012 - salto * 0.05, 1 - Math.sin(vita * 2.4) * 0.015 + salto * 0.07, 1);
        const batte = st.animazioni && (vita * 0.5) % 1 > 0.92;
        for (const l of [-1, 1]) {
          const g = paura ? 1.2 : 1;
          pl[`o${l}`].scale.y = batte ? 0.04 : 0.33 * g; pl[`p${l}`].visible = pl[`l${l}`].visible = !batte;
          pl[`p${l}`].position.set(l * 0.2 + sguardo[0] * 0.05, 0.03 - sguardo[1] * 0.07 + 0.02, 0.46); pl[`l${l}`].position.set(l * 0.2 + sguardo[0] * 0.05 + 0.03, 0.09 - sguardo[1] * 0.07, 0.505);
          pl[`p${l}`].scale.set(paura ? 0.09 : 0.14, paura ? 0.11 : 0.18, 0.08);
          pl[`s${l}`].rotation.z = paura ? -l * 0.45 : festa ? l * 0.12 : l * -0.05 - 0.02; pl[`s${l}`].position.y = festa ? 0.31 : 0.27;
          pl[`m${l}`].position.y = festa ? 0.28 + salto * 0.15 : paura ? -0.12 : -0.22;
        }
        pl.o.visible = festa; pl.bocca.visible = !festa; pl.bocca.rotation.z = paura ? 0 : Math.PI; pl.bocca.position.y = paura ? -0.25 : -0.16;
      }
      const siMuove = st.preso || coda.length || discese.size || siedono.length || inVolo.length || viaggio || morenti.length || frammenti.length || strisce.length || volano.length || nati.size || prossimi || festa;
      if (siMuove || (st.animazioni && t < attivoFino)) return true;
      if (!st.animazioni) return false;
      dormeDa = t;
      return RIPOSO_MS;
    },
    disegna(renderer) { if (geo) renderer.render(scena, camera); },
    senzaOmbre() { sole.castShadow = false; citta.senzaOmbre(); },
  };
}
