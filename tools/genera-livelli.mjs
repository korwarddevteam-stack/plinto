/**
 * Genera i quattrocento livelli delle opere (PO-058, PO-092): `src/config/opere/{ponte,torre,arena,piazza}.js`.
 *
 * Prende il posto di genera-quadri.mjs (Ponte e Torre) e genera-arena.mjs. Il metodo e' quello
 * dell'Arena: la RICETTA decide che cosa chiede il livello, il tetto di mosse si MISURA. Il
 * giocatore artificiale gioca ogni livello TARATURA volte e il tetto e' il piu' piccolo che gli da'
 * la quota di riuscite di quel livello, che scende in linea retta dal primo all'ultimo dell'opera:
 * cosi' la difficolta' sale a poco a poco. Altre VERIFICA partite, con semi diversi, dicono com'e'
 * venuto davvero: tarare e verificare sulle stesse partite darebbe sempre ragione.
 *
 * COME SI DOSANO LE NOVITA'. Ogni opera ne ha due. La prima si impara da sola nel primo capitolo,
 * la seconda da sola nel terzo; dal quarto si incontrano anche insieme, sempre piu' spesso fino
 * all'ultimo capitolo. In mezzo restano livelli senza novita', per tirare il fiato. La Piazza ne ha
 * tre: una per ciascuno dei primi tre capitoli, poi insieme.
 *
 * Uso: node tools/genera-livelli.mjs <ponte|torre|arena|piazza>     tutti, e scrive
 *      TRATTO=1-10 node tools/genera-livelli.mjs ponte              solo quelli, senza scrivere
 * I livelli misurati restano in CACHE (predefinito /tmp/livelli-<opera>.json): si puo' interrompere.
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { iniziaQuadro, giocaNelQuadro, statoQuadro, MODALITA_QUADRI } from '../src/core/quadro.js';
import { createRng, seedFromString } from '../src/core/rng.js';
import { gridFromString, findCompletedGroups } from '../src/core/grid.js';
import { preferenze, scegliMossa } from '../src/sim/giocatore-quadri.mjs';

/** Le opere i cui livelli sono gia' usciti: si accende nel rilascio, e da li' non si riscrivono. */
const PUBBLICATE = { ponte: true, torre: true, arena: true, piazza: false };

/**
 * Quante partite per tarare e quante, con semi diversi, per ricontrollare. Con 40 e 20 una quota
 * poteva sbagliare di quindici punti: livelli vicini saltavano da facili a difficili. Le prime
 * SCELTA partite bastano a scartare una griglia sbagliata.
 */
const TARATURA = 160;
const SCELTA = 40;
const VERIFICA = 100;
const DUBBIO = 0.08;
const RITARATURA = 400;
/** Oltre, il livello stanca: il piu' lungo di prima ne aveva 45. */
const TETTO_LARGO = 42;
/** Sotto le otto mosse un livello finisce prima di cominciare (tests/progressione.test.js). */
const MOSSE_MINIME = 8;
/** Nel primo capitolo si impara: due mosse in piu' di quelle misurate. */
const AGIO_PRIMO_ATTO = 2;
/** Quanto ci si puo' scostare dalla quota prima di provare un'altra griglia. */
const SCARTO = 0.04;

