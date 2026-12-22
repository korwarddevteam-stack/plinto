/**
 * I DIECI LIVELLI DI PROVA DELL'ARENA (PO-049): servono a far provare la regola dei gradini
 * al proprietario prima di costruire i cento. Non e' il generatore dell'opera: quello resta
 * tools/genera-quadri.mjs, e ci entrera' quando la regola e' confermata.
 *
 * Il numero di gradini e la griglia li decide la ricetta; il tetto di mosse si MISURA: il
 * giocatore artificiale gioca ogni livello 20 volte e il tetto e' quello che gli fa
 * raggiungere le riuscite chieste, piu' un AGIO: chi prova la regola la vede per la prima
 * volta, il giocatore artificiale no. Poi altre 20 partite, con un caso diverso, dicono quanto
 * riesce davvero: tarare e verificare sulle stesse partite darebbe sempre ragione.
 *
 * Uso: node tools/prova-arena.mjs   (i livelli si misurano in parallelo; scrive src/config/opere/arena-prova.js)
 */
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { iniziaQuadro, giocaNelQuadro, statoQuadro, MODALITA_QUADRI } from '../src/core/quadro.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';

const PARTITE = 20;
const TETTO_LARGO = 70;
const AGIO = 2;

const V = '.........';
const GRIGLIE = {
  vuota: null,
  pilastri: [V, V, '..#...#..', '..#...#..', '..#...#..', V, V, V, V],
  transenne: [V, V, V, '##.....##', V, V, '...###...', V, V],
  impalcatura: ['#.......#', '#.......#', V, '...###...', V, V, '##.....##', V, V],
};

// Si parte facile e poi si sale; niente massi. Ipotesi, finche' il proprietario non sceglie.
const RICETTA = [
  { quanti: 1, griglia: 'vuota', riuscite: 20 },
  { quanti: 2, griglia: 'vuota', riuscite: 19 },
  { quanti: 2, griglia: 'pilastri', riuscite: 18 },
  { quanti: 3, griglia: 'vuota', riuscite: 18 },
  { quanti: 3, griglia: 'transenne', riuscite: 17 },
  { quanti: 4, griglia: 'vuota', riuscite: 16 },
  { quanti: 4, griglia: 'transenne', riuscite: 15 },
  { quanti: 4, griglia: 'pilastri', riuscite: 14 },
  { quanti: 5, griglia: 'vuota', riuscite: 13 },
  { quanti: 5, griglia: 'impalcatura', riuscite: 12 },
];

/** Mosse usate per vincere, o null. */
function gioca(quadro, seme) {
  const rng = createRng(seedFromString(seme));
  const pref = preferenze(quadro);
  let partita = iniziaQuadro(quadro, { now: 0 });
  while (!statoQuadro(quadro, partita).finito) {
    const m = scegliMossa(partita, pref, rng);
    if (!m) return null;
    partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
  }
  return statoQuadro(quadro, partita).completato ? partita.stats.moves : null;
}
const giocate = (quadro, serie) => Array.from({ length: PARTITE },
  (_, k) => gioca(quadro, `arena-${serie}-${quadro.numero}-${k}`));

function misura(i) {
  const { quanti, griglia, riuscite } = RICETTA[i];
  const quadro = {
    numero: 201 + i, nome: `gradini${201 + i}`, atto: 'arenaProva',
    obiettivi: [{ tipo: 'gradini', quanti }], maxMosse: TETTO_LARGO,
    griglia: GRIGLIE[griglia]?.join('\n') ?? null,
  };
  const mosse = giocate(quadro, 'tara').filter((m) => m !== null).sort((a, b) => a - b);
  if (mosse.length < riuscite) throw new Error(`Livello ${quadro.numero}: ${mosse.length} riuscite su ${PARTITE} anche con ${TETTO_LARGO} mosse, ne servono ${riuscite}`);
  quadro.maxMosse = mosse[riuscite - 1] + AGIO;
  const verifica = giocate(quadro, 'verifica').filter((m) => m !== null).length;
  const riga = `${quadro.numero}  gradini ${quanti}  ${griglia.padEnd(12)} mosse ${String(quadro.maxMosse).padStart(2)}  `
    + `(la piu' veloce ${mosse[0]}, di solito ${mosse[mosse.length >> 1]})  verifica ${verifica}/${PARTITE}`;
  return { quadro, riga };
}

if (!isMainThread) {
  parentPort.on('message', (i) => parentPort.postMessage({ i, ...misura(i) }));
} else {
  const fatti = [];
  let prossimo = RICETTA.length - 1;   // dai piu' lunghi
  await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((ok, ko) => {
    const w = new Worker(new URL(import.meta.url));
    const dai = () => { if (prossimo >= 0) { w.postMessage(prossimo); prossimo -= 1; } else { w.terminate(); ok(); } };
    w.on('message', (m) => { fatti[m.i] = m; dai(); });
    w.on('error', ko);
    dai();
  })));
  for (const { riga } of fatti) console.log(riga);
  const quadri = fatti.map((f) => f.quadro);
  writeFileSync(new URL('../src/config/opere/arena-prova.js', import.meta.url), `/**
 * Dieci livelli di PROVA dell'Arena, scritti da tools/prova-arena.mjs. Non sono in ELENCO
 * (src/config/quadri.js): il gioco pubblicato non li vede.
 */
export const MODALITA_TARATURA = ${JSON.stringify(MODALITA_QUADRI)};

export const QUADRI = ${JSON.stringify(quadri, null, 2)};

export const ATTI = [{ id: 'arenaProva', da: 201, a: ${200 + quadri.length} }];
`);
}
