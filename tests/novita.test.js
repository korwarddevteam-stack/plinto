/** Le novita' delle opere (PO-059, prototipo): regole pure, e spente se il livello non le chiede. */
import { describe, it, expect } from 'vitest';
import { gridFromString, gridToString, idx, MASSO, ACQUA, SABBIA, eBomba, coloreDi } from '../src/core/grid.js';
import { creaNovita, dopoLaMossa, strada, ospiteDelPezzo } from '../src/core/novita.js';
import { createGame, placePiece, serializeGame, deserializeGame } from '../src/core/engine.js';
import { allPlacements } from '../src/core/grid.js';

const V = '.........';
const griglia = (...r) => gridFromString([...Array(9 - r.length).fill(V), ...r].join('\n'));
const mossa = (g, extra = {}) => ({ posata: g, svuotata: g, gruppi: [], posate: [], ospite: -1, mosse: 1, ...extra });

describe('il carro', () => {
  const n = creaNovita({ tipi: ['carro'], rampe: [[8, 6]] });
  it('passa solo se i blocchi si toccano di lato da una rampa all\'altra', () => {
    const intera = griglia('......###', '......#..', '#######..');
    expect(strada(intera, [8, 6])).toHaveLength(11);
    const d = dopoLaMossa(n, mossa(intera));
    expect(d.novita.carri).toBe(1);
    expect([...d.grid].some(Boolean)).toBe(false);
    // In diagonale non ci si tocca: la strada e' rotta.
    expect(strada(griglia('.......##', '.......#.', '#######..'), [8, 6])).toBe(null);
  });
  it('la strada piu\' corta sparisce, il resto rimane', () => {
    const d = dopoLaMossa(creaNovita({ tipi: ['carro'], rampe: [[8, 8]] }), mossa(griglia('...#.....', '#########')));
    expect(gridToString(d.grid).split('\n').slice(7)).toEqual(['...#.....', V]);
  });
});

describe('il crollo', () => {
  const n = creaNovita({ tipi: ['crollo'] });
  it('senza eliminazioni non cade niente', () => {
    const g = griglia('#........', V, V);
    expect(dopoLaMossa(n, mossa(g)).grid).toBe(g);
  });
  it('cadendo chiude un\'altra riga e la toglie, e i massi non si muovono', () => {
    const g = griglia('........#', V, '########.');
    g[idx(2, 0)] = MASSO; g[idx(1, 0)] = 3;
    const d = dopoLaMossa(n, mossa(g, { gruppi: [{ type: 'row' }] }));
    expect(d.novita.crolli).toBe(1);
    expect(d.gruppi.map((x) => x.type)).toEqual(['row']);
    expect([d.grid[idx(2, 0)], d.grid[idx(1, 0)], d.grid[idx(8, 0)]]).toEqual([MASSO, 3, 0]);
  });
});

describe('gli spettatori', () => {
  it('si siedono solo se c\'e\' posto', () => {
    const n = creaNovita({ tipi: ['spettatori'], ospiti: [0, 1] });
    expect(dopoLaMossa(n, mossa(griglia(V))).novita).toMatchObject({ seduti: 0, ospiti: [] });
    expect(dopoLaMossa(n, mossa(griglia('GGGGGGGGG'))).novita).toMatchObject({ seduti: 2, ospiti: [] });
  });
});

describe('gli imprevisti', () => {
  it('il fiume sale, conta come pieno, e scende quando si chiude qualcosa', () => {
    const su = dopoLaMossa(creaNovita({ tipi: ['fiume'], ogni: 1 }), mossa(griglia('#........')));
    expect(su.novita.livello).toBe(1);
    expect(su.grid[idx(8, 0)]).toBe(1); expect(su.grid[idx(8, 1)]).toBe(ACQUA);
    const giu = dopoLaMossa({ ...su.novita, ogni: 5, fra: 5 }, mossa(su.grid, { gruppi: [{ type: 'col' }] }));
    expect(giu.novita.livello).toBe(0); expect(giu.grid[idx(8, 1)]).toBe(0);
  });
  it('il vento sposta di una casella e poi cambia verso', () => {
    const d = dopoLaMossa(creaNovita({ tipi: ['vento'], ogni: 1 }), mossa(griglia('##......#')));
    expect(gridToString(d.grid).split('\n')[8]).toBe('.##.....#');
    expect(d.novita.verso).toBe(-1);
  });
  it('la sabbia riempie due caselle, e non e\' una bomba', () => {
    const d = dopoLaMossa(creaNovita({ tipi: ['sabbia'], ogni: 1 }), mossa(griglia(V)));
    expect([...d.grid].filter((v) => v === SABBIA)).toHaveLength(2);
    expect(eBomba(SABBIA)).toBe(false); expect(coloreDi(SABBIA)).toBe(0);
  });
});

describe('nel motore', () => {
  const gioca = (s) => { const i = s.hand.findIndex(Boolean); const [r, c] = allPlacements(s.grid, s.hand[i].shape)[0]; return placePiece(s, i, r, c, 0); };
  it('senza novita\' il film e\' vuoto e non c\'e\' stato in piu\'', () => {
    const s = gioca(createGame({ seed: 7, now: 0 }));
    expect(s.novita).toBe(null); expect(s.lastMove.film).toEqual([]);
  });
  it('una partita con la novita\' si salva e si riprende uguale', () => {
    let s = createGame({ seed: 7, now: 0, novita: { tipi: ['fiume'], ogni: 2 } });
    for (let k = 0; k < 5; k += 1) s = gioca(s);
    const r = deserializeGame(JSON.parse(JSON.stringify(serializeGame(s))));
    expect(r.novita).toEqual(s.novita);
    expect([...gioca(r).grid]).toEqual([...gioca(s).grid]);
  });
  it('lo spettatore sta sempre sulla stessa casella del pezzo', () => {
    const p = createGame({ seed: 3, now: 0 }).hand[0];
    expect(ospiteDelPezzo({ ...p, uid: 'altro' })).toBe(ospiteDelPezzo(p));
  });
});
