/**
 * La Piazza (PO-092): quello che ogni livello promette, controllato sui dati generati.
 */
import { describe, it, expect } from 'vitest';
import { QUADRI, ATTI } from '../src/config/opere/piazza.js';
import { gridFromString, findCompletedGroups, eMattone, eFisso, FONTANA } from '../src/core/grid.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../src/core/quadro.js';
import { scavaCella } from '../src/core/engine.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';

const tipi = (q) => q.novita?.tipi ?? [];
const chiede = (q, tipo) => q.obiettivi.find((o) => o.tipo === tipo)?.quanti;
const griglia = (q) => (q.griglia ? gridFromString(q.griglia, 3) : new Uint8Array(81));

describe('i cento livelli della Piazza', () => {
  it('nella griglia ci sono fontane e mattoni solo dove il livello ha quella regola, e ci sono davvero', () => {
    for (const q of QUADRI) {
      const g = griglia(q);
      expect(g.some((v) => v === FONTANA), `livello ${q.numero}, fontane`).toBe(tipi(q).includes('fontane'));
      expect(g.some(eMattone), `livello ${q.numero}, mattoni`).toBe(tipi(q).includes('mattoni'));
      expect(Boolean(q.novita?.disegno), `livello ${q.numero}, mosaico`).toBe(tipi(q).includes('mosaico'));
      expect(g.some((v) => eFisso(v) && v !== FONTANA), `livello ${q.numero}, pietre`).toBe(false);
      expect(findCompletedGroups(g), `livello ${q.numero}`).toEqual([]);
    }
  });

  it('si chiede tutto quello che si vede: il mosaico intero, ogni fontana, ogni mattone', () => {
    for (const q of QUADRI) {
      const g = griglia(q);
      const tutto = {
        tessere: q.novita?.disegno?.filter(Boolean).length,
        fontane: g.filter((v) => v === FONTANA).length,
        mattoni: g.filter(eMattone).length,
      };
      for (const [tipo, quanti] of Object.entries(tutto)) {
        if (chiede(q, tipo)) expect(chiede(q, tipo), `livello ${q.numero}, ${tipo}`).toBe(quanti);
      }
    }
  });

  it('nessuna tessera sta sotto una fontana, dove nessun blocco puo\' sparire', () => {
    for (const q of QUADRI) griglia(q).forEach((v, i) => {
      if (v === FONTANA) expect(q.novita.disegno?.[i] || 0, `livello ${q.numero}, casella ${i}`).toBe(0);
    });
  });

  it('l ultimo livello di ogni capitolo si puo\' vincere con le mosse date', () => {
    // Un campione, come per l'Arena: tutti e cento li rigioca `npm run livelli` nel gate.
    const impossibili = [];
    for (const q of ATTI.map((a) => QUADRI.find((l) => l.numero === a.a))) {
      const pref = preferenze(q);
      let vinto = false;
      for (let s = 0; s < 40 && !vinto; s += 1) {
        const rng = createRng(seedFromString(`piazza-prova-${q.numero}-${s}`));
        let p = iniziaQuadro(q, { now: 0 });
        while (!statoQuadro(q, p).finito) {
          const m = scegliMossa(p, pref, rng);
          if (!m) break;
          p = giocaNelQuadro(q, p, m.handIndex, m.row, m.col, 0);
        }
        vinto = statoQuadro(q, p).completato;
      }
      if (!vinto) impossibili.push(q.numero);
    }
    expect(impossibili).toEqual([]);
  }, 120000);

  it('i testi dei capitoli dicono il vero', () => {
    const quanti = Object.fromEntries(ATTI.map((a) => [a.id, QUADRI.filter((q) => q.atto === a.id).length]));
    expect(quanti).toEqual({ sgombero: 10, selciato: 14, acquedotto: 16, botteghe: 18, portici: 18, campanile: 16, inaugurazione: 8 });
  });
});

describe('il piccone nella Piazza', () => {
  it('togliendo un blocco scopre la sua tessera, una volta sola', () => {
    const q = QUADRI.find((x) => tipi(x).join() === 'mosaico');
    const casella = q.novita.disegno.findIndex(Boolean);
    const p = iniziaQuadro(q, { now: 0 });
    const grid = Uint8Array.from(p.grid);
    grid[casella] = 1;
    const dopo = scavaCella({ ...p, grid }, casella);
    expect(dopo.novita.messe).toEqual([casella]);
    expect(statoQuadro(q, dopo).obiettivi?.[0]?.fatto ?? dopo.novita.messe.length).toBe(1);
    const ancora = Uint8Array.from(dopo.grid);
    ancora[casella] = 1;
    expect(scavaCella({ ...dopo, grid: ancora }, casella).novita.messe).toEqual([casella]);
  });

  it('togliendo l ultimo mattone il livello e\' vinto', () => {
    const q = QUADRI.find((x) => tipi(x).join() === 'mattoni' && x.obiettivi.length === 1 && chiede(x, 'mattoni'));
    let p = iniziaQuadro(q, { now: 0 });
    expect(statoQuadro(q, p).completato).toBe(false);
    p.grid.forEach((v, i) => { if (eMattone(v)) p = scavaCella(p, i); });
    expect(statoQuadro(q, p).completato).toBe(true);
  });

  it('non toglie una fontana', () => {
    const q = QUADRI.find((x) => tipi(x).includes('fontane'));
    const p = iniziaQuadro(q, { now: 0 });
    expect(scavaCella(p, p.grid.indexOf(FONTANA))).toBe(null);
  });
});
