import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  QUADRI, ATTI, OPERE, TOTALE_QUADRI, operaDelQuadro, operaSuccessiva, attiDellOpera,
  livelliDellOpera, attoDelQuadro,
} from '../src/config/quadri.js';
import * as ponte from '../src/config/opere/ponte.js';
import * as torre from '../src/config/opere/torre.js';
import * as arena from '../src/config/opere/arena.js';
import {
  quadroSbloccato, apertoPerInsistenza, prossimoQuadro, riepilogoPercorso, riepilogoAtto,
  operaCompletata, superatiNellOpera, operaDaAnnunciare, chiaveAvviso, TENTATIVI_PER_APRIRE,
} from '../src/persistence/progressi.js';
import { gridFromString, findCompletedGroups } from '../src/core/grid.js';

/**
 * LE OPERE: il Ponte (livelli 1-100) e la Torre (101-200).
 *
 * Tre promesse, ognuna con la sua prova:
 *   1. il Ponte resta quello pubblicato, livello per livello;
 *   2. la Torre si apre solo finendo TUTTO il Ponte, ogni livello con la spunta;
 *   3. conteggi, atti e festa finale si leggono opera per opera.
 */

/** Progressi finti: i livelli indicati superati, con un tentativo ciascuno. */
function superati(numeri, extra = {}) {
  const p = {};
  for (const n of numeri) p[n] = { mosse: 10, punteggio: 100, tentativi: 1 };
  return { ...p, ...extra };
}
const intervallo = (da, a) => Array.from({ length: a - da + 1 }, (_, i) => da + i);

describe('i livelli pubblicati non cambiano', () => {
  // Fino alla 2.0.1 qui c'erano le impronte dei livelli della 1.19.4, 1.22.0 e 1.23.0. Con le novita'
  // delle opere i trecento livelli si sono rifatti: scelta del proprietario, «A+B», 24 dicembre 2026
  // (PO-059). Da qui in avanti vale la regola di sempre: se un'impronta cambia, si rimettono i
  // livelli com'erano, non si aggiorna il numero.
  it.each([
    ['ponte', ponte, '4a77d80271d0b6499f1448ea59b38d4fb5c6d2b5777aa090acd4ea218208ab4a'],
    ['torre', torre, '9dd41216394e17ae689bb99545c0f16063080acb577c590566d77313e9db0009'],
    ['arena', arena, '2f28e6e885aca2412bee1e63321007048140a130c11167839a2e55305e29559a'],
  ])('%s: i cento livelli sono quelli generati', (_, opera, attesa) => {
    expect(opera.QUADRI).toHaveLength(100);
    expect(createHash('sha256').update(JSON.stringify(opera.QUADRI)).digest('hex')).toBe(attesa);
  });

  it('i massi vivono solo nella Torre', () => {
    for (const q of [...ponte.QUADRI, ...arena.QUADRI]) expect(q.griglia ?? '', `livello ${q.numero}`).not.toContain('M');
  });

  it('il generatore si rifiuta di riscrivere un\'opera pubblicata', () => {
    const generatore = readFileSync(new URL('../tools/genera-livelli.mjs', import.meta.url), 'utf8');
    expect(generatore).toMatch(/if \(!tratto && PUBBLICATE\[opera\]\) throw/);
  });
});

describe('le novita\' delle opere (PO-059)', () => {
  const SUE = { ponte: ['carro', 'fiume'], torre: ['crollo', 'vento'], arena: ['spettatori', 'sabbia'] };
  const opere = Object.entries({ ponte, torre, arena });
  const di = (q) => q.novita?.tipi ?? [];

  it('ogni opera ha solo le sue, e tutte e due', () => {
    for (const [id, o] of opere) expect([...new Set(o.QUADRI.flatMap(di))].sort(), id).toEqual([...SUE[id]].sort());
  });

  it('la prima si impara da sola nel primo capitolo, la seconda da sola nel terzo, insieme dal quarto', () => {
    for (const [id, o] of opere) {
      const primo = (f) => o.ATTI.findIndex((a) => a.id === o.QUADRI.find(f).atto);
      expect(primo((q) => di(q).includes(SUE[id][0])), id).toBe(0);
      expect(primo((q) => di(q).includes(SUE[id][1])), id).toBe(2);
      expect(primo((q) => di(q).length === 2), id).toBe(3);
    }
  });

  it('chi chiede un carro, un crollo o degli spettatori ha la novita\' che serve', () => {
    const serve = { carri: 'carro', crolli: 'crollo', spettatori: 'spettatori' };
    for (const [, o] of opere) for (const q of o.QUADRI) for (const { tipo } of q.obiettivi) {
      if (serve[tipo]) expect(di(q), `livello ${q.numero}`).toContain(serve[tipo]);
    }
  });

  it('nella griglia di partenza niente impedisce la prima strada', () => {
    for (const q of ponte.QUADRI) for (const [da, a] of q.novita?.rampe ?? []) {
      expect(Math.min(da, a), `livello ${q.numero}`).toBeGreaterThanOrEqual(0);
      expect(Math.max(da, a), `livello ${q.numero}`).toBeLessThan(9 - (q.novita.livello ?? 0));
    }
  });
});

