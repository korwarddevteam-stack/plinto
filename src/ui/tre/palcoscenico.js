/**
 * Il palcoscenico: un solo motore grafico e una sola tela per tutto il gioco (PO-054).
 *
 * UNA TELA SOLA, che si sposta da una schermata all'altra. I telefoni tengono pochi contesti
 * WebGL per volta, e aprirne uno per schermata costa ogni volta la preparazione di tutti i
 * materiali: si vedrebbe come uno scatto entrando in partita.
 *
 * SI DISEGNA SOLO QUANDO SERVE. Un gioco di blocchi sta fermo quasi sempre, mentre chi gioca
 * pensa: ridisegnare sessanta volte al secondo la stessa griglia scalderebbe il telefono per
 * niente. Ogni vista dice se si sta ancora muovendo; quando nessuna si muove, il ciclo si ferma.
 *
 * SE NON STA DIETRO, CALA. Fotogrammi lenti di fila: prima meno pixel, poi niente ombre, poi
 * si torna alla grafica leggera.
 */
import { WebGLRenderer, PCFShadowMap, NeutralToneMapping } from 'three';
import { riflessi } from './materia.js';
import { creaCitta } from './citta.js';
import { creaTavolo } from './tavolo.js';

const LENTO_MS = 30;
const DI_FILA = 45;

let palco = null;

function costruisci() {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  const tela = renderer.domElement;
  tela.className = 'pl-tela';
  tela.setAttribute('aria-hidden', 'true');
  const ambiente = riflessi(renderer);
  const citta = creaCitta(ambiente);
  const p = {
    renderer, tela, citta, tavolo: creaTavolo(ambiente, citta),
    pila: [], giro: 0, prima: 0, densita: 2, lenti: 0, colto: 0, w: 0, h: 0, dpr: 0,
  };
  // Il telefono puo' riprendersi la scheda grafica quando il gioco va in secondo piano: si
  // butta tutto e chi e' montato torna alla grafica leggera fino alla prossima apertura.
  tela.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const chi = p.pila.slice();
    palco = null;
    cancelAnimationFrame(p.giro);
    tela.remove();
    chi.forEach((v) => v.opzioni.onRotto?.('perso'));
  });
  return p;
}

function misura(p, v) {
  const w = v.host.clientWidth;
  const h = v.host.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, p.densita);
  if (!w || !h) return false;
  if (w !== p.w || h !== p.h || dpr !== p.dpr || p.misurata !== v) {
    p.renderer.setPixelRatio(dpr);
    p.renderer.setSize(w, h, false);
    Object.assign(p, { w, h, dpr, misurata: v });
    v.vista.misura(w, h);
  }
  return true;
}

/** Un fotogramma lento da solo non vuol dire niente; quarantacinque di fila si'. */
function sorveglia(p, v, ms) {
  p.lenti = ms > LENTO_MS && ms < 400 ? p.lenti + 1 : Math.max(0, p.lenti - 2);
  if (p.lenti < DI_FILA) return;
  p.lenti = 0;
  if (p.densita > 1.25) { p.densita = p.densita > 1.5 ? 1.5 : 1.25; return; }
  if (p.renderer.shadowMap.enabled) { p.renderer.shadowMap.enabled = false; v.vista.senzaOmbre?.(); return; }
  v.opzioni.onRotto?.('lento');
}

function fotogramma(p, ora) {
  p.giro = 0;
  const v = p.pila[p.pila.length - 1];
  if (!v || document.hidden || !misura(p, v)) return;
  const passo = ora - p.prima;
  // Le scene che si muovono sempre (nuvole, acqua) si accontentano di trenta immagini al secondo.
  if (v.vista.calma?.() && passo < 30) { chiedi(p); return; }
  p.prima = ora;
  const dt = Math.min(0.05, passo / 1000);
  if (p.seguito && !v.vista.calma?.()) sorveglia(p, v, passo);
  const viva = v.vista.passo(dt, ora / 1000, p.renderer);
  v.vista.disegna(p.renderer);
  p.seguito = viva === true;
  // Un numero vuol dire «per ora sto fermo, richiamami fra tanti millisecondi».
  clearTimeout(p.riposo);
  if (typeof viva === 'number') p.riposo = setTimeout(() => chiedi(p), viva);
  else if (viva) chiedi(p);
}
function chiedi(p) { if (!p.giro) p.giro = requestAnimationFrame((ora) => fotogramma(p, ora)); }

document.addEventListener('visibilitychange', () => { if (palco && !document.hidden) chiedi(palco); });

/**
 * Monta una vista dentro `host`. L'ultima montata e' quella che si vede: chiudendola torna
 * quella di sotto (React monta la schermata nuova prima di togliere la vecchia).
 * @param {HTMLElement} host
 * @param {'citta'|'tavolo'} quale
 * @param {{onRotto?:(perche:'perso'|'lento')=>void}} opzioni
 */
export function apri(host, quale, opzioni = {}) {
  palco ??= costruisci();
  const p = palco;
  const v = { host, vista: p[quale], opzioni, stato: null };
  p.pila.push(v);
  const davanti = () => p.pila[p.pila.length - 1] === v;
  const mostra = (altra) => {
    altra.host.prepend(p.tela);
    altra.vista.entra?.(altra.host);
    if (altra.stato) altra.vista.stato(altra.stato);
    p.misurata = null;
    p.seguito = false;
    chiedi(p);
  };
  mostra(v);
  const osserva = new ResizeObserver(() => { if (davanti()) chiedi(p); });
  osserva.observe(host);
  return {
    stato(s) { v.stato = s; if (davanti()) { v.vista.stato(s); chiedi(p); } },
    sveglia() { if (davanti()) chiedi(p); },
    vista: v.vista,
    chiudi() {
      osserva.disconnect();
      const ultima = davanti();
      p.pila = p.pila.filter((x) => x !== v);
      if (!ultima) return;
      const sotto = p.pila[p.pila.length - 1];
      if (sotto) mostra(sotto); else p.tela.remove();
    },
    /** Per le prove: disegna subito, senza aspettare lo schermo. */
    adesso(secondi = 0) {
      if (!davanti() || !misura(p, v)) return;
      for (let s = 0; s <= secondi; s += 0.05) v.vista.passo(0.05, performance.now() / 1000 + s, p.renderer);
      v.vista.disegna(p.renderer);
    },
  };
}
