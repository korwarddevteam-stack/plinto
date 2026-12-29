import { describe, expect, it } from 'vitest';
import { costruisciCase, sullaPiazza } from '../src/ui/tre/case.js';

/** PO-102: aprendo la Piazza, la citta' di chi ha gia' giocato non deve perdere case. */
describe("le case della citta' quando arriva la Piazza", () => {
  const prima = costruisciCase(false);
  const dopo = costruisciCase(true);

  it('a qualunque livello le case sono tante quante prima', () => {
    const quante = (elenco, posti) => elenco.slice(0, posti).filter((c) => !c.albero).length;
    expect(quante(prima, prima.length)).toBe(39);
    for (let posti = 0; posti <= prima.length; posti += 1) expect(quante(dopo, posti), `${posti} posti`).toBe(quante(prima, posti));
  });

  it('si sposta solo chi stava sul terreno della Piazza, e tutti sono fuori', () => {
    prima.forEach((c, i) => { if (!sullaPiazza(c.x, c.z)) expect(dopo[i]).toEqual(c); });
    expect(dopo.filter((c) => sullaPiazza(c.x, c.z))).toEqual([]);
  });

  it('nessuna casa sta sopra un\'altra', () => {
    dopo.forEach((a, i) => dopo.slice(i + 1).forEach((b) => {
      expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)), `${a.x},${a.z} e ${b.x},${b.z}`).toBeGreaterThanOrEqual(2.4);
    }));
  });
});
