import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { noteDellaSigla, DURATA, BATTUTA } from '../src/audio/sigla.js';
import testiIt from '../src/i18n/it.js';
import testiEn from '../src/i18n/en.js';

/** Lo spartito della sigla (PO-100). Se SUONA lo dice `npm run e2e-sigla`; se e' bella, un orecchio. */
describe('la sigla', () => {
  const note = noteDellaSigla();

  it('ogni nota sta nel giro e nella tonalita del gioco', () => {
    // Do maggiore: le stesse note della pentatonica dei suoni, piu' Fa e Si. Una nota fuori non rompe
    // niente, stona e basta, ed e' il difetto che nessuno segnala.
    const doMaggiore = new Set([0, 2, 4, 5, 7, 9, 11]);
    expect(note.length).toBeGreaterThan(100);
    for (const n of note) {
      expect(doMaggiore.has(n.midi % 12), `nota ${n.midi} a ${n.t} s`).toBe(true);
      expect(n.t >= 0 && n.t < DURATA && n.durata > 0 && n.volume > 0).toBe(true);
    }
  });

  it('non ha buchi: ogni battuta ha il suo basso, e la melodia respira', () => {
    const battute = DURATA / BATTUTA;
    const conta = (voce) => Array.from({ length: battute }, (_, k) => note
      .filter((n) => n.voce === voce && Math.floor(n.t / BATTUTA) === k).length);
    expect(conta('basso').every((n) => n > 0)).toBe(true);
    expect(conta('corda').filter((n) => n === 0)).toHaveLength(2);
  });

  it('la coda dell ultima nota sta nel secondo che si somma all inizio', () => {
    expect(Math.max(...note.map((n) => n.t + n.durata))).toBeLessThan(DURATA + 1);
  });

  it('l aiuto la racconta e le impostazioni la spengono, in tutte e due le lingue', () => {
    for (const testi of [testiIt, testiEn]) {
      expect(testi.aiuto.sigla).toBeTruthy();
      expect(testi.impostazioni.musica).toBeTruthy();
    }
    expect(readFileSync(new URL('../src/ui/schermate/ComeSiGioca.jsx', import.meta.url), 'utf8')).toMatch(/aiuto\.sigla/);
  });
});
