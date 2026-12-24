import { describe, it, expect } from 'vitest';
import { QUADRI } from '../src/config/quadri.js';
import { iniziaQuadro } from '../src/core/quadro.js';
import { serializeGame } from '../src/core/engine.js';
import {
  firmaDi, partitaRiprendibile, voceDelLivello, USCITA_DEI_LIVELLI_RIFATTI,
} from '../src/state/livelloAMeta.js';

/** PO-064: una partita di un livello che non c'e' piu' non si riprende, su nessuno dei trecento. */
const PRIMA = USCITA_DEI_LIVELLI_RIFATTI - 3600e3;
const DOPO = USCITA_DEI_LIVELLI_RIFATTI + 3600e3;
const riprese = (voceDi) => QUADRI.filter((q) => partitaRiprendibile(voceDi(q), q)).length;
const partita = (q, now) => serializeGame(iniziaQuadro(q, { now }));

describe('il livello lasciato a meta\'', () => {
  it('quello di adesso si riprende, anche con l\'orologio del telefono indietro', () => {
    expect(riprese((q) => voceDelLivello(q, iniziaQuadro(q, { now: DOPO })))).toBe(QUADRI.length);
    expect(riprese((q) => voceDelLivello(q, iniziaQuadro(q, { now: 0 })))).toBe(QUADRI.length);
  });
  it('scritto dalla 2.1.0 su un livello suo, si riprende', () => {
    expect(riprese((q) => ({ numero: q.numero, firma: firmaDi(q), partita: partita(q, DOPO) }))).toBe(QUADRI.length);
  });
  it('scritto prima della 2.1.0 (senza firma) ricomincia, con o senza novita\'', () => {
    expect(riprese((q) => ({ numero: q.numero, partita: partita(q, PRIMA) }))).toBe(0);
  });
  it('vecchio ma riscritto dalla 2.1.0 con la firma nuova: ricomincia', () => {
    expect(riprese((q) => ({ numero: q.numero, firma: firmaDi(q), partita: partita(q, PRIMA) }))).toBe(0);
  });
  it('con le mosse gia\' finite non si riprende mai', () => {
    const limitati = QUADRI.filter((q) => q.maxMosse);
    const finita = (q) => { const p = iniziaQuadro(q, { now: DOPO }); return { ...p, stats: { ...p.stats, moves: q.maxMosse } }; };
    expect(limitati.filter((q) => partitaRiprendibile(voceDelLivello(q, finita(q)), q))).toEqual([]);
  });
});
