import { describe, it, expect, vi } from 'vitest';
import { iniziaDuello, giocaNelDuello, codifica, decodifica, maniDelDuello, MOSSE_DUELLO } from '../src/core/duello.js';
import { leggiRotta, rottaDuello } from '../src/ui/rotta.js';
import { salvaDuello, leggiDuello, dimenticaDuello, statoDelDuello } from '../src/persistence/duello.js';
import { chooseMove, createRng } from '../src/sim/player.mjs';

function gioca(seme, profilo, seme2) {
  let p = iniziaDuello(seme, 0); const r = createRng(seme2);
  while (p.status === 'playing') { const m = chooseMove(p, profilo, r); p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0); }
  return p;
}
const forme = (mano) => mano.map((x) => x && `${x.shapeId}${x.color}${x.bombe}`).join();

describe('duello', () => {
  it('la partita sta nel codice e si rigioca uguale', () => {
    for (let s = 1; s <= 25; s += 1) {
      const p = gioca(s * 1e8, s % 2 ? 'normale' : 'casuale', s);
      const codice = codifica(s * 1e8, p.mosse);
      expect(codice.length).toBeLessThanOrEqual(48);
      const d = decodifica(codice);
      expect(d.punti).toBe(p.score);
      expect(Array.from(d.passi.at(-1).grid)).toEqual(Array.from(p.grid));
      expect(p.mosse.length).toBeLessThanOrEqual(MOSSE_DUELLO);
    }
  });
  it('gli stessi pezzi per tutti, comunque si giochi', () => {
    const mani = maniDelDuello(77);
    for (const profilo of ['normale', 'casuale']) {
      let p = iniziaDuello(77, 0); const r = createRng(5); let vista = 1;
      while (p.status === 'playing') {
        const m = chooseMove(p, profilo, r); p = giocaNelDuello(p, m.handIndex, m.row, m.col, 0);
        if (p.stats.handsDealt > vista) { vista = p.stats.handsDealt; expect(forme(p.hand)).toBe(forme(mani[vista - 1])); }
      }
      expect(vista).toBeGreaterThan(2);
    }
  });
  it('un codice rovinato o inventato non passa', () => {
    const codice = codifica(9, gioca(9, 'normale', 1).mosse);
    expect(decodifica(codice)).not.toBeNull();
    for (let i = 0; i < codice.length - 1; i += 1) {
      const altro = codice.slice(0, i) + (codice[i] === 'A' ? 'B' : 'A') + codice.slice(i + 1);
      const d = decodifica(altro);
      if (d) expect(codifica(d.seme, d.mosse)).toBe(altro);
    }
    for (const x of ['', null, 'ciao', codice.slice(0, 20), `${codice}AAAA`, '<script>', codifica(9, [])]) expect(decodifica(x)).toBeNull();
  });
  it('i link mandati con la 2.3.1 si aprono ancora, uguali', () => {
    // Un codice vero, scritto dalla 2.3.1: se il formato vecchio smette di leggersi, qui si vede.
    const vecchio = 'AQAAAAWieA3KbCKlkwFatR5-zD3akzHmQlXbWhdhrilT1hyd';
    const d = decodifica(vecchio);
    expect(d).not.toBeNull();
    expect(d.altre).toBeNull();
    expect(codifica(d.seme, d.mosse)).toBe(vecchio);
  });
  it('la risposta porta tutte e due le partite (PO-082)', () => {
    for (let s = 1; s <= 25; s += 1) {
      const io = gioca(s * 1e8, 'normale', s); const altro = gioca(s * 1e8, 'casuale', s + 1);
      const codice = codifica(s * 1e8, io.mosse, altro.mosse);
      expect(codice.length).toBeLessThanOrEqual(100);
      const d = decodifica(leggiRotta(rottaDuello(codice)).codice);
      expect([d.punti, d.altriPunti]).toEqual([io.score, altro.score]);
      expect(d.altre).toEqual(altro.mosse);
    }
    const mosse = gioca(9, 'normale', 1).mosse;
    // Una delle due a meta', o piu' di trenta mosse: si rifiuta.
    for (const x of [codifica(9, mosse, mosse.slice(0, 4)), codifica(9, mosse.slice(0, 4), mosse), codifica(9, mosse, []), codifica(9, mosse, [...mosse, 1])]) expect(decodifica(x)).toBeNull();
  });
  it('quello che una chat attacca al link non lo rompe, e un segno tolto si rimette', () => {
    const mosse = gioca(9, 'normale', 1).mosse; const codice = codifica(9, mosse);
    for (const coda of ['.', ')', ' ', '?fbclid=abc', '%20', '/']) expect(leggiRotta(`#/duello/${codice}${coda}`)).toEqual({ nome: 'duello', codice });
    for (const vuoto of ['#/duello', '#/duello/', '#/duello/.']) expect(leggiRotta(vuoto)).toEqual({ nome: 'duello', codice: '' });
    expect(decodifica('')).toBeNull();
    expect(leggiRotta('#/duellone/x')).toBeNull();
    let provati = 0;
    for (let s = 1; s <= 120; s += 1) {
      const p = gioca(s, 'normale', s); const c = codifica(s, p.mosse); const corto = decodifica(c.slice(0, -1));
      if (/[-_]$/.test(c)) { provati += 1; expect(corto?.mosse).toEqual(p.mosse); } else if (corto) expect(corto.mosse).toEqual(p.mosse);
    }
    expect(provati).toBeGreaterThan(1);
  }, 30000);
  it('un duello da mandare si riconosce; di quelli vecchi non si dice niente', () => {
    const finita = gioca(7, 'normale', 1); const meta = { status: 'playing' };
    const stato = (chi, mandato, partita = finita) => statoDelDuello({ duello: { chi, ...(mandato === undefined ? {} : { mandato }) }, partita });
    expect(statoDelDuello(null)).toBeNull();
    expect([stato(null, false, meta), stato(null, false), stato('amico', false)]).toEqual(['aMeta', 'daMandare', 'daMandare']);
    expect([stato(null, true), stato(null), stato('plinto', false), stato('vicino', false)]).toEqual(['finito', 'finito', 'finito', 'finito']);
  });
  it('lasciato a meta\' si ritrova uguale, e un documento guasto si ignora', () => {
    const dati = new Map();
    vi.stubGlobal('window', { localStorage: {
      getItem: (k) => dati.get(k) ?? null, setItem: (k, v) => dati.set(k, String(v)), removeItem: (k) => dati.delete(k),
      key: (i) => [...dati.keys()][i] ?? null, get length() { return dati.size; },
    } });
    const sue = gioca(7, 'casuale', 2).mosse; const mie = gioca(7, 'normale', 1).mosse.slice(0, 11);
    salvaDuello({ seme: 7, chi: 'amico', sue }, mie);
    const letto = leggiDuello();
    expect(letto.duello).toEqual({ seme: 7, chi: 'amico', sue });
    expect(letto.partita.mosse).toEqual(mie);
    expect(letto.partita.status).toBe('playing');
    // Solo le sue due chiavi: niente livelli, record o gettoni.
    expect([...dati.keys()].sort()).toEqual(['plinto:duello', 'plinto:ripresa']);
    for (const guasto of [{ mosse: [9999] }, { mosse: 'x' }, { sue: [1, 2] }, { seme: null }]) {
      dati.set('plinto:duello', JSON.stringify({ versione: 1, seme: 7, chi: 'amico', sue, mosse: mie, ...guasto }));
      expect(leggiDuello()).toBeNull();
    }
    dimenticaDuello();
    expect(dati.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