describe('l opera appena aperta si annuncia una volta', () => {
  const ponteFatto = superati(intervallo(1, 100));

  it('la chiave della Torre resta quella gia\' scritta sui telefoni', () => {
    expect(chiaveAvviso('torre')).toBe('avvisoTorre');
  });

  it('solo se e\' aperta, non cominciata e non gia\' annunciata', () => {
    expect(operaDaAnnunciare({}, {})).toBeNull();
    expect(operaDaAnnunciare({}, superati(intervallo(1, 99)))).toBeNull();
    expect(operaDaAnnunciare({ avvisoTorre: false }, ponteFatto).id).toBe('torre');
    expect(operaDaAnnunciare({ avvisoTorre: true }, ponteFatto)).toBeNull();
    expect(operaDaAnnunciare({}, superati(intervallo(1, 101)))).toBeNull();
  });

  it('ogni opera dopo la prima ha i testi dell avviso e della festa, in due lingue', async () => {
    for (const lingua of ['it', 'en']) {
      const testi = (await import(`../src/i18n/${lingua}.js`)).default;
      for (const { id } of OPERE.slice(1)) {
        for (const [nome, testo] of Object.entries({
          avviso: testi.avvisoOpera.testi[id], titolo: testi.trionfo.titoli[id],
          aperta: testi.trionfo.aperta[id], vai: testi.trionfo.vai[id],
          chiusa: testi.quadri.operaChiusa[id], nome: testi.opere[id],
        })) expect(typeof testo, `${lingua}, ${id}: ${nome}`).toBe('string');
      }
    }
  });
});

describe('le opere in fila', () => {
  it('la Torre subito dopo il Ponte, cento livelli per opera, numeri senza buchi', () => {
    expect(OPERE.slice(0, 2).map((o) => o.id)).toEqual(['ponte', 'torre']);
    expect(OPERE[0]).toMatchObject({ da: 1, a: 100 });
    expect(OPERE[1]).toMatchObject({ da: 101, a: 200 });
    for (const o of OPERE) expect(livelliDellOpera(o), o.id).toBe(100);
    expect(TOTALE_QUADRI).toBe(OPERE.length * 100);
    QUADRI.forEach((q, i) => expect(q.numero).toBe(i + 1));
    expect(operaSuccessiva(OPERE[0]).id).toBe('torre');
    expect(operaSuccessiva(OPERE[OPERE.length - 1])).toBeNull();
  });

  it('ogni livello sta nell atto e nell opera giusti', () => {
    for (const q of QUADRI) {
      const opera = operaDelQuadro(q.numero);
      const atto = attoDelQuadro(q.numero);
      expect(atto.id).toBe(q.atto);
      expect(atto.opera).toBe(opera.id);
    }
    for (const opera of OPERE) {
      const atti = attiDellOpera(opera);
      expect(atti).toHaveLength(7);
      expect(atti[0].da).toBe(opera.da);
      expect(atti[atti.length - 1].a).toBe(opera.a);
    }
    expect(new Set(ATTI.map((a) => a.id)).size).toBe(ATTI.length);
  });

  it('nella Torre ogni livello senza crollo ha massi, e nessuna griglia parte con un gruppo chiuso o fatto solo di massi', () => {
    for (const q of torre.QUADRI) {
      // Dove c'e' il crollo la Torre parte dalle macerie: i massi ci sono solo in alcune (PO-059).
      if (!q.novita?.tipi.includes('crollo')) expect(q.griglia, `livello ${q.numero}`).toContain('M');
      const g = gridFromString(q.griglia, 3);
      expect(findCompletedGroups(g), `livello ${q.numero}`).toEqual([]);
      for (let r = 0; r < 9; r += 1) {
        const riga = q.griglia.split('\n')[r];
        expect(riga, `livello ${q.numero}, riga ${r}`).not.toBe('MMMMMMMMM');
      }
    }
  });
});

