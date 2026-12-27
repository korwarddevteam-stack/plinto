/**
 * IL DUELLO (PO-075, 25 dicembre 2026): due partite di trenta mosse con gli stessi pezzi, una contro
 * l'altra, senza rete e senza account.
 *
 * COME FA A NON AVERE UN SERVER. Il motore e' puro: stesso seme e stesse mosse danno la stessa
 * partita, casella per casella. Quindi una partita intera sta in un numero di partenza e trenta
 * mosse, un byte l'una: una cinquantina di lettere dentro un collegamento. Chi lo apre non riceve un
 * punteggio da credere sulla parola: RIGIOCA la partita dell'altro, e ne vede la griglia crescere
 * accanto alla propria.
 *
 * GLI STESSI PEZZI PER TUTTI E DUE, fino in fondo. Il generatore di sempre guarda la griglia, e
 * nella Sfida del giorno dopo i primi pezzi le due partite si separano. Qui le mani si estraggono
 * tutte prima, sulla griglia vuota: in un duello la sfortuna non puo' essere di uno solo.
 */
import { createGame, placePiece, restaUnaMossa } from './engine.js';
import { generateHand } from './generator.js';
import { createGrid } from './grid.js';
import { HAND_SIZE, GRID_SIZE } from '../config/rules.js';

export const MOSSE_DUELLO = 30;
/** Cambia se cambiano le regole dei punti o il formato: un codice vecchio si riconosce e si rifiuta. */
const VERSIONE = 1;
/**
 * LA RISPOSTA (PO-082): dentro ci sono tutte e due le partite, quella di chi risponde e quella di chi
 * aveva sfidato. Prima il link di risposta era un'altra sfida: chi aveva sfidato non sapeva com'era
 * finita. I codici con una partita sola restano quelli di prima, e si leggono come prima.
 */
const VERSIONE_RISPOSTA = 2;
/** Interruttore per la prova rosso/verde in `tests/duello.test.js`. */
export const CODICE_SENZA_ULTIMO_SEGNO = true;

/** Tutte le mani del duello: dipendono solo dal seme. */
export function maniDelDuello(seme) {
  const mani = []; let rng = seme >>> 0; let storia = [];
  for (let k = 0; k <= Math.ceil(MOSSE_DUELLO / HAND_SIZE); k += 1) {
    const m = generateHand(createGrid(), rng, storia);
    mani.push(m.pieces); rng = m.rngState; storia = m.history;
  }
  return mani;
}

export function iniziaDuello(seme, now = Date.now()) {
  const mani = maniDelDuello(seme);
  return { ...createGame({ seed: seme >>> 0, now }), hand: mani[0], mani, mosse: [] };
}

/** Come `placePiece`, con le mani gia' decise, le mosse annotate e la fine alla trentesima. */
export function giocaNelDuello(partita, handIndex, row, col, now = Date.now()) {
  const dopo = placePiece(partita, handIndex, row, col, now);
  if (dopo === partita) return partita;
  const nuovaMano = dopo.stats.handsDealt > partita.stats.handsDealt;
  const hand = nuovaMano ? partita.mani[dopo.stats.handsDealt - 1] ?? dopo.hand : dopo.hand;
  const mosse = [...partita.mosse, handIndex * GRID_SIZE * GRID_SIZE + row * GRID_SIZE + col];
  const finita = mosse.length >= MOSSE_DUELLO || !restaUnaMossa(dopo.grid, hand);
  return { ...dopo, hand, mani: partita.mani, mosse, status: finita ? 'over' : 'playing', lastMove: { ...dopo.lastMove, gameOver: finita } };
}

/** Rimette in piedi un duello dalle sue mosse, anche a meta'. null se una mossa non e' legale. */
export function daMosse(seme, mosse, now = Date.now(), adOgniMossa = null) {
  let p = iniziaDuello(seme, now);
  adOgniMossa?.(p);
  for (const m of mosse) {
    const cella = m % (GRID_SIZE * GRID_SIZE);
    const dopo = p.status === 'playing'
      ? giocaNelDuello(p, Math.floor(m / (GRID_SIZE * GRID_SIZE)), Math.floor(cella / GRID_SIZE), cella % GRID_SIZE, now) : p;
    if (dopo === p) return null;
    p = dopo;
    adOgniMossa?.(p);
  }
  return p;
}

/**
 * Rigioca una partita. Restituisce la griglia e i punti dopo ogni mossa (la posizione 0 e' la
 * partenza), oppure null se una mossa non e' legale: il codice e' rovinato o inventato.
 */
export function rigioca(seme, mosse) {
  const passi = [];
  const p = daMosse(seme, mosse, 0, (q) => passi.push({ grid: q.grid, punti: q.score }));
  // Una partita lasciata a meta' non e' un duello.
  return p?.status === 'over' ? passi : null;
}

/** Quanti punti e quale griglia aveva l'altro alla stessa mossa. Finita prima, resta com'era. */
export const allaMossa = (passi, n) => passi[Math.min(n, passi.length - 1)];

function impronta(byte) {
  let h = 7;
  for (const b of byte) h = (h * 31 + b) & 0xff;
  return h;
}

/**
 * La partita in un codice da mettere in un collegamento.
 * @param {number[]|null} altre le mosse di chi aveva sfidato, se questa e' una risposta
 */
export function codifica(seme, mosse, altre = null) {
  const partenza = [(seme >>> 24) & 255, (seme >>> 16) & 255, (seme >>> 8) & 255, seme & 255];
  const corpo = altre ? [VERSIONE_RISPOSTA, ...partenza, mosse.length, ...mosse, ...altre] : [VERSIONE, ...partenza, ...mosse];
  return btoa(String.fromCharCode(...corpo, impronta(corpo))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function leggiCodice(codice) {
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(codice)) return null;
  let byte;
  try { byte = [...atob(codice.replace(/-/g, '+').replace(/_/g, '/'))].map((c) => c.charCodeAt(0)); } catch { return null; }
  const fine = byte.pop();
  if (fine !== impronta(byte)) return null;
  const seme = ((byte[1] << 24) | (byte[2] << 16) | (byte[3] << 8) | byte[4]) >>> 0;
  let mosse; let altre = null;
  if (byte[0] === VERSIONE) mosse = byte.slice(5);
  else if (byte[0] === VERSIONE_RISPOSTA) { mosse = byte.slice(6, 6 + byte[5]); altre = byte.slice(6 + byte[5]); } else return null;
  if (mosse.length > MOSSE_DUELLO || altre?.length > MOSSE_DUELLO) return null;
  const passi = rigioca(seme, mosse);
  const altriPassi = altre && rigioca(seme, altre);
  if (!passi || (altre && !altriPassi)) return null;
  return { seme, mosse, passi, punti: passi.at(-1).punti, altre, altriPunti: altriPassi?.at(-1).punti ?? null };
}

/**
 * Tre codici su cento finiscono con `-` o `_`, e un'app di chat puo' lasciare quel segno fuori dal
 * link. L'ultima lettera porta solo pezzi dell'impronta, quindi rimettere il segno sbagliato non fa
 * partire un'altra partita: o torna quella giusta o il codice si rifiuta.
 * @returns {{seme:number, mosse:number[], passi:object[], punti:number, altre:number[]|null, altriPunti:number|null}|null}
 */
export function decodifica(codice) {
  const c = String(codice ?? '');
  return leggiCodice(c) ?? (CODICE_SENZA_ULTIMO_SEGNO ? leggiCodice(`${c}-`) ?? leggiCodice(`${c}_`) : null);
}
