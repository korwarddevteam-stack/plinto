/** Le novita' delle opere (PO-058, prototipo): regole pure, e spente se il livello non le chiede. */
import { describe, it, expect } from 'vitest';
import { findCompletedGroups, gridFromString, gridToString, idx, MASSO, ACQUA, SABBIA, FONTANA, MATTONE, CREPATO, PICCIONE, eBomba, coloreDi, svuotaCelle } from '../src/core/grid.js';
import { creaNovita, dopoLaMossa, strada, ospiteDelPezzo } from '../src/core/novita.js';
import { createGame, placePiece, scavaCella, serializeGame, deserializeGame } from '../src/core/engine.js';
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

describe('due novita\' insieme', () => {
  it('sull\'acqua il carro non passa, e dove c\'e\' acqua non si chiude niente', () => {
    const g = griglia('####.####'); g[idx(8, 4)] = ACQUA;
    expect(strada(g, [8, 8])).toBe(null);
    expect(findCompletedGroups(g)).toEqual([]);
  });
  it('quando passa un carro il fiume scende', () => {
    const n = creaNovita({ tipi: ['carro', 'fiume'], rampe: [[7, 7]], ogni: 5, livello: 1 });
    const d = dopoLaMossa(n, mossa(griglia('#########', V)));
    expect(d.novita).toMatchObject({ carri: 1, livello: 0 });
    expect(d.film.map((p) => p.tipo)).toEqual(['carro', 'sparisce', 'acqua']);
  });
  it('se il vento chiude una colonna, la Torre crolla', () => {
    // Otto caselle della seconda colonna sono piene, la nona ci arriva col vento; il blocco sopra il vuoto cade.
    const g = griglia(...Array(9).fill(V));
    for (let r = 0; r < 9; r += 1) g[idx(r, r === 4 ? 0 : 1)] = 2;
    for (let r = 0; r < 9; r += 1) if (r !== 4) g[idx(r, 2)] = MASSO;
    g[idx(2, 5)] = 3;
    const d = dopoLaMossa(creaNovita({ tipi: ['crollo', 'vento'], ogni: 1 }), mossa(g));
    expect(d.film.map((p) => p.tipo)).toEqual(['vento', 'chiude', 'cade']);
    expect(d.grid[idx(8, 6)]).toBe(3);
  });
  it('lo spettatore del blocco coperto dalla sabbia si siede lo stesso', () => {
    const n = creaNovita({ tipi: ['spettatori', 'sabbia'], ospiti: [0], ogni: 1 });
    const prima = griglia('GGGGGGGGG'); const m = mossa(prima);
    for (let k = 1; k < 40; k += 1) {
      const d = dopoLaMossa(n, { ...m, mosse: k });
      expect(d.novita).toMatchObject({ seduti: 1, ospiti: [] });
    }
  });
  it('il piccone porta via anche lo spettatore, e non lo fa sedere', () => {
    const s = createGame({ seed: 5, now: 0, novita: { tipi: ['spettatori'], ospiti: [40] }, grigliaIniziale: griglia('#........', V, V, V, V) });
    s.grid[40] = 3;
    expect(scavaCella(s, 40).novita.ospiti).toEqual([]);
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

describe('il piccone nel fiume (PO-067, PO-068)', () => {
  const scava = (livello, riga) => {
    const s = createGame({ seed: 7 });
    const grid = griglia('#........', V, '#........');
    return scavaCella({ ...s, grid, novita: { ...creaNovita({ tipi: ['fiume'], ogni: 5 }), livello } }, idx(riga, 0));
  };
  it('nelle righe dell\'acqua non scava, e chi chiama non fa pagare il gettone (PO-068)', () => {
    expect(scava(2, 8)).toBeNull();
  });
  it('sopra l\'acqua, o senza acqua, resta vuota', () => {
    expect(scava(2, 6).grid[idx(6, 0)]).toBe(0);
    expect(scava(0, 8).grid[idx(8, 0)]).toBe(0);
  });
});

describe('le regole candidate per la Piazza (PO-092)', () => {
  const piena = (g, celle) => { for (const i of celle) g[i] = 2; return g; };
  it('la tessera compare dove sparisce un blocco del disegno, e una volta sola', () => {
    const disegno = Array(81).fill(0); disegno[0] = 4; disegno[40] = 4;
    const n = creaNovita({ tipi: ['mosaico'], disegno });
    const posata = piena(griglia(V), [0, 1, 40]); const svuotata = piena(griglia(V), [40]);
    const d = dopoLaMossa(n, mossa(svuotata, { posata }));
    expect(d.novita.messe).toEqual([0]);
    expect(d.film.map((p) => [p.tipo, p.finito])).toEqual([['tessere', false]]);
    expect(dopoLaMossa(d.novita, mossa(svuotata, { posata })).novita.messe).toEqual([0]);
  });
  it('la fontana si accende con otto caselle piene intorno, e le svuota', () => {
    const g = griglia(V); g[20] = FONTANA; piena(g, [10, 11, 12, 19, 21, 28, 29]);
    const n = creaNovita({ tipi: ['fontane'] });
    expect(dopoLaMossa(n, mossa(g)).novita.accese).toEqual([]);
    const conPiccione = g.slice(); conPiccione[30] = PICCIONE;
    expect(dopoLaMossa(n, mossa(conPiccione)).novita.accese).toEqual([]);
    piena(g, [30, 80]);
    const d = dopoLaMossa(n, mossa(g));
    expect(d.novita.accese).toEqual([20]);
    expect([...d.grid].flatMap((v, i) => (v ? [i] : []))).toEqual([20, 80]);
    // Gia' accesa: riempirla di nuovo non fa niente.
    expect(dopoLaMossa(d.novita, mossa(g)).film).toEqual([]);
  });
  it('il mattone si crepa, poi se ne va, e chiude la riga come un blocco', () => {
    const g = griglia('####B####');
    const righe = findCompletedGroups(g); expect(righe).toHaveLength(1);
    const a = svuotaCelle(g, righe[0].cells);
    expect(a.grid[idx(8, 4)]).toBe(CREPATO); expect(a.clearedCells).toHaveLength(8);
    expect(svuotaCelle(a.grid, [idx(8, 4)]).grid[idx(8, 4)]).toBe(0);
    for (const v of [FONTANA, MATTONE, CREPATO, PICCIONE]) { expect(eBomba(v)).toBe(false); expect(coloreDi(v)).toBe(0); }
  });
  it('il piccione arriva quando dice, ferma la riga e vola via se gli appoggi accanto', () => {
    const n = creaNovita({ tipi: ['piccioni'], ogni: 2 });
    const uno = dopoLaMossa(n, mossa(griglia(V), { celle: [0] }));
    expect(uno.film).toEqual([]); expect(uno.novita.fra).toBe(1);
    const due = dopoLaMossa(uno.novita, mossa(griglia(V), { celle: [0], mosse: 2 }));
    const dove = due.grid.indexOf(PICCIONE); expect(dove).toBeGreaterThan(1); expect(due.novita.fra).toBe(2);
    const g = griglia('########.'); g[80] = PICCIONE;
    expect(findCompletedGroups(g)).toEqual([]);
    expect(dopoLaMossa(n, mossa(g, { celle: [79] })).grid[80]).toBe(0);
    expect(dopoLaMossa(n, mossa(g, { celle: [70] })).grid[80]).toBe(PICCIONE);
  });
  it('una partita salvata riprende uguale', () => {
    const p = createGame({ seed: 7, novita: { tipi: ['mattoni', 'piccioni'], ogni: 3 }, grigliaIniziale: griglia('B.B......') });
    expect(p.novita.mattoni).toBe(2);
    const q = deserializeGame(JSON.parse(JSON.stringify(serializeGame(p))));
    expect(q.novita).toEqual(p.novita); expect([...q.grid]).toEqual([...p.grid]);
  });
});