describe('la Torre si apre solo finendo tutto il Ponte', () => {
  it('chiusa all inizio, chiusa con 99 livelli del Ponte, aperta con tutti e 100', () => {
    expect(quadroSbloccato(101, {})).toBe(false);
    expect(quadroSbloccato(101, superati(intervallo(1, 99)))).toBe(false);
    expect(quadroSbloccato(101, superati(intervallo(1, 100)))).toBe(true);
    expect(operaCompletata(OPERE[0], superati(intervallo(1, 100)))).toBe(true);
  });

  it('un livello del Ponte lasciato indietro tiene chiusa la Torre, anche vincendo il centesimo', () => {
    const progressi = superati(intervallo(1, 100).filter((n) => n !== 37));
    expect(quadroSbloccato(101, progressi)).toBe(false);
    expect(superatiNellOpera(OPERE[0], progressi)).toBe(99);
  });

  it('l insistenza non apre la Torre: otto tentativi sul centesimo non bastano', () => {
    const progressi = superati(intervallo(1, 99), { 100: { tentativi: TENTATIVI_PER_APRIRE } });
    expect(quadroSbloccato(101, progressi)).toBe(false);
    expect(apertoPerInsistenza(101, progressi)).toBe(false);
  });

  it('dentro la Torre vale la regola di sempre, insistenza compresa', () => {
    const ponteFatto = intervallo(1, 100);
    expect(quadroSbloccato(102, superati(ponteFatto))).toBe(false);
    expect(quadroSbloccato(102, superati([...ponteFatto, 101]))).toBe(true);
    const insistito = superati(ponteFatto, { 101: { tentativi: TENTATIVI_PER_APRIRE } });
    expect(quadroSbloccato(102, insistito)).toBe(true);
    expect(apertoPerInsistenza(102, insistito)).toBe(true);
  });
});

describe('da dove si riprende', () => {
  it('Ponte finito: si riparte dal primo livello della Torre', () => {
    expect(prossimoQuadro(TOTALE_QUADRI, superati(intervallo(1, 100)))).toBe(101);
  });

  it('centesimo vinto con un buco dietro: si riprende dal buco, non da una Torre chiusa', () => {
    const progressi = superati(intervallo(1, 100).filter((n) => n !== 37));
    expect(prossimoQuadro(TOTALE_QUADRI, progressi)).toBe(37);
  });

  it('a meta Torre si riprende dopo l ultimo superato', () => {
    expect(prossimoQuadro(TOTALE_QUADRI, superati(intervallo(1, 130)))).toBe(131);
  });
});

describe('conteggi e feste, opera per opera', () => {
  it('il riepilogo del Ponte non conta i livelli della Torre', () => {
    const progressi = superati(intervallo(1, 110));
    const ponteR = riepilogoPercorso(progressi, livelliDellOpera(OPERE[0]), OPERE[0].da);
    expect(ponteR.superati).toBe(100);
    expect(ponteR.completo).toBe(true);
    const torreR = riepilogoPercorso(progressi, livelliDellOpera(OPERE[1]), OPERE[1].da);
    expect(torreR.superati).toBe(10);
    expect(torreR.completo).toBe(false);
  });

  it('gli atti si contano dentro la loro opera: la vetta e il settimo di sette', () => {
    const vetta = attoDelQuadro(200);
    const r = riepilogoAtto(vetta, null, superati(intervallo(1, 200)));
    expect(r.opera).toBe('torre');
    expect(r.indice).toBe(7);
    expect(r.totaleAtti).toBe(7);
    expect(r.intensita).toBe(3);
    expect(r.attiChiusi).toBe(7);
    expect(r.mancanti).toBe(0);
    const primoTorre = riepilogoAtto(attoDelQuadro(101), null, superati(intervallo(1, 100)));
    expect(primoTorre.indice).toBe(1);
    expect(primoTorre.mancanti).toBe(100);
  });
});

describe('massi e gradini si spiegano', () => {
  it('la guida nomina tutte le opere, e le regole hanno le sezioni di massi e gradini', async () => {
    const testiIt = (await import('../src/i18n/it.js')).default;
    const testiEn = (await import('../src/i18n/en.js')).default;
    for (const [lingua, testi] of [['it', testiIt], ['en', testiEn]]) {
      for (const { id } of OPERE) expect(testi.guida.percorso, lingua).toContain(`{${id}}`);
      for (const chiave of ['massiTitolo', 'massi', 'massiEccezioni', 'gradiniTitolo', 'gradini', 'gradiniEccezioni']) {
        expect(typeof testi.aiuto[chiave], `${lingua}: aiuto.${chiave}`).toBe('string');
      }
      expect(typeof testi.quadri.massiRegola, `${lingua}: quadri.massiRegola`).toBe('string');
      expect(typeof testi.a11y.cellaMasso, `${lingua}: a11y.cellaMasso`).toBe('string');
    }
    const regole = readFileSync(new URL('../src/ui/schermate/ComeSiGioca.jsx', import.meta.url), 'utf8');
    expect(regole).toContain("t('aiuto.massi')");
    expect(regole).toContain("t('aiuto.gradini')");
    const apertura = readFileSync(new URL('../src/ui/schermate/AperturaQuadro.jsx', import.meta.url), 'utf8');
    expect(apertura).toContain("t('quadri.massiRegola')");
  });
});
