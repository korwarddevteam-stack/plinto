/** La Sfida del giorno a trenta mosse (PO-073): vale per data, e i record non si mescolano. */
import { beforeEach, describe, expect, it } from 'vitest';
import { MOSSE_SFIDA, SFIDA_CORTA_DAL, chiudiAlLimite, giornoPiu, mosseDellaSfida } from '../src/core/sfida.js';
import { createGame } from '../src/core/engine.js';
import { registraSfida } from '../src/persistence/sfide.js';
import { loadRecords, recordGame, loadStats } from '../src/persistence/records.js';

const memoria = new Map();
beforeEach(() => {
  memoria.clear();
  globalThis.window = {
    localStorage: {
      getItem: (k) => memoria.get(k) ?? null,
      setItem: (k, v) => memoria.set(k, String(v)),
      removeItem: (k) => memoria.delete(k),
    },
  };
});

const dopo = (seed, mosse) => {
  const p = createGame({ seed, now: 0 });
  return { ...p, stats: { ...p.stats, moves: mosse }, lastMove: { gameOver: false } };
};
const primaDi = giornoPiu(SFIDA_CORTA_DAL, -1);

describe('la sfida a mosse', () => {
  it('il limite vale dal primo giorno nuovo in poi, mai per quelli gia\' giocati', () => {
    expect(mosseDellaSfida(SFIDA_CORTA_DAL)).toBe(MOSSE_SFIDA);
    expect(mosseDellaSfida('2031-05-02')).toBe(MOSSE_SFIDA);
    expect(mosseDellaSfida(primaDi)).toBe(null);
    expect(mosseDellaSfida('non un giorno')).toBe(null);
  });

  it('finisce alla trentesima mossa, non prima, e quelle di prima non finiscono', () => {
    expect(chiudiAlLimite(dopo(SFIDA_CORTA_DAL, MOSSE_SFIDA - 1)).status).toBe('playing');
    const fine = chiudiAlLimite(dopo(SFIDA_CORTA_DAL, MOSSE_SFIDA));
    expect(fine.status).toBe('over');
    expect(fine.lastMove.gameOver).toBe(true);
    expect(chiudiAlLimite(dopo(primaDi, 500)).status).toBe('playing');
  });

  it('il record delle sfide a mosse e quello delle sfide senza limite sono due', () => {
    registraSfida(9000, primaDi);
    registraSfida(700, SFIDA_CORTA_DAL);
    expect(loadRecords('sfida').best).toBe(9000);
    expect(loadRecords('sfida-corta').best).toBe(700);
    const riepilogo = { score: 800, bestChain: 3, bestMovePoints: 90, bestIntreccio: 2, moves: 30, clearedGroups: 9, boardClears: 0, durationMs: 1 };
    recordGame(riepilogo, 'sfida-corta');
    expect(memoria.has('plinto:records-sfida')).toBe(false);
    expect(loadRecords('libera').best).toBe(0);
    expect(loadStats().partite).toBe(1);
  });
});
