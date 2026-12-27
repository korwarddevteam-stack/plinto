/**
 * Le schermate della scheda del Play Store con la grafica 3D, dal gioco vero.
 *
 * PERCHE' UN ALTRO STRUMENTO. `tools/schermate.mjs` fotografa la grafica leggera: in un
 * browser senza scheda grafica l'automatico sceglie quella. Dalla 2.0.0 chi apre il gioco su
 * un telefono vede il 3D, e la scheda deve mostrare quello che si scarica davvero. Qui il 3D
 * si chiede di proposito, come fa `tests/e2e/tre.mjs`.
 *
 * Le posizioni sono partite giocate dal motore: niente griglie scritte a mano. L'orologio e'
 * finto, cosi' il disegno col processore (lento) non fa calare la qualita' e la scritta
 * dell'Intreccio non sparisce prima dello scatto.
 *
 * Uso: node tools/schermate-tre.mjs [it|en] [numeri, es. 1,3]    (esce in store/nuova-era/<lingua>/)
 */
import { chiudiAllUscita } from './server-di-prova.mjs';
import { sequenzaVincente } from './sequenza-vincente.mjs';
import { voceDelLivello } from '../src/state/livelloAMeta.js';
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createGame, serializeGame, placePiece } from '../src/core/engine.js';
import { allPlacements, fillRatio, findCompletedGroups, placeShape } from '../src/core/grid.js';
import { createRng } from '../src/core/rng.js';
import { chooseMove } from '../src/sim/player.mjs';
import { quadroNumero } from '../src/config/quadri.js';
import { iniziaQuadro, giocaNelQuadro } from '../src/core/quadro.js';

const PERCORSO_NOTO = process.env.PLINTO_CHROMIUM ?? '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ESEGUIBILE = [process.env.PLINTO_CHROMIUM, '/opt/pw-browsers/chromium', PERCORSO_NOTO].find((p) => p && existsSync(p));
const INDIRIZZO = process.env.PLINTO_E2E_URL ?? 'http://localhost:5173/';
const LINGUA = process.argv[2] === 'en' ? 'en' : 'it';
const SOLO = process.argv[3]?.split(',');
const USCITA = new URL(`../store/nuova-era/${LINGUA}/`, import.meta.url).pathname;
await mkdir(USCITA, { recursive: true });

// 412x732 a densita' 3 = 1236x2196, 9:16: la stessa misura di tools/schermate.mjs.
const SCHERMO = { width: 412, height: 732 };

