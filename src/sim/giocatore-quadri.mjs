/**
 * Il giocatore artificiale che punta all'OBIETTIVO di un Quadro.
 *
 * PERCHE' UN MODULO E NON UNA COPIA PER STRUMENTO. Fino alla 1.1.0 questo giocatore
 * viveva dentro `tools/quadri.mjs`, e il generatore dei livelli ne aveva una versione
 * PROPRIA con pesi diversi: il generatore evitava sempre di spezzare la Catena, il
 * verificatore solo su certi obiettivi. Il risultato e' che il generatore poteva
 * promuovere un livello che il verificatore bocciava. E' successo davvero: il quadro 44
 * passava il controllo di superabilita' del generatore e risultava superato una volta su
 * dieci nella verifica.
 *
 * Una garanzia come "nessun livello e' imbattibile" non vale niente se chi la rilascia e
 * chi la controlla usano due metri diversi: vale solo contro se stessa. Da qui in avanti
 * il metro e' uno solo, e sta qui.
 *
 * COS'E' E COSA NON E'. E' un metro coerente e ripetibile, non una persona. Sa mirare
 * all'obiettivo del livello -- un giocatore a cui e' stato detto "fai una riga" punta
 * alla riga, e senza questa distinzione tutti i quadri di Catena risultavano impossibili
 * mentre non lo erano -- ma gioca a un pezzo alla volta dentro la mano, e usa l'anteprima
 * in modo volutamente modesto. Serve a leggere la CURVA e a escludere i muri; non dice se
 * un livello sia bello.
 *
 * I MASSI DELLA TORRE NON CHIEDONO REGOLE NUOVE QUI. Il giocatore valuta ogni mossa
 * passando dal motore vero (`placeShape`, `findCompletedGroups`, `clearGroups`), che sa
 * gia' che un masso conta come pieno e non sparisce. Le euristiche sotto contano come
 * piena ogni casella diversa da zero, e per un masso e' la lettura giusta: aiuta a
 * chiudere il suo gruppo (`vicinanza`) e una casella vuota chiusa fra massi e' un buco
 * vero, che non si liberera' mai (`buchiIsolati`). Un gruppo fatto solo di massi ha
 * nove caselle piene e `vicinanza` lo salta, come salta i gruppi gia' chiusi.
 * Lo controlla tests/giocatore-massi.test.js.
 *
 * LE NOVITA' DELLE OPERE (PO-058) INVECE SI', perche' cambiano la griglia DOPO la mossa: un crollo o
 * un carro non si vedono contando le caselle. Per quei livelli `scegliMossa` passa da
 * `scegliConNovita`, in fondo, che prova ogni mossa con la regola vera (`dopoLaMossa`). I livelli
 * senza novita' restano giocati come sempre.
 */

import {
  allPlacements, placeShape, findCompletedGroups, clearGroups, fillRatio, idx,
  quadrantCells, QUADRANT_COUNT, gradiniPosati, detonaBombe, svuotaCelle, righeDaPosare, ACQUA,
  FONTANA, MATTONE, PICCIONE, eMattone, rowCells, colCells,
} from '../core/grid.js';
import { dopoLaMossa, haNovita, rampa, vicine, ospiteDelPezzo, intorno } from '../core/novita.js';
import { GRID_SIZE } from '../config/rules.js';
import { accoglienza } from './accoglienza.mjs';

/** Celle vuote senza vicini vuoti: i buchi che uccidono le partite. */
function buchiIsolati(grid) {
  let buchi = 0;
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      if (grid[idx(r, c)] !== 0) continue;
      const su = r > 0 && grid[idx(r - 1, c)] === 0;
      const giu = r < GRID_SIZE - 1 && grid[idx(r + 1, c)] === 0;
      const sx = c > 0 && grid[idx(r, c - 1)] === 0;
      const dx = c < GRID_SIZE - 1 && grid[idx(r, c + 1)] === 0;
      if (!su && !giu && !sx && !dx) buchi += 1;
    }
  }
  return buchi;
}

