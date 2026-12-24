/**
 * LA CITTA': il Ponte, la Torre e l'Arena nello stesso posto, che crescono livello dopo
 * livello (PO-054, «deve essere la nuova ERA di PLINTO!»).
 *
 * Ogni opera e' un elenco di blocchi in ordine di costruzione, dal basso: con N livelli
 * superati se ne vedono N centesimi, e dell'opera in corso si intravede il resto in ottone.
 * Intorno nasce una casa ogni tre livelli. Il conto parte dai progressi salvati, quindi chi
 * ha gia' giocato trova la citta' costruita fin dove era arrivato.
 *
 * Ogni opera ha la sua ora, la stessa della grafica leggera (Scena.jsx): il Ponte di notte,
 * la Torre al crepuscolo, l'Arena al tramonto.
 */
import {
  Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Group, Mesh, InstancedMesh, BoxGeometry,
  SphereGeometry, ConeGeometry, IcosahedronGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial, Points, PointsMaterial, Color, Vector3,
  DataTexture, SRGBColorSpace, LinearFilter,
} from 'three';
import { cubo, fisso, opaco, posa, aggiornato } from './materia.js';

const PIETRA = ['#eedcb8', '#e2cca2', '#d6bd92', '#f4e6c8'];
const COLORI = ['#ff6a2b', '#12e1b0', '#9b4dff', '#ffc212', '#ff3d71', '#2e97ff'].map((c) => new Color(c));
const LUCE = 'luce';

const ORE = {
  ponte: {
    alto: '#081534', basso: '#2d6384', sole: '#a9ccff', forza: 1.7, cielo: 0.75, terra: '#22344e', luci: 1, dir: [20, 34, 14],
  },
  torre: {
    alto: '#23164e', basso: '#c0608f', sole: '#ffb38a', forza: 2.5, cielo: 0.85, terra: '#54406a', luci: 0.85, dir: [-34, 22, 20],
  },
  arena: {
    alto: '#4a2458', basso: '#ff9d58', sole: '#ffb066', forza: 3.1, cielo: 0.8, terra: '#6a4a5c', luci: 0.7, dir: [-36, 20, 18],
  },
};

/** Le ore degli stili di prova (stili.js): le stesse opere, un'altra luce. */
Object.assign(ORE, {
  cantiere: { alto: '#1f86e6', basso: '#c9efff', sole: '#fff1cf', forza: 3.6, cielo: 1.5, terra: '#7d9a62', luci: 0, dir: [-24, 34, 22] },
  plinti: { alto: '#ff7d9c', basso: '#ffe3b0', sole: '#fff0dc', forza: 3, cielo: 1.7, terra: '#e59a8a', luci: 0, dir: [-24, 30, 24] },
  gemme: { alto: '#05061c', basso: '#4a1f9a', sole: '#8f9bff', forza: 1.5, cielo: 0.7, terra: '#241a66', luci: 1.5, dir: [20, 30, 16] },
});

/** Da dove si guarda ogni opera: centro, distanza, giro, altezza. */
const SGUARDI = {
  ponte: { c: [0, 2.5, 4], d: 40, az: 0.62, alt: 0.36 },
  torre: { c: [-12.5, 10.5, -11], d: 58, az: 0.5, alt: 0.24 },
  arena: { c: [12.5, 3.5, -9.5], d: 46, az: -0.42, alt: 0.44 },
  tutta: { c: [0, 2, 0], d: 88, az: 0.72, alt: 0.5 },
};

