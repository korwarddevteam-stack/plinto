import { describe, it, expect } from 'vitest';
import {
  createGame, placePiece, scavaCella, serializeGame, deserializeGame,
} from '../src/core/engine.js';
import {
  GRADINO, eBomba, coloreDi, conBomba, idx, isEmpty, gridFromString, gridToString,
  gradiniPosati, findCompletedGroups,
} from '../src/core/grid.js';
import { getShape } from '../src/core/shapes.js';
import { iniziaQuadro, statoQuadro } from '../src/core/quadro.js';

/**
 * I GRADINI, la meccanica dell'Arena: «completa la riga in fondo: diventa un gradino di
 * pietra e resta li'. Poi quella sopra» (scelta del proprietario, 22 dicembre 2026).
 */

const V = '.........\n';
/** Partita con la griglia data (le ultime righe; sopra e' vuota) e pezzi da una casella. */
function scenario(righe, gradinata = true) {
  const testo = V.repeat(9 - righe.length) + righe.join('\n');
  const p1 = (i) => ({ uid: `t${i}`, shapeId: 'p1', shape: getShape('p1'), color: 1, bombe: [] });
  return { ...createGame({ seed: 11, gradinata }), grid: gridFromString(testo), hand: [p1(0), p1(1), p1(2)] };
}
const riga = (s, r) => gridToString(s.grid).split('\n')[r];

describe('il gradino', () => {
  it('la riga in fondo, completata, diventa pietra e resta', () => {
    const dopo = placePiece(scenario(['########.']), 0, 8, 8);
    expect(riga(dopo, 8)).toBe('GGGGGGGGG');
    expect(gradiniPosati(dopo.grid)).toBe(1);
    expect(dopo.stats.clearedRows).toBe(1);
    expect(dopo.stats.clearedCells).toBe(0);
    expect(dopo.lastMove.righePosate).toEqual([8]);
    expect(findCompletedGroups(dopo.grid)).toEqual([]);
  });

  it('fuori dall Arena la stessa mossa svuota la riga, come sempre', () => {
    const dopo = placePiece(scenario(['########.'], false), 0, 8, 8);
    expect(riga(dopo, 8)).toBe('.........');
    expect(dopo.stats.clearedCells).toBe(9);
  });

  it('dopo il primo tocca alla riga sopra', () => {
    const dopo = placePiece(scenario(['########.', 'GGGGGGGGG']), 0, 7, 8);
    expect(gradiniPosati(dopo.grid)).toBe(2);
  });

  it('una riga chiusa prima del suo turno sparisce e non e un gradino', () => {
    const dopo = placePiece(scenario(['########.', '#........']), 0, 7, 8);
    expect(riga(dopo, 7)).toBe('.........');
    expect(riga(dopo, 8)).toBe('#........');
    expect(gradiniPosati(dopo.grid)).toBe(0);
  });

  it('due righe di turno chiuse insieme sono due gradini', () => {
    const s = scenario(['########.', '########.']);
    s.hand[0] = { ...s.hand[0], shapeId: 'v2', shape: { id: 'v2', cells: [[0, 0], [1, 0]], width: 1, height: 2 } };
    const dopo = placePiece(s, 0, 7, 8);
    expect(gradiniPosati(dopo.grid)).toBe(2);
    expect(dopo.lastMove.righePosate).toEqual([8, 7]);
  });

  it('chiusa insieme a una colonna, la riga resta e la colonna sparisce', () => {
    const dopo = placePiece(scenario([...Array(8).fill('........#'), '########.']), 0, 8, 8);
    expect(riga(dopo, 8)).toBe('GGGGGGGGG');
    for (let r = 0; r < 8; r += 1) expect(dopo.grid[idx(r, 8)]).toBe(0);
    expect(dopo.stats.clearedCells).toBe(8);
  });

  it('un gradino aiuta a chiudere le colonne', () => {
    const dopo = placePiece(scenario([V.trim(), ...Array(7).fill('#........'), 'GGGGGGGGG']), 0, 0, 0);
    expect(dopo.stats.clearedCols).toBe(1);
    expect(riga(dopo, 8)).toBe('GGGGGGGGG');
  });

  it('un quadrante con dentro un gradino non si chiude piu: si puo arrivare al terzo', () => {
    // Senza questa regola le tre caselle sparivano appena messe, e la terza riga non si
    // completava quasi mai (2 partite su 36).
    const dopo = placePiece(scenario(['##.......', 'GGGGGGGGG', 'GGGGGGGGG']), 0, 6, 2);
    expect(riga(dopo, 6)).toBe('###......');
    expect(dopo.stats.clearedQuadrants).toBe(0);
  });

  it('un quadrante senza gradini si chiude ancora', () => {
    const dopo = placePiece(scenario(['###......', '###......', '##.......', 'GGGGGGGGG', 'GGGGGGGGG', 'GGGGGGGGG']), 0, 5, 2);
    expect(dopo.stats.clearedQuadrants).toBe(1);
  });

  it('resiste a bombe e piccone, non ha colore, non impedisce la griglia svuotata', () => {
    const s = scenario(['########.', 'GGGGGGGGG', 'GGGGGGGGG'].concat([]));
    s.grid[idx(6, 0)] = conBomba(2);
    const dopo = placePiece(s, 0, 6, 8);
    expect(gradiniPosati(dopo.grid)).toBe(3);
    expect(scavaCella(dopo, idx(8, 0))).toBeNull();
    expect(coloreDi(GRADINO)).toBe(0);
    expect(eBomba(GRADINO)).toBe(false);
    expect(isEmpty(dopo.grid)).toBe(true);
  });

  it('salvando e riprendendo, la gradinata continua', () => {
    const s = placePiece(scenario(['########.']), 0, 8, 8);
    const ripresa = deserializeGame(JSON.parse(JSON.stringify(serializeGame(s))));
    expect(ripresa.gradinata).toBe(true);
    expect(gradiniPosati(ripresa.grid)).toBe(1);
    expect(deserializeGame({ ...serializeGame(s), gradinata: undefined }).gradinata).toBe(false);
  });

  it('l obiettivo conta i gradini e accende la regola nel livello', () => {
    const quadro = { numero: 201, obiettivi: [{ tipo: 'gradini', quanti: 2 }], maxMosse: 20 };
    const p = iniziaQuadro(quadro, { now: 0 });
    expect(p.gradinata).toBe(true);
    const due = { ...p, grid: gridFromString(`${V.repeat(7)}GGGGGGGGG\nGGGGGGGGG`) };
    expect(statoQuadro(quadro, p).completato).toBe(false);
    expect(statoQuadro(quadro, due).completato).toBe(true);
    expect(iniziaQuadro({ ...quadro, obiettivi: [{ tipo: 'righe', quanti: 2 }] }).gradinata).toBe(false);
  });
});