/** Quanto e' vicino a chiudersi ciascun tipo di gruppo. */
function vicinanza(grid) {
  const conta = { row: 0, col: 0, quadrant: 0 };
  // Dove c'e' l'acqua non si chiude niente: quel gruppo, per adesso, non e' vicino a niente.
  const quota = (cella) => {
    let piene = 0;
    for (let k = 0; k < GRID_SIZE; k += 1) {
      const v = grid[cella(k)];
      if (v === ACQUA || v === PICCIONE) return 0;
      if (v !== 0) piene += 1;
    }
    return piene < GRID_SIZE ? (piene / GRID_SIZE) ** 3 : 0;
  };
  for (let n = 0; n < GRID_SIZE; n += 1) {
    conta.row += quota((k) => idx(n, k));
    conta.col += quota((k) => idx(k, n));
    const celle = QUADRANTI[n];
    conta.quadrant += quota((k) => celle[k]);
  }
  return conta;
}
const QUADRANTI = Array.from({ length: QUADRANT_COUNT }, (_, q) => quadrantCells(q));

/**
 * Quanto vale una griglia per chi costruisce la gradinata: i gradini gia' posati, piu'
 * quanto e' avanti la riga di turno (e un poco quella sopra, che verra' dopo).
 */
function versoIlGradino(grid) {
  const posati = gradiniPosati(grid);
  const piene = (r) => {
    let n = 0;
    if (r >= 0) for (let c = 0; c < GRID_SIZE; c += 1) if (grid[idx(r, c)] !== 0) n += 1;
    return n / GRID_SIZE;
  };
  const turno = GRID_SIZE - 1 - posati;
  return posati * PESO_GRADINO + piene(turno) * PESO_RIGA_DI_TURNO + piene(turno - 1) * PESO_RIGA_DOPO;
}
export const PESO_GRADINO = 1500;
export const PESO_RIGA_DI_TURNO = 600;
export const PESO_RIGA_DOPO = 80;

/**
 * Peso che il giocatore da' a ciascun tipo di gruppo, dato l'obiettivo del Quadro.
 *
 * `catena` merita una spiegazione. Chiudere gruppi in totale non basta: la Catena sale
 * solo se si chiude qualcosa a OGNI mossa, e cala di uno appena si salta un turno.
 * Un giocatore che punta alla Catena non cerca la mossa che elimina di piu': cerca la
 * mossa che elimina ADESSO, anche poco, per non spezzare la sequenza. Senza questa
 * distinzione tutti i quadri di Catena risultavano impossibili, e non era vero: era il
 * metro che giocava per il punteggio invece che per l'obiettivo.
 */
export function preferenze(quadro) {
  const p = { row: 1, col: 1, quadrant: 1, svuotare: 0, mira: 6, nonSpezzare: 0, intreccio: 0, gradini: 0 };
  for (const { tipo } of quadro.obiettivi) {
    if (tipo === 'righe') p.row = 6;
    else if (tipo === 'colonne') p.col = 6;
    else if (tipo === 'quadranti') p.quadrant = 6;
    else if (tipo === 'gradini') p.gradini = 1;
    else if (tipo === 'pulizia') p.svuotare = 260;
    // Il punteggio dipende quasi tutto dalla Catena: chi punta ai punti, di fatto,
    // punta a non spezzarla mai.
    else if (tipo === 'catena') p.nonSpezzare = 900;
    else if (tipo === 'punteggio') p.nonSpezzare = 500;
    /**
     * L'INTRECCIO MANCAVA, e la mancanza si e' vista molto piu' tardi.
     *
     * Senza questo caso, un livello che chiede "chiudi N gruppi con una sola mossa"
     * faceva giocare il metro con le preferenze predefinite: nessuna mira. Il generatore
     * chiedeva "riesci ad arrivare a 3?", il metro non ci provava, e la risposta era no.
     * Il quadro 47 e' rimasto per due generazioni un livello banale che nessuno riusciva
     * ad alzare -- non perche' fosse impossibile, perche' nessuno stava provando.
     *
     * Un Intreccio non si trova, si PREPARA: servono una riga, una colonna e un quadrante
     * vicini alla chiusura nello stesso punto. Alzare le tre mire INSIEME e' il modo di
     * dire "portale avanti in parallelo" invece di finirne una e perdere le altre due.
     */
    else if (tipo === 'intreccio' || tipo === 'intrecci') {
      p.row = 4; p.col = 4; p.quadrant = 4;
      p.intreccio = 900;
    }
  }
  return p;
}

