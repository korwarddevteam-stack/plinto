/**
 * L'Arena (PO-049): quello che ogni livello promette, controllato sui dati generati.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { QUADRI, ATTI } from '../src/config/opere/arena.js';
import * as torre from '../src/config/opere/torre.js';
import { gridFromString, findCompletedGroups, eMasso, eGradino } from '../src/core/grid.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../src/core/quadro.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';

const gradiniDi = (q) => q.obiettivi.find((o) => o.tipo === 'gradini')?.quanti ?? 0;

describe('i cento livelli dell Arena', () => {
  it('in ogni livello si costruisce almeno un gradino, e mai piu\' di sei', () => {
    // Oltre sei la gradinata non lascia posto ai pezzi: a sette ci arrivavano 15 partite
    // su 36, a otto nessuna (docs/sviluppo/RAPPORTO-PO-049.md).
    for (const q of QUADRI) {
      expect(gradiniDi(q), `livello ${q.numero}`).toBeGreaterThanOrEqual(1);
      expect(gradiniDi(q), `livello ${q.numero}`).toBeLessThanOrEqual(6);
    }
  });

  it('le griglie partono senza massi, senza gradini e senza gruppi gia\' chiusi', () => {
    for (const q of QUADRI) {
      if (!q.griglia) continue;
      const g = gridFromString(q.griglia, 3);
      expect(g.some((v) => eMasso(v) || eGradino(v)), `livello ${q.numero}`).toBe(false);
      expect(findCompletedGroups(g), `livello ${q.numero}`).toEqual([]);
    }
  });

  it('i gradini chiesti salgono di capitolo in capitolo, e il primo livello ne chiede uno', () => {
    const media = ATTI.map((a) => {
      const suoi = QUADRI.filter((q) => q.atto === a.id).map(gradiniDi);
      return suoi.reduce((s, v) => s + v, 0) / suoi.length;
    });
    for (let i = 1; i < media.length; i += 1) expect(media[i], ATTI[i].id).toBeGreaterThan(media[i - 1]);
    expect(gradiniDi(QUADRI[0])).toBe(1);
  });

  it('nessun livello dura piu\' di cinque mosse oltre il piu\' lungo della Torre', () => {
    const massimo = Math.max(...torre.QUADRI.map((q) => q.maxMosse));
    for (const q of QUADRI) expect(q.maxMosse, `livello ${q.numero}`).toBeLessThanOrEqual(massimo + 5);
  });

  it('l ultimo livello di ogni capitolo si puo\' vincere con le mosse date', () => {
    // Tutti e cento li ha giocati il generatore, e li rigioca `npm run livelli` nel gate:
    // qui un campione, perche' cento costano due minuti a ogni `npm test`.
    const impossibili = [];
    for (const q of ATTI.map((a) => QUADRI.find((l) => l.numero === a.a))) {
      const pref = preferenze(q);
      let vinto = false;
      for (let s = 0; s < 40 && !vinto; s += 1) {
        const rng = createRng(seedFromString(`arena-prova-${q.numero}-${s}`));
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
    const quanti = (id) => QUADRI.filter((q) => q.atto === id);
    expect(quanti('sotterranei')).toHaveLength(10);          // «Dieci livelli per imparare»
    expect(quanti('uscite')).toHaveLength(16);               // «Sedici livelli»
    expect(quanti('velario')).toHaveLength(8);               // «Gli ultimi otto»
    expect(Math.max(...quanti('sotterranei').map(gradiniDi))).toBe(2);
    expect(Math.max(...quanti('piano').map(gradiniDi))).toBe(3);   // «I primi con tre gradini»
    expect(Math.max(...quanti('podio').map(gradiniDi))).toBe(4);   // «Si arriva a quattro»
    expect(new Set(quanti('arcate').map(gradiniDi))).toEqual(new Set([4, 5]));
    expect(Math.max(...quanti('velario').map(gradiniDi))).toBe(6); // «fino a sei»
    const primoDoppio = QUADRI.find((q) => q.obiettivi.length > 1);
    expect(primoDoppio.atto).toBe('gradinate');              // «I primi con due obiettivi»
  });

  it('e\' pubblicata: il generatore si rifiuta di riscriverla', () => {
    const generatore = readFileSync(new URL('../tools/genera-arena.mjs', import.meta.url), 'utf8');
    expect(generatore).toMatch(/if \(!tratto && PUBBLICATA\) throw/);
    expect(generatore).toContain('const PUBBLICATA = true;');
  });
});
