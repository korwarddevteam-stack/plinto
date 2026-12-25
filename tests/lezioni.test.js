/** Il primo minuto (PO-072): che cosa si spiega mentre si gioca, e la mossa che la mano mostra. */
import { describe, expect, it } from 'vitest';
import { lezioneDaDare, mossaCheChiude } from '../src/core/lezioni.js';
import { iniziaQuadro, giocaNelQuadro, statoQuadro } from '../src/core/quadro.js';
import { PROVA } from '../src/config/prova.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';
import { LEZIONI } from '../src/config/intro.js';
import { TINTA_SOGLIA } from '../src/config/rules.js';

const mossa = (altro) => ({ groups: [{ type: 'row' }], chainAfter: 1, breakdown: { tintaMassima: 0 }, ...altro });
const partita = (lastMove, hand = [null, null, null]) => ({ hand, lastMove });

describe('le lezioni', () => {
  it('ognuna arriva quando la cosa succede, e una volta sola', () => {
    const casi = {
      bomba: partita(null, [null, { bombe: [0] }, null]),
      intreccio: partita(mossa({ groups: [{ type: 'row' }, { type: 'col' }] })),
      tinta: partita(mossa({ breakdown: { tintaMassima: TINTA_SOGLIA } })),
      catena: partita(mossa({ chainAfter: 2 })),
    };
    expect(Object.keys(casi)).toEqual(LEZIONI);
    for (const [nome, p] of Object.entries(casi)) {
      expect(lezioneDaDare(p, true, [])).toBe(nome);
      expect(lezioneDaDare(p, true, [nome])).toBe(null);
    }
    expect(lezioneDaDare(partita(mossa()), true, [])).toBe(null);
  });

  it('dove i punti non si vedono, non si spiegano i punti: solo la bomba', () => {
    const tutto = mossa({ groups: [{}, {}], chainAfter: 5, breakdown: { tintaMassima: 9 } });
    expect(lezioneDaDare(partita(tutto), false, [])).toBe(null);
    expect(lezioneDaDare(partita(tutto, [{ bombe: [1] }]), false, [])).toBe('bomba');
  });
});

describe('la prova del primo avvio', () => {
  it('le prime due mosse fanno sparire una riga ciascuna, e i primi pezzi non hanno bombe', () => {
    let partita = iniziaQuadro(PROVA, { now: 0 });
    expect([...partita.hand, ...partita.manoSuccessiva].some((p) => p.bombe?.length)).toBe(false);
    for (let i = 0; i < 2; i += 1) {
      const m = mossaCheChiude(partita, PROVA);
      expect(m).not.toBe(null);
      partita = giocaNelQuadro(PROVA, partita, m.handIndex, m.row, m.col, 0);
      expect(partita.lastMove.groups.map((g) => g.type)).toEqual(['row']);
    }
    expect(statoQuadro(PROVA, partita).finito).toBe(false);
  });

  it('il giocatore artificiale la vince sempre, con mosse avanzate da contare', () => {
    for (let k = 0; k < 12; k += 1) {
      const rng = createRng(seedFromString(`prova-${k}`));
      let partita = iniziaQuadro(PROVA, { now: 0 });
      while (!statoQuadro(PROVA, partita).finito) {
        const m = scegliMossa(partita, preferenze(PROVA), rng);
        partita = giocaNelQuadro(PROVA, partita, m.handIndex, m.row, m.col, 0);
      }
      expect(statoQuadro(PROVA, partita).completato).toBe(true);
      expect(partita.stats.moves).toBeLessThan(PROVA.maxMosse);
    }
  });
});