const V = '.........';
const MOTIVI = {
  ponte: {
    vuota: null,
    angoli:    ['##.....##', '##.....##', V, V, V, V, V, '##.....##', '##.....##'],
    croce:     [V, V, V, '...###...', '...#.#...', '...###...', V, V, V],
    scala:     ['##.......', '##.......', '..##.....', '..##.....', '....##...', '....##...', '......##.', '......##.', '........#'],
    isole:     ['##....##.', '##....##.', V, V, '...##....', '...##....', V, '.##....##', '.##....##'],
    colonne:   ['##.##.##.', '##.##.##.', '##.##.##.', V, V, V, '##.##.##.', '##.##.##.', '##.##.##.'],
    piloni:    [V, V, '..#...#..', '..#...#..', '.###.###.', V, V, V, V],
    strettoia: ['##....##.', '#.#...#.#', '###...###', V, V, V, '###...###', '#.#...#.#', '##....##.'],
    diagonale: ['##.......', '.##......', '..##.....', '...##....', '....##...', '.....##..', '......##.', '.......##', '........#'],
    clessidra: ['#######..', '.#####...', '..###....', '...#.....', V, '.....#...', '....###..', '...#####.', '..#######'],
    blocchi:   ['##...##..', '##...##..', '.....##..', '..##.....', '..##...##', '.......##', '##...##..', '##...##..', V],
    assedio:   ['###...###', '##.....##', '#.......#', V, V, V, '#.......#', '##.....##', '###...###'],
    briciole:  ['#........', '.#.......', '..#......', V, V, V, '......#..', '.......#.', '........#'],
  },
  // Con il crollo la griglia parte da macerie basse, piene di buchi: senza, non c'e' niente che cada.
  torre: {
    vuota: null,
    macerie:       [V, V, V, V, '.##...##.', '##.....##', '##.#.#.##', '#..###..#', '##.###.##'],
    macerieAlte:   [V, V, V, '#.#...#.#', '.##...##.', '##.#.#.##', '#.##.##.#', '##.#.#.##', '#.##.##.#'],
    masso:         [V, V, V, V, '....M....', V, V, V, V],
    quattroMassi:  [V, '.M.....M.', V, V, V, V, V, '.M.....M.', V],
    macerieMassi:  [V, V, V, '..#...#..', '.##.M.##.', '##.....##', '#.##.##.#', '##.#.#.##', '#.##.##.#'],
    maceriePietra: [V, V, '...M.M...', '.#.....#.', '##..#..##', '#..###..#', '#.#.#.#.#', '##..M..##', '#.##.##.#'],
    crolloBasso:   [V, V, V, V, '.M.....M.', '.#..#..#.', '##.##.##.', '#.##.##.#', '##.#.##.#'],
    croceMassi:    [V, '....M....', V, V, '.M..M..M.', V, V, '....M....', V],
    cuori:         [V, '.M..M..M.', V, V, '.M..M..M.', V, V, '.M..M..M.', V],
    merlatura:     ['M.M.M.M.M', V, V, V, V, V, V, V, 'M.M.M.M.M'],
    pilastrini:    [V, '.M..M..M.', '.##...##.', V, '.M..M..M.', V, '.##...##.', '.M..M..M.', V],
    feritoie:      ['M..M..M..', V, V, '.##..##..', 'M..M..M..', V, V, '..##..##.', 'M..M..M..'],
    torrette:      ['MM.....MM', 'MM.....MM', V, '...#.#...', V, '...#.#...', V, 'MM.....MM', 'MM.....MM'],
    colonnato:     ['.M.....M.', V, '.M.....M.', '...###...', V, '...###...', '.M.....M.', V, '.M.....M.'],
    pinnacolo:     ['M...M...M', '.##...##.', '.#.....#.', '...M.M...', 'M.......M', '...M.M...', '.#.....#.', '.##...##.', 'M...M...M'],
  },
  arena: {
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
  },
  // Solo per i livelli senza regole nuove: gli altri li compone `piazzaDi`.
  piazza: {
    vuota: null,
    bancarelle: [V, '.##...##.', '.##...##.', V, V, V, '.##...##.', '.##...##.', V],
    panchine:   [V, V, '.###.###.', V, V, V, '.###.###.', V, V],
    portico:    ['#.#.#.#.#', '#.#.#.#.#', V, V, V, V, V, '#.#.#.#.#', V],
    vicoli:     ['##..#..##', '#...#...#', V, V, '##.....##', V, V, '#...#...#', '##..#..##'],
    selciato:   ['#...#...#', V, '..#...#..', V, '#.......#', V, '..#...#..', V, '#...#...#'],
  },
};

/*
 * LA PIAZZA (PO-092) si compone: un disegno sotto la griglia, le fontane e i mattoni vecchi. L'obiettivo
 * e' sempre «tutti», quindi a salire e' la misura del disegno, non un numero scritto a parte.
 * Disegni e muri sono un quarto di griglia, cinque righe da cinque, specchiato due volte.
 */
