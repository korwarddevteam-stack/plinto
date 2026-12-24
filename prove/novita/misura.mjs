/**
 * Quanto sono difficili i livelli della prova: un giocatore artificiale gioca ognuno N volte.
 * E' lo stesso metro dei livelli veri (`valuta`), piu' un termine per la novita'. Vede solo la mano
 * che ha, un pezzo alla volta con due di prospettiva.   Uso: node prove/novita/misura.mjs [partite] [id]
 */
import { PROPOSTE } from './livelli.js';
import { iniziaQuadro, statoQuadro, haGradinata } from '../../src/core/quadro.js';
import { placePiece } from '../../src/core/engine.js';
import { allPlacements, placeShape, findCompletedGroups, svuotaCelle, righeDaPosare, idx, eFisso, gradiniPosati } from '../../src/core/grid.js';
import { haNovita, dopoLaMossa, rampa, vicine, ospiteDelPezzo } from '../../src/core/novita.js';
import { preferenze, valuta } from '../../src/sim/giocatore-quadri.mjs';
import { createRng } from '../../src/core/rng.js';

const PARTITE = Number(process.argv[2] ?? 30); const SOLO = process.argv[3];

/** Quante caselle vuote mancano alla strada del carro. */
function manca(grid, [da, a]) {
  const d = new Array(81).fill(99); const inizio = idx(da, 0);
  d[inizio] = grid[inizio] ? 0 : 1; const coda = [inizio];
  while (coda.length) {
    const i = coda.shift();
    for (const v of vicine(i)) { const q = d[i] + (grid[v] ? 0 : 1); if (q < d[v]) { d[v] = q; if (grid[v]) coda.unshift(v); else coda.push(v); } }
  }
  return d[idx(a, 8)];
}

function prova(s, pezzo, row, col, grad) {
  const p = placeShape(s.grid, pezzo.shape, row, col, pezzo.color, pezzo.bombe);
  const gruppi = findCompletedGroups(p.grid);
  const posate = grad ? righeDaPosare(p.grid, gruppi) : [];
  const via = svuotaCelle(p.grid, gruppi.flatMap((g) => g.cells), posate);
  const k = haNovita(s.novita, 'spettatori') ? ospiteDelPezzo(pezzo) : -1;
  const x = dopoLaMossa(s.novita, { posata: p.grid, svuotata: via.grid, gruppi, posate, gradinata: grad, ospite: k < 0 ? -1 : p.cells[k], mosse: s.mosse + 1 });
  return { grid: x.grid, novita: x.novita, gruppi: [...gruppi, ...x.gruppi], mosse: s.mosse + 1 };
}

export function scegli(partita, quadro, pref, rng) {
  const grad = haGradinata(quadro);
  const valore = (prima, d) => {
    let x = valuta(d.grid, d.gruppi, pref, rng.float() * 45);
    const n = d.novita;
    if (haNovita(n, 'carro')) x += (n.carri - prima.novita.carri) * 2500 - manca(d.grid, rampa(n)) * 90;
    if (haNovita(n, 'crollo')) x += (n.crolli - prima.novita.crolli) * 900;
    if (haNovita(n, 'spettatori')) x += (n.seduti - prima.novita.seduti) * 220 + n.ospiti.length * 25 - (prima.novita.ospiti.length > n.ospiti.length && !gradiniPosati(d.grid) ? 150 : 0);
    return x;
  };
  const cerca = (s, mano, resta) => {
    if (!resta || !mano.some(Boolean)) return { v: 0 };
    let meglio = { v: -Infinity };
    const tutte = [];
    mano.forEach((p, i) => { if (p) for (const [r, c] of allPlacements(s.grid, p.shape)) { const d = prova(s, p, r, c, grad); tutte.push({ i, r, c, d, v: valore(s, d) }); } });
    if (!tutte.length) return { v: -3000 };
    tutte.sort((a, b) => b.v - a.v);
    for (const m of tutte.slice(0, 5)) {
      const altra = mano.slice(); altra[m.i] = null;
      const tot = m.v + 0.85 * cerca(m.d, altra, resta - 1).v;
      if (tot > meglio.v) meglio = { v: tot, m };
    }
    return meglio;
  };
  return cerca({ grid: partita.grid, novita: partita.novita, mosse: partita.stats.moves }, partita.hand, 2).m;
}

if (process.argv[1]?.endsWith('misura.mjs')) for (const { id, livelli } of Object.values(PROPOSTE).flat()) {
  if (SOLO && id !== SOLO) continue;
  for (const q of livelli) {
    const pref = preferenze(q); const libero = { ...q, maxMosse: 70 }; const mosse = []; let crolli = 0; let tot = 0;
    for (let k = 0; k < PARTITE; k += 1) {
      const rng = createRng(1000 + k * 77 + q.numero); let s = iniziaQuadro(q, { now: 0 });
      while (!statoQuadro(libero, s).finito) { const m = scegli(s, q, pref, rng); if (!m) break; s = placePiece(s, m.i, m.r, m.c, 0); tot += 1; crolli += s.lastMove.film.length > 0; }
      if (statoQuadro(libero, s).completato) mosse.push(s.stats.moves);
    }
    mosse.sort((a, b) => a - b);
    const quota = (n) => Math.round(100 * mosse.filter((x) => x <= n).length / PARTITE);
    const per = (p) => mosse[Math.ceil(p * PARTITE) - 1] ?? '-';
    console.log(`${id.padEnd(11)} ${q.numero}  tetto ${q.maxMosse}: ${quota(q.maxMosse)}%   mosse 50%/75%/90%: ${per(0.5)}/${per(0.75)}/${per(0.9)}  mosse con la novita': ${Math.round(100 * crolli / tot)}%`);
  }
}
