/**
 * Le novita' delle opere (PO-058): una regola in piu' per ogni opera, applicata DOPO la mossa di
 * sempre. PROTOTIPO: nessun livello pubblicato la usa, e senza `quadro.novita` il motore non
 * passa mai di qui.
 *
 * Funzioni pure: (novita', che cosa e' successo) -> novita' dopo, griglia dopo, e il FILM, cioe' i
 * passi in ordine, perche' un crollo si capisce solo vedendolo un passo alla volta. Niente
 * `rngState`: il caso della sabbia e' una funzione fissa del numero della mossa.
 *
 *   carro       Ponte. Blocchi che si toccano da una rampa all'altra: passa il carro e la strada sparisce.
 *   crollo      Torre. Dopo ogni eliminazione i blocchi cadono in fondo, e cadendo ne chiudono altri.
 *   spettatori  Arena. Su certi blocchi c'e' uno spettatore: eliminandoli si siede, se c'e' un gradino.
 *   fiume       Ponte. L'acqua sale di una riga ogni tanto; ogni eliminazione la fa scendere.
 *   vento       Torre. Ogni tanto tutti i blocchi si spostano di una casella.
 *   sabbia      Arena. Ogni tanto la sabbia riempie due caselle vuote.
 */
import { GRID_SIZE, GROUP_BASE_POINTS } from '../config/rules.js';
import {
  idx, rowOf, colOf, eFisso, findCompletedGroups, svuotaCelle, gradiniPosati, righeDaPosare, ACQUA, SABBIA,
} from './grid.js';

const N = GRID_SIZE;
/** Quanti spettatori stanno su un gradino: uno per casella. */
export const POSTI_PER_GRADINO = N;
const PUNTI_CARRO = 60;
const PUNTI_SPETTATORE = 10;

/** Lo stato di partenza. `definizione` e' `quadro.novita`. */
export function creaNovita(definizione) {
  if (!definizione) return null;
  return {
    carri: 0, crolli: 0, seduti: 0, ospiti: [], livello: 0, ...definizione,
    fra: definizione.ogni ?? 0, verso: definizione.verso ?? 1,
  };
}

/** Da quale riga a quale riga deve passare il prossimo carro. */
export function rampa(novita) {
  return novita.rampe[novita.carri % novita.rampe.length];
}

/** La strada piu' corta di blocchi fra le due rampe, dalla prima all'ultima casella, o null. */
export function strada(grid, [da, a]) {
  const partenza = idx(da, 0); const arrivo = idx(a, N - 1);
  if (!grid[partenza] || !grid[arrivo]) return null;
  const prima = new Map([[partenza, -1]]);
  const coda = [partenza];
  for (let k = 0; k < coda.length; k += 1) {
    const i = coda[k];
    if (i === arrivo) {
      const via = [];
      for (let x = i; x !== -1; x = prima.get(x)) via.push(x);
      return via.reverse();
    }
    for (const v of vicine(i)) if (grid[v] && !prima.has(v)) { prima.set(v, i); coda.push(v); }
  }
  return null;
}
export function vicine(i) {
  const r = rowOf(i); const c = colOf(i); const out = [];
  if (c < N - 1) out.push(i + 1);
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  return out;
}

/**
 * Su quale casella del pezzo sta lo spettatore, o -1. Dipende solo da forma e colore, cosi' lo
 * stesso pezzo si vede uguale nei prossimi tre, in mano e sulla griglia.
 */
export function ospiteDelPezzo(pezzo) {
  let h = pezzo.color * 7;
  for (const x of String(pezzo.shapeId)) h = (h * 31 + x.charCodeAt(0)) % 9973;
  if (h % 5 > 2) return -1;
  const k = h % pezzo.shape.cells.length;
  return pezzo.bombe?.includes(k) ? -1 : k;
}

/** Tutto cade in fondo alla sua colonna, o sopra il primo masso. */
function cadi(grid) {
  const next = grid.slice(); const cadute = [];
  for (let c = 0; c < N; c += 1) {
    let posto = N - 1;
    for (let r = N - 1; r >= 0; r -= 1) {
      const v = grid[idx(r, c)];
      if (!v) continue;
      if (eFisso(v)) { posto = r - 1; continue; }
      if (posto !== r) { next[idx(posto, c)] = v; next[idx(r, c)] = 0; cadute.push([idx(r, c), idx(posto, c)]); }
      posto -= 1;
    }
  }
  return { grid: next, cadute };
}

/** Una folata: ogni blocco va avanti di una casella, se davanti c'e' posto. */
function soffia(grid, verso) {
  const next = grid.slice(); const cadute = [];
  for (let r = 0; r < N; r += 1) {
    for (let k = 1; k < N; k += 1) {
      const c = verso > 0 ? N - 1 - k : k;
      const v = next[idx(r, c)];
      if (!v || eFisso(v) || next[idx(r, c + verso)]) continue;
      next[idx(r, c + verso)] = v; next[idx(r, c)] = 0;
      cadute.push([idx(r, c), idx(r, c + verso)]);
    }
  }
  return { grid: next, cadute };
}

const caso = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };

/**
 * @param {object} n lo stato della novita'
 * @param {object} m `posata` la griglia col pezzo appoggiato, `svuotata` dopo le eliminazioni di
 *   sempre, `gruppi` chiusi, `tolte` le caselle svuotate, `posate` le righe diventate gradino,
 *   `gradinata` se la riga in fondo diventa un gradino, `ospite` la casella dello spettatore appena arrivato (o -1), `mosse` il numero della mossa
 * @returns {{novita:object, grid:Uint8Array, film:object[], gruppi:object[], tolte:number[], punti:number}}
 */