const O = '.....';
const DISEGNI = [
  [O, O, O, '....4', '...46'], [O, O, O, '...64', '...46'], [O, O, '....5', '...54', '..546'],
  [O, '.3...', '..6..', O, '....4'], [O, O, '..2..', '...46', '...65'], [O, '.1...', '..4..', '...6.', '....2'],
  [O, O, '..444', '..4..', '..4.6'], [O, '.66..', '.64..', O, '....5'], ['....6', '....6', '....4', '....4', '66443'],
  ['....2', '...2.', '..2..', '.2..4', '2..46'], [O, '....6', '..5.6', '...54', '.6654'], [O, '.4.6.', '..2.4', '.6.2.', '..4.6'],
  [O, O, '..646', '..424', '..645'], [O, '.5555', '.5...', '.5...', '.5..6'], [O, '....3', '...34', '..346', '.3465'],
  [O, '.66..', '.64..', '...43', '...35'], [O, '.5555', '.5...', '.5.46', '.5.64'], ['1...6', '.4..6', '..4.6', '...46', '66662'],
  ['....6', '....6', '..424', '..242', '66425'],
];
const MURI = [
  [O, O, O, '....B', '...B.'], [O, O, '..B..', O, '....B'], [O, O, O, O, '.BBBB'], [O, O, O, '...BB', '...B.'],
  [O, '..B..', '..B..', O, O], [O, '.B...', '..B..', O, '....B'], [O, O, O, '..BBB', O], [O, '....B', '...B.', '..B..', '.B...'],
  [O, '.BB..', '.B...', O, O], [O, O, '..BBB', '..B..', '..B..'], [O, '.B..B', O, O, '.B..B'],
];
const VASCHE = [
  [[4, 4]], [[2, 2]], [[2, 4]], [[2, 2], [6, 6]], [[2, 6], [6, 2]], [[2, 4], [6, 4]], [[4, 2], [4, 6]],
  [[1, 6], [4, 2], [7, 6]], [[2, 4], [6, 2], [6, 6]], [[2, 2], [4, 6], [7, 3]], [[2, 2], [2, 6], [6, 2], [6, 6]],
  [[1, 4], [4, 1], [4, 7], [7, 4]], [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6]],
];
const intero = (quarto) => Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9); const c = i % 9;
  return quarto[Math.min(r, 8 - r)][Math.min(c, 8 - c)];
});
const quantiIn = (celle) => celle.filter((x) => x !== '.').length;
/** Sposta una figura piccola, senza farla uscire: lo stesso disegno in un altro posto e' un altro livello. */
function sposta(celle, a, b) {
  const pieni = celle.flatMap((x, i) => (x === '.' ? [] : [[Math.floor(i / 9), i % 9]]));
  const agio = Math.min(...pieni.map(([r, c]) => Math.min(r, c, 8 - r, 8 - c)));
  const dove = (d) => Math.round((d * 2 - 1) * Math.max(0, agio - 0.5)); const [dr, dc] = [dove(a), dove(b)];
  return celle.map((_, i) => { const r = Math.floor(i / 9) - dr; const c = (i % 9) - dc; return r >= 0 && c >= 0 && r < 9 && c < 9 ? celle[r * 9 + c] : '.'; });
}
/** Le griglie da provare per un livello della Piazza: `tipi` le regole, `misura` quanto e' grande ognuna. */
function piazzaDi(n, tipi, misura, altri, giro) {
  const vicino = (elenco, quanti, voluti, k) => elenco.map((x, i) => ({ x, i, d: Math.abs(quanti(x) - voluti) + dado(n, `${k}${i}`) * voluti * 0.45 }))
    .sort((a, b) => a.d - b.d);
  const meno = 0.86 ** giro; const fuori = [];
  const [ds, ms, fs] = [
    tipi.includes('mosaico') ? vicino(DISEGNI, (q) => quantiIn(intero(q)), misura.tessere * meno, 'd') : [null],
    tipi.includes('mattoni') ? vicino(MURI, (q) => quantiIn(intero(q)), misura.mattoni * meno, 'm') : [null],
    tipi.includes('fontane') ? vicino(VASCHE, (x) => x.length, misura.fontane * meno, 'f') : [null],
  ];
  for (let k = 0; k < 6; k += 1) {
    const [d, m, f] = [ds[k % Math.min(5, ds.length)], ms[(k + (ds[0] ? Math.floor(k / 2) : 0)) % Math.min(4, ms.length)], fs[Math.floor(k / 2) % Math.min(3, fs.length)]];
    const celle = m ? sposta(intero(m.x), dado(n, `mr${k}`), dado(n, `mc${k}`)) : Array(81).fill('.');
    for (const [r, c] of f?.x ?? []) celle[r * 9 + c] = 'F';
    const giroColori = Math.floor(dado(n, 'colori') * 6);
    const disegno = d ? sposta(intero(d.x), dado(n, `dr${k}`), dado(n, `dc${k}`)).map((x, i) => (x === '.' || celle[i] === 'F' ? 0 : 1 + ((Number(x) - 1 + giroColori) % 6))) : null;
    const griglia = celle.some((x) => x !== '.') ? Array.from({ length: 9 }, (_, r) => celle.slice(r * 9, r * 9 + 9).join('')).join('\n') : null;
    if (griglia && findCompletedGroups(gridFromString(griglia, 3)).length) continue;
    const tutti = { tessere: disegno?.filter(Boolean).length, mattoni: celle.filter((x) => x === 'B').length, fontane: celle.filter((x) => x === 'F').length };
    fuori.push({
      motivo: [d && `disegno${d.i}`, m && `muro${m.i}`, f && `vasche${f.i}`].filter(Boolean).join('+'), griglia,
      novita: { tipi, ...(disegno ? { disegno } : {}) },
      obiettivi: altri.map((o) => (o.quanti === null ? { tipo: o.tipo, quanti: tutti[o.tipo] } : o)),
    });
  }
  return fuori;
}
/** Quanto e' grande ogni cosa, dal primo all'ultimo livello; in compagnia, un poco meno. */
const MISURE = { tessere: [8, 31], mattoni: [3, 14], fontane: [1, 5] };
const INSIEME = 0.62;
for (const [opera, tutti] of Object.entries(MOTIVI)) for (const [nome, righe] of Object.entries(tutti)) {
  if (!righe) continue;
  if (righe.length !== 9 || righe.some((r) => !/^[.#M]{9}$/.test(r))) throw new Error(`${opera}, motivo "${nome}" malformato`);
  if (findCompletedGroups(gridFromString(righe.join('\n'), 3)).length) throw new Error(`${opera}, motivo "${nome}": un gruppo e' gia' chiuso`);
}

/**
 * Ogni livello di un capitolo e' un passo: `novita:obiettivi`, con la novita' indicata dalle
 * iniziali (C carro o crollo, F fiume, V vento, P spettatori, S sabbia; niente = livello classico).
 * I passi si ripetono lungo il capitolo; `inizio` sono quelli che vengono una volta sola, per primi.
 */
const OPERE = {
  ponte: { da: 1, quota: [1, 0.5], tipi: { C: 'carro', F: 'fiume' }, ogni: [5, 3], atti: [
    { id: 'fondamenta', n: 10, motivi: ['vuota'], passi: [':righe', ':colonne', 'C:carri', 'C:carri', ':quadranti', 'C:carri', ':gruppi', 'C:carri', 'C:carri', 'C:carri'] },
    { id: 'pilastri', n: 14, motivi: ['vuota', 'angoli', 'piloni', 'croce'], passi: ['C:carri', ':righe', 'C:carri', ':quadranti', 'C:carri', ':catena'] },
    { id: 'roccia', n: 16, motivi: ['vuota', 'isole', 'scala', 'blocchi', 'colonne'], inizio: ['F:gruppi', 'F:righe', 'F:gruppi', 'F:colonne'], passi: ['C:carri', 'F:gruppi', ':intrecci', 'C:carri', 'F:quadranti', 'F:catena'] },
    { id: 'vuoto', n: 18, motivi: ['piloni', 'diagonale', 'angoli', 'croce', 'strettoia', 'vuota'], passi: ['CF:carri', 'F:gruppi', 'C:carri+gruppi', ':intrecci', 'CF:carri', 'F:punteggio', 'C:carri+colonne'] },
    { id: 'strada', n: 18, motivi: ['isole', 'clessidra', 'blocchi', 'vuota', 'assedio'], passi: ['CF:carri', 'F:celle', 'CF:carri+gruppi', ':catena+righe', 'CF:carri', 'C:carri+intrecci', 'F:gruppi+colonne'] },
    { id: 'arco', n: 16, motivi: ['strettoia', 'colonne', 'vuota', 'clessidra', 'assedio'], passi: ['CF:carri+gruppi', 'CF:carri', 'F:punteggio+quadranti', 'CF:carri+righe', ':intrecci+celle', 'CF:carri'] },
    { id: 'ultimaPietra', n: 8, motivi: ['briciole', 'clessidra', 'assedio', 'vuota'], passi: ['CF:carri+gruppi', 'F:punteggio+gruppi', 'CF:carri', 'CF:carri+colonne'] },
  ] },
  torre: { da: 101, quota: [1, 0.48], tipi: { C: 'crollo', V: 'vento' }, ogni: [5, 3], atti: [
    { id: 'basamento', n: 10, motivi: ['macerie', 'macerie', 'macerieAlte'], classici: ['masso', 'quattroMassi'], passi: ['C:righe', 'C:crolli', 'C:gruppi', 'C:crolli', ':gruppi', 'C:righe', 'C:crolli', ':righe', 'C:gruppi', 'C:crolli'] },
    { id: 'mura', n: 14, motivi: ['macerieMassi', 'macerie', 'crolloBasso'], classici: ['cuori', 'croceMassi', 'merlatura'], passi: ['C:crolli', ':quadranti', 'C:righe', 'C:crolli', ':catena', 'C:gruppi'] },
    { id: 'chiocciola', n: 16, motivi: ['macerieAlte', 'macerieMassi'], classici: ['masso', 'quattroMassi', 'pilastrini', 'croceMassi'], inizio: ['V:gruppi', 'V:righe', 'V:gruppi', 'V:quadranti'], passi: ['C:crolli', 'V:gruppi', ':intrecci', 'C:righe', 'V:colonne', 'V:catena'] },
    { id: 'feritoie', n: 18, motivi: ['maceriePietra', 'crolloBasso', 'macerieAlte'], classici: ['feritoie', 'cuori', 'torrette', 'pilastrini'], passi: ['CV:crolli', 'V:gruppi', 'C:crolli+righe', ':intrecci', 'CV:gruppi', 'V:punteggio', 'C:crolli'] },
    { id: 'loggia', n: 18, motivi: ['macerieMassi', 'maceriePietra', 'macerie'], classici: ['colonnato', 'torrette', 'croceMassi'], passi: ['CV:crolli', 'V:celle', 'CV:crolli+gruppi', ':catena+gruppi', 'CV:righe', 'C:crolli+punteggio', 'V:gruppi+colonne'] },
    { id: 'merli', n: 16, motivi: ['crolloBasso', 'maceriePietra', 'macerieAlte'], classici: ['merlatura', 'feritoie', 'colonnato'], passi: ['CV:crolli+righe', 'CV:crolli', 'V:punteggio+quadranti', 'CV:crolli+gruppi', ':intrecci+celle', 'CV:crolli'] },
    { id: 'vetta', n: 8, motivi: ['maceriePietra', 'macerieAlte', 'macerieMassi'], classici: ['pinnacolo', 'merlatura', 'colonnato'], passi: ['CV:crolli+gruppi', 'V:punteggio+gruppi', 'CV:crolli', 'CV:crolli+righe'] },
  ] },
  // Nell'Arena si costruisce sempre: i gradini ci sono in ogni livello, senza massi (scelta del proprietario).
  arena: { da: 201, quota: [1, 0.45], tipi: { P: 'spettatori', S: 'sabbia' }, ogni: [6, 4], atti: [
    { id: 'sotterranei', n: 10, motivi: ['vuota', 'vuota', 'pilastri'], passi: [':gradini', 'P:gradini+spettatori', ':gradini', 'P:gradini+spettatori', 'P:gradini+spettatori'] },
    { id: 'piano', n: 14, motivi: ['transenne', 'vuota', 'palchi', 'corridoi'], passi: ['P:gradini+spettatori', ':gradini', 'P:gradini+spettatori', 'P:gradini+spettatori', ':gradini+gruppi'] },
    { id: 'podio', n: 16, motivi: ['vuota', 'pilastri', 'gradoni', 'ali', 'botola'], inizio: ['S:gradini', 'S:gradini', 'S:gradini', 'S:gradini+gruppi'], passi: ['P:gradini+spettatori', 'S:gradini', ':gradini+colonne', 'P:gradini+spettatori', 'S:gradini+gruppi'] },
    { id: 'gradinate', n: 18, motivi: ['scalinata', 'vuota', 'transenne', 'gradoni', 'corridoi'], passi: ['PS:gradini+spettatori', 'S:gradini', 'P:gradini+spettatori', ':gradini+intrecci', 'PS:gradini+spettatori', 'S:gradini+celle'] },
    { id: 'arcate', n: 18, motivi: ['arcate', 'portici', 'colonnato', 'pilastri', 'vuota'], passi: ['PS:gradini+spettatori', 'S:gradini+punteggio', 'PS:gradini+spettatori', 'P:gradini+spettatori', ':gradini+catena'] },
    { id: 'uscite', n: 16, motivi: ['varchi', 'impalcatura', 'corridoi', 'vuota', 'ali'], passi: ['PS:gradini+spettatori', 'PS:gradini+spettatori', 'S:gradini+colonne', 'PS:gradini+spettatori', ':gradini+intrecci'] },
    { id: 'velario', n: 8, motivi: ['vele', 'anello', 'vuota'], passi: ['PS:gradini+spettatori', 'PS:gradini+spettatori', 'S:gradini+punteggio', 'PS:gradini+spettatori'] },
  ] },
  // Prima si demolisce il vecchio, poi si posa il pavimento, poi arriva l'acqua. Dove c'e' una B senza
  // il suo obiettivo, i mattoni sono soltanto d'impiccio.
  piazza: { da: 301, quota: [1, 0.45], tipi: { B: 'mattoni', M: 'mosaico', F: 'fontane' }, atti: [
    { id: 'sgombero', n: 10, motivi: ['vuota', 'bancarelle'], passi: ['B:mattoni', 'B:mattoni', ':quadranti', 'B:mattoni', 'B:mattoni', ':gruppi', 'B:mattoni', 'B:mattoni', 'B:mattoni', 'B:mattoni'] },
    { id: 'selciato', n: 14, motivi: ['vuota', 'panchine', 'bancarelle'], inizio: ['M:tessere', 'M:tessere', 'M:tessere'], passi: ['B:mattoni', 'M:tessere', ':righe', 'M:tessere'] },
    { id: 'acquedotto', n: 16, motivi: ['panchine', 'selciato', 'vuota'], inizio: ['F:fontane', 'F:fontane', 'F:fontane'], passi: ['M:tessere', 'F:fontane', ':intrecci', 'B:mattoni', 'F:fontane'] },
    { id: 'botteghe', n: 18, motivi: ['bancarelle', 'portico', 'selciato'], passi: ['MB:tessere+mattoni', 'F:fontane', 'MF:tessere+fontane', ':catena', 'FB:fontane+mattoni', 'M:tessere'] },
    { id: 'portici', n: 18, motivi: ['portico', 'vicoli', 'panchine'], passi: ['MF:tessere+fontane', 'MB:tessere', 'F:fontane+gruppi', 'FB:fontane+mattoni', ':intrecci+celle', 'MB:tessere+mattoni'] },
    { id: 'campanile', n: 16, motivi: ['vicoli', 'selciato'], passi: ['MBF:tessere+fontane', 'MB:tessere+mattoni', 'F:fontane+colonne', 'MBF:tessere+fontane', 'M:tessere+punteggio', 'FB:fontane+mattoni'] },
    { id: 'inaugurazione', n: 8, motivi: ['vicoli'], passi: ['MBF:tessere+fontane', 'MB:tessere+mattoni', 'MBF:tessere+fontane', 'MF:tessere+fontane'] },
  ] },
};
/** Quanto si chiede: dal primo all'ultimo livello dell'opera. `doppio` e' quando gli obiettivi sono due. */
const QUANTI = {
  carri: [1.3, 6], crolli: [1, 5], gradini: [1, 5], spettatori: [2, 14],
  righe: [1, 7], colonne: [1, 6], quadranti: [1, 6], gruppi: [3, 13], intrecci: [1, 3], catena: [2, 5],
  punteggio: [150, 700], celle: [36, 108],
};
const DOPPIO = 0.7;
/**
 * Se nessuna griglia del capitolo basta si cambia l'ordine dei pezzi, PRIMA di abbassare
 * l'obiettivo: senza, trenta livelli dell'Arena su cento chiedevano meno di quelli prima di loro.
 */
const MAZZI = 5;
const PASSO = { punteggio: 25, celle: 9 };

const lineare = ([a, b], t) => a + (b - a) * t;
/** Un numero fra 0 e 1 che dipende solo da livello e domanda: la ricetta e' sempre la stessa. */
const dado = (n, k) => createRng(seedFromString(`ricetta-${n}-${k}`)).float();

function chiesti(tipo, t, meno) {
  const p = PASSO[tipo] ?? 1;
  return Math.max(p, Math.round(lineare(QUANTI[tipo], t) * meno / p) * p);
}

function progetto(opera, n) {
  const o = OPERE[opera]; const t = (n - o.da) / 99;
  let da = o.da; const atto = o.atti.find((a) => { if (n < da + a.n) return true; da += a.n; return false; });
  const i = n - da; const inizio = atto.inizio ?? [];
  const passo = inizio[i] ?? atto.passi[(i - inizio.length) % atto.passi.length];
  const [sigle, scritti] = passo.split(':'); const tipi = scritti.split('+');
  const novita = sigle ? { tipi: [...sigle].map((s) => o.tipi[s]) } : null;
  if (novita?.tipi.includes('carro')) {
    // Le rampe si allontanano a poco a poco: mai dritte, senno' la strada sarebbe solo una riga chiusa.
    const salto = Math.round(lineare([2, 5], t)); const basso = novita.tipi.includes('fiume') ? 5 : 7;
    novita.rampe = Array.from({ length: 4 }, (_, k) => {
      const x = 1 + Math.floor(dado(n, `rampa${k}`) * basso);
      const y = Math.max(1, Math.min(basso, x + (dado(n, `verso${k}`) < 0.5 ? -1 : 1) * Math.round(salto * (0.6 + 0.4 * dado(n, `salto${k}`)))));
      return [x, y];
    });
  }
  if (novita?.tipi.some((x) => ['fiume', 'vento', 'sabbia'].includes(x))) novita.ogni = Math.round(lineare(o.ogni, t));
  if (novita?.tipi.includes('fiume') && t > 0.55) novita.livello = 1;
  if (novita?.tipi.includes('spettatori')) novita.ospiti = [];
  if (opera === 'piazza' && novita) {
    const k = novita.tipi.length > 1 ? INSIEME : 1;
    const misura = Object.fromEntries(Object.entries(MISURE).map(([x, m]) => [x, lineare(m, t) * k]));
    const altri = tipi.map((tipo) => (MISURE[tipo] ? { tipo, quanti: null } : { tipo, quanti: chiesti(tipo, t, DOPPIO) }));
    return { atto, i, novita, quota: lineare(o.quota, t), candidati: (giro) => piazzaDi(n, novita.tipi, misura, altri, giro) };
  }
  const motivi = novita?.tipi.includes('crollo') || !atto.classici ? atto.motivi : atto.classici;
  const obiettivi = tipi.map((tipo) => {
    const meno = tipi.length > 1 && !['gradini', 'spettatori', 'crolli'].includes(tipo) ? DOPPIO : 1;
    return { tipo, quanti: chiesti(tipo, t, meno) };
  });
  return { atto, i, novita, motivi, obiettivi, quota: lineare(o.quota, t) };
}

/** Un poco in meno su quello che si puo' abbassare: serve se il livello non riesce mai. I gradini
 *  una volta su due, perche' sono pochi e toglierne uno pesa di piu'. */
function abbassa(obiettivi, giro) {
  const sotto = obiettivi.map(({ tipo, quanti }) => {
    if (tipo === 'gradini' && obiettivi.length > 1 && giro % 2 === 0) return { tipo, quanti };
    const p = PASSO[tipo] ?? 1;
    return { tipo, quanti: Math.max(p, Math.min(quanti - p, Math.round(quanti * 0.8 / p) * p)) };
  });
  return sotto.some((o, k) => o.quanti < obiettivi[k].quanti) ? sotto : null;
}

/** Gioca una volta. `null` se non ci riesce. */
function gioca(quadro, seme) {
  const rng = createRng(seedFromString(seme)); const pref = preferenze(quadro);
  let partita = iniziaQuadro(quadro, { now: 0 });
  while (!statoQuadro(quadro, partita).finito) {
    const m = scegliMossa(partita, pref, rng);
    if (!m) break;
    partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, 0);
  }
  return statoQuadro(quadro, partita).completato ? partita.stats.moves : null;
}

function misura(opera, n) {
  const p = progetto(opera, n); const servono = Math.ceil(p.quota * TARATURA - 1e-9);
  // Una partita su venti puo' andare storte anche quando si impara: inseguirle tutte vorrebbe
  // dire regalare mosse a chi non ne ha bisogno.
  const minime = Math.min(servono, Math.floor(TARATURA * 0.95));
  const griglie = (ob, giro) => (p.candidati ? p.candidati(giro) : p.motivi.map((_m, j) => {
    const motivo = p.motivi[(p.i + j) % p.motivi.length];
    return { motivo, griglia: MOTIVI[opera][motivo]?.join('\n') ?? null, novita: p.novita ?? undefined, obiettivi: ob };
  }));
  let meglio = null;
  for (let ob = p.obiettivi ?? [], giro = 0; ob && giro < 8 && !meglio; ob = p.candidati ? ob : abbassa(ob, giro), giro += 1) {
    const tutte = griglie(ob, giro);
    for (const [mazzo, { motivo, griglia, novita, obiettivi }] of Array.from({ length: MAZZI }, (_, k) => tutte.map((g) => [k, g])).flat()) {
      if (meglio && mazzo > (meglio.quadro.mazzo ?? 0)) break;
      const quadro = { numero: n, obiettivi, maxMosse: TETTO_LARGO, griglia, novita, mazzo: mazzo || undefined };
      const mosse = []; let perse = 0;
      for (let k = 0; k < TARATURA && perse <= TARATURA - minime; k += 1) {
        if (k === SCELTA && perse > SCELTA * (1 - minime / TARATURA + 0.08)) break;
        const m = gioca(quadro, `${n}-${motivo}-tara-${k}`);
        if (m === null) perse += 1; else mosse.push(m);
      }
      if (mosse.length < minime) continue;
      mosse.sort((a, b) => a - b);
      const tetto = Math.max(MOSSE_MINIME, mosse[minime - 1]);
      const ottenuta = mosse.filter((m) => m <= tetto).length / TARATURA;
      // Un livello che si vince con meno mosse del minimo resta troppo facile: conta come scarto.
      const scarto = Math.max(ottenuta - p.quota,
        // Il triplo delle mosse di meta' delle partite vuol dire che ogni tanto ci si pianta: meglio un'altra griglia.
        tetto > 3 * mosse[mosse.length >> 1] ? 0.3 : 0);
      if (!meglio || scarto < meglio.scarto) {
        quadro.maxMosse = tetto + (p.atto === OPERE[opera].atti[0] ? AGIO_PRIMO_ATTO : 0);
        meglio = { quadro, motivo, scarto, quota: p.quota, ottenuta, giro };
      }
      if (scarto <= SCARTO) break;
    }
  }
  if (!meglio) return { n, errore: `livello ${n}: nessuna griglia arriva a ${minime} riuscite su ${TARATURA}` };
  const verifica = (seme) => {
    let v = 0;
    for (let k = 0; k < VERIFICA; k += 1) if (gioca(meglio.quadro, `${seme}-${n}-${k}`) !== null) v += 1;
    return v;
  };
  let vinte = verifica('prova');
  // Fra trecento livelli qualcuno e' stato tarato per caso su partite fortunate: se la verifica non
  // torna, il tetto si sceglie di nuovo su RITARATURA partite e si verifica con altre ancora.
  if (Math.abs(vinte / VERIFICA - meglio.quota) > DUBBIO && meglio.quota < 0.95) {
    const mosse = [];
    for (let k = 0; k < RITARATURA; k += 1) mosse.push(gioca({ ...meglio.quadro, maxMosse: TETTO_LARGO }, `ritara-${n}-${k}`) ?? Infinity);
    const quota = (t) => mosse.filter((m) => m <= t).length / RITARATURA;
    let tetto = MOSSE_MINIME;
    for (let t = tetto + 1; t <= TETTO_LARGO; t += 1) if (Math.abs(quota(t) - p.quota) < Math.abs(quota(tetto) - p.quota)) tetto = t;
    meglio.quadro.maxMosse = tetto; meglio.ottenuta = quota(tetto); meglio.ritarato = true;
    vinte = verifica('riprova');
  }
  return { n, atto: p.atto.id, ...meglio, vinte };
}

if (!isMainThread) {
  parentPort.on('message', (n) => parentPort.postMessage(misura(workerData, n)));
} else {
  const opera = process.argv[2]; const O = OPERE[opera];
  if (!O) throw new Error(`Uso: node tools/genera-livelli.mjs <${Object.keys(OPERE).join('|')}>`);
  if (O.atti.reduce((s, a) => s + a.n, 0) !== 100) throw new Error(`${opera}: i capitoli non fanno cento livelli`);
  const tratto = /^(\d+)-(\d+)$/.exec(process.env.TRATTO ?? '');
  if (!tratto && PUBBLICATE[opera]) throw new Error(`"${opera}" e' gia' pubblicata: rigenerarla cambierebbe livelli gia' giocati.`);
  const [primo, ultimo] = tratto ? [Number(tratto[1]), Number(tratto[2])] : [O.da, O.da + 99];

  // La cache vale per lo stesso codice e, livello per livello, per la stessa ricetta.
  const CACHE = process.env.CACHE ?? `/tmp/livelli-${opera}.json`;
  const qui = readFileSync(new URL(import.meta.url), 'utf8').split('\n/** Un poco in meno su quello')[1].split('\nif (!isMainThread)')[0];
  const impronta = createHash('sha256').update([qui, ...['../src/sim/giocatore-quadri.mjs', '../src/core/novita.js', '../src/core/grid.js',
    '../src/core/engine.js', '../src/core/generator.js', '../src/config/rules.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'))].join('\0')).digest('hex');
  const chiave = (n) => { const { atto, ...p } = progetto(opera, n); return createHash('sha256').update(JSON.stringify([p, p.candidati ? Array.from({ length: 8 }, (_, g) => p.candidati(g)) : p.motivi.map((m) => MOTIVI[opera][m]), atto.id])).digest('hex'); };
  const letta = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : null;
  const fatti = letta?.impronta === impronta ? letta.fatti : {};

  const coda = [];
  for (let n = primo; n <= ultimo; n += 1) if (fatti[n]?.chiave !== chiave(n)) coda.push(n);
  await Promise.all(Array.from({ length: Math.min(coda.length, availableParallelism()) }, () => new Promise((ok, ko) => {
    const w = new Worker(new URL(import.meta.url), { workerData: opera });
    const dai = () => { if (coda.length) w.postMessage(coda.shift()); else { w.terminate(); ok(); } };
    w.on('message', (r) => { fatti[r.n] = { ...r, chiave: chiave(r.n) }; writeFileSync(CACHE, JSON.stringify({ impronta, fatti })); dai(); });
    w.on('error', ko);
    dai();
  })));

  const livelli = [];
  for (let n = primo; n <= ultimo; n += 1) livelli.push(fatti[n]);
  for (const l of livelli) {
    if (l.errore) { console.log(l.errore); continue; }
    const q = l.quadro;
    console.log(`${String(l.n).padStart(3)} ${(q.novita?.tipi.join('+') ?? '-').padEnd(17)} ${q.obiettivi.map((o) => `${o.tipo} ${o.quanti}`).join(' + ').padEnd(26)} ${l.motivo.padEnd(opera === 'piazza' ? 26 : 13)}`
      + ` mosse ${String(q.maxMosse).padStart(2)}  chieste ${(l.quota * 100).toFixed(0).padStart(3)}%  tarate ${(l.ottenuta * 100).toFixed(0).padStart(3)}%  verifica ${l.vinte}/${VERIFICA}${l.giro ? `  (abbassato ${l.giro})` : ''}${l.ritarato ? '  (ritarato)' : ''}`);
  }
  console.log('\nVerifica, media per capitolo:');
  for (const a of O.atti) {
    const suoi = livelli.filter((l) => l.atto === a.id);
    if (suoi.length) console.log(`  ${a.id.padEnd(12)} ${(100 * suoi.reduce((s, l) => s + l.vinte, 0) / suoi.length / VERIFICA).toFixed(0)}%   mosse ${(suoi.reduce((s, l) => s + l.quadro.maxMosse, 0) / suoi.length).toFixed(0)}`);
  }
  const rotti = livelli.filter((l) => l.errore);
  if (rotti.length) { console.log(`\n${rotti.length} livelli senza soluzione: non scrivo niente.`); process.exit(1); }
  if (tratto) { console.log('\nProva a vuoto: non scrivo.'); process.exit(0); }

  const js = (x) => JSON.stringify(x).replace(/"(\w+)":/g, ' $1: ').replace(/"/g, "'").replace(/,/g, ', ').replace(/ {2,}/g, ' ').replace(/\}/g, ' }');
  const usati = Object.keys(MOTIVI[opera]).filter((m) => MOTIVI[opera][m] && livelli.some((l) => l.motivo === m));
  const composte = livelli.filter((l) => l.quadro.griglia && !MOTIVI[opera][l.motivo]);
  const disegni = livelli.filter((l) => l.quadro.novita?.disegno).map((l) => [l.n, l.quadro.novita.disegno]);
  const scriviNovita = (l) => { const { disegno, ...x } = l.quadro.novita; return disegno ? js(x).replace(/ \}$/, `, disegno: DISEGNI.d${l.n} }`) : js(x); };
  let da = O.da;
  writeFileSync(new URL(`../src/config/opere/${opera}.js`, import.meta.url), `/**
 * I livelli di PLINTO dal ${O.da} al ${O.da + 99}.
 *
 * QUESTO FILE E' GENERATO da tools/genera-livelli.mjs (${opera}): si cambia la ricetta li', non qui.
 *
 * Che cosa chiede un livello lo decide la ricetta; il tetto di mosse e' MISURATO: il giocatore
 * artificiale lo ha giocato ${TARATURA} volte, e il tetto e' il piu' piccolo che gli da' la quota di riuscite
 * del livello, dal ${O.quota[0] * 100}% del primo al ${O.quota[1] * 100}% dell'ultimo. Le novita' sono in src/core/novita.js.
 */

/** Griglie di partenza, condivise fra piu' livelli. */
const MOTIVI = {
${[...usati.map((m) => [m, MOTIVI[opera][m]]), ...composte.map((l) => [`g${l.n}`, l.quadro.griglia.split('\n')])].map(([m, righe]) => `  ${m}: [\n${righe.map((r) => `    '${r}',`).join('\n')}\n  ].join('\\n'),`).join('\n')}
};

${disegni.length ? `/** I disegni del mosaico: 81 colori in fila, 0 dove non c'e' niente. */
const riga = (testo) => [...testo].map(Number);
const DISEGNI = {
${disegni.map(([n, d]) => `  d${n}: riga('${d.join('')}'),`).join('\n')}
};

` : ''}/** La modalita' di gioco in cui i livelli sono stati misurati. */
export const MODALITA_TARATURA = '${MODALITA_QUADRI}';

export const QUADRI = [
${livelli.map((l) => `  { numero: ${l.n}, nome: '${l.quadro.obiettivi[0].tipo}${l.n}', atto: '${l.atto}', obiettivi: ${js(l.quadro.obiettivi)}, maxMosse: ${l.quadro.maxMosse},${!l.quadro.griglia ? '' : ` griglia: MOTIVI.${MOTIVI[opera][l.motivo] ? l.motivo : `g${l.n}`},`}${l.quadro.novita ? ` novita: ${scriviNovita(l)},` : ''}${l.quadro.mazzo ? ` mazzo: ${l.quadro.mazzo},` : ''} },`).join('\n')}
];

/** I capitoli: il nome visibile sta nelle traduzioni, sotto "atti.<id>". */
export const ATTI = [
${O.atti.map((a) => { const r = `  { id: '${a.id}', da: ${da}, a: ${da + a.n - 1} },`; da += a.n; return r; }).join('\n')}
];
`);
  console.log(`\nScritto src/config/opere/${opera}.js`);
}