function costruisciOpere() {
  const opere = { ponte: [], torre: [], arena: [] };
  const metti = (o, x, y, z, colore, sx = 1, sy = 1, sz = 1, ry = 0) => opere[o].push({ x, y, z, sx, sy, sz, colore, ry });
  // Il Ponte: tre arcate sul fiume, un parapetto e le lanterne.
  for (let x = -9; x <= 9; x += 1) for (let y = 0; y < 5; y += 1) for (let z = 0; z < 3; z += 1) {
    const d = ((x + 12) % 6) - 3;
    if (Math.hypot(d, y - 0.4) < 2.35 && Math.abs(x) < 9) continue;
    metti('ponte', x, y - 0.6, 3 + z, PIETRA[(x * 7 + y * 3 + z + 99) % 4]);
  }
  for (let x = -10; x <= 10; x += 1) for (const z of [2.6, 5.4]) metti('ponte', x, 4.65, z, '#d9b878', 1, 0.7, 0.5);
  for (let x = -9; x <= 9; x += 6) for (const z of [2.6, 5.4]) {
    metti('ponte', x, 5.5, z, '#c79a4a', 0.35, 1.4, 0.35);
    metti('ponte', x, 6.4, z, LUCE, 0.6, 0.6, 0.6);
  }
  // La Torre: ventuno giri di pietra, finestre accese, merli e tetto.
  const [tx, tz] = [-12.5, -11];
  for (let y = 0; y < 21; y += 1) {
    const r = y < 2 ? 4.6 : y > 17 ? 4.1 : 3.9 - y * 0.05;
    const n = Math.round(r * 6.1);
    for (let k = 0; k < n; k += 1) {
      if (y === 20 && k % 2) continue;
      const a = ((k + (y % 2) * 0.5) / n) * Math.PI * 2;
      const finestra = y > 2 && y < 17 && y % 4 === 0 && k % 6 === 2;
      metti('torre', tx + Math.cos(a) * r, y + 0.5, tz + Math.sin(a) * r, finestra ? LUCE : PIETRA[(k * 5 + y * 3) % 4], 1.06, 1, 1.06, -a);
    }
  }
  metti('torre', tx, 21, tz, '#b4533a', 5.6, 1, 5.6);
  metti('torre', tx, 22, tz, '#c4633f', 3.8, 1, 3.8);
  metti('torre', tx, 23, tz, '#d4734a', 2, 1, 2);
  metti('torre', tx, 24.2, tz, LUCE, 0.8, 1.4, 0.8);
  // L'Arena: gradinate dentro, tre ordini di archi fuori, un lato piu' basso.
  const [ax, az] = [13, -9.5];
  for (let g = 0; g < 4; g += 1) {
    const r = 6.4 - g * 0.95;
    const n = Math.round(r * 5.6);
    const h = 3.6 - g;
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2;
      metti('arena', ax + Math.cos(a) * r, h / 2, az + Math.sin(a) * r * 1.1, '#dcc79f', 1, h, 1.15, -a);
    }
  }
  for (let y = 0; y < 10; y += 1) for (let k = 0; k < 54; k += 1) {
    const a = (k / 54) * Math.PI * 2;
    if (y >= (Math.sin(a - 0.5) > 0.25 ? 6 : 10)) continue;
    if (y % 3 !== 2 && k % 3 === 1 && y < 9) {
      if (y % 3 === 0) metti('arena', ax + Math.cos(a) * 7.1, y + 0.7, az + Math.sin(a) * 7.9, LUCE, 0.5, 0.9, 0.5);
      continue;
    }
    metti('arena', ax + Math.cos(a) * 7.6, y + 0.5, az + Math.sin(a) * 8.4, y % 3 === 2 ? '#f4e6c8' : PIETRA[(k + y) % 3], 1.05, 1, 1.05, -a);
  }
  opere.ponte.sort((a, b) => a.y - b.y || a.x - b.x);
  opere.torre.sort((a, b) => Math.floor(a.y) - Math.floor(b.y));
  opere.arena.sort((a, b) => Math.floor(a.y / 1.01) - Math.floor(b.y / 1.01));
  return opere;
}

