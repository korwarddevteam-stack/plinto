import { describe, it, expect } from 'vitest';
import { iniziaDuello, giocaNelDuello, codifica, decodifica, maniDelDuello, MOSSE_DUELLO } from '../src/core/duello.js';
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
});