/**
 * Valore di una griglia dopo una mossa, dal punto di vista dell'obiettivo.
 *
 * `rumore` non e' un dettaglio. Senza, il pianificatore e' completamente deterministico:
 * dieci tentativi dello stesso Quadro sono dieci volte la STESSA partita, e la colonna
 * "riuscite" puo' valere solo 0% o 100%. Era esattamente cosi' fino alla versione 1.0.2,
 * e sembrava una misura mentre era un tiro di moneta gia' truccato dal seme. Un pizzico
 * di casualita' nel rompere i pareggi fa dei dieci tentativi dieci partite diverse, e
 * la percentuale torna a dire qualcosa. La stessa lezione era gia' scritta in
 * tools/taratura.mjs: qui non era mai stata applicata.
 */
export function valuta(grigliaDopo, gruppi, pref, rumore = 0) {
  const vic = vicinanza(grigliaDopo);
  let valore = 0;
  // Non spezzare la Catena vale piu' di qualunque singolo gruppo in piu'.
  if (gruppi.length === 0) valore -= pref.nonSpezzare;
  for (const g of gruppi) valore += 150 * pref[g.type];
  // Gli intrecci valgono sempre; su un livello che li chiede valgono moltissimo, al punto
  // che chiudere un gruppo da solo diventa uno spreco della vicinanza che serviva.
  valore += gruppi.length > 1 ? (120 + pref.intreccio) * (gruppi.length - 1) : 0;
  valore -= buchiIsolati(grigliaDopo) * 16;
  valore -= fillRatio(grigliaDopo) * (45 + pref.svuotare);
  valore += (vic.row * pref.row + vic.col * pref.col + vic.quadrant * pref.quadrant) * pref.mira;
  if (pref.gradini > 0) valore += pref.gradini * versoIlGradino(grigliaDopo);
  return valore + rumore;
}

const AMPIEZZA = 7;

// Quante sequenze complete della mano vengono rigiudicate alla luce della terna
// successiva. Non serve rigiudicarle tutte: quelle sotto le prime dieci perdono gia'
// sul merito della mano che si sta giocando, e il peso dell'anteprima non le
// recupererebbe. Serve invece a scegliere FRA sequenze quasi equivalenti quella che
// lascia il posto giusto -- che e' esattamente cio' che fa una persona quando vede
// cosa sta per arrivare.
const ALTERNATIVE_CON_ANTEPRIMA = 10;

// L'anteprima conta, ma meno della mano che si ha davvero in mano: una mossa buona
// adesso e' certa, una comodita' fra tre mosse e' una previsione.
const PESO_ANTEPRIMA = 0.6;

// Un pezzo della terna successiva che non trova posto e' la fine della partita, non
// una mossa meno buona: pesa piu' di qualunque gruppo chiuso.
const PENALITA_BLOCCO = 1200;

/**
 * Tutte le sequenze di primo livello, ciascuna con il suo valore e la griglia a cui
 * porta. `pianifica` e' semplicemente la migliore fra queste: tenerle separate serve a
 * poterle rigiudicare con la terna successiva senza duplicare la ricerca.
 */
function ramiDiRadice(grid, pezzi, pref, profondita, rng) {
  const rami = [];

  for (let i = 0; i < pezzi.length; i += 1) {
    const pezzo = pezzi[i];
    if (!pezzo) continue;
    const case_ = allPlacements(grid, pezzo.shape);
    if (case_.length === 0) continue;

    const candidate = case_.map(([row, col]) => {
      const { grid: posata } = placeShape(grid, pezzo.shape, row, col, 1, pezzo.bombe);
      const gruppi = findCompletedGroups(posata);
      const { grid: dopo } = clearGroups(posata, gruppi, pref.gradini > 0);
      return { row, col, dopo, valore: valuta(dopo, gruppi, pref, rng.float() * 45) };
    }).sort((a, b) => b.valore - a.valore).slice(0, AMPIEZZA);

    const resto = pezzi.slice();
    resto[i] = null;

    for (const c of candidate) {
      const sotto = pianifica(c.dopo, resto, pref, profondita - 1, rng);
      rami.push({
        valore: c.valore + sotto.valore * 0.85,
        prima: { handIndex: i, row: c.row, col: c.col },
        griglia: sotto.griglia,
      });
    }
  }
  return rami;
}