function costruisciCase() {
  const intonaco = ['#f2b880', '#e98f6b', '#f7dca4', '#c9d7c0', '#e7a7a0', '#f6efe0', '#a9c6d4'];
  const libero = (x, z) => Math.abs(x) > 6 && Math.abs(x) < 20 && Math.abs(z) < 21.4
    && !(Math.abs(z - 4) < 3.2 && Math.abs(x) < 12)
    && Math.hypot(x + 12.5, z + 11) > 6.6 && Math.hypot((x - 13) / 9.7, (z + 9.5) / 10.4) > 1;
  const case_ = [];
  for (let i = 0; i < 2400 && case_.length < 100; i += 1) {
    const x = Math.round((fisso(i) - 0.5) * 42);
    const z = Math.round((fisso(i + 5000) - 0.5) * 43);
    if (!libero(x, z) || case_.some((c) => Math.abs(c.x - x) < 2.4 && Math.abs(c.z - z) < 2.4)) continue;
    case_.push({
      x, z, h: 1.6 + Math.floor(fisso(i + 77) * 3) * 0.9, c: intonaco[Math.floor(fisso(i + 9) * 7)],
      albero: fisso(i + 31) < 0.32, l: 1.7 + fisso(i + 3) * 0.5,
    });
  }
  return case_.sort((a, b) => Math.hypot(a.x, a.z - 4) - Math.hypot(b.x, b.z - 4));
}

