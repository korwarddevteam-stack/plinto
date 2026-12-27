/**
 * Gli ESEMPI ANIMATI della presentazione (src/ui/Esempio.jsx).
 *
 * Un esempio disegnato male insegna la regola sbagliata, e nessuno se ne accorge leggendo il codice:
 * qui si controlla che ogni scena rispetti le regole che racconta, e che nessuna novita' resti
 * senza la sua. Nascono dal «non c'ho capito una mazza» del proprietario sul livello 3 della 2.1.0.
 */
import { describe, expect, it } from 'vitest';
import { SCENE } from '../src/ui/Esempio.jsx';
import { celleDa } from '../src/ui/MiniGriglia.jsx';
import { QUADRI } from '../src/config/quadri.js';
import it_ from '../src/i18n/it.js';
import en from '../src/i18n/en.js';

const piena = (riga) => !riga.includes('.');
const parole = (testo) => testo.split(/\s+/).filter(Boolean).length;

describe('esempi animati', () => {
  it('ogni novita usata nei livelli ha la sua scena, oppure e spiegata dal suo obiettivo', () => {
    const DALL_OBIETTIVO = { carro: 'carri', spettatori: 'spettatori', mosaico: 'tessere' };
    for (const quadro of QUADRI) {
      for (const tipo of quadro.novita?.tipi ?? []) {
        expect(SCENE[DALL_OBIETTIVO[tipo] ?? tipo], `livello ${quadro.numero}: ${tipo}`).toBeTruthy();
      }
      for (const { tipo } of quadro.obiettivi) {
        if (['carri', 'crolli', 'spettatori', 'gradini'].includes(tipo)) expect(SCENE[tipo], tipo).toBeTruthy();
        else expect(Boolean(SCENE[tipo]) || celleDa(tipo) !== undefined, tipo).toBe(true);
      }
    }
  });

  it('ogni fotogramma e una griglia di cinque righe da nove, e il fotogramma fermo esiste', () => {
    for (const [nome, scena] of Object.entries(SCENE)) {
      expect(scena.foto[scena.fermo], `${nome}: fermo`).toBeTruthy();
      for (const f of scena.foto) {
        expect(f.g, nome).toHaveLength(5);
        for (const riga of f.g) expect(riga, nome).toMatch(/^[1-6A-F.~:GoOmM]{9}$/);
        expect(f.ms, nome).toBeGreaterThan(100);
      }
    }
  });

  it('sparisce solo una riga piena: e la regola del gioco', () => {
    for (const [nome, scena] of Object.entries(SCENE)) {
      for (const f of scena.foto) {
        if (Array.isArray(f.via)) for (const r of f.via) expect(piena(f.g[r]), `${nome}, riga ${r}`).toBe(true);
      }
    }
  });

  it('il carro parte dal bordo sinistro, arriva al destro e cammina solo su blocchi vicini', () => {
    const { da, a, foto } = SCENE.carri;
    expect([da[1], a[1]]).toEqual([0, 8]);
    let prima = da;
    for (const f of foto) {
      const [r, c] = f.carro;
      const passo = Math.abs(r - prima[0]) + Math.abs(c - prima[1]);
      expect(passo, `salto a ${r},${c}`).toBeLessThanOrEqual(1);
      if (passo) expect(f.g[r][c], `carro sul vuoto in ${r},${c}`).not.toBe('.');
      prima = f.carro;
    }
    expect(prima).toEqual(a);
  });

  it('acqua e sabbia riempiono solo caselle vuote, e il vento sposta tutti di una casella', () => {
    const { foto: onde } = SCENE.fiume;
    for (const r of [3, 4]) {
      [...onde[2].g[r]].forEach((ch, c) => { if (ch !== '~') expect(ch).toBe(onde[0].g[r][c]); });
    }
    const { foto: sabbia } = SCENE.sabbia;
    const granelli = (f) => f.g.join('').split(':').length - 1;
    expect(sabbia.map(granelli)).toEqual([0, 2, 4]);
    const [prima, dopo] = SCENE.vento.foto;
    prima.g.forEach((riga, r) => expect(dopo.g[r]).toBe(`.${riga.slice(0, 8)}`));
  });

  it('le frasi della presentazione restano corte, in tutte e due le lingue', () => {
    for (const [lingua, testi] of Object.entries({ it: it_, en })) {
      const tutte = { ...testi.quadri.spiegazioni, ...testi.novita.regole };
      for (const [chiave, testo] of Object.entries(tutte)) {
        // Venti parole: si leggono in un'occhiata, accanto a una figura.
        expect(parole(testo), `${lingua} ${chiave}: "${testo}"`).toBeLessThanOrEqual(20);
      }
    }
  });
});
