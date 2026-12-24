/**
 * LA GRIGLIA IN RILIEVO (PO-054).
 *
 * IL 3D DISEGNA, IL DITO NON SE NE ACCORGE. La griglia HTML di sempre resta al suo posto,
 * trasparente, e continua a fare tutto il lavoro: tocchi, trascinamento, tastiera, lettori di
 * schermo. Questa scena legge dove sono le caselle e i pezzi veri e ci disegna sotto i
 * blocchi. Nessuna regola e nessuna misura del tocco passa di qui, quindi la precisione del
 * dito e' quella della grafica leggera per costruzione, non per taratura.
 *
 * COME FANNO A COMBACIARE. Una prospettiva normale, inclinata, deformerebbe la griglia in un
 * trapezio e le caselle disegnate non starebbero sopra quelle vere. Qui la camera guarda
 * dritto in giu' ma sta spostata verso il fondo dello schermo, con l'obiettivo decentrato
 * (come nelle foto di architettura): il piano dei blocchi resta un quadrato esatto, pixel per
 * pixel, e dei blocchi si vede comunque la faccia davanti. L'unita' di misura e' il pixel CSS.
 */
import {
  Scene, Camera, HemisphereLight, DirectionalLight, Group, Mesh, InstancedMesh, SphereGeometry, CylinderGeometry,
  DodecahedronGeometry, BoxGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, Color, Vector3,
  WebGLRenderTarget, HalfFloatType,
} from 'three';
import { coloreDi, eBomba, eMasso, eGradino } from '../../core/grid.js';
import { ritardoOnda } from '../../feel/onda.js';
import { cubo, lastra, cornice, fisso, opaco, posa, aggiornato } from './materia.js';

/** I sei colori dei blocchi, gli stessi di src/styles/tokens.css (`tests/tre.test.js` lo controlla). */
export const TINTE = ['#ff6a2b', '#12e1b0', '#9b4dff', '#ffc212', '#ff3d71', '#2e97ff'];
const COLORI = TINTE.map((c) => new Color(c));
const GRIGIO = new Color('#9aa1ae');
const PIETRA = new Color('#e3d4b4');
const ROSSO = new Color('#ff4d5e');
const BIANCO = new Color('#ffffff');

/** Quanto e' alto un blocco, in caselle. */
const ALTO = 0.7;
const SCHEGGE = 720;
const CADUTA = 0.26;

/** Di che cosa e' fatto il tavolo, opera per opera. */
const TAVOLI = {
  ponte: { fondo: '#16283f', chiaro: '#2b4464', scuro: '#20364f', posto: '#1b2f49', cielo: '#cfe4ff', sole: '#fff4e2' },
  torre: { fondo: '#241b3a', chiaro: '#43345f', scuro: '#34284d', posto: '#2c2145', cielo: '#e6d8ff', sole: '#ffeeda' },
  arena: { fondo: '#331c22', chiaro: '#583941', scuro: '#472c34', posto: '#3a2229', cielo: '#ffe2cf', sole: '#ffeccf' },
};