export function creaCitta(ambiente) {
  const scena = new Scene();
  scena.environment = ambiente;
  const camera = new PerspectiveCamera(30, 1, 2, 420);
  const cielo = new HemisphereLight('#fff', '#557', 1);
  const sole = new DirectionalLight('#fff', 3);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  sole.shadow.bias = -0.0006;
  sole.shadow.normalBias = 0.05;
  Object.assign(sole.shadow.camera, { left: -33, right: 33, top: 33, bottom: -33, near: 1, far: 120 });
  // Le ombre della citta' si rifanno solo quando cambia qualcosa: e' quasi sempre ferma.
  sole.shadow.autoUpdate = false;
  scena.add(cielo, sole);

  /* Il cielo: due colori sfumati, stesi dietro a tutto. */
  const FASCE = 64;
  const sfumo = new DataTexture(new Uint8Array(FASCE * 4), 1, FASCE);
  sfumo.colorSpace = SRGBColorSpace;
  sfumo.magFilter = sfumo.minFilter = LinearFilter;
  scena.background = sfumo;

  const blocco = cubo(0.06, 1);
  const isola = new Group();
  scena.add(isola);
  for (const [y, h, m, c] of [[0, 0.9, 0, '#86b257'], [-0.9, 1.6, 0.5, '#a5794f'], [-2.5, 1.8, 1.4, '#7f5a41'], [-4.3, 1.6, 3.4, '#5e4437']]) {
    for (const lato of [-1, 1]) {
      const w = 17 - m;
      const b = new Mesh(new BoxGeometry(w, h, 46 - 2 * m), opaco(c));
      b.position.set(lato * (4.5 + w / 2), y - h / 2, 0);
      b.receiveShadow = b.castShadow = true;
      isola.add(b);
    }
  }
  const letto = new Mesh(new BoxGeometry(9.2, 4, 43), opaco('#4e6d6a'));
  letto.position.y = -4;
  const acqua = new Mesh(new BoxGeometry(9, 0.5, 46),
    new MeshPhysicalMaterial({ color: '#2a94ad', roughness: 0.12, metalness: 0.1, clearcoat: 1, envMapIntensity: 1 }));
  acqua.position.y = -1.3;
  acqua.receiveShadow = true;
  const onde = new InstancedMesh(new BoxGeometry(1, 0.05, 0.1), new MeshBasicMaterial({ color: '#dffaff', transparent: true, opacity: 0.45 }), 34);
  onde.frustumCulled = false;
  isola.add(letto, acqua, onde);
  for (const s of [-1, 1]) {
    const c = new Mesh(new BoxGeometry(9, 9, 0.6), new MeshStandardMaterial({ color: '#8fdcea', transparent: true, opacity: 0.5, roughness: 0.2 }));
    c.position.set(0, -5.8, s * 23.2);
    isola.add(c);
  }

  const OPERE = costruisciOpere();
  const CASE = costruisciCase();
  const TUTTI = Object.values(OPERE).reduce((s, o) => s + o.length, 0);
  const matLuce = new MeshStandardMaterial({ color: '#8b6a3a', emissive: '#ffb84a', emissiveIntensity: 0, roughness: 0.4 });
  const pietre = new InstancedMesh(blocco, opaco('#fff', { roughness: 0.7, envMapIntensity: 0.55 }), TUTTI);
  const progetto = new InstancedMesh(new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.13, depthWrite: false }), TUTTI);
  const luci = new InstancedMesh(blocco, matLuce, 1100);
  const muri = new InstancedMesh(blocco, opaco('#fff'), 100);
  const tetti = new InstancedMesh(new ConeGeometry(0.78, 1, 4).rotateY(Math.PI / 4), opaco('#fff', { flatShading: true }), 100);
  const chiome = new InstancedMesh(new IcosahedronGeometry(0.75, 1), opaco('#fff', { flatShading: true }), 300);
  const cadono = new InstancedMesh(cubo(0.11, 2), new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, envMapIntensity: 0.8 }), 60);
  const c = new Color();
  for (const m of [pietre, muri, tetti, chiome, cadono]) {
    m.castShadow = m.receiveShadow = true;
    // Il colore delle istanze va creato prima del primo disegno, o il materiale nasce senza.
    for (let i = 0; i < m.instanceMatrix.count; i += 1) m.setColorAt(i, c.set('#fff'));
  }
  for (const m of [pietre, progetto, luci, muri, tetti, chiome, cadono]) { m.frustumCulled = false; m.count = 0; isola.add(m); }

  /* Plinto muratore, in cima a quello che si sta costruendo. */
  const plinto = new Group();
  {
    const corpo = new Mesh(cubo(0.11, 3), new MeshPhysicalMaterial({ color: '#f5bd3c', roughness: 0.3, clearcoat: 0.8 }));
    corpo.castShadow = true; corpo.scale.setScalar(1.5); corpo.position.y = 0.95;
    plinto.add(corpo);
    const nero = opaco('#17130c', { roughness: 0.2 });
    for (const s of [-1, 1]) {
      const o = new Mesh(new SphereGeometry(0.13, 12, 10), nero);
      o.scale.y = 1.25; o.position.set(s * 0.3, 1.1, 0.75);
      const p = new Mesh(blocco, opaco('#c98f22'));
      p.scale.set(0.4, 0.3, 0.6); p.position.set(s * 0.4, 0.12, 0.05);
      plinto.add(o, p);
    }
    const bocca = new Mesh(new TorusGeometry(0.2, 0.045, 6, 14, Math.PI), nero);
    bocca.rotation.z = Math.PI; bocca.position.set(0, 0.86, 0.76);
    plinto.add(bocca);
    isola.add(plinto);
  }

  const nuvole = new Group();
  for (let i = 0; i < 6; i += 1) {
    const g = new Group();
    const m = new MeshStandardMaterial({ color: '#fff', roughness: 1, transparent: true, opacity: 0.85 });
    for (let k = 0; k < 4; k += 1) {
      const s = new Mesh(new SphereGeometry(1.5 - Math.abs(k - 1.4) * 0.35, 14, 10), m);
      s.position.set(k * 1.55, fisso(i * 9 + k) * 0.6, fisso(i + k) * 0.8);
      s.scale.y = 0.66;
      g.add(s);
    }
    g.userData = { a: (i / 6) * Math.PI * 2, r: 28 + fisso(i) * 7, y: -8 + fisso(i + 40) * 9 };
    nuvole.add(g);
  }
  const punti = [];
  for (let i = 0; i < 420; i += 1) {
    const a = fisso(i) * 6.283;
    const y = fisso(i + 900) * 1.5 - 0.6;
    const r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y)));
    punti.push(Math.cos(a) * r * 200, y * 200, Math.sin(a) * r * 200);
  }
  const stelle = new Points(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(punti, 3)),
    new PointsMaterial({ color: '#fff', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
  stelle.frustumCulled = false;
  scena.add(nuvole, stelle);

  const quante = (o, n) => Math.floor(Math.max(0, Math.min(1, n / 100)) * OPERE[o].length);
  let fatto = '';

  /** Mette in scena i blocchi. `salta`: i blocchi appena vinti, che stanno ancora cadendo. */
  function componi(av, corrente, salta) {
    let a = 0; let b = 0; let l = 0;
    for (const o of Object.keys(OPERE)) {
      const n = quante(o, av[o]);
      OPERE[o].forEach((q, i) => {
        if (i < n) {
          if (salta && salta.o === o && i >= salta.da) return;
          if (q.colore === LUCE) { posa(luci, l, q.x, q.y, q.z, q.sx, q.sy, q.sz, q.ry); l += 1; } else {
            posa(pietre, a, q.x, q.y, q.z, q.sx, q.sy, q.sz, q.ry);
            pietre.setColorAt(a, c.set(q.colore)); a += 1;
          }
        } else if (o === corrente) { posa(progetto, b, q.x, q.y, q.z, q.sx * 0.98, q.sy * 0.98, q.sz * 0.98, q.ry); b += 1; }
      });
      if (o === corrente) {
        const q = OPERE[o][Math.max(0, n - 1)];
        plinto.position.set(q.x, q.y + q.sy / 2, q.z);
        plinto.visible = av[o] < 100;
      }
    }
    let m = 0; let t = 0; let f = 0;
    const abitate = Math.ceil((av.ponte + av.torre + av.arena) / 3);
    CASE.forEach((h, i) => {
      // Gli alberi ci sono da subito: la citta' comincia da un prato, non da un deserto.
      if (h.albero) {
        posa(muri, m, h.x, 0.5, h.z, 0.3, 1, 0.3); muri.setColorAt(m, c.set('#7a5636')); m += 1;
        for (const [dx, dy, s] of [[0, 1.7, 1.2], [0.5, 1.2, 0.8], [-0.4, 1.3, 0.8]]) {
          posa(chiome, f, h.x + dx, dy, h.z + dx * 0.4, s, s, s); chiome.setColorAt(f, c.set(i % 2 ? '#4f8f45' : '#69a84a')); f += 1;
        }
        return;
      }
      if (i >= abitate) return;
      posa(muri, m, h.x, h.h / 2, h.z, h.l, h.h, h.l); muri.setColorAt(m, c.set(h.c)); m += 1;
      posa(tetti, t, h.x, h.h + 0.45, h.z, h.l * 0.98, 0.95, h.l * 0.98); tetti.setColorAt(t, c.set(i % 3 ? '#b9563a' : '#9c4433')); t += 1;
      for (let y = 0.8; y < h.h; y += 0.9) for (const s of [-0.38, 0.38]) {
        if (l > 1096) break;
        posa(luci, l, h.x + s, y, h.z + h.l / 2, 0.3, 0.42, 0.1); posa(luci, l + 1, h.x + h.l / 2, y, h.z + s, 0.1, 0.42, 0.3); l += 2;
      }
    });
    [[pietre, a], [progetto, b], [luci, l], [muri, m], [tetti, t], [chiome, f]].forEach(([x, n]) => aggiornato(x, n));
    sole.shadow.needsUpdate = true;
  }

  const adesso = { alto: new Color(), basso: new Color(), sole: new Color(), terra: new Color(), dir: new Vector3() };
  const occhio = new Vector3(); const mira = new Vector3(); const v = new Vector3(); const w = new Vector3();
  let stato = { opera: 'ponte', avanzamento: { ponte: 0, torre: 0, arena: 0 }, sguardo: 'opera', centro: 0, animazioni: true };
  let salto = true; let ora = null; let az = 0; let alt = 0; let zoom = 1; let giroLento = 0; let cadenti = []; let toccata = -9; let aspetto = 1; let larghezza = 1; let altezza = 1;

  function luceDi(opera, k) {
    const o = ORE[opera];
    for (const x of ['alto', 'basso', 'sole', 'terra']) adesso[x].lerp(c.set(o[x]), k);
    for (const x of ['forza', 'cielo', 'luci']) adesso[x] = (adesso[x] ?? o[x]) + (o[x] - (adesso[x] ?? o[x])) * k;
    adesso.dir.lerp(v.set(...o.dir), k);
    for (let i = 0; i < FASCE; i += 1) {
      c.copy(adesso.basso).lerp(adesso.alto, Math.min(1, (i / (FASCE - 1)) * 1.15)).convertLinearToSRGB();
      sfumo.image.data.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4);
    }
    sfumo.needsUpdate = true;
    sole.color.copy(adesso.sole); sole.intensity = adesso.forza; sole.position.copy(adesso.dir);
    cielo.color.copy(adesso.basso).lerp(c.set('#fff'), 0.35); cielo.groundColor.copy(adesso.terra); cielo.intensity = adesso.cielo;
    matLuce.emissiveIntensity = adesso.luci * 2.4;
    stelle.material.opacity = Math.max(0, adesso.luci * 1.6 - 0.75);
    sole.shadow.needsUpdate = true;
  }

  function inquadra(st, k) {
    const s = SGUARDI[st.sguardo === 'tutta' ? 'tutta' : st.opera];
    const stretto = Math.max(1, 0.8 / aspetto);
    const d = s.d * stretto * zoom * (st.distanza ?? 1);
    const a = s.az + az + giroLento;
    const h = Math.max(0.1, Math.min(1.25, s.alt + alt));
    v.set(...s.c);
    w.set(Math.sin(a) * Math.cos(h) * d, Math.sin(h) * d, Math.cos(a) * Math.cos(h) * d).add(v);
    mira.lerp(v, k); occhio.lerp(w, k);
    camera.position.copy(occhio); camera.lookAt(mira);
    plinto.rotation.y = a;
    // `centro`: a che altezza dello schermo sta l'opera (0 in mezzo, 1 in cima).
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] -= st.centro ?? 0;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  return {
    scena, camera,
    entra() { salto = true; az = 0; alt = 0; zoom = 1; giroLento = 0; },
    misura(l, h) { larghezza = l; altezza = h; aspetto = l / h; camera.aspect = aspetto; salto = true; },
    /**
     * @param {object} s
     * @param {'ponte'|'torre'|'arena'} s.opera
     * @param {{ponte:number, torre:number, arena:number}} s.avanzamento livelli superati per opera
     * @param {boolean} [s.vinto] fa cadere dal cielo i blocchi dell'ultimo livello
     */
    stato(s) {
      stato = { ...s };
      const firma = `${s.avanzamento.ponte}-${s.avanzamento.torre}-${s.avanzamento.arena}-${s.stile ?? ''}${s.opera}-${s.vinto ? 1 : 0}`;
      if (firma === fatto) return;
      fatto = firma;
      cadenti = []; cadono.count = 0;
      let salta = null;
      if (s.vinto && s.animazioni) {
        const n = s.avanzamento[s.opera];
        const da = quante(s.opera, n - 1);
        salta = { o: s.opera, da };
        cadenti = OPERE[s.opera].slice(da, quante(s.opera, n)).slice(0, 60).map((q, i) => ({
          q, t: -0.35 - i * 0.08, c: COLORI[(i + n) % 6], fine: new Color(q.colore === LUCE ? '#ffcf70' : q.colore),
        }));
      }
      componi(s.avanzamento, s.opera, salta);
    },
    /** Acqua e nuvole non hanno bisogno di sessanta immagini al secondo; le cadute e il dito si'. */
    calma: () => !cadenti.length && performance.now() / 1000 - toccata > 0.4,
    passo(dt, t) {
      const mosso = stato.animazioni;
      const luceVoluta = stato.stile ?? stato.opera;
      if (ora !== luceVoluta || salto) { adesso.verso = salto || !mosso ? 1 : 0; ora = luceVoluta; adesso.manca = 1.8; }
      if (adesso.manca > 0) { luceDi(ora, adesso.verso === 1 ? 1 : 1 - Math.exp(-dt * 3)); adesso.manca = adesso.verso === 1 ? 0 : adesso.manca - dt; }
      if (mosso && !stato.interattiva) giroLento = Math.sin(t * 0.09) * 0.16;
      inquadra(stato, salto || !mosso ? 1 : 1 - Math.exp(-dt * 3.4));
      salto = false;
      const tempo = mosso ? t : 0;
      nuvole.children.forEach((g) => { const u = g.userData; g.position.set(Math.cos(u.a + tempo * 0.012) * u.r, u.y, Math.sin(u.a + tempo * 0.012) * u.r); });
      for (let i = 0; i < 34; i += 1) posa(onde, i, (fisso(i) - 0.5) * 7.6, -1.02, ((fisso(i + 60) * 46 + tempo * 1.4) % 46) - 23, 0.6 + fisso(i + 7) * 1.2, 1, 1);
      onde.instanceMatrix.needsUpdate = true;
      plinto.children[0].position.y = 0.95 + (mosso ? Math.abs(Math.sin(t * 3)) * 0.06 : 0);
      if (cadenti.length) {
        let vivi = 0;
        cadenti.forEach((x, i) => {
          x.t += dt * 1.25;
          const u = Math.max(0, Math.min(1, x.t));
          const giu = u * u;
          const { q } = x;
          const s = x.t < 0 ? 0 : 1;
          posa(cadono, i, q.x, q.y + (1 - giu) * 22, q.z, Math.max(q.sx, 0.7) * s, Math.max(q.sy, 0.7) * s, Math.max(q.sz, 0.7) * s, q.ry + (1 - giu) * 3);
          cadono.setColorAt(i, c.copy(x.c).lerp(x.fine, Math.max(0, Math.min(1, (x.t - 1) * 1.4))));
          if (x.t < 1.8) vivi += 1;
        });
        aggiornato(cadono, cadenti.length);
        sole.shadow.needsUpdate = true;
        if (!vivi) { cadenti = []; cadono.count = 0; componi(stato.avanzamento, stato.opera, null); }
      }
      return mosso || adesso.manca > 0;
    },
    disegna(renderer) { renderer.render(scena, camera); },
    senzaOmbre() { sole.castShadow = false; },

    /* --- il dito sulla mappa --- */
    gira(dx, dy) { az -= dx * 0.006; alt += dy * 0.004; toccata = performance.now() / 1000; },
    avvicina(k) { zoom = Math.max(0.5, Math.min(1.9, zoom * k)); toccata = performance.now() / 1000; },
    /** L'opera piu' vicina al punto toccato, o null se si e' toccato il prato. */
    operaSotto(x, y) {
      let quale = null; let meglio = Math.min(larghezza, altezza) * 0.24;
      for (const o of Object.keys(OPERE)) {
        v.set(...SGUARDI[o].c).project(camera);
        const d = Math.hypot((v.x + 1) / 2 * larghezza - x, (1 - v.y) / 2 * altezza - y);
        if (v.z < 1 && d < meglio) { meglio = d; quale = o; }
      }
      return quale;
    },
    /** Una fotografia per stare dietro alla griglia: si scatta una volta, non a ogni mossa. */
    fotografa(renderer, tela, st, l, h) {
      const prima = { stato, aspetto, giroLento, az, alt, zoom, ora, manca: adesso.manca };
      this.misura(l, h); az = 0; alt = 0; zoom = 1; giroLento = 0; cadenti = []; cadono.count = 0; fatto = '';
      this.stato({ ...st, vinto: false, animazioni: false });
      this.passo(0, 0);
      // Le nuvole sono bianche: dietro ai testi farebbero sparire le parole.
      nuvole.visible = false;
      renderer.setRenderTarget(tela);
      renderer.render(scena, camera);
      renderer.setRenderTarget(null);
      nuvole.visible = true;
      fatto = '';
      ({ stato, aspetto } = prima);
      ora = null; salto = true; camera.aspect = aspetto;
    },
  };
}
