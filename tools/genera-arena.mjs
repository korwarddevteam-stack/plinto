/**
 * Genera i cento livelli dell'Arena (201-300) e scrive src/config/opere/arena.js.
 *
 * PERCHE' NON tools/genera-quadri.mjs. Quello fissa le mosse e MISURA il bersaglio, un
 * percentile di quanto si ottiene giocando. Qui il bersaglio e' la promessa del livello --
 * «costruisci 4 gradini» -- e lo decide la ricetta: a misurarsi e' il tetto di mosse. E' il
 * verso opposto, e infilarlo la' avrebbe voluto dire condizioni dappertutto.
 *
 * LA DIFFICOLTA' SALE GRADUALE (richiesta del proprietario, 23 dicembre 2026). Ogni livello
 * ha una quota di riuscite da raggiungere, che scende in linea retta dal primo all'ultimo
 * (QUOTA_INIZIO, QUOTA_FINE). Il giocatore artificiale lo gioca TARATURA volte, e il tetto
 * di mosse e' il piu' piccolo che gli da' quella quota. Se la quota non si riesce a
 * centrare -- capita quando i pezzi del livello portano sempre alla vittoria nello stesso
 * numero di mosse, e un tetto o la da' a tutti o a nessuno -- si prova un'altra griglia.
 * Poi altre VERIFICA partite, con gli stessi semi di `npm run livelli`, dicono com'e' venuto davvero: tarare e
 * verificare sulle stesse partite darebbe sempre ragione.
 *
 * Uso: node tools/genera-arena.mjs            tutti (decine di minuti)
 *      ARENA_PROVA=201-206 node tools/genera-arena.mjs   solo quel tratto, senza scrivere
 * I livelli gia' misurati restano in ARENA_CACHE (predefinito /tmp/arena-cache.json): se si
 * interrompe, si riprende. La cache vale solo per la stessa ricetta e lo stesso codice.
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import {
  iniziaQuadro, giocaNelQuadro, statoQuadro, OBIETTIVI, MODALITA_QUADRI,
} from '../src/core/quadro.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { gridFromString, findCompletedGroups } from '../src/core/grid.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';

/** Diventa `true` nel rilascio che pubblica l'Arena: da li' i livelli non si riscrivono. */
const PUBBLICATA = false;

const DA = 201;
const A = 300;
const TARATURA = 40;
const VERIFICA = 20;
/** Oltre, il livello stanca: il piu' lungo della Torre ha 40 mosse. */
const TETTO_LARGO = 45;
const QUOTA_INIZIO = 1;
const QUOTA_FINE = 0.45;
/** Quanto ci si puo' scostare dalla quota prima di provare un'altra griglia. */
const SCARTO = 0.05;
/** Nel primo capitolo si impara la regola: due mosse in piu' di quelle misurate. */
const AGIO_PRIMO_ATTO = 2;
/** Sotto le otto mosse un livello finisce prima di cominciare (tests/progressione.test.js). */
const MOSSE_MINIME = 8;

const V = '.........';
/**
 * Le griglie di partenza: blocchi normali, che si eliminano. Niente massi. Il fondo resta
 * quasi sempre libero, perche' i blocchi gia' nelle righe basse regalano i gradini.
 */
const MOTIVI = {
  vuota: null,
  pilastri:    [V, V, '..#...#..', '..#...#..', '..#...#..', V, V, V, V],
  transenne:   [V, V, V, '##.....##', V, V, '...###...', V, V],
  botola:      [V, V, V, '...###...', '...#.#...', '...###...', V, V, V],
  corridoi:    [V, '.##...##.', '.##...##.', V, V, '.##...##.', '.##...##.', V, V],
  palchi:      ['###...###', '#.......#', V, V, V, V, V, V, V],
  impalcatura: ['#.......#', '#.......#', V, '...###...', V, V, '##.....##', V, V],
  gradoni:     ['##.......', '.##......', '..##.....', '...##....', V, V, V, V, V],
  ali:         [V, '##.....##', '##.....##', V, '##.....##', '##.....##', V, V, V],
  portici:     ['##.##.##.', '##.##.##.', V, V, '.##.##.##', '.##.##.##', V, V, V],
  arcate:      [V, '.###.###.', '.#.#.#.#.', V, V, '.###.###.', '.#.#.#.#.', V, V],
  colonnato:   ['#..#..#..', '#..#..#..', '#..#..#..', V, V, '..#..#..#', '..#..#..#', V, V],
  scalinata:   [V, '......##.', '......##.', '...##....', '...##....', '##.......', '##.......', V, V],
  varchi:      ['###...###', V, V, '...###...', '...###...', V, V, '##.....##', V],
  anello:      [V, '..#####..', '.#.....#.', '.#.....#.', '.#.....#.', '..#####..', V, V, V],
  vele:        ['####.####', '.##...##.', V, V, '....#....', '...###...', V, V, V],
  corona:      ['#.#.#.#.#', '#####....', V, V, '##.....##', '.#.....#.', V, V, V],
};