export function creaTavolo(ambiente, citta) {
  const scena = new Scene();
  scena.environment = ambiente;
  const camera = new Camera();
  const cielo = new HemisphereLight('#fff', '#6a6a86', 1.25);
  const sole = new DirectionalLight('#fff', 2.3);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  sole.shadow.bias = -0.0008;
  scena.add(cielo, sole, sole.target);

  const smalto = { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 0.4 };
  const formaBlocco = cubo(0.13, 3);
  const formaSasso = new DodecahedronGeometry(0.56, 0);
  const formaBomba = new SphereGeometry(0.23, 18, 14);
  const formaMiccia = new CylinderGeometry(0.05, 0.05, 0.2, 8);
  const blocchi = new InstancedMesh(formaBlocco, new MeshPhysicalMaterial(smalto), 81 + 45);
  const fantasmi = new InstancedMesh(formaBlocco, new MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }), 25);
  const gradini = new InstancedMesh(cubo(0.05, 1), opaco('#fff', { roughness: 0.75 }), 81);
  const massi = new InstancedMesh(formaSasso, opaco('#8b93a3', { flatShading: true, roughness: 0.92 }), 81);
  const bombe = new InstancedMesh(formaBomba, new MeshPhysicalMaterial({ color: '#14161f', roughness: 0.15, clearcoat: 1 }), 90);
  const micce = new InstancedMesh(formaMiccia, new MeshStandardMaterial({ color: '#ffd23d', emissive: '#ffb21f', emissiveIntensity: 2 }), 90);
  const schegge = new InstancedMesh(cubo(0.1, 1), new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, envMapIntensity: 0.4 }), SCHEGGE);
  const caselle = new InstancedMesh(cubo(0.08, 1), opaco('#fff', { roughness: 0.6, envMapIntensity: 0.35 }), 81);
  const c = new Color();
  for (const m of [blocchi, fantasmi, gradini, schegge, caselle]) for (let i = 0; i < m.instanceMatrix.count; i += 1) m.setColorAt(i, BIANCO);
  for (const m of [blocchi, gradini, massi, bombe, micce, schegge, caselle]) { m.castShadow = m !== caselle; m.receiveShadow = true; }
  for (const m of [blocchi, fantasmi, gradini, massi, bombe, micce, schegge, caselle]) { m.frustumCulled = false; m.count = 0; scena.add(m); }

  const matTavolo = new MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.5, envMapIntensity: 0.4 });
  const matPosto = new MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.4, envMapIntensity: 0.35 });
  const oro = new MeshStandardMaterial({ color: '#f2bb45', metalness: 0.45, roughness: 0.32 });
  const mobili = new Group();
  scena.add(mobili);

  let radice = null;
  let W = 1; let H = 1; let D = 1; let occhioZ = 0;
  let st = null; let host = null; let nodi = null; let geo = null; let firmaGeo = ''; let foto = null; let firmaFoto = '';
  let griglia = null; let mossa = 0; let partita = null; let nati = new Map(); let morenti = []; let frammenti = []; let polvere = 0; let sveglio = 0;
  let inclina = [0, 0]; let ultimaPresa = null;

  /** Il punto dello spazio, alto `y`, che si vede nel pixel (px, pz). */
  const sotto = (px, pz, y, out) => {
    const k = (D - y) / D;
    out[0] = W / 2 + (px - W / 2) * k; out[1] = occhioZ + (pz - occhioZ) * k; out[2] = k;
    return out;
  };
  const q = [0, 0, 1];

  function leggiNodi() {
    const g = radice?.querySelector('.pl-plancia');
    if (!g) return null;
    const celle = g.querySelectorAll('.pl-cella');
    return { g, prima: celle[0], ultima: celle[80], posti: [...radice.querySelectorAll('.pl-tray__posto')] };
  }

  /** Dove sono adesso griglia, vassoio e pezzi. Si rilegge a ogni disegno: e' poca roba. */
  function geometria() {
    nodi = leggiNodi();
    if (!nodi) return false;
    const base = host.getBoundingClientRect();
    const r = (n) => { const b = n.getBoundingClientRect(); return { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height }; };
    const [g, a, z] = [r(nodi.g), r(nodi.prima), r(nodi.ultima)];
    geo = {
      g, cella: a.w, x0: a.x + a.w / 2, y0: a.y + a.h / 2, passo: (z.x - a.x) / 8,
      posti: nodi.posti.map(r),
      pezzi: nodi.posti.map((n) => { const p = n.querySelector('.pl-pezzo'); return p ? r(p) : null; }),
    };
    return true;
  }
  const centro = (i) => [geo.x0 + (i % 9) * geo.passo, geo.y0 + Math.floor(i / 9) * geo.passo];

  /** Il tavolo si ricostruisce solo se cambia misura o opera. */
  function arreda() {
    const t = TAVOLI[st.opera] ?? TAVOLI.ponte;
    const firma = `${st.opera}|${geo.cella.toFixed(1)}|${geo.g.w.toFixed(0)}|${geo.g.x.toFixed(0)}|${geo.g.y.toFixed(0)}|${geo.posti.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)},${p.w.toFixed(0)},${p.h.toFixed(0)}`)}`;
    if (firma === firmaGeo) return;
    firmaGeo = firma;
    mobili.children.forEach((m) => m.geometry.dispose());
    mobili.clear();
    const { g, cella, passo } = geo;
    const piano = -cella * ALTO / 2;
    matTavolo.color.set(t.fondo); matPosto.color.set(t.posto);
    cielo.color.set(t.cielo); sole.color.set(t.sole);
    const metti = (forma, mat, px, py, y) => {
      const m = new Mesh(forma, mat);
      sotto(px, py, y, q);
      m.position.set(q[0], y, q[1]); m.receiveShadow = true; m.castShadow = true;
      mobili.add(m);
      return m;
    };
    const [gx, gy] = [g.x + g.w / 2, g.y + g.h / 2];
    const k = (D - piano) / D;
    // La sponda arriva a meta' blocco, dove la griglia vera e quella disegnata coincidono:
    // cosi' la cornice sta esattamente sul bordo che il dito conosce.
    metti(cornice(g.w, g.h, cella * 0.6, cella * 0.5, 5.5), oro, gx, gy, -cella * 0.3);
    metti(lastra((g.w - 3) * k, (g.h - 3) * k, cella * 0.7, cella * 0.5, cella * 0.05, 2, 8), matTavolo, gx, gy, piano - cella * 0.42);
    // Il fondo delle caselle sta sotto i blocchi, ma si vede esattamente dove sta la casella
    // vera: chi tocca una casella vuota deve toccare quella che vede.
    for (let i = 0; i < 81; i += 1) {
      const [px, py] = centro(i);
      const chiara = (Math.floor(i / 27) + Math.floor((i % 9) / 3)) % 2 === 0;
      sotto(px, py, piano, q);
      posa(caselle, i, q[0], piano - cella * 0.06, q[1], cella * 0.98 * k, cella * 0.12, cella * 0.98 * k);
      caselle.setColorAt(i, c.set(chiara ? t.chiaro : t.scuro));
    }
    aggiornato(caselle, 81);
    for (const d of [2.5, 5.5]) for (const v of [0, 1]) {
      const s = Math.max(1.6, cella * 0.05);
      const l = passo * 9 * k;
      const m = new Mesh(new BoxGeometry(v ? s : l, s, v ? l : s), oro);
      const m0 = geo.x0 + 4 * passo; const m1 = geo.y0 + 4 * passo;
      sotto(v ? geo.x0 + d * passo : m0, v ? m1 : geo.y0 + d * passo, piano, q);
      m.position.set(q[0], piano + s * 0.2, q[1]);
      m.receiveShadow = true;
      mobili.add(m);
    }
    for (const p of geo.posti) {
      const h = cella * 0.4;
      metti(lastra(p.w, p.h, h, 14, h * 0.18, 2, 6), matPosto, p.x + p.w / 2, p.y + p.h / 2, -h * 1.4);
    }
    // La luce copre solo quello che ha un'ombra: la griglia e il vassoio.
    const raggio = Math.max(H, W) * 0.62;
    sole.target.position.set(W / 2, 0, H / 2);
    sole.position.set(W / 2 - raggio * 0.55, raggio * 1.6, H / 2 + raggio * 0.42);
    const o = sole.shadow.camera;
    o.left = -raggio; o.right = raggio; o.top = raggio; o.bottom = -raggio; o.near = raggio * 0.4; o.far = raggio * 3.2;
    o.updateProjectionMatrix();
    sole.shadow.normalBias = cella * 0.03;
  }

  function sfondo(renderer) {
    const firma = `${st.opera}|${JSON.stringify(st.avanzamento)}|${W}x${H}`;
    if (firma === firmaFoto) return;
    firmaFoto = firma;
    const l = Math.round(Math.min(W * 1.5, 1600)); const h = Math.round(l * H / W);
    foto?.dispose();
    foto = new WebGLRenderTarget(l, h, { type: HalfFloatType, samples: 4 });
    citta.fotografa(renderer, foto, { opera: st.opera, avanzamento: st.avanzamento, sguardo: 'opera', centro: W > H ? 0 : 0.5, distanza: 0.92 }, W, H);
    scena.background = foto.texture;
    // Scura: davanti ci passano il punteggio e l'obiettivo, che si devono leggere.
    scena.backgroundIntensity = 0.2;
  }

  /** Una mossa nuova: chi si posa, chi si rompe. Si confronta con la griglia di prima. */
  function mossaNuova(s, ora) {
    const m = s.lastMove;
    if (s.partita !== partita) { partita = s.partita; mossa = m?.moveNumber ?? 0; griglia = s.grid; nati = new Map(); morenti = []; return; }
    if (griglia === s.grid) return;
    const prima = griglia;
    griglia = s.grid;
    // Un numero di mossa che torna indietro e' «Rimetti a posto il pezzo»: niente da festeggiare.
    if (!m || m.moveNumber <= mossa || !s.animazioni) { mossa = m?.moveNumber ?? 0; nati = new Map(); morenti = []; return; }
    mossa = m.moveNumber;
    const posate = new Set(m.placedCells);
    m.placedCells.forEach((i) => nati.set(i, ora));
    (m.righePosate ?? []).forEach((r) => { for (let k = 0; k < 9; k += 1) nati.set(r * 9 + k, ora + 0.12 + k * 0.03); });
    morenti = m.clearedCells.map((i) => ({
      i, colore: posate.has(i) ? m.color : (coloreDi(prima[i]) || m.color), quando: ora + 0.1 + ritardoOnda(i, m.placedCells) / 1000,
      forza: m.celleEsplose?.includes(i) ? 1.7 : 1 + Math.min(3, m.groups.length - 1) * 0.18,
    }));
    polvere = ora;
  }

  function rompi(x) {
    const [px, py] = centro(x.i);
    const { cella } = geo;
    for (let k = 0; k < 9 && frammenti.length < SCHEGGE; k += 1) {
      const a = fisso(x.i * 31 + k + mossa) * 6.283;
      const f = cella * (2 + fisso(x.i + k * 17 + mossa) * 4.5) * x.forza;
      frammenti.push({
        x: px + ((k % 3) - 1) * cella * 0.28, z: py + (Math.floor(k / 3) - 1) * cella * 0.28, y: 0,
        vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: cella * (9 + fisso(k + x.i * 7) * 9) * x.forza,
        s: cella * (0.2 + fisso(k * 3 + x.i) * 0.16), r: a, w: (fisso(k + 5) - 0.5) * 16, c: COLORI[x.colore - 1] ?? GRIGIO,
      });
    }
  }
  const ASSE = new Vector3(0.5, 0.7, 0.5).normalize();

  return {
    entra(h) { host = h; radice = h.parentElement; firmaGeo = ''; partita = null; frammenti = []; },
    misura(l, h) {
      W = l; H = h; firmaGeo = '';
      const coricato = W > H;
      D = Math.max(W, H) * (coricato ? 1.05 : 1.4);
      occhioZ = H * (coricato ? 1.35 : 1.12);
      const n = D * 0.2; const f = D * 4; const k = n / D;
      camera.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, occhioZ * k, (occhioZ - H) * k, n, f);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.position.set(W / 2, D, occhioZ);
      camera.rotation.set(-Math.PI / 2, 0, 0);
    },
    stato(s) {
      st = s;
      mossaNuova(s, performance.now() / 1000);
      sveglio = performance.now() / 1000 + 0.6;
    },
    passo(dt, t, renderer) {
      if (!st || !geometria()) return true;
      arreda(); sfondo(renderer);
      const { cella } = geo;
      const h = cella * ALTO;
      let b = 0; let bo = 0; let gr = 0; let ma = 0;
      const metteBomba = (x, y, z, s) => {
        posa(bombe, bo, x, y + s * 0.42, z, s, s, s); posa(micce, bo, x + s * 0.12, y + s * 0.68, z - s * 0.05, s, s, s, 0); bo += 1;
      };
      const metteBlocco = (x, y, z, s, sy, colore) => { posa(blocchi, b, x, y, z, s, sy, s); blocchi.setColorAt(b, colore); b += 1; };
      let vivo = false;

      for (let i = 0; i < 81; i += 1) {
        const valore = griglia[i];
        if (!valore) continue;
        const [px, py] = centro(i);
        const eta = nati.has(i) ? (t - nati.get(i)) / CADUTA : 1;
        if (eta >= 1) nati.delete(i); else vivo = true;
        const e = Math.max(0, Math.min(1, eta));
        const alto = (1 - e) * (1 - e) * cella * 1.1;
        const schiaccia = e < 1 ? 1 - Math.sin(e * Math.PI) * 0.12 : 1;
        if (eMasso(valore)) { posa(massi, ma, px, -h * 0.05, py, cella * 0.92, cella * 0.8, cella * 0.92, i * 1.7); ma += 1; continue; }
        if (eGradino(valore)) {
          if (eta < 0) continue;
          posa(gradini, gr, px, alto * 1.6, py, geo.passo * 1.0, h * 1.05, cella * 0.98); gradini.setColorAt(gr, c.copy(PIETRA).multiplyScalar(0.94 + fisso(i) * 0.1)); gr += 1;
          continue;
        }
        sotto(px, py, alto, q);
        metteBlocco(q[0], alto, q[1], cella * 0.985 / schiaccia ** 0.5, h * schiaccia, COLORI[coloreDi(valore) - 1] ?? GRIGIO);
        if (eBomba(valore)) metteBomba(q[0], alto, q[1], cella);
      }
      // Chi sta per sparire resta intero finche' l'onda non lo raggiunge, poi va in pezzi.
      morenti = morenti.filter((x) => {
        vivo = true;
        if (t >= x.quando) { rompi(x); return false; }
        const [px, py] = centro(x.i);
        const s = 1 + Math.max(0, 1 - (x.quando - t) / 0.1) * 0.08;
        metteBlocco(px, 0, py, cella * s, h * s, c.copy(COLORI[x.colore - 1] ?? GRIGIO).lerp(BIANCO, 0.35));
        return true;
      });

      // I pezzi del vassoio, dove li mette la pagina.
      st.mano.forEach((p, i) => {
        const r = geo.pezzi[i];
        if (!p || !r || st.preso?.handIndex === i) return;
        const lato = r.w / p.shape.width;
        const morto = st.pezziMorti.includes(i);
        const su = st.selezionato === i ? cella * 0.7 + Math.sin(t * 5) * cella * 0.08 : 0;
        if (su) vivo = st.animazioni;
        p.shape.cells.forEach(([rr, cc], k) => {
          sotto(r.x + (cc + 0.5) * lato, r.y + (rr + 0.5) * (r.h / p.shape.height), su, q);
          // Un pezzo che non entra perde il colore prima della luce: cosi' si legge spento.
          const colore = morto ? c.copy(COLORI[p.color - 1]).lerp(GRIGIO, 0.85).multiplyScalar(0.35) : COLORI[p.color - 1];
          metteBlocco(q[0], su, q[1], lato * 0.96, lato * ALTO, colore);
          if (p.bombe?.includes(k)) metteBomba(q[0], su, q[1], lato);
        });
      });

      // Il pezzo sotto il dito: nessun ritardo sulla posizione, solo un'inclinazione di lato.
      if (st.preso && st.mano[st.preso.handIndex]) {
        vivo = true;
        const base = host.getBoundingClientRect();
        const p = st.mano[st.preso.handIndex];
        const vel = ultimaPresa && dt ? [(st.preso.x - ultimaPresa[0]) / dt, (st.preso.y - ultimaPresa[1]) / dt] : [0, 0];
        ultimaPresa = [st.preso.x, st.preso.y];
        for (const k of [0, 1]) inclina[k] += (Math.max(-1, Math.min(1, vel[k] / 1400)) - inclina[k]) * Math.min(1, dt * 12);
        const lato = st.preso.cella;
        const passo = lato + 2;
        p.shape.cells.forEach(([rr, cc], k) => {
          const dx = cc - (p.shape.width - 1) / 2; const dz = rr - (p.shape.height - 1) / 2;
          const su = cella * 0.95 + (st.animazioni ? -(inclina[0] * dx + inclina[1] * dz) * lato * 0.16 : 0);
          sotto(st.preso.x - base.left + cc * passo + lato / 2, st.preso.y - base.top + rr * passo + lato / 2, su, q);
          metteBlocco(q[0], su, q[1], lato * 0.985 * q[2], lato * ALTO, COLORI[p.color - 1]);
          if (p.bombe?.includes(k)) metteBomba(q[0], su, q[1], lato);
        });
      } else { ultimaPresa = null; inclina = [0, 0]; }
      aggiornato(blocchi, b); aggiornato(bombe, bo); aggiornato(micce, bo); aggiornato(massi, ma); aggiornato(gradini, gr);

      let fa = 0;
      if (st.anteprima) {
        for (const i of st.anteprima.celle) {
          const [px, py] = centro(i);
          sotto(px, py, -h * 0.36, q);
          posa(fantasmi, fa, q[0], -h * 0.36, q[1], cella * 0.96, h * 0.2, cella * 0.96);
          fantasmi.setColorAt(fa, st.anteprima.valida ? c.copy(COLORI[st.anteprima.colore - 1]).lerp(BIANCO, 0.25) : ROSSO);
          fa += 1;
        }
      }
      aggiornato(fantasmi, fa);

      if (frammenti.length) {
        vivo = true;
        const g = geo.g;
        const suolo = -h / 2;
        frammenti = frammenti.filter((f) => f.y > -cella * 9 && f.s > 0.6);
        frammenti.forEach((f, i) => {
          f.vy -= cella * 46 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.w * dt;
          // Rimbalzano sul tavolo; chi va oltre il bordo cade giu', verso la citta'.
          if (f.y < suolo && f.vy < 0 && f.y > suolo - cella && f.x > g.x && f.x < g.x + g.w && f.z > g.y && f.z < g.y + g.h) {
            f.y = suolo; f.vy *= -0.36; f.vx *= 0.7; f.vz *= 0.7; f.w *= 0.6; f.s *= 0.8;
          }
          posa(schegge, i, f.x, f.y, f.z, f.s, f.s, f.s, f.r, ASSE); schegge.setColorAt(i, f.c);
        });
      }
      aggiornato(schegge, frammenti.length);
      return vivo || t < sveglio || t - polvere < 0.4;
    },
    disegna(renderer) { if (geo) renderer.render(scena, camera); },
    senzaOmbre() { sole.castShadow = false; citta.senzaOmbre(); },
  };
}