/** Cerca la sequenza migliore usando tutti i pezzi rimasti in mano. */
function pianifica(grid, pezzi, pref, profondita, rng) {
  const fermarsi = { valore: 0, prima: null, griglia: grid };
  if (profondita === 0) return fermarsi;
  const rami = ramiDiRadice(grid, pezzi, pref, profondita, rng);
  return rami.reduce((a, b) => (b.valore > a.valore ? b : a), fermarsi);
}

/** Sceglie la mossa per il Quadro dato. */
export function scegliMossa(partita, pref, rng) {
  if (partita.novita) return scegliConNovita(partita, pref, rng);
  const rami = ramiDiRadice(partita.grid, partita.hand, pref, partita.hand.filter(Boolean).length, rng);
  if (rami.length) {
    // Senza anteprima si prende la sequenza migliore e basta. Con l'anteprima le
    // prime alternative vengono rigiudicate su quanto bene la griglia a cui portano
    // accoglie la terna che il giocatore VEDE gia'.
    const dopo = partita.manoSuccessiva;
    const candidate = dopo
      ? [...rami].sort((a, b) => b.valore - a.valore).slice(0, ALTERNATIVE_CON_ANTEPRIMA)
        .map((r) => {
          const acc = accoglienza(r.griglia, dopo, (g, gruppi) => valuta(g, gruppi, pref), pref.gradini > 0);
          return { ...r, valore: r.valore + PESO_ANTEPRIMA * acc.valore - (acc.bloccato ? PENALITA_BLOCCO : 0) };
        })
      : rami;
    return candidate.reduce((a, b) => (b.valore > a.valore ? b : a)).prima;
  }
  // Nessun piano: si prova qualunque mossa legale pur di non fermarsi.
  for (let i = 0; i < partita.hand.length; i += 1) {
    const pezzo = partita.hand[i];
    if (!pezzo) continue;
    const case_ = allPlacements(partita.grid, pezzo.shape);
    if (case_.length) {
      const [row, col] = case_[rng.int(case_.length)];
      return { handIndex: i, row, col };
    }
  }
  return null;
}

/** Quante caselle vuote mancano alla strada del carro. L'acqua costa cara: li' non si puo' posare. */
export function mancaAllaStrada(grid, [da, a]) {
  const costo = (i) => (grid[i] === ACQUA ? 6 : grid[i] ? 0 : 1);
  const d = new Array(grid.length).fill(Infinity);
  const inizio = idx(da, 0); d[inizio] = costo(inizio);
  // Una coda per ogni distanza: le caselle sono 81 e i costi interi, non serve altro.
  const code = []; (code[d[inizio]] ??= []).push(inizio);
  for (let x = 0; x < code.length; x += 1) {
    for (let k = 0; k < (code[x]?.length ?? 0); k += 1) {
      const i = code[x][k];
      if (d[i] !== x) continue;
      for (const v of vicine(i)) {
        const q = x + costo(v);
        if (q < d[v]) { d[v] = q; (code[q] ??= []).push(v); }
      }
    }
  }
  return d[idx(a, GRID_SIZE - 1)];
}

/** La mossa provata con le regole vere del livello, novita' comprese. */
function prova(s, pezzo, row, col, gradinata) {
  const p = placeShape(s.grid, pezzo.shape, row, col, pezzo.color, pezzo.bombe);
  const gruppi = findCompletedGroups(p.grid);
  const posate = gradinata ? righeDaPosare(p.grid, gruppi) : [];
  const via = gruppi.length
    ? svuotaCelle(p.grid, detonaBombe(p.grid, gruppi.flatMap((g) => g.cells)).tutte, posate).grid : p.grid;
  const k = haNovita(s.novita, 'spettatori') ? ospiteDelPezzo(pezzo) : -1;
  const x = dopoLaMossa(s.novita, {
    posata: p.grid, svuotata: via, gruppi, posate, gradinata, ospite: k < 0 ? -1 : p.cells[k], celle: p.cells, mosse: s.mosse + 1,
  });
  return { grid: x.grid, novita: x.novita, gruppi: x.gruppi.length ? [...gruppi, ...x.gruppi] : gruppi, mosse: s.mosse + 1 };
}

