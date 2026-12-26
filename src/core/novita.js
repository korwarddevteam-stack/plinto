/**
 * Le novita' delle opere (PO-058): due regole in piu' per ogni opera, applicate DOPO la mossa di
 * sempre. Le accende il livello (`quadro.novita`): senza, il motore non passa mai di qui.
 *
 * In uno stesso livello ne possono stare due insieme (`tipi`). L'ordine e' fisso, e a schermo si
 * vede cosi': carro, crollo, imprevisto (fiume, vento o sabbia), spettatori.
 *
 * Funzioni pure: (novita', che cosa e' successo) -> novita' dopo, griglia dopo, e il FILM, cioe' i
 * passi in ordine, perche' un crollo si capisce solo vedendolo un passo alla volta. Niente
 * `rngState`: il caso della sabbia e' una funzione fissa del numero della mossa.
 *
 *   carro       Ponte. Blocchi che si toccano da una rampa all'altra: passa il carro e la strada sparisce.
 *   crollo      Torre. Dopo ogni eliminazione i blocchi cadono in fondo, e cadendo ne chiudono altri.
 *   spettatori  Arena. Su certi blocchi c'e' uno spettatore: eliminandoli si siede, se c'e' un gradino.
 *   fiume       Ponte. L'acqua sale di una riga ogni tanto; scende se chiudi qualcosa o passa il carro.
 *   vento       Torre. Ogni tanto tutti i blocchi si spostano di una casella.
 *   sabbia      Arena. Ogni tanto la sabbia riempie due caselle vuote.
 *
 * Candidate per la Piazza (PO-092): il proprietario ne sceglie due provandole. Finche' non ha scelto
 * non stanno in NOVITA, quindi l'aiuto non le racconta e nessun livello le ha.
 *   mosaico     Sotto la griglia c'e' un disegno: dove sparisce un blocco compare la sua tessera.
 *   fontane     Riempi le otto caselle intorno a una fontana: si accende e quelle si svuotano.
 *   mattoni     Se ne vanno in due volte: la prima si crepano (lo fa `svuotaCelle` in grid.js).
 *   piccioni    Ogni tanto un piccione si posa su una casella vuota; vola via se gli appoggi accanto.
 */
import { GRID_SIZE, GROUP_BASE_POINTS } from '../config/rules.js';
import {
  idx, rowOf, colOf, eFisso, eMattone, findCompletedGroups, svuotaCelle, gradiniPosati, righeDaPosare,
  ACQUA, SABBIA, FONTANA, PICCIONE,
} from './grid.js';

const N = GRID_SIZE;
/** Tutte le novita', opera per opera. */
export const NOVITA = ['carro', 'fiume', 'crollo', 'vento', 'spettatori', 'sabbia'];
/** Quanti spettatori stanno su un gradino: uno per casella. */
export const POSTI_PER_GRADINO = N;
const PUNTI_CARRO = 60;
const PUNTI_SPETTATORE = 10;
const PUNTI_FONTANA = 60;
const PUNTI_TESSERA = 5;

/** Il livello ha questa novita'? */
export const haNovita = (n, tipo) => n?.tipi.includes(tipo) ?? false;

/**
 * Lo stato di partenza. `definizione` e' `quadro.novita`: `{ tipi, rampe?, ogni?, livello?, ospiti?,
 * disegno? }`. `disegno` e' il mosaico: 81 colori in fila, 0 dove non c'e' niente. `grid` serve solo
 * a contare i mattoni di partenza.
 */
export function creaNovita(definizione, grid = null) {
  if (!definizione) return null;
  return {
    carri: 0, crolli: 0, seduti: 0, ospiti: [], livello: 0, ...definizione,
    fra: definizione.ogni ?? 0, verso: definizione.verso ?? 1,
    ...(definizione.tipi.includes('mosaico') ? { messe: [] } : {}),
    ...(definizione.tipi.includes('fontane') ? { accese: [] } : {}),
    ...(definizione.tipi.includes('mattoni') ? { mattoni: grid?.reduce((s, v) => s + (eMattone(v) ? 1 : 0), 0) ?? 0 } : {}),
  };
}

/** Le otto caselle intorno a una casella che non sta sul bordo. */
export function intorno(i) {
  return [i - N - 1, i - N, i - N + 1, i - 1, i + 1, i + N - 1, i + N, i + N + 1];
}

/** Le fontane spente che hanno intorno otto caselle piene. L'acqua e i piccioni non riempiono. */
export function fontanePronte(novita, grid) {
  const pronte = [];
  grid.forEach((v, i) => {
    if (v === FONTANA && !novita.accese.includes(i)
      && intorno(i).every((k) => grid[k] !== 0 && grid[k] !== ACQUA && grid[k] !== PICCIONE)) pronte.push(i);
  });
  return pronte;
}

