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

/** La partita in un codice da mettere in un collegamento. */
export function codifica(seme, mosse) {
  const corpo = [VERSIONE, (seme >>> 24) & 255, (seme >>> 16) & 255, (seme >>> 8) & 255, seme & 255, ...mosse];
  return btoa(String.fromCharCode(...corpo, impronta(corpo))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** @returns {{seme:number, mosse:number[], passi:object[], punti:number}|null} */
export function decodifica(codice) {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(String(codice ?? ''))) return null;
  let byte;
  try { byte = [...atob(codice.replace(/-/g, '+').replace(/_/g, '/'))].map((c) => c.charCodeAt(0)); } catch { return null; }
  const fine = byte.pop();
  if (byte[0] !== VERSIONE || fine !== impronta(byte) || byte.length > 5 + MOSSE_DUELLO) return null;
  const seme = ((byte[1] << 24) | (byte[2] << 16) | (byte[3] << 8) | byte[4]) >>> 0;
  const mosse = byte.slice(5);
  const passi = rigioca(seme, mosse);
  return passi ? { seme, mosse, passi, punti: passi.at(-1).punti } : null;
}
