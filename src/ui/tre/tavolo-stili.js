/**
 * La griglia nei tre stili di prova (PO-054, src/ui/tre/stili.js). Stessa regola di
 * tavolo.js: qui si disegna soltanto, sotto le caselle e i pezzi veri della pagina.
 *
 *  - cantiere: pieno giorno, giocattoli lucidi, un simbolo in rilievo per ogni colore;
 *  - plinti: ogni blocco e' un personaggio, guarda il dito e salta via quando si elimina;
 *  - gemme: vetro sfaccettato che si accende da dentro, nella notte.
 *
 * In alto, al centro, c'e' Plinto: segue il dito, esulta, si preoccupa quando le mosse finiscono.
 */
import {
  Scene, Camera, HemisphereLight, DirectionalLight, Group, Mesh, InstancedMesh, SphereGeometry, CylinderGeometry,
  DodecahedronGeometry, PlaneGeometry, TorusGeometry, ExtrudeGeometry, Shape, MeshPhysicalMaterial, MeshStandardMaterial,
  MeshBasicMaterial, ShaderMaterial, BufferGeometry, Float32BufferAttribute, DataTexture, Color, Vector3, AdditiveBlending, NormalBlending, LinearFilter, WebGLRenderTarget, HalfFloatType,
} from 'three';
import { coloreDi, eBomba, eMasso, eGradino } from '../../core/grid.js';
import { ritardoOnda } from '../../feel/onda.js';
import { cubo, lastra, cornice, fisso, opaco, posa, aggiornato } from './materia.js';

const ALTO = 0.7;
const TANTI = 260;
const SCHEGGE = 620;
const CADUTA = 0.28;
const BIANCO = new Color('#fff');
const ROSSO = new Color('#ff2d46');
const ASSE = new Vector3(0.5, 0.7, 0.5).normalize();
const DESTRA = new Vector3(1, 0, 0);

const STILE = {
  cantiere: {
    tinte: ['#ff7414', '#22b544', '#8b35f5', '#ffc107', '#e8202f', '#1668f5'],
    chiaro: '#c3d4f7', scuro: '#a9c0ee', fondo: '#7f9de0', bordo: '#f59a1b', testata: '#1c55b8', nicchia: '#8fe0ff', posto: '#fff3d6', carro: '#b9733a',
    cielo: 1.25, sole: 2.3, ambiente: 0.5, foto: 1, oro: true, elmetto: '#ff7414',
  },
  plinti: {
    tinte: ['#ff8a3c', '#25c9a0', '#9a6bff', '#ffc933', '#ff5f86', '#3fa4ff'],
    chiaro: '#ffffff', scuro: '#ffeede', fondo: '#ffd9bd', bordo: '#ffffff', testata: '#ff5a7a', nicchia: '#ffe9a8', posto: '#ffffff', carro: '#ffffff',
    cielo: 1.9, sole: 2.1, ambiente: 0.4, oro: true, elmetto: '#3fa4ff',
    sfondo: ['#ffb35c', '#ff7d9c', '#ffd9a0'],
  },
  gemme: {
    tinte: ['#ff6a1f', '#12e8a8', '#a352ff', '#ffcb1f', '#ff2f6b', '#2f8dff'],
    chiaro: '#20265c', scuro: '#161a47', fondo: '#0c0f30', bordo: '#7f8cff', testata: '#1a1450', nicchia: '#4a35c0', posto: '#1b1f52', carro: '#1b1f52',
    cielo: 0.7, sole: 1.6, ambiente: 1.1, elmetto: '#a352ff',
    sfondo: ['#05061c', '#3a1580', '#0a6a8c'],
  },
};

