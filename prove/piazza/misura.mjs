/** Quanto sono difficili i livelli della prova, col metro dei livelli veri. Uso: node prove/piazza/misura.mjs [partite] */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { GRUPPI } from './livelli.js';
import { iniziaQuadro, statoQuadro, giocaNelQuadro } from '../../src/core/quadro.js';
import { preferenze, scegliMossa } from '../../src/sim/giocatore-quadri.mjs';
import { createRng } from '../../src/core/rng.js';

const LIVELLI = GRUPPI.flatMap((x) => x.livelli);
const PARTITE = Number(process.argv[2] ?? 60);
const LARGO = 60;

function gioca(k, seme) {
  const q = { ...LIVELLI[k], maxMosse: LARGO }; const rng = createRng(seme); const pref = preferenze(q);
  let s = iniziaQuadro(q, { now: 0 }); let film = 0;
  while (!statoQuadro(q, s).finito) {
    const m = scegliMossa(s, pref, rng); if (!m) break;
    s = giocaNelQuadro(q, s, m.handIndex, m.row, m.col, 0); film += s.lastMove.film.length > 0;
  }
  return { k, mosse: statoQuadro(q, s).completato ? s.stats.moves : Infinity, film, giocate: s.stats.moves };
}

if (!isMainThread) parentPort.on('message', ([k, seme]) => parentPort.postMessage(gioca(k, seme)));
else {
  const coda = LIVELLI.flatMap((_, k) => Array.from({ length: PARTITE }, (_x, i) => [k, 5000 + i * 77 + k]));
  const esiti = LIVELLI.map(() => []);
  await Promise.all(Array.from({ length: availableParallelism() }, () => new Promise((ok, ko) => {
    const w = new Worker(new URL(import.meta.url)); const dai = () => { if (coda.length) w.postMessage(coda.shift()); else { w.terminate(); ok(); } };
    w.on('message', (r) => { esiti[r.k].push(r); dai(); }); w.on('error', ko); dai();
  })));
  LIVELLI.forEach((q, k) => {
    const m = esiti[k].map((e) => e.mosse).sort((a, b) => a - b); const per = (p) => m[Math.ceil(p * PARTITE) - 1];
    const somma = (c) => esiti[k].reduce((s, e) => s + e[c], 0);
    console.log(`${q.numero} ${q.novita.tipi[0].padEnd(9)} tetto ${q.maxMosse}: ${Math.round(100 * m.filter((x) => x <= q.maxMosse).length / PARTITE)}%   50/65/80/95%: ${[0.5, 0.65, 0.8, 0.95].map(per).join('/')}   la regola si vede nel ${Math.round(100 * somma('film') / somma('giocate'))}% delle mosse`);
  });
}