/** I capitoli: dal basso dell'arena al telo che la copre. `doppi`: ogni quanti livelli un
 *  secondo obiettivo. `gradini` si ripete lungo il capitolo. */
const ATTI = [
  { id: 'sotterranei', da: 201, a: 210, gradini: [1, 1, 2, 2, 2], motivi: ['vuota', 'vuota', 'pilastri', 'vuota', 'botola'] },
  { id: 'piano',       da: 211, a: 224, gradini: [2, 3, 2, 3, 3], motivi: ['transenne', 'vuota', 'palchi', 'corridoi'] },
  { id: 'podio',       da: 225, a: 240, gradini: [3, 3, 4, 3, 4], motivi: ['pilastri', 'gradoni', 'vuota', 'ali', 'botola'] },
  { id: 'gradinate',   da: 241, a: 258, gradini: [4, 3, 4, 4, 5], motivi: ['scalinata', 'vuota', 'transenne', 'gradoni', 'corridoi'], doppi: 4, secondi: ['gruppi', 'colonne', 'celle', 'catena'] },
  { id: 'arcate',      da: 259, a: 276, gradini: [4, 4, 5, 4, 5], motivi: ['arcate', 'portici', 'colonnato', 'pilastri', 'vuota'], doppi: 3, secondi: ['colonne', 'punteggio', 'intrecci', 'celle', 'gruppi'] },
  { id: 'uscite',      da: 277, a: 292, gradini: [5, 4, 5, 5, 4], motivi: ['varchi', 'impalcatura', 'corridoi', 'vuota', 'ali'], doppi: 3, secondi: ['punteggio', 'catena', 'colonne', 'intrecci'] },
  { id: 'velario',     da: 293, a: 300, gradini: [5, 5, 6, 5, 5, 6, 5, 6], motivi: ['vele', 'anello', 'corona', 'vuota'], doppi: 2, secondi: ['celle', 'punteggio', 'gruppi'] },
];