/* --------------------------------------------------------------- le forme --- */
/** Un simbolo per colore: si distinguono anche senza vedere i colori. */
function simboli() {
  const giro = (n, r) => { const s = new Shape(); for (let i = 0; i < n; i += 1) { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; const [x, y] = [Math.cos(a) * r(i), -Math.sin(a) * r(i)]; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return s; };
  const casa = new Shape(); casa.moveTo(-0.27, 0.02); casa.lineTo(0, 0.28); casa.lineTo(0.27, 0.02); casa.lineTo(0.18, 0.02); casa.lineTo(0.18, -0.24); casa.lineTo(-0.18, -0.24); casa.lineTo(-0.18, 0.02);
  const foglia = new Shape(); foglia.moveTo(-0.22, -0.24); foglia.quadraticCurveTo(-0.32, 0.24, 0.26, 0.26); foglia.quadraticCurveTo(0.28, -0.3, -0.22, -0.24);
  const arco = new Shape(); arco.moveTo(-0.27, -0.24); arco.lineTo(-0.27, 0.02); arco.absarc(0, 0.02, 0.27, Math.PI, 0, true); arco.lineTo(0.27, -0.24); arco.lineTo(0.12, -0.24); arco.lineTo(0.12, 0.02); arco.absarc(0, 0.02, 0.12, 0, Math.PI, false); arco.lineTo(-0.12, -0.24);
  const stella = giro(10, (i) => (i % 2 ? 0.135 : 0.3));
  const cuore = new Shape(); cuore.moveTo(0, -0.26); cuore.bezierCurveTo(-0.42, 0.02, -0.28, 0.32, 0, 0.13); cuore.bezierCurveTo(0.28, 0.32, 0.42, 0.02, 0, -0.26);
  const goccia = new Shape(); goccia.moveTo(0, 0.3); goccia.quadraticCurveTo(0.24, 0.02, 0.2, -0.08); goccia.absarc(0, -0.08, 0.2, 0, Math.PI, true); goccia.quadraticCurveTo(-0.24, 0.02, 0, 0.3);
  return [casa, foglia, arco, stella, cuore, goccia].map((s) => {
    const g = new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 });
    g.rotateX(-Math.PI / 2);
    return g;
  });
}
/** Una pietra tagliata: tavola in alto, faccette fino alla cintura. Un taglio per colore. */
function pietra(n, giro, tavola, quadra) {
  // `quadra` porta il contorno dal cerchio verso il quadrato, per riempire la casella.
  const orlo = (a, r) => { const [x, z] = [Math.cos(a), Math.sin(a)]; const k = r * (1 + quadra * (1 / Math.max(Math.abs(x), Math.abs(z)) - 1)); return [x * k, z * k]; };
  const passo = (Math.PI * 2) / n; const v = [];
  const p = (a, r, y) => { const [x, z] = orlo(a, r); return [x, y, z]; };
  const tri = (...t) => t.forEach((q) => v.push(...q));
  for (let i = 0; i < n; i += 1) {
    const a = giro + i * passo; const m = a + passo / 2; const b = a + passo;
    const [T, T2, M] = [p(a, tavola, 0.5), p(b, tavola, 0.5), p(m, (tavola + 0.5) / 2 + 0.03, 0.28)];
    const [G, G2, N] = [p(a, 0.5, 0.02), p(b, 0.5, 0.02), p(m, 0.5, 0.02)];
    tri([0, 0.5, 0], T2, T); tri(T, T2, M); tri(T, M, G); tri(M, T2, G2); tri(M, N, G); tri(M, G2, N);
    tri(G, N, [0, -0.5, 0]); tri(N, G2, [0, -0.5, 0]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return g;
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
const luce = (mappa, extra = {}) => new MeshBasicMaterial({ map: mappa, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, ...extra });

/** Il vetro: chiaro sui bordi e acceso in mezzo, come se la luce venisse da dentro. */
function vetro() {
  const m = new MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.9, flatShading: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Ogni faccetta prende la luce da una parte sua: chiare in alto a sinistra, profonde in basso.
      float lume = dot(normal, normalize(vec3(-0.55, 0.65, 0.5)));
      vec3 tinta = diffuseColor.rgb;
      totalEmissiveRadiance += tinta * (0.12 + 0.95 * smoothstep(0.05, 0.95, lume)) + (tinta * 0.4 + 0.6) * pow(max(lume, 0.0), 9.0) * 0.55;
      diffuseColor.rgb *= 0.35;`);
  };
  return m;
}
function cielo3() {
  return new ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, t: { value: 0 }, r: { value: 1 }, notte: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy * 2.0, 1.0, 1.0); }',
    fragmentShader: `varying vec2 u; uniform vec3 a, b, c; uniform float t, r, notte;
      float caso(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
      void main(){
        vec2 p = vec2(u.x, u.y / r);
        float o = sin(p.x * 3.2 + t * 0.21 + sin(p.y * 2.7 - t * 0.17) * 1.4) * 0.5 + 0.5;
        float q = sin(p.y * 4.1 - t * 0.13 + sin(p.x * 3.9 + t * 0.19) * 1.2) * 0.5 + 0.5;
        vec3 giorno = mix(mix(a, b, u.y), c, smoothstep(0.35, 1.0, o * q) * 0.7);
        vec2 g = p * 5.0; g.x += t * 0.05; g.y -= t * 0.09; vec2 k = floor(g);
        float d = length(fract(g) - 0.5 - (vec2(caso(k), caso(k + 7.0)) - 0.5) * 0.4);
        giorno += vec3(0.10) * smoothstep(0.02, 0.0, d - 0.12 - caso(k + 3.0) * 0.16);
        vec3 buio = a + b * pow(o, 3.0) * 0.75 * smoothstep(1.2, 0.2, abs(u.y - 0.7) * 2.0) + c * pow(q, 4.0) * 0.55;
        vec2 s = p * 46.0; vec2 ks = floor(s); float l = step(0.955, caso(ks)) * smoothstep(0.28, 0.0, length(fract(s) - 0.5));
        buio += l * (0.55 + 0.45 * sin(t * 1.7 + caso(ks + 2.0) * 40.0));
        gl_FragColor = vec4(mix(giorno, buio, notte), 1.0);
      }`,
  });
}

export function creaTavoloStile(ambiente, citta) {
  const scena = new Scene();
  scena.environment = ambiente;
  const camera = new Camera();
  const cielo = new HemisphereLight('#fff', '#9a9ab8', 1.4);
  const sole = new DirectionalLight('#fff', 2.4);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  sole.shadow.bias = -0.0008;
  scena.add(cielo, sole, sole.target);
  const fondale = new Mesh(new PlaneGeometry(1, 1), cielo3());
  fondale.frustumCulled = false; fondale.renderOrder = -10;
  scena.add(fondale);

  const nebbia = macchia(2.2); const punta = macchia(5);
  const forme = {
    cantiere: cubo(0.12, 4), plinti: lastra(1, 1, 1, 0.34, 0.26, 6, 5), gemme: lastra(1, 1, 1, 0.12, 0.23, 1, 1),
  };
  const materie = {
    cantiere: new MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.6 }),
    plinti: new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.45 }),
    gemme: vetro(),
  };
  const nuovo = (g, m, n, ombra = true) => {
    const x = new InstancedMesh(g, m, n);
    for (let i = 0; i < n; i += 1) x.setColorAt(i, BIANCO);
    x.castShadow = x.receiveShadow = ombra; x.frustumCulled = false; x.count = 0;
    scena.add(x);
    return x;
  };
  const blocchi = nuovo(forme.cantiere, materie.cantiere, TANTI);
  const segni = simboli().map((g) => nuovo(g, new MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, envMapIntensity: 0.6 }), TANTI));
  const pietre = [pietra(8, 0, 0.27, 0.75), pietra(6, 0, 0.26, 0.45), pietra(8, Math.PI / 8, 0.31, 1), pietra(12, 0, 0.3, 0.1), pietra(5, -Math.PI / 2, 0.24, 0.35), pietra(4, 0, 0.25, 0.42)].map((g) => nuovo(g, materie.gemme, TANTI));
  const bianchi = nuovo(new SphereGeometry(0.5, 16, 12), new MeshPhysicalMaterial({ color: '#fff', roughness: 0.2, clearcoat: 1 }), TANTI * 2, false);
  const neri = nuovo(new SphereGeometry(0.5, 14, 10), new MeshPhysicalMaterial({ color: '#221a2e', roughness: 0.1, clearcoat: 1 }), TANTI * 2, false);
  const bocche = nuovo(new TorusGeometry(0.5, 0.13, 6, 14, Math.PI).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#3a1f33', roughness: 0.4 }), TANTI, false);
  const caselle = nuovo(cubo(0.07, 2), opaco('#fff', { roughness: 0.5, envMapIntensity: 0.3 }), 81);
  caselle.castShadow = false;
  const fantasmi = nuovo(forme.cantiere, new MeshBasicMaterial({ transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), 25, false);
  const gradini = nuovo(cubo(0.06, 2), opaco('#fff', { roughness: 0.7 }), 81);
  const massi = nuovo(new DodecahedronGeometry(0.57, 0), opaco('#fff', { flatShading: true, roughness: 0.85 }), 81);
  const bombe = nuovo(new SphereGeometry(0.25, 18, 14), new MeshPhysicalMaterial({ color: '#1b1d2a', roughness: 0.12, clearcoat: 1 }), 60);
  const micce = nuovo(new CylinderGeometry(0.05, 0.05, 0.22, 8), new MeshStandardMaterial({ color: '#ffd23d', emissive: '#ffb21f', emissiveIntensity: 2.5 }), 60);
  const schegge = nuovo(cubo(0.12, 1), new MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, envMapIntensity: 0.6 }), SCHEGGE);
  const aloni = nuovo(piatto(), luce(nebbia, { opacity: 0.55 }), TANTI, false);
  const scintille = nuovo(piatto(), luce(punta, { depthTest: false }), 320, false);
  const fasci = nuovo(piatto(), luce(nebbia, { depthTest: false }), 40, false);
  aloni.renderOrder = 1; fasci.renderOrder = 5; scintille.renderOrder = 6;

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

  let radice = null; let W = 1; let H = 1; let D = 1; let occhioZ = 0;
  let st = null; let S = STILE.cantiere; let stile = ''; let host = null; let geo = null; let firmaGeo = ''; let foto = null; let firmaFoto = '';
  let griglia = null; let mossa = 0; let partita = null; let nati = new Map(); let morenti = []; let frammenti = []; let saltano = []; let strisce = []; let volano = [];
  let inclina = [0, 0]; let ultimaPresa = null; let gioia = 0; let ora = 0; let ditoX = 0; let ditoZ = 0; let sguardo = [0, 0];
  let colori = [];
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
      testata: r(radice.querySelector('.pl-testata')), plinto: r(radice.querySelector('.pl-testata__plinto')), meta: r(radice.querySelector('.pl-testata__carta')),
    };
    return true;
  }
  const centro = (i) => [geo.x0 + (i % 9) * geo.passo, geo.y0 + Math.floor(i / 9) * geo.passo];

  function veste() {
    const nome = STILE[st.stile] ? st.stile : 'cantiere';
    if (nome === stile) return;
    stile = nome; S = STILE[nome]; firmaGeo = ''; firmaFoto = '';
    colori = S.tinte.map((x) => new Color(x));
    blocchi.geometry = forme[nome]; blocchi.material = materie[nome]; fantasmi.geometry = forme[nome];
    blocchi.castShadow = true;
    pl.elmo.color.set(S.elmetto);
    cielo.intensity = S.cielo; sole.intensity = S.sole; scena.environmentIntensity = S.ambiente;
    fondale.visible = Boolean(S.sfondo);
    if (S.sfondo) { const u = fondale.material.uniforms; ['a', 'b', 'c'].forEach((k, i) => u[k].value.set(S.sfondo[i]).convertLinearToSRGB()); u.notte.value = nome === 'gemme' ? 1 : 0; }
    // Sommare luce su un fondo chiaro da' bianco su bianco: di giorno le scie sono d'oro pieno.
    for (const m of [fasci, scintille]) { m.material.blending = S.oro ? NormalBlending : AdditiveBlending; m.material.needsUpdate = true; }
    frammenti = []; saltano = []; strisce = []; volano = [];
  }

  function arreda() {
    const arr = (p) => (p ? `${p.x.toFixed(0)},${p.y.toFixed(0)},${p.w.toFixed(0)},${p.h.toFixed(0)}` : '-');
    const firma = `${stile}|${arr(geo.g)}|${geo.posti.map(arr)}|${arr(geo.testata)}|${arr(geo.plinto)}|${arr(geo.coda)}`;
    if (firma === firmaGeo) return;
    firmaGeo = firma;
    mobili.children.forEach((m) => m.geometry.dispose());
    mobili.clear();
    const { g, cella } = geo;
    const piano = -cella * ALTO / 2;
    mat.fondo.color.set(S.fondo); mat.bordo.color.set(S.bordo); mat.posto.color.set(S.posto); mat.testata.color.set(S.testata); mat.nicchia.color.set(S.nicchia); mat.carro.color.set(S.carro);
    mat.bordo.emissive.set(stile === 'gemme' ? '#5b6bff' : '#000'); mat.bordo.emissiveIntensity = 1.2;
    mat.nicchia.emissive.set(S.nicchia); mat.nicchia.emissiveIntensity = 0.35;
    const metti = (forma, m0, px, py, y) => {
      const m = new Mesh(forma, m0); sotto(px, py, y);
      m.position.set(q[0], y, q[1]); m.receiveShadow = m.castShadow = true; mobili.add(m); return m;
    };
    const [gx, gy] = [g.x + g.w / 2, g.y + g.h / 2];
    const k = (D - piano) / D;
    const tondo = cella * (stile === 'plinti' ? 0.75 : 0.45);
    metti(lastra((g.w - 3) * k, (g.h - 3) * k, cella * 0.5, tondo, cella * 0.05, 3, 10), mat.fondo, gx, gy, piano - cella * 0.32);
    metti(cornice(g.w, g.h, cella * 0.55, tondo, 5.5), mat.bordo, gx, gy, -cella * 0.28);
    for (let i = 0; i < 81; i += 1) {
      const [px, py] = centro(i);
      const chiara = (Math.floor(i / 27) + Math.floor((i % 9) / 3)) % 2 === 0;
      sotto(px, py, piano);
      const s = cella * (stile === 'plinti' ? 0.94 : 1) * k;
      posa(caselle, i, q[0], piano - cella * 0.06, q[1], s, cella * 0.12, s);
      caselle.setColorAt(i, c.set(chiara ? S.chiaro : S.scuro));
    }
    aggiornato(caselle, 81);
    const h = cella * 0.4;
    for (const p of geo.posti) {
      if (stile === 'gemme') { metti(cornice(p.w, p.h, h * 0.5, 20, 2), mat.bordo, p.x + p.w / 2, p.y + p.h / 2, -h * 1.5); continue; }
      const w = p.w;
      const pezzo = metti(lastra(w, p.h, h, stile === 'plinti' ? p.h * 0.36 : 16, h * 0.3, 4, 12), mat.posto, p.x + p.w / 2, p.y + p.h / 2, -h * 1.5);
      if (stile === 'cantiere') { pezzo.position.y -= 1; metti(cornice(p.w, p.h, h * 1.1, 16, 4), mat.bordo, p.x + p.w / 2, p.y + p.h / 2, -h * 1.5); }
    }
    if (geo.coda) {
      const p = geo.coda;
      // I prossimi tre arrivano su un carretto: si vede che stanno venendo, non che sono un'etichetta.
      if (stile !== 'gemme') {
        const largo = p.w + 26; const alto = p.h + 10;
        metti(lastra(largo, alto, h * 0.7, stile === 'plinti' ? alto / 2 : 9, h * 0.16, 3, 8), mat.carro, p.x + p.w / 2, p.y + p.h / 2, -h * 1.4);
        if (stile === 'cantiere') for (const s of [-1, 1]) for (const v of [-1, 1]) {
          const ruota = metti(new CylinderGeometry(9, 9, 9, 20), mat.ruota, p.x + p.w / 2 + s * largo * 0.36, p.y + p.h / 2 + v * alto * 0.5, -h * 1.9); ruota.rotation.x = Math.PI / 2;
        }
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
    if (S.sfondo) { scena.background = null; return; }
    const firma = `${st.opera}|${JSON.stringify(st.avanzamento)}|${W}x${H}|${stile}`;
    if (firma === firmaFoto) return;
    firmaFoto = firma;
    const l = Math.round(Math.min(W * 2, 1600)); const h = Math.round(l * H / W);
    foto?.dispose();
    foto = new WebGLRenderTarget(l, h, { type: HalfFloatType, samples: 4 });
    citta.fotografa(renderer, foto, { opera: st.opera, avanzamento: st.avanzamento, stile, sguardo: 'opera', centro: W > H ? 0 : -0.25, distanza: 1.05 }, W, H);
    scena.background = foto.texture;
    scena.backgroundIntensity = S.foto;
  }

  function mossaNuova(s, t) {
    const m = s.lastMove;
    if (s.partita !== partita) { partita = s.partita; mossa = m?.moveNumber ?? 0; griglia = s.grid; nati = new Map(); morenti = []; return; }
    if (griglia === s.grid) return;
    const prima = griglia;
    griglia = s.grid;
    if (!m || m.moveNumber <= mossa || !s.animazioni) { mossa = m?.moveNumber ?? 0; nati = new Map(); morenti = []; return; }
    mossa = m.moveNumber;
    const posate = new Set(m.placedCells);
    m.placedCells.forEach((i, k) => nati.set(i, t + k * 0.025));
    (m.righePosate ?? []).forEach((r) => { for (let k = 0; k < 9; k += 1) nati.set(r * 9 + k, t + 0.12 + k * 0.03); });
    const uniti = Math.max(0, m.groups.length - 1);
    morenti = m.clearedCells.map((i) => ({
      i, colore: posate.has(i) ? m.color : (coloreDi(prima[i]) || m.color), quando: t + 0.12 + ritardoOnda(i, m.placedCells) / 1000,
      forza: m.celleEsplose?.includes(i) ? 1.7 : 1 + Math.min(3, uniti) * 0.22,
    }));
    if (m.groups.length) {
      gioia = t + 1.2 + uniti * 0.3;
      // Una scia di luce lungo ogni riga e colonna chiusa, un lampo nel quadrante.
      m.groups.forEach((g, n) => {
        const righe = new Set(g.cells.map((i) => Math.floor(i / 9))); const col = new Set(g.cells.map((i) => i % 9));
        const lista = [...g.cells];
        const [a, z] = [Math.min(...lista), Math.max(...lista)];
        strisce.push({ a, z, tipo: righe.size === 1 ? 'riga' : col.size === 1 ? 'colonna' : 'quadro', t0: t + 0.06 + n * 0.07, c: colori[m.color - 1] });
      });
      for (let k = 0; k < Math.min(14, m.clearedCells.length); k += 1) volano.push({ i: m.clearedCells[k * Math.floor(m.clearedCells.length / Math.min(14, m.clearedCells.length))], t0: t + 0.3 + k * 0.045 });
    }
  }

  function rompi(x) {
    const [px, py] = centro(x.i); const { cella } = geo;
    const colore = colori[x.colore - 1] ?? BIANCO;
    if (stile === 'plinti') {
      saltano.push({ x: px, z: py, y: 0, vx: (fisso(x.i + mossa) - 0.5) * cella * 9, vz: -cella * (1 + fisso(x.i * 3 + mossa) * 4), vy: cella * (17 + fisso(x.i * 7) * 7) * Math.sqrt(x.forza), k: x.colore - 1, r: 0, w: (fisso(x.i + 3) - 0.5) * 9 });
    }
    const n = stile === 'plinti' ? 3 : 7;
    for (let k = 0; k < n && frammenti.length < SCHEGGE; k += 1) {
      const a = fisso(x.i * 31 + k + mossa) * 6.283; const f = cella * (2.5 + fisso(x.i + k * 17 + mossa) * 6) * x.forza;
      frammenti.push({
        x: px + ((k % 3) - 1) * cella * 0.28, z: py + (Math.floor(k / 3) - 1) * cella * 0.28, y: 0, vx: Math.cos(a) * f, vz: Math.sin(a) * f, vy: cella * (9 + fisso(k + x.i * 7) * 10) * x.forza,
        s: cella * (stile === 'plinti' ? 0.13 : 0.2 + fisso(k * 3 + x.i) * 0.17), r: a, w: (fisso(k + 5) - 0.5) * 18, c: k % 3 === 2 ? BIANCO : colore,
      });
    }
  }

  return {
    entra(h) { host = h; radice = h.parentElement; firmaGeo = ''; partita = null; frammenti = []; saltano = []; strisce = []; volano = []; },
    misura(l, h) {
      W = l; H = h; firmaGeo = '';
      const coricato = W > H;
      D = Math.max(W, H) * (coricato ? 1.05 : 1.5); occhioZ = H * (coricato ? 1.35 : 1.08);
      const n = D * 0.2; const f = D * 4; const k = n / D;
      camera.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, occhioZ * k, (occhioZ - H) * k, n, f);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.position.set(W / 2, D, occhioZ); camera.rotation.set(-Math.PI / 2, 0, 0);
      fondale.material.uniforms.r.value = W / H;
    },
    stato(s) { st = s; veste(); mossaNuova(s, performance.now() / 1000); },
    /** Questi stili respirano anche da fermi, ma a trenta immagini al secondo. */
    calma: () => !st?.preso && !morenti.length && !frammenti.length && !saltano.length && !strisce.length && !volano.length && !nati.size,
    passo(dt, t, renderer) {
      if (!st || !geometria()) return true;
      ora = t; arreda(); sfondo(renderer);
      fondale.material.uniforms.t.value = st.animazioni ? t : 0;
      const { cella } = geo; const h = cella * ALTO;
      let b = 0; let bo = 0; let gr = 0; let ma = 0; let oc = 0; let bc = 0; let al = 0; const se = [0, 0, 0, 0, 0, 0]; const pi = [0, 0, 0, 0, 0, 0];

      // Dove guardano tutti: il dito, se c'e'; altrimenti in giro, piano.
      const base = host.getBoundingClientRect();
      if (st.preso) { ditoX = st.preso.x - base.left + st.preso.cella; ditoZ = st.preso.y - base.top + st.preso.cella; } else { ditoX = W / 2 + Math.sin(t * 0.5) * W * 0.5; ditoZ = H * 0.6 + Math.cos(t * 0.37) * H * 0.25; }
      const festa = t < gioia;

      const metteBomba = (x, y, z, s) => { posa(bombe, bo, x, y + s * 0.4, z, s, s, s); posa(micce, bo, x + s * 0.13, y + s * 0.68, z - s * 0.05, s, s, s); bo += 1; };
      const metteBlocco = (x, y, z, s, sy, k, o = {}) => {
        if (b >= TANTI || pi[k] >= TANTI) return;
        c.copy(colori[k] ?? BIANCO);
        if (o.morto) c.lerp(c2.set('#8f94a5'), 0.82).multiplyScalar(stile === 'gemme' ? 0.3 : 0.75);
        if (o.acceso) c.lerp(BIANCO, o.acceso);
        if (stile === 'gemme' && k >= 0) { posa(pietre[k], pi[k], x, y, z, s * 0.99, sy * 1.05, s * 0.99, o.giro ?? 0); pietre[k].setColorAt(pi[k], c); pi[k] += 1; } else { posa(blocchi, b, x, y, z, s, sy, s, o.giro ?? 0); blocchi.setColorAt(b, c); b += 1; }
        const cima = y + sy / 2;
        if (stile === 'gemme' && !o.morto) { posa(aloni, al, x, y - sy * 0.45, z, s * 2.3, 1, s * 2.3); aloni.setColorAt(al, c2.copy(colori[k] ?? BIANCO).multiplyScalar(0.55 + 0.15 * Math.sin(t * 1.6 + x * 0.05 + z * 0.04))); al += 1; }
        if (o.bomba) { metteBomba(x, y, z, s); return; }
        if (stile === 'cantiere' && k >= 0) { posa(segni[k], se[k], x, cima - s * 0.012, z, s, s, s); segni[k].setColorAt(se[k], c.lerp(BIANCO, 0.42)); se[k] += 1; }
        if (stile === 'plinti') {
          const dx = ditoX - x; const dz = ditoZ - z; const d = Math.hypot(dx, dz) || 1; const f = Math.min(1, d / (s * 2)) * 0.05 * s;
          const n = Math.floor(x * 0.13 + z * 0.29); const batte = (t * 0.33 + fisso(n)) % 1 > 0.965 || o.morto;
          const largo = o.felice || festa ? 1.18 : 1;
          for (const lato of [-1, 1]) {
            const ex = x + lato * s * 0.19; const ez = z - s * 0.1;
            posa(bianchi, oc, ex, cima - s * 0.03, ez, s * 0.29 * largo, s * 0.16, s * (batte ? 0.05 : 0.34 * largo));
            posa(neri, oc, ex + (dx / d) * f, cima + s * 0.03, ez + (dz / d) * f, s * 0.15, s * 0.12, s * (batte ? 0.04 : 0.19)); oc += 1;
          }
          posa(bocche, bc, x, cima + s * 0.005, z + s * (o.felice || festa ? 0.13 : 0.16), s * (o.felice || festa ? 0.26 : 0.15), s * 0.12, s * (o.morto ? -0.12 : o.felice || festa ? 0.32 : 0.14)); bc += 1;
        }
      };

      const prossimi = st.anteprima?.incandidate;
      for (let i = 0; i < 81; i += 1) {
        const valore = griglia[i];
        if (!valore) continue;
        const [px, py] = centro(i);
        const eta = nati.has(i) ? (t - nati.get(i)) / CADUTA : 1;
        if (eta >= 1) nati.delete(i);
        const e = Math.max(0, Math.min(1, eta));
        // Prima cade, poi si schiaccia e torna su: il peso si sente in quel rimbalzo.
        const alto = Math.max(0, 1 - e * 2.2) ** 2 * cella * 1.1;
        const molla = e < 1 ? 1 - Math.sin(Math.max(0, e - 0.4) / 0.6 * Math.PI * 2) * 0.24 * (1 - e) : 1;
        if (eMasso(valore)) {
          posa(massi, ma, px, -h * 0.05, py, cella * 0.92, cella * 0.8, cella * 0.92, i * 1.7);
          massi.setColorAt(ma, c.set(stile === 'gemme' ? '#4a4f78' : stile === 'plinti' ? '#a99fb8' : '#8b93a3')); ma += 1; continue;
        }
        if (eGradino(valore)) {
          if (eta < 0) continue;
          posa(gradini, gr, px, alto * 1.6, py, geo.passo, h * 1.05, cella * 0.98); gradini.setColorAt(gr, c.set('#e9d3a6').multiplyScalar(0.94 + fisso(i) * 0.1)); gr += 1; continue;
        }
        const trema = prossimi?.has(i);
        sotto(px, py, alto + (trema ? cella * (0.1 + 0.05 * Math.sin(t * 14 + i)) : 0));
        metteBlocco(q[0], alto + (trema ? cella * 0.1 : 0), q[1], cella / molla ** 0.5, h * molla, coloreDi(valore) - 1, { bomba: eBomba(valore), felice: trema, acceso: trema ? 0.18 + 0.12 * Math.sin(t * 10) : 0 });
      }
      morenti = morenti.filter((x) => {
        if (t >= x.quando) { rompi(x); return false; }
        const [px, py] = centro(x.i); const s = 1 + Math.max(0, 1 - (x.quando - t) / 0.12) * 0.14;
        metteBlocco(px, 0, py, cella * s, h * s, x.colore - 1, { acceso: 0.45, felice: true });
        return true;
      });
      saltano = saltano.filter((f) => {
        f.vy -= cella * 40 * dt; f.vz += cella * 26 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.w * dt;
        if (f.y < -cella * 14) return false;
        metteBlocco(f.x, f.y, f.z, cella, cella * 0.85, f.k, { felice: true });
        return true;
      });

      const pezzo = (p, r, i, o) => {
        const lato = r.w / p.shape.width;
        p.shape.cells.forEach(([rr, cc], k) => {
          const su = o.su + (o.onda ? Math.sin(t * 2.2 + i * 1.3) * lato * 0.12 : 0);
          sotto(r.x + (cc + 0.5) * lato, r.y + (rr + 0.5) * (r.h / p.shape.height), su);
          metteBlocco(q[0], su, q[1], lato * 0.98, lato * ALTO, p.color - 1, { morto: o.morto, bomba: p.bombe?.includes(k) });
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
          metteBlocco(q[0], su, q[1], lato * q[2], lato * ALTO, p.color - 1, { bomba: p.bombe?.includes(k), felice: Boolean(prossimi) });
        });
      } else { ultimaPresa = null; inclina = [0, 0]; }
      aggiornato(blocchi, b); aggiornato(bombe, bo); aggiornato(micce, bo); aggiornato(massi, ma); aggiornato(gradini, gr);
      segni.forEach((m, k) => aggiornato(m, se[k])); pietre.forEach((m, k) => aggiornato(m, pi[k])); aggiornato(bianchi, oc); aggiornato(neri, oc); aggiornato(bocche, bc); aggiornato(aloni, al);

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
        for (const [k, cc] of [[1, S.oro ? c.set('#ffb000') : c.copy(f.c).lerp(c2.set('#ffb52e'), 0.55)], [0.42, c2.set('#fff6d8')]]) {
          posa(fasci, fs, mx, cella * 1.2, my, f.tipo === 'colonna' ? w * k : w, 1, f.tipo === 'riga' ? d * k : f.tipo === 'quadro' ? d * k : d); fasci.setColorAt(fs, S.oro ? cc : cc.multiplyScalar(via * 1.5)); fs += 1;
        }
        for (let k = 0; k < 10 && sc < 300; k += 1) {
          const v = fisso(k * 7 + f.a) - 0.5; const z = (fisso(k + f.z) - 0.5) * cella * 3 * u;
          const s = cella * 0.8 * via * (0.4 + fisso(k * 3)); posa(scintille, sc, mx + (f.tipo === 'colonna' ? z : v * L), cella * 1.5, my + (f.tipo === 'colonna' ? v * L : z), s, 1, s); scintille.setColorAt(sc, c.set(S.oro ? '#ffc21a' : '#ffe9a0').multiplyScalar(S.oro ? 1 : 1.6)); sc += 1;
        }
        return true;
      });
      const arrivo = geo.meta ?? { x: W * 0.2, y: 60, w: 0, h: 0 };
      volano = volano.filter((f) => {
        const u = (t - f.t0) / 0.75;
        if (u >= 1) return false;
        if (u < 0) return true;
        const [px, py] = centro(f.i); const e = u * u * (3 - 2 * u); const ex = arrivo.x + arrivo.w / 2; const ey = arrivo.y + arrivo.h * 0.6;
        for (let k = 0; k < 4 && sc < 318; k += 1) {
          const v = Math.max(0, e - k * 0.035); const curva = Math.sin(v * Math.PI) * W * 0.16; const s = cella * (0.75 - k * 0.14);
          posa(scintille, sc, px + (ex - px) * v + curva, cella * 2, py + (ey - py) * v, s, 1, s); scintille.setColorAt(sc, c.set(S.oro ? '#ffb400' : '#ffd84a').multiplyScalar(S.oro ? 1 : 1.7 - k * 0.35)); sc += 1;
        }
        return true;
      });
      fasci.material.opacity = S.oro && strisce.length ? Math.min(1, 1.3 * (1 - Math.max(0, (t - strisce[strisce.length - 1].t0 - 0.2) / 0.3))) : 1;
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
        testa.rotation.set(sguardo[1] * 0.28, sguardo[0] * 0.5, (paura ? Math.sin(t * 34) * 0.025 : Math.sin(t * 1.3) * 0.04) + (festa ? Math.sin(t * 12) * 0.12 : 0));
        testa.scale.set(1 + Math.sin(t * 2.4) * 0.012 - salto * 0.05, 1 - Math.sin(t * 2.4) * 0.015 + salto * 0.07, 1);
        const batte = (t * 0.28) % 1 > 0.965;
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
      return true;
    },
    disegna(renderer) { if (geo) renderer.render(scena, camera); },
    senzaOmbre() { sole.castShadow = false; citta.senzaOmbre(); },
  };
}