/** Da quale riga a quale riga deve passare il prossimo carro. */
export function rampa(novita) {
  return novita.rampe[novita.carri % novita.rampe.length];
}

/** La griglia con l'acqua fino a `livello` righe dal fondo: riempie il vuoto, e sopra si ritira. */
export function conAcqua(grid, livello) {
  const next = grid.slice(); const nate = [];
  for (let i = 0; i < next.length; i += 1) {
    const sotto = rowOf(i) >= N - livello;
    if (next[i] === ACQUA && !sotto) next[i] = 0;
    else if (next[i] === 0 && sotto) { next[i] = ACQUA; nate.push(i); }
  }
  return { grid: next, nate };
}

/** La strada piu' corta di blocchi fra le due rampe, dalla prima all'ultima casella, o null. */
export function strada(grid, [da, a]) {
  const partenza = idx(da, 0); const arrivo = idx(a, N - 1);
  // Sull'acqua il carro non passa.
  const pieno = (i) => grid[i] !== 0 && grid[i] !== ACQUA;
  if (!pieno(partenza) || !pieno(arrivo)) return null;
  const prima = new Map([[partenza, -1]]);
  const coda = [partenza];
  for (let k = 0; k < coda.length; k += 1) {
    const i = coda[k];
    if (i === arrivo) {
      const via = [];
      for (let x = i; x !== -1; x = prima.get(x)) via.push(x);
      return via.reverse();
    }
    for (const v of vicine(i)) if (pieno(v) && !prima.has(v)) { prima.set(v, i); coda.push(v); }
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
 *   `celle` le caselle del pezzo appena appoggiato, `gradinata` se la riga in fondo diventa un gradino, `ospite` la casella dello spettatore appena arrivato (o -1), `mosse` il numero della mossa
 * @returns {{novita:object, grid:Uint8Array, film:object[], gruppi:object[], tolte:number[], punti:number}}
 */
export function dopoLaMossa(n, m) {
  const nuova = { ...n };
  const film = []; const gruppi = []; const tolte = [];
  let grid = m.svuotata; let punti = 0;

  /** Chiude quello che lo spostamento ha completato. Vero se ha tolto qualcosa. */
  const chiudi = (volta, crollo = false) => {
    const g = findCompletedGroups(grid);
    if (!g.length) return false;
    const prima = grid;
    const pietra = m.gradinata ? righeDaPosare(grid, g) : [];
    const via = svuotaCelle(grid, g.flatMap((x) => x.cells), pietra);
    grid = via.grid; gruppi.push(...g); tolte.push(...via.clearedCells);
    punti += g.reduce((s, x) => s + GROUP_BASE_POINTS[x.type], 0) * (volta + 1);
    film.push({ tipo: 'chiude', grid, prima, morti: via.clearedCells, gruppi: g, volta, crollo, nate: pietra.flatMap((r) => Array.from({ length: N }, (_, c) => idx(r, c))) });
    return true;
  };

  /** Tutto cade, e finche' cadendo si chiude qualcosa si ricomincia. */
  const crolla = (da) => {
    for (let volta = da; volta < 12; volta += 1) {
      const c = cadi(grid);
      if (!c.cadute.length) break;
      grid = c.grid;
      film.push({ tipo: 'cade', grid, cadute: c.cadute });
      if (!chiudi(volta, true)) break;
      nuova.crolli += 1;
    }
  };

  if (haNovita(n, 'carro')) {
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

  if (haNovita(n, 'crollo') && m.gruppi.length) crolla(1);

  // Si guarda la griglia col pezzo appena appoggiato: chiudere il quadrante della fontana la accende.
  if (haNovita(n, 'fontane')) {
    const pronte = fontanePronte(n, m.posata);
    if (pronte.length) {
      nuova.accese = [...n.accese, ...pronte]; punti += pronte.length * PUNTI_FONTANA;
      const via = svuotaCelle(grid, pronte.flatMap(intorno).filter((i) => grid[i]));
      film.push({ tipo: 'fontana', prima: grid, grid: via.grid, accese: pronte, morti: via.clearedCells });
      grid = via.grid; tolte.push(...via.clearedCells);
    }
  }

  if (haNovita(n, 'mosaico')) {
    const nate = n.disegno.flatMap((c, i) => (c && !n.messe.includes(i) && m.posata[i] && !eFisso(m.posata[i]) && !grid[i] ? [i] : []));
    if (nate.length) {
      nuova.messe = [...n.messe, ...nate]; punti += nate.length * PUNTI_TESSERA;
      film.push({ tipo: 'tessere', grid, tessere: nate, finito: nuova.messe.length === n.disegno.filter(Boolean).length });
    }
  }

  if (haNovita(n, 'piccioni')) {
    // Prima volano via quelli disturbati, poi, piu' sotto, ne arriva uno.
    const accanto = new Set((m.celle ?? []).flatMap(vicine));
    const volano = [...accanto].filter((i) => grid[i] === PICCIONE);
    if (volano.length) {
      grid = grid.slice(); for (const i of volano) grid[i] = 0;
      film.push({ tipo: 'vola', grid, volano });
    }
  }

  if (n.ogni) {
    nuova.fra = n.fra - 1;
    const ora = nuova.fra <= 0;
    if (ora) nuova.fra = n.ogni;
    if (haNovita(n, 'fiume')) {
      const scende = m.gruppi.length > 0 || nuova.carri > n.carri;
      nuova.livello = Math.max(0, Math.min(N - 1, n.livello - (scende ? 1 : 0) + (ora ? 1 : 0)));
      const a = conAcqua(grid, nuova.livello);
      if (nuova.livello !== n.livello) film.push({ tipo: 'acqua', grid: a.grid, nate: a.nate, sale: nuova.livello > n.livello });
      grid = a.grid;
    }
    if (haNovita(n, 'vento') && ora) {
      const v = soffia(grid, n.verso);
      nuova.verso = -n.verso;
      if (v.cadute.length) {
        grid = v.grid;
        film.push({ tipo: 'vento', grid, cadute: v.cadute, verso: n.verso });
        if (chiudi(1) && haNovita(n, 'crollo')) crolla(2);
      }
    }
    if (haNovita(n, 'piccioni') && ora) {
      // Mai accanto al pezzo appena posato: sembrerebbe che la mossa non lo abbia spaventato.
      const vicino = new Set((m.celle ?? []).flatMap(vicine));
      const libere = []; grid.forEach((v, i) => { if (!v && !vicino.has(i)) libere.push(i); });
      if (libere.length > 12) {
        const dove = libere[Math.floor(caso(m.mosse * 5 + 2) * libere.length)];
        grid = grid.slice(); grid[dove] = PICCIONE;
        film.push({ tipo: 'posa', grid, posano: [dove] });
      }
    }
    if (haNovita(n, 'sabbia') && ora) {
      const vuote = []; grid.forEach((v, i) => { if (!v) vuote.push(i); });
      const nate = [];
      for (let k = 0; k < 2 && vuote.length > 12; k += 1) nate.push(...vuote.splice(Math.floor(caso(m.mosse * 3 + k) * vuote.length), 1));
      grid = grid.slice(); for (const i of nate) grid[i] = SABBIA;
      if (nate.length) { film.push({ tipo: 'sabbia', grid, nate }); chiudi(1); }
    }
  }

  // Per ultimi: si siedono quando la gradinata e' quella definitiva di questa mossa.
  if (haNovita(n, 'spettatori')) {
    const ospiti = new Set(n.ospiti);
    if (m.ospite >= 0) ospiti.add(m.ospite);
    // Chi stava su un blocco sparito: la casella puo' essersi gia' riempita di sabbia, o essere pietra.
    const spariti = new Set([...film.flatMap((p) => p.nate && p.tipo === 'chiude' ? p.nate : []), ...tolte,
      ...m.posate.flatMap((r) => Array.from({ length: N }, (_, c) => idx(r, c)))]);
    const via = [...ospiti].filter((i) => spariti.has(i) || !m.svuotata[i] || !grid[i]);
    via.forEach((i) => ospiti.delete(i));
    const siedono = via.slice(0, Math.max(0, gradiniPosati(grid) * POSTI_PER_GRADINO - n.seduti));
    nuova.ospiti = [...ospiti]; nuova.seduti = n.seduti + siedono.length;
    punti += siedono.length * PUNTI_SPETTATORE;
    if (via.length) film.push({ tipo: 'siedono', grid, siedono, persi: via.slice(siedono.length), da: n.seduti });
  }
  return { novita: nuova, grid, film, gruppi, tolte, punti };
}

/** Quanto dura il film, in millisecondi, e quando comincia ogni passo. */
const DURATE = { carro: 1150, sparisce: 250, cade: 430, chiude: 420, siedono: 750, acqua: 350, vento: 480, sabbia: 350, fontana: 900, tessere: 350, vola: 250, posa: 450 };
export function tempiDelFilm(film, primaChiusura) {
  let t = primaChiusura ? 420 : 200;
  const quando = film.map((p) => { const q = t; t += DURATE[p.tipo]; return q; });
  return { quando, fine: t };
}