for (const [nome, righe] of Object.entries(MOTIVI)) {
  if (!righe) continue;
  if (righe.length !== 9 || righe.some((r) => !/^[.#]{9}$/.test(r))) throw new Error(`motivo "${nome}" malformato`);
  if (findCompletedGroups(gridFromString(righe.join('\n'), 3)).length) throw new Error(`motivo "${nome}": un gruppo e' gia' chiuso`);
}

const attoDi = (n) => ATTI.find((a) => n >= a.da && n <= a.a);
const quotaDi = (n) => QUOTA_INIZIO + (QUOTA_FINE - QUOTA_INIZIO) * ((n - DA) / (A - DA));

/** Gioca una volta. `mosse` e' null se non ci riesce. */
function gioca(quadro, seme) {
  const rng = createRng(seedFromString(seme));
  const pref = preferenze(quadro);
  let partita = iniziaQuadro(quadro, { now: 0 });
  while (!statoQuadro(quadro, partita).finito) {
    const m = scegliMossa(partita, pref, rng);
    if (!m) break;
    partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
  }
  return { partita, mosse: statoQuadro(quadro, partita).completato ? partita.stats.moves : null };
}

const MINIMO_SECONDO = { gruppi: 3, colonne: 1, celle: 18, catena: 2, punteggio: 100, intrecci: 1 };
/**
 * Quanto chiedere come secondo obiettivo: poco piu' di quello che si ottiene gia' badando
 * solo ai gradini. Cosi' obbliga a pensarci, senza diventare un altro livello.
 */
function bersaglioSecondo(tipo, soloGradini, seme) {
  const valori = [];
  for (let k = 0; k < 12; k += 1) {
    const { partita, mosse } = gioca(soloGradini, `${seme}-secondo-${k}`);
    if (mosse !== null) valori.push(OBIETTIVI[tipo].progresso(partita));
  }
  valori.sort((a, b) => a - b);
  const v = valori[Math.floor(valori.length * 0.6)] ?? 0;
  const passo = tipo === 'punteggio' ? 25 : tipo === 'celle' ? 3 : 1;
  return Math.max(MINIMO_SECONDO[tipo], Math.round(v / passo) * passo);
}

function misura(n) {
  const atto = attoDi(n);
  const i = n - atto.da;
  const quota = quotaDi(n);
  const servono = Math.ceil(quota * TARATURA - 1e-9);
  const doppio = atto.doppi && i % atto.doppi === atto.doppi - 1;
  let meglio = null;
  // I pezzi di un livello dipendono solo dal suo numero: a volte non bastano per i gradini
  // della ricetta, su nessuna griglia (successo al 205 e al 268). Allora se ne chiede uno in meno.
  for (const [meno, j] of [0, 1].flatMap((x) => atto.motivi.map((_, k) => [x, k]))) {
    if (meno && meglio) break;
    const motivo = atto.motivi[(i + j) % atto.motivi.length];
    const base = {
      numero: n, obiettivi: [{ tipo: 'gradini', quanti: atto.gradini[i % atto.gradini.length] - meno }],
      maxMosse: TETTO_LARGO, griglia: MOTIVI[motivo]?.join('\n') ?? null,
    };
    const seme = `arena-${n}-${motivo}`;
    const quadro = { ...base };
    if (doppio) {
      const tipo = atto.secondi[Math.floor(i / atto.doppi) % atto.secondi.length];
      quadro.obiettivi = [...base.obiettivi, { tipo, quanti: bersaglioSecondo(tipo, base, seme) }];
    }
    const mosse = [];
    for (let k = 0; k < TARATURA; k += 1) {
      const { mosse: m } = gioca(quadro, `${seme}-tara-${k}`);
      if (m !== null) mosse.push(m);
      if (mosse.length + (TARATURA - 1 - k) < servono) break;   // non ci si arriva piu'
    }
    if (mosse.length < servono) continue;
    mosse.sort((a, b) => a - b);
    const tetto = mosse[servono - 1];
    const ottenuta = mosse.filter((m) => m <= tetto).length / TARATURA;
    const scarto = ottenuta - quota;
    if (!meglio || scarto < meglio.scarto) {
      quadro.maxMosse = Math.max(MOSSE_MINIME, tetto + (atto === ATTI[0] ? AGIO_PRIMO_ATTO : 0));
      meglio = { quadro, motivo, scarto, quota, ottenuta, veloce: mosse[0], mediana: mosse[mosse.length >> 1] };
    }
    if (scarto <= SCARTO) break;
  }
  if (!meglio) return { n, errore: `livello ${n}: nessuna griglia arriva a ${servono} riuscite su ${TARATURA}` };
  let vinte = 0;
  for (let k = 0; k < VERIFICA; k += 1) {
    if (gioca(meglio.quadro, `prova-${n}-${k}`).mosse !== null) vinte += 1;
  }
  return { n, ...meglio, vinte };
}

if (!isMainThread) {
  parentPort.on('message', (n) => parentPort.postMessage(misura(n)));
} else {
  const tratto = /^(\d+)-(\d+)$/.exec(process.env.ARENA_PROVA ?? '');
  if (!tratto && PUBBLICATA) throw new Error("L'Arena e' gia' pubblicata: rigenerarla cambierebbe livelli gia' giocati.");
  const [primo, ultimo] = tratto ? [Number(tratto[1]), Number(tratto[2])] : [DA, A];

  const CACHE = process.env.ARENA_CACHE ?? '/tmp/arena-cache.json';
  const impronta = createHash('sha256').update(['./genera-arena.mjs', '../src/sim/giocatore-quadri.mjs', '../src/sim/accoglienza.mjs',
    '../src/core/grid.js', '../src/core/engine.js', '../src/core/generator.js', '../src/config/rules.js']
    .map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\0')).digest('hex');
  const letta = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : null;
  const fatti = letta?.impronta === impronta ? letta.fatti : {};

  const coda = [];
  for (let n = ultimo; n >= primo; n -= 1) if (!fatti[n]) coda.push(n);   // dai piu' lunghi
  await Promise.all(Array.from({ length: Math.min(coda.length, Math.max(1, availableParallelism() - 1)) }, () => new Promise((ok, ko) => {
    const w = new Worker(new URL(import.meta.url));
    const dai = () => { if (coda.length) w.postMessage(coda.shift()); else { w.terminate(); ok(); } };
    w.on('message', (r) => {
      fatti[r.n] = r;
      writeFileSync(CACHE, JSON.stringify({ impronta, fatti }));
      dai();
    });
    w.on('error', ko);
    dai();
  })));

  const livelli = [];
  for (let n = primo; n <= ultimo; n += 1) livelli.push(fatti[n]);
  for (const l of livelli) {
    if (l.errore) { console.log(l.errore); continue; }
    console.log(`${l.n}  ${l.quadro.obiettivi.map((o) => `${o.tipo} ${o.quanti}`).join(' + ').padEnd(28)} ${l.motivo.padEnd(12)}`
      + ` mosse ${String(l.quadro.maxMosse).padStart(2)}  chieste ${(l.quota * 100).toFixed(0).padStart(3)}%`
      + `  tarate ${(l.ottenuta * 100).toFixed(0).padStart(3)}%  verifica ${l.vinte}/${VERIFICA}`);
  }
  console.log('\nVerifica, media per capitolo:');
  for (const a of ATTI) {
    const suoi = livelli.filter((l) => !l.errore && l.n >= a.da && l.n <= a.a);
    if (suoi.length) console.log(`  ${a.id.padEnd(12)} ${(100 * suoi.reduce((s, l) => s + l.vinte, 0) / suoi.length / VERIFICA).toFixed(0)}%`);
  }
  const rotti = livelli.filter((l) => l.errore);
  if (rotti.length) { console.log(`\n${rotti.length} livelli senza soluzione: non scrivo niente.`); process.exit(1); }
  if (tratto) { console.log('\nProva a vuoto: non scrivo.'); process.exit(0); }

  const usati = Object.keys(MOTIVI).filter((m) => MOTIVI[m] && livelli.some((l) => l.motivo === m));
  writeFileSync(new URL('../src/config/opere/arena.js', import.meta.url), `/**
 * L'Arena: i livelli di PLINTO dal ${DA} al ${A}.
 *
 * QUESTO FILE E' GENERATO da tools/genera-arena.mjs: si cambia la ricetta li', non qui.
 *
 * I gradini da costruire li decide la ricetta; il tetto di mosse e' MISURATO. Il giocatore
 * artificiale ha giocato ogni livello ${TARATURA} volte, e il tetto e' il piu' piccolo che gli da'
 * la quota di riuscite del livello: dal ${QUOTA_INIZIO * 100}% del primo al ${QUOTA_FINE * 100}% dell'ultimo.
 */

/** Griglie di partenza, condivise fra piu' livelli. */
const MOTIVI = {
${usati.map((m) => `  ${m}: [\n${MOTIVI[m].map((r) => `    '${r}',`).join('\n')}\n  ].join('\\n'),`).join('\n')}
};

/** La modalita' di gioco in cui i livelli sono stati misurati. */
export const MODALITA_TARATURA = '${MODALITA_QUADRI}';

export const QUADRI = [
${livelli.map((l) => `  { numero: ${l.n}, nome: 'gradini${l.n}', atto: '${attoDi(l.n).id}', obiettivi: [${l.quadro.obiettivi.map((o) => `{ tipo: '${o.tipo}', quanti: ${o.quanti} }`).join(', ')}], maxMosse: ${l.quadro.maxMosse},${l.motivo === 'vuota' ? '' : ` griglia: MOTIVI.${l.motivo},`} },`).join('\n')}
];

/** I capitoli: il nome visibile sta nelle traduzioni, sotto "atti.<id>". */
export const ATTI = [
${ATTI.map((a) => `  { id: '${a.id}', da: ${a.da}, a: ${a.a} },`).join('\n')}
];
`);
  console.log('\nScritto src/config/opere/arena.js');
}