async function risponde() {
  try { return (await fetch(INDIRIZZO, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; }
}
if (!(await risponde())) {
  const server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'],
    { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore', detached: true });
  chiudiAllUscita(server);
  const scadenza = Date.now() + 30000;
  while (Date.now() < scadenza && !(await risponde())) await new Promise((r) => setTimeout(r, 400));
}

const browser = await chromium.launch({
  executablePath: ESEGUIBILE,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

function progressi(quanti) {
  const livelli = {};
  for (let n = 1; n <= quanti; n += 1) livelli[n] = { mosse: 9 + (n % 5), punteggio: 400 + n * 37, tentativi: 1 + (n % 3) };
  return { versione: 1, livelli };
}
const RECORD = { best: 18740, bestChain: 7, bestMove: 612, bestGroupsInOneMove: 3 };

/** La pagina con l'orologio finto e i dati gia' dentro. */
async function apri({ superati, quadroAperto = null, partita = null }) {
  const contesto = await browser.newContext({ viewport: SCHERMO, deviceScaleFactor: 3, locale: LINGUA === 'en' ? 'en-US' : 'it-IT' });
  const page = await contesto.newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript((d) => {
    const metti = (k, v) => v && localStorage.setItem(`plinto:${k}`, JSON.stringify(v));
    metti('settings', { introVista: true, lingua: d.lingua, audio: true, vibrazione: true, animazioni: true, avvisoExpert: true, avvisoTorre: true, avvisoArena: true, avvisoPiazza: true, torreVista: true, arenaVista: true, grafica: '3d' });
    metti('quadri', d.quadri);
    metti('records', d.record);
    metti('attrezzi', { disponibili: 2, riscossi: Math.floor(d.superati / 5), versione: 1 });
    metti('partita-quadro', d.quadroAperto);
    metti('partita', d.partita);
  }, { lingua: LINGUA, superati, quadri: progressi(superati), record: RECORD, quadroAperto, partita });
  await page.clock.install();
  await page.goto(INDIRIZZO, { waitUntil: 'load' });
  await page.waitForSelector('.pl-home');
  const avviso = page.getByRole('button', { name: /^(Non ora|Not now)$/ });
  if (await avviso.count()) await avviso.click();
  await page.waitForSelector('.pl-citta--home[data-pronta] canvas');
  const ora = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(ora + 500);
  return { page, avanti: (ms) => page.clock.runFor(ms), chiudi: () => contesto.close() };
}

/** Il livello `n` dopo le prime `quante` mosse di una partita che lo vince davvero. */
function livelloIniziato(n, quante) {
  const quadro = quadroNumero(n);
  const mosse = sequenzaVincente(quadro);
  if (!mosse || mosse.length <= quante) throw new Error(`Livello ${n}: servono piu' di ${quante} mosse, ce ne sono ${mosse?.length}`);
  let partita = iniziaQuadro(quadro, { now: 0 });
  mosse.slice(0, quante).forEach((m, i) => { partita = giocaNelQuadro(quadro, partita, m.handIndex, m.row, m.col, (i + 1) * 2500); });
  return { voce: voceDelLivello(quadroNumero(n), partita), mossa: mosse[quante], stato: partita };
}

/** La prima posizione di una partita vera che soddisfa `basta`. */
function libera(seme, basta) {
  let stato = createGame({ seed: seme, now: 0 });
  const rng = createRng((seme ^ 0x9e3779b9) >>> 0);
  for (let m = 0; m < 600 && stato.status === 'playing'; m += 1) {
    if (basta(stato)) return stato;
    const mossa = chooseMove(stato, 'esperto', rng);
    if (!mossa) break;
    stato = placePiece(stato, mossa.handIndex, mossa.row, mossa.col, (m + 1) * 2500);
  }
  return null;
}
function mossaPiuGrossa(stato) {
  let migliore = null;
  stato.hand.forEach((pezzo, handIndex) => {
    if (!pezzo) return;
    for (const [row, col] of allPlacements(stato.grid, pezzo.shape)) {
      const gruppi = findCompletedGroups(placeShape(stato.grid, pezzo.shape, row, col, pezzo.color, pezzo.bombe).grid).length;
      if (gruppi > (migliore?.gruppi ?? 0)) migliore = { handIndex, row, col, gruppi, shape: pezzo.shape };
    }
  });
  return migliore;
}

const riprendi = async (page) => {
  await page.locator('.pl-home__azioni .pl-btn--primario').click();
  const gioca = page.locator('.pl-apertura__azioni .pl-btn--primario');
  if (await gioca.count()) await gioca.click();
  await page.waitForSelector('.pl-plancia');
};
const scatta = async (page, nome) => { await page.screenshot({ path: `${USCITA}${nome}.png` }); console.log(`  ${nome}`); };
const vuole = (nome) => !SOLO || SOLO.includes(nome[0]);

async function livello(nome, n, quante) {
  const { voce } = livelloIniziato(n, quante);
  const { page, avanti, chiudi } = await apri({ superati: n - 1, quadroAperto: voce });
  await riprendi(page);
  await avanti(2500);
  await scatta(page, nome);
  await chiudi();
}

/** La mappa in 3D sull'opera a cui si e' arrivati con `superati` livelli. */
async function citta(nome, superati) {
  const { page, avanti, chiudi } = await apri({ superati });
  await page.getByRole('button', { name: /^(Mappa dei livelli|Level map)/ }).click();
  await page.waitForSelector('.pl-citta--mappa');
  await avanti(3000);
  await scatta(page, nome);
  await chiudi();
}

// IL NUMERO DEL FILE E' L'ORDINE DI CARICAMENTO: prima come si gioca, poi la citta'.
const scene = {
  '1-livello-torre': (nome) => livello(nome, 145, 9),
  '2-citta-arena': (nome) => citta(nome, 257),
  '3-intreccio': async (nome) => {
    const adatta = (x) => x.score >= 2000 && x.chain >= 5 && x.hand.filter(Boolean).length === 3
      && fillRatio(x.grid) >= 0.36 && (mossaPiuGrossa(x)?.gruppi ?? 0) >= 2;
    let stato = null;
    for (let seme = 1; seme <= 30 && !stato; seme += 1) stato = libera(seme, adatta);
    if (!stato) throw new Error('Nessuna posizione adatta all\'Intreccio');
    const colpo = mossaPiuGrossa(stato);
    const { page, avanti, chiudi } = await apri({ superati: 257, partita: serializeGame(stato) });
    await page.getByRole('button', { name: /riprendi la partita|resume/i }).click();
    await page.waitForSelector('.pl-plancia');
    await avanti(1500);
    await page.locator('.pl-tray .pl-tray__posto').nth(colpo.handIndex).locator('.pl-pezzo-presa').click();
    // Il gesto a due tocchi centra il pezzo sulla casella: l'inversa di `origineDaCella`.
    const r = colpo.row + Math.floor((colpo.shape.height - 1) / 2);
    const c = colpo.col + Math.floor((colpo.shape.width - 1) / 2);
    await page.locator('.pl-plancia .pl-cella').nth(r * 9 + c).click();
    await avanti(Number(process.env.ISTANTE ?? 340));
    await page.waitForTimeout(260);
    await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
    if (!await page.locator('.pl-colpo').count()) throw new Error('La scritta dell\'Intreccio non c\'e\'');
    await scatta(page, nome);
    await chiudi();
  },
  '4-gradini-arena': (nome) => livello(nome, 271, 12),
  '5-obiettivo': async (nome) => {
    const { page, avanti, chiudi } = await apri({ superati: 218 });
    await page.locator('.pl-home__azioni .pl-btn--primario').click();
    await page.waitForSelector('.pl-apertura');
    await avanti(1500);
    // Il blocco dell'esempio arriva con un'animazione CSS, che l'orologio finto non governa:
    // senza questa attesa lo scatto lo prende a mezz'aria, fuori dal suo riquadro.
    await page.waitForTimeout(700);
    await scatta(page, nome);
    await chiudi();
  },
  '6-citta-torre': (nome) => citta(nome, 160),
  '7-home': async (nome) => {
    const { page, avanti, chiudi } = await apri({ superati: 57 });
    await avanti(2500);
    await scatta(page, nome);
    await chiudi();
  },
  '8-impostazioni': async (nome) => {
    const { page, avanti, chiudi } = await apri({ superati: 257 });
    await page.getByRole('button', { name: /^(Impostazioni|Settings)$/ }).click();
    await avanti(1500);
    await scatta(page, nome);
    await chiudi();
  },
};
for (const [nome, fai] of Object.entries(scene)) if (vuole(nome)) await fai(nome);
await browser.close();
process.exit(0);