export function dopoLaMossa(n, m) {
  const nuova = { ...n };
  const film = []; const gruppi = []; const tolte = [];
  let grid = m.svuotata; let punti = 0;

  /** Chiude quello che lo spostamento ha completato. Vero se ha tolto qualcosa. */
  const chiudi = (volta) => {
    const g = findCompletedGroups(grid);
    if (!g.length) return false;
    const prima = grid;
    const pietra = m.gradinata ? righeDaPosare(grid, g) : [];
    const via = svuotaCelle(grid, g.flatMap((x) => x.cells), pietra);
    grid = via.grid; gruppi.push(...g); tolte.push(...via.clearedCells);
    punti += g.reduce((s, x) => s + GROUP_BASE_POINTS[x.type], 0) * (volta + 1);
    film.push({ tipo: 'chiude', grid, prima, morti: via.clearedCells, gruppi: g, volta, nate: pietra.flatMap((r) => Array.from({ length: N }, (_, c) => idx(r, c))) });
    return true;
  };

  if (n.tipo === 'carro') {
    const via = strada(m.posata, rampa(n));
    if (via) {
      nuova.carri += 1; punti += PUNTI_CARRO;
      const fine = grid.slice(); const morti = via.filter((i) => fine[i] && !eFisso(fine[i]));
      for (const i of morti) fine[i] = 0;
      // Il carro passa su tutta la strada, anche dove la stessa mossa ha chiuso una riga.
      const conStrada = grid.slice(); for (const i of via) conStrada[i] = m.posata[i];
      film.push({ tipo: 'carro', grid: conStrada, via });
      film.push({ tipo: 'sparisce', grid: fine, prima: conStrada, morti: via });
      grid = fine; tolte.push(...morti);
    }
  }

  if (n.tipo === 'crollo' && m.gruppi.length) {
    for (let volta = 1; volta < 12; volta += 1) {
      const c = cadi(grid);
      if (!c.cadute.length) break;
      grid = c.grid;
      film.push({ tipo: 'cade', grid, cadute: c.cadute });
      if (!chiudi(volta)) break;
      nuova.crolli += 1;
    }
  }

  if (n.tipo === 'spettatori') {
    const ospiti = new Set(n.ospiti);
    if (m.ospite >= 0) ospiti.add(m.ospite);
    const inPietra = new Set(m.posate.flatMap((r) => Array.from({ length: N }, (_, c) => idx(r, c))));
    const liberi = gradiniPosati(grid) * POSTI_PER_GRADINO - n.seduti;
    const via = [...ospiti].filter((i) => inPietra.has(i) || !grid[i]);
    via.forEach((i) => ospiti.delete(i));
    const siedono = via.slice(0, Math.max(0, liberi));
    nuova.ospiti = [...ospiti]; nuova.seduti = n.seduti + siedono.length;
    punti += siedono.length * PUNTI_SPETTATORE;
    if (via.length) film.push({ tipo: 'siedono', grid, siedono, persi: via.slice(siedono.length), da: n.seduti });
  }

  if (n.ogni) {
    nuova.fra = n.fra - 1;
    const ora = nuova.fra <= 0;
    if (ora) nuova.fra = n.ogni;
    if (n.tipo === 'fiume') {
      nuova.livello = Math.max(0, Math.min(N - 1, n.livello - (m.gruppi.length ? 1 : 0) + (ora ? 1 : 0)));
      const next = grid.slice(); const nate = [];
      for (let i = 0; i < next.length; i += 1) {
        const sotto = rowOf(i) >= N - nuova.livello;
        if (next[i] === ACQUA && !sotto) next[i] = 0;
        else if (next[i] === 0 && sotto) { next[i] = ACQUA; nate.push(i); }
      }
      if (nuova.livello !== n.livello) film.push({ tipo: 'acqua', grid: next, nate });
      grid = next;
    }
    if (n.tipo === 'vento' && ora) {
      const v = soffia(grid, n.verso);
      nuova.verso = -n.verso;
      if (v.cadute.length) {
        grid = v.grid;
        film.push({ tipo: 'vento', grid, cadute: v.cadute, verso: n.verso });
        chiudi(1);
      }
    }
    if (n.tipo === 'sabbia' && ora) {
      const vuote = []; grid.forEach((v, i) => { if (!v) vuote.push(i); });
      const nate = [];
      for (let k = 0; k < 2 && vuote.length > 12; k += 1) nate.push(...vuote.splice(Math.floor(caso(m.mosse * 3 + k) * vuote.length), 1));
      grid = grid.slice(); for (const i of nate) grid[i] = SABBIA;
      if (nate.length) { film.push({ tipo: 'sabbia', grid, nate }); chiudi(1); }
    }
  }
  return { novita: nuova, grid, film, gruppi, tolte, punti };
}

/** Quanto dura il film, in millisecondi, e quando comincia ogni passo. */
const DURATE = { carro: 1150, sparisce: 250, cade: 430, chiude: 420, siedono: 750, acqua: 350, vento: 480, sabbia: 350 };
export function tempiDelFilm(film, primaChiusura) {
  let t = primaChiusura ? 420 : 200;
  const quando = film.map((p) => { const q = t; t += DURATE[p.tipo]; return q; });
  return { quando, fine: t };
}