const LINEE = [...Array(GRID_SIZE).keys()].flatMap((k) => [rowCells(k), colCells(k), QUADRANTI[k]]);
/** Quanto sono avanti le righe, le colonne e i quadranti che passano da queste caselle: tessere da scoprire, mattoni da rompere. */
function versoLeCaselle(grid, celle) {
  const mancano = new Set(celle);
  let x = 0;
  for (const linea of LINEE) {
    let piene = 0; let nuove = 0;
    for (const i of linea) { if (grid[i]) piene += 1; if (mancano.has(i)) nuove += 1; }
    x += nuove * (piene / GRID_SIZE) ** 3 * 45;
  }
  return x;
}

/** Quanto vale il passo avanti fatto verso la novita' del livello. */
function versoLaNovita(prima, dopo) {
  const n = dopo.novita; const p = prima.novita; let x = 0;
  if (haNovita(n, 'carro')) x += (n.carri - p.carri) * 2500 - mancaAllaStrada(dopo.grid, rampa(n)) * 90;
  if (haNovita(n, 'crollo')) x += (n.crolli - p.crolli) * 900;
  if (haNovita(n, 'spettatori')) {
    x += (n.seduti - p.seduti) * 220 + n.ospiti.length * 25;
    if (p.ospiti.length > n.ospiti.length && !gradiniPosati(dopo.grid)) x -= 150;
  }
  if (haNovita(n, 'fiume')) x -= n.livello * n.livello * 60;
  if (haNovita(n, 'mosaico')) x += (n.messe.length - p.messe.length) * 150 + versoLeCaselle(dopo.grid, n.disegno.flatMap((c, i) => (c && !n.messe.includes(i) ? [i] : [])));
  if (haNovita(n, 'fontane')) {
    x += (n.accese.length - p.accese.length) * 2500;
    dopo.grid.forEach((v, i) => {
      if (v === FONTANA && !n.accese.includes(i)) x += (intorno(i).filter((k) => dopo.grid[k]).length / 8) ** 2 * 420;
    });
  }
  if (haNovita(n, 'mattoni')) {
    const celle = [];
    dopo.grid.forEach((v, i) => { if (eMattone(v)) { celle.push(i); x -= v === MATTONE ? 460 : 230; } });
    x += versoLeCaselle(dopo.grid, celle) * 2;
  }
  if (haNovita(n, 'piccioni')) for (const v of dopo.grid) x -= v === PICCIONE ? 70 : 0;
  return x;
}

const AMPIEZZA_NOVITA = 5;
/** Il giocatore artificiale nei livelli con una novita': due pezzi avanti, le regole vere. */
function scegliConNovita(partita, pref, rng) {
  const gradinata = partita.gradinata === true;
  const cerca = (s, mano, dopo, resta) => {
    if (!mano.some(Boolean)) { if (!dopo) return { v: 0 }; mano = dopo; dopo = null; }
    const tutte = [];
    mano.forEach((pezzo, handIndex) => {
      if (!pezzo) return;
      for (const [row, col] of allPlacements(s.grid, pezzo.shape)) {
        const d = prova(s, pezzo, row, col, gradinata);
        tutte.push({ handIndex, row, col, d, v: valuta(d.grid, d.gruppi, pref, rng.float() * 45) + versoLaNovita(s, d) });
      }
    });
    if (!tutte.length) return { v: -3000 };
    tutte.sort((a, b) => b.v - a.v);
    if (resta === 1) return { v: tutte[0].v, m: tutte[0] };
    let meglio = { v: -Infinity };
    for (const m of tutte.slice(0, AMPIEZZA_NOVITA)) {
      const altra = mano.slice(); altra[m.handIndex] = null;
      const v = m.v + 0.85 * cerca(m.d, altra, dopo, resta - 1).v;
      if (v > meglio.v) meglio = { v, m };
    }
    return meglio;
  };
  const inizio = { grid: partita.grid, novita: partita.novita, mosse: partita.stats.moves };
  const { m } = cerca(inizio, partita.hand, partita.manoSuccessiva, 2);
  return m ? { handIndex: m.handIndex, row: m.row, col: m.col } : null;
}
